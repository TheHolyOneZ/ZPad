mod commands;
mod db;
mod state;

use std::path::Path;
use std::sync::Arc;
use tauri::{Emitter, Manager};


fn validate_cli_path(raw: &str) -> Option<String> {
    if raw.is_empty() || raw.contains('\0') {
        return None;
    }
    let p = Path::new(raw);
    let meta = std::fs::metadata(p).ok()?;
    if !meta.is_file() {
        return None;
    }
    if meta.len() > 50_000_000 {
        return None;
    }
    let canon = std::fs::canonicalize(p).ok()?;
    Some(canon.to_string_lossy().into_owned())
}

fn setup_app(
    app: &mut tauri::App,
    suppressions: Arc<dashmap::DashMap<std::path::PathBuf, state::SuppressionEntry>>,
) -> Result<(), Box<dyn std::error::Error>> {

    let watcher_state = commands::watcher::init_watcher(app.handle().clone(), suppressions)
        .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e))?;
    app.manage(watcher_state);


    {
        use tauri::menu::{Menu, MenuItem, PredefinedMenuItem, Submenu};
        use tauri::tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent};

        let open_item = MenuItem::with_id(app, "open", "Open ZPad", true, None::<&str>)?;
        let new_item = MenuItem::with_id(app, "new", "New Tab", true, None::<&str>)?;


        let recents_submenu = Submenu::with_id(app, "recents", "Recent Files", true)?;
        let recent_paths: Vec<String> = {
            let app_state = app.state::<state::AppState>();
            let db_guard = match app_state.db.lock() {
                Ok(g) => g,
                Err(_) => return Err("DB mutex poisoned".into()),
            };
            if let Some(conn) = db_guard.as_ref() {
                conn.prepare("SELECT path FROM recents ORDER BY last_opened_at DESC LIMIT 10")
                    .ok()
                    .map(|mut s| {
                        s.query_map([], |row| row.get(0))
                            .into_iter().flatten().flatten().collect()
                    })
                    .unwrap_or_default()
            } else {
                vec![]
            }
        };
        for (i, path) in recent_paths.iter().enumerate() {
            let label = std::path::Path::new(path)
                .file_name()
                .and_then(|n| n.to_str())
                .unwrap_or(path.as_str())
                .to_string();
            let id = format!("recent:{}", i);
            if let Ok(item) = MenuItem::with_id(app, id, label, true, None::<&str>) {
                let _ = recents_submenu.append(&item);
            }
        }

        let sep = PredefinedMenuItem::separator(app)?;
        let quit_item = MenuItem::with_id(app, "quit", "Quit ZPad", true, None::<&str>)?;
        let menu = Menu::with_items(app, &[&open_item, &new_item, &recents_submenu, &sep, &quit_item])?;

        let h1 = app.handle().clone();
        let h2 = app.handle().clone();

        TrayIconBuilder::with_id("main-tray")
            .icon(app.default_window_icon().ok_or("No default app icon configured")?.clone())
            .tooltip("ZPad")
            .menu(&menu)
            .on_menu_event(move |_tray, event| {
                let id = event.id.as_ref();
                match id {
                    "open" | "new" => {
                        if let Some(w) = h1.get_webview_window("main") {
                            let _ = w.show();
                            let _ = w.set_focus();
                        }
                        if id == "new" {
                            let _ = h1.emit("new-tab", ());
                        }
                    }
                    "quit" => h1.exit(0),
                    other if other.starts_with("recent:") => {
                        if let Ok(idx) = other["recent:".len()..].parse::<usize>() {
                            if let Some(path) = recent_paths.get(idx) {
                                if let Some(w) = h1.get_webview_window("main") {
                                    let _ = w.show();
                                    let _ = w.set_focus();
                                }
                                let _ = h1.emit("open-file", path);
                            }
                        }
                    }
                    _ => {}
                }
            })
            .on_tray_icon_event(move |_tray, event| {
                if let TrayIconEvent::Click {
                    button: MouseButton::Left,
                    button_state: MouseButtonState::Up,
                    ..
                } = event
                {
                    if let Some(w) = h2.get_webview_window("main") {
                        let _ = w.show();
                        let _ = w.set_focus();
                    }
                }
            })
            .build(app)?;
    }


    {
        use tauri_plugin_global_shortcut::{GlobalShortcutExt, ShortcutState};

        let gs = app.global_shortcut();
        let h_primary = app.handle().clone();
        let primary = gs.on_shortcut("CmdOrControl+Shift+Space", move |_app, _shortcut, event| {
            if event.state() == ShortcutState::Pressed {
                if let Some(w) = h_primary.get_webview_window("main") {
                    let _ = w.unminimize();
                    let _ = w.show();
                    let _ = w.set_focus();
                }
            }
        });
        if let Err(primary_err) = primary {
            tracing::warn!("Primary global shortcut registration failed: {primary_err}. Falling back to Ctrl+Shift+Period.");
            let h_fallback = app.handle().clone();
            let fallback = gs.on_shortcut("CmdOrControl+Shift+Period", move |_app, _shortcut, event| {
                if event.state() == ShortcutState::Pressed {
                    if let Some(w) = h_fallback.get_webview_window("main") {
                        let _ = w.unminimize();
                        let _ = w.show();
                        let _ = w.set_focus();
                    }
                }
            });
            if let Err(fallback_err) = fallback {
                tracing::warn!("Fallback global shortcut registration failed: {fallback_err}. Continuing without a global shortcut.");
            }
        }
    }


    if let Some(main) = app.get_webview_window("main") {


        let opaque = !commands::platform::supports_transparent_windows();
        let _ = main.eval(&format!(
            "window.__ZPAD_OPAQUE__ = {opaque}; document.documentElement.classList.toggle('zp-opaque', {opaque});"
        ));


        if let (Ok(pos), Ok(size)) = (main.outer_position(), main.outer_size()) {
            let monitors = main.available_monitors().unwrap_or_default();
            let center_x = pos.x + (size.width as i32) / 2;
            let center_y = pos.y + (size.height as i32) / 2;
            let on_screen = monitors.iter().any(|m| {
                let mp = m.position();
                let ms = m.size();
                center_x >= mp.x
                    && center_x < mp.x + ms.width as i32
                    && center_y >= mp.y
                    && center_y < mp.y + ms.height as i32
            });
            if !on_screen && !monitors.is_empty() {
                let _ = main.center();
            }
        }
    }


    #[cfg(debug_assertions)]
    {
        use tracing_subscriber::{fmt, EnvFilter};
        let _ = fmt()
            .with_env_filter(EnvFilter::from_default_env())
            .try_init();
    }


    {
        let db_arc = app.state::<state::AppState>().db.clone();
        let data_dir = app.path().app_local_data_dir()
            .map_err(|e| std::io::Error::new(std::io::ErrorKind::Other, e.to_string()))?;
        let app_handle = app.handle().clone();

        tauri::async_runtime::spawn(async move {
            let db_path = data_dir.join("zpad.db");
            match tokio::task::spawn_blocking(move || db::open(&db_path)).await {
                Ok(Ok(conn)) => {
                    {
                        match db_arc.lock() {
                            Ok(mut g) => *g = Some(conn),
                            Err(e) => {
                                tracing::error!("DB mutex poisoned: {}", e);
                                return;
                            }
                        }
                    }
                    if let Some(app_state) = app_handle.try_state::<state::AppState>() {
                        commands::pins::clear_pins_on_startup(&app_handle, &app_state);
                    }


                    let _ = app_handle.emit("pins:restored", ());


                    #[cfg(target_os = "linux")]
                    {
                        let session_wayland = std::env::var("WAYLAND_DISPLAY").is_ok()
                            || std::env::var("XDG_SESSION_TYPE").ok().as_deref() == Some("wayland");
                        let on_gnome = std::env::var("XDG_CURRENT_DESKTOP")
                            .map(|d| d.to_ascii_lowercase().contains("gnome"))
                            .unwrap_or(false);
                        if session_wayland && on_gnome {
                            if let Some(state) = app_handle.try_state::<state::AppState>() {
                                let already = {
                                    let g = state.db.lock();
                                    g.ok().and_then(|g| g.as_ref().and_then(|c| {
                                        c.query_row(
                                            "SELECT value FROM settings WHERE key = 'tray_warning_shown'",
                                            [],
                                            |row| row.get::<_, String>(0),
                                        ).ok()
                                    })).is_some()
                                };
                                if !already {
                                    let _ = app_handle.emit("toast:tray-gnome-wayland", ());
                                    if let Ok(g) = state.db.lock() {
                                        if let Some(conn) = g.as_ref() {
                                            let _ = conn.execute(
                                                "INSERT OR REPLACE INTO settings (key, value) VALUES ('tray_warning_shown', '1')",
                                                [],
                                            );
                                        }
                                    }
                                }
                            }
                        }
                    }

                    tracing::info!("ZPad database initialized");
                }
                Ok(Err(e)) => tracing::error!("DB open failed: {}", e),
                Err(e) => tracing::error!("DB spawn failed: {}", e),
            }
        });
    }


    #[cfg(unix)]
    {
        let app_handle_sighup = app.handle().clone();
        tauri::async_runtime::spawn(async move {
            use tokio::signal::unix::{signal, SignalKind};
            if let Ok(mut stream) = signal(SignalKind::hangup()) {
                stream.recv().await;
                commands::shadow::flush_shadow_map_to_disk_sync(&app_handle_sighup);
                std::process::exit(0);
            }
        });
    }

    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    let app_state = state::AppState::new();
    let suppressions = app_state.suppressions.clone();

    let line_cache: commands::large_file::LineCache = Default::default();

    tauri::Builder::default()
        .manage(app_state)
        .manage(line_cache)
        .plugin(tauri_plugin_single_instance::init(|app, args, _cwd| {


            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
                let _ = w.request_user_attention(Some(tauri::UserAttentionType::Informational));
            }
            if args.len() > 1 {
                if let Some(p) = validate_cli_path(&args[1]) {
                    let _ = app.emit("open-file", p);
                }
            }
        }))
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_global_shortcut::Builder::new().build())
        .plugin(tauri_plugin_window_state::Builder::new().build())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_os::init())
        .setup(move |app| {
            setup_app(app, suppressions)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::encoding::read_file,
            commands::encoding::read_file_meta,
            commands::encoding::read_file_chunk,
            commands::encoding::file_preview,
            commands::fs_ops::write_file,
            commands::fs_ops::add_recent,
            commands::fs_ops::list_recent,
            commands::fs_ops::remove_recent,
            commands::fs_ops::file_exists,
            commands::fs_ops::file_exists_batch,
            commands::fs_ops::list_dir,
            commands::fs_ops::home_dir,
            commands::watcher::watch_path,
            commands::watcher::unwatch_path,
            commands::watcher::suppress_path,
            commands::shadow::write_shadow,
            commands::shadow::update_shadow_state,
            commands::shadow::scan_shadows,
            commands::shadow::delete_shadow,
            commands::settings::get_setting,
            commands::settings::set_setting,
            commands::pins::pin_create,
            commands::pins::pin_update_content,
            commands::pins::pin_update_geometry,
            commands::pins::pin_set_opacity,
            commands::pins::pin_set_always_on_top,
            commands::pins::pin_close,
            commands::pins::pin_list,
            commands::pins::pin_get,
            commands::pins::pin_focus,
            commands::large_file::index_file,
            commands::large_file::get_lines,
            commands::large_file::read_line_chunk,
        ])
        .run(tauri::generate_context!())
        .expect("error while running ZPad");
}
