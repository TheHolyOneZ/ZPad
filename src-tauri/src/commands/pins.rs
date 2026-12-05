use serde::{Deserialize, Serialize};
use std::time::{SystemTime, UNIX_EPOCH};
use tauri::{AppHandle, Emitter, Manager, State, WebviewWindow, WebviewWindowBuilder};

use crate::commands::on_top;
use crate::commands::platform::supports_transparent_windows;
use crate::commands::window_guard::{require_main, require_main_or_pin};
use crate::state::AppState;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PinRecord {
    pub id: i64,
    pub uuid: String,
    pub content: String,
    pub x: i64,
    pub y: i64,
    pub w: i64,
    pub h: i64,
    pub opacity: f64,
    pub always_on_top: bool,
    pub origin_buffer_uuid: Option<String>,
    pub created_at: i64,
    pub updated_at: i64,
}

fn now_secs() -> i64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64
}

fn open_pin_window(app: &AppHandle, pin: &PinRecord) -> Result<(), String> {
    let label = format!("pin-{}", pin.uuid);
    if app.get_webview_window(&label).is_some() {
        return Ok(());
    }
    let transparent = supports_transparent_windows();
    let url = format!(
        "index.html?window=pin&id={}&opaque={}",
        pin.uuid, !transparent
    );
    WebviewWindowBuilder::new(app, &label, tauri::WebviewUrl::App(url.into()))
        .title(on_top::pin_title(&pin.uuid))
        .inner_size(pin.w as f64, pin.h as f64)
        .position(pin.x as f64, pin.y as f64)
        .decorations(false)
        .transparent(transparent)
        .always_on_top(pin.always_on_top)
        .skip_taskbar(true)
        .resizable(true)
        .build()
        .map_err(|e| e.to_string())?;
    if pin.always_on_top {
        on_top::keep_above(&pin.uuid, true);
    }
    Ok(())
}

#[tauri::command]
pub fn pin_create(
    window: WebviewWindow,
    app: AppHandle,
    state: State<AppState>,
    content: String,
    origin_buffer_uuid: Option<String>,
) -> Result<PinRecord, String> {
    require_main(&window)?;
    let uuid = uuid7();
    let now = now_secs();
    let pin = {
        let db_guard = state.db.lock().map_err(|e| e.to_string())?;
        let conn = db_guard.as_ref().ok_or("DB not ready")?;
        conn.execute(
            "INSERT INTO pins (uuid, content, x, y, w, h, opacity, always_on_top, origin_buffer_uuid, created_at, updated_at)
             VALUES (?1, ?2, 100, 100, 400, 300, 0.9, 1, ?3, ?4, ?4)",
            rusqlite::params![uuid, content, origin_buffer_uuid, now],
        ).map_err(|e| e.to_string())?;
        let id = conn.last_insert_rowid();
        PinRecord {
            id,
            uuid: uuid.clone(),
            content,
            x: 100,
            y: 100,
            w: 400,
            h: 300,
            opacity: 0.9,
            always_on_top: true,
            origin_buffer_uuid,
            created_at: now,
            updated_at: now,
        }
    };
    open_pin_window(&app, &pin)?;
    Ok(pin)
}

#[tauri::command]
pub fn pin_update_content(
    window: WebviewWindow,
    app: AppHandle,
    state: State<AppState>,
    uuid: String,
    content: String,
) -> Result<(), String> {
    require_main_or_pin(&window)?;
    let now = now_secs();
    let (origin_buffer_uuid, label) = {
        let db_guard = state.db.lock().map_err(|e| e.to_string())?;
        let conn = db_guard.as_ref().ok_or("DB not ready")?;
        conn.execute(
            "UPDATE pins SET content = ?1, updated_at = ?2 WHERE uuid = ?3",
            rusqlite::params![content, now, uuid],
        )
        .map_err(|e| e.to_string())?;
        let orig: Option<String> = conn
            .query_row(
                "SELECT origin_buffer_uuid FROM pins WHERE uuid = ?1",
                [&uuid],
                |row| row.get(0),
            )
            .ok()
            .flatten();
        (orig, format!("pin-{}", uuid))
    };

    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.emit("pin:content-updated", &content);
    }

    if let Some(orig_uuid) = origin_buffer_uuid {
        if let Some(main) = app.get_webview_window("main") {
            let _ = main.emit(
                "pin:buffer-sync",
                serde_json::json!({
                    "pinUuid": uuid,
                    "originBufferUuid": orig_uuid,
                    "content": content,
                }),
            );
        }
    }
    Ok(())
}

#[tauri::command]
pub fn pin_update_geometry(
    window: WebviewWindow,
    state: State<AppState>,
    uuid: String,
    x: i64,
    y: i64,
    w: i64,
    h: i64,
) -> Result<(), String> {
    require_main_or_pin(&window)?;
    let now = now_secs();
    let db_guard = state.db.lock().map_err(|e| e.to_string())?;
    let conn = db_guard.as_ref().ok_or("DB not ready")?;
    conn.execute(
        "UPDATE pins SET x=?1, y=?2, w=?3, h=?4, updated_at=?5 WHERE uuid=?6",
        rusqlite::params![x, y, w, h, now, uuid],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn pin_set_opacity(
    window: WebviewWindow,
    state: State<AppState>,
    uuid: String,
    opacity: f64,
) -> Result<(), String> {
    require_main_or_pin(&window)?;
    let now = now_secs();
    let db_guard = state.db.lock().map_err(|e| e.to_string())?;
    let conn = db_guard.as_ref().ok_or("DB not ready")?;
    conn.execute(
        "UPDATE pins SET opacity=?1, updated_at=?2 WHERE uuid=?3",
        rusqlite::params![opacity, now, uuid],
    )
    .map_err(|e| e.to_string())?;
    Ok(())
}

#[tauri::command]
pub fn pin_set_always_on_top(
    window: WebviewWindow,
    app: AppHandle,
    state: State<AppState>,
    uuid: String,
    always_on_top: bool,
) -> Result<(), String> {
    require_main_or_pin(&window)?;
    let now = now_secs();
    {
        let db_guard = state.db.lock().map_err(|e| e.to_string())?;
        let conn = db_guard.as_ref().ok_or("DB not ready")?;
        conn.execute(
            "UPDATE pins SET always_on_top=?1, updated_at=?2 WHERE uuid=?3",
            rusqlite::params![always_on_top as i64, now, uuid],
        )
        .map_err(|e| e.to_string())?;
    }
    let label = format!("pin-{}", uuid);
    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.set_always_on_top(always_on_top);
        on_top::keep_above(&uuid, always_on_top);
    }
    Ok(())
}

#[tauri::command]
pub fn pin_close(
    window: WebviewWindow,
    app: AppHandle,
    state: State<AppState>,
    uuid: String,
    restore_as_tab: bool,
) -> Result<(), String> {
    require_main_or_pin(&window)?;
    let content = {
        let db_guard = state.db.lock().map_err(|e| e.to_string())?;
        let conn = db_guard.as_ref().ok_or("DB not ready")?;
        let content: String = conn
            .query_row("SELECT content FROM pins WHERE uuid = ?1", [&uuid], |row| {
                row.get(0)
            })
            .map_err(|e| e.to_string())?;
        conn.execute("DELETE FROM pins WHERE uuid = ?1", [&uuid])
            .map_err(|e| e.to_string())?;
        content
    };
    let label = format!("pin-{}", uuid);
    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.close();
    }
    if restore_as_tab {
        let _ = app.emit(
            "pin:closed-restoring",
            serde_json::json!({ "content": content, "uuid": uuid }),
        );
    }
    Ok(())
}

#[tauri::command]
pub fn pin_get(
    window: WebviewWindow,
    state: State<AppState>,
    uuid: String,
) -> Result<PinRecord, String> {
    require_main_or_pin(&window)?;
    let db_guard = state.db.lock().map_err(|e| e.to_string())?;
    let conn = db_guard.as_ref().ok_or("DB not ready")?;
    conn.query_row(
        "SELECT id, uuid, content, x, y, w, h, opacity, always_on_top, origin_buffer_uuid, created_at, updated_at
         FROM pins WHERE uuid = ?1",
        [&uuid],
        |row| {
            Ok(PinRecord {
                id: row.get(0)?,
                uuid: row.get(1)?,
                content: row.get(2)?,
                x: row.get(3)?,
                y: row.get(4)?,
                w: row.get(5)?,
                h: row.get(6)?,
                opacity: row.get(7)?,
                always_on_top: row.get::<_, i64>(8)? != 0,
                origin_buffer_uuid: row.get(9)?,
                created_at: row.get(10)?,
                updated_at: row.get(11)?,
            })
        },
    ).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn pin_list(window: WebviewWindow, state: State<AppState>) -> Result<Vec<PinRecord>, String> {
    require_main(&window)?;
    let db_guard = state.db.lock().map_err(|e| e.to_string())?;
    let conn = db_guard.as_ref().ok_or("DB not ready")?;
    let mut stmt = conn.prepare(
        "SELECT id, uuid, content, x, y, w, h, opacity, always_on_top, origin_buffer_uuid, created_at, updated_at
         FROM pins ORDER BY created_at ASC"
    ).map_err(|e| e.to_string())?;
    let pins = stmt
        .query_map([], |row| {
            Ok(PinRecord {
                id: row.get(0)?,
                uuid: row.get(1)?,
                content: row.get(2)?,
                x: row.get(3)?,
                y: row.get(4)?,
                w: row.get(5)?,
                h: row.get(6)?,
                opacity: row.get(7)?,
                always_on_top: row.get::<_, i64>(8)? != 0,
                origin_buffer_uuid: row.get(9)?,
                created_at: row.get(10)?,
                updated_at: row.get(11)?,
            })
        })
        .map_err(|e| e.to_string())?
        .collect::<Result<Vec<_>, _>>()
        .map_err(|e| e.to_string())?;
    Ok(pins)
}

pub fn clear_pins_on_startup(_app: &AppHandle, state: &AppState) {
    let db_guard = match state.db.lock() {
        Ok(g) => g,
        Err(_) => return,
    };
    let conn = match db_guard.as_ref() {
        Some(c) => c,
        None => return,
    };
    let _ = conn.execute("DELETE FROM pins", []);
}

#[tauri::command]
pub fn pin_focus(window: WebviewWindow, app: AppHandle, uuid: String) -> Result<(), String> {
    require_main(&window)?;
    let label = format!("pin-{}", uuid);
    if let Some(w) = app.get_webview_window(&label) {
        let _ = w.show();
        let _ = w.set_focus();
    }
    Ok(())
}

fn uuid7() -> String {
    use std::time::{SystemTime, UNIX_EPOCH};
    let ts = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;
    let rand_a = (pseudo_rand() & 0x0FFF) as u16;
    let rand_b = pseudo_rand() & 0x3FFF_FFFF_FFFF_FFFF;
    format!(
        "{:012x}-{:04x}-7{:03x}-{:04x}-{:012x}",
        ts & 0xFFFF_FFFF_FFFF,
        ts >> 28 & 0xFFFF,
        rand_a,
        (rand_b >> 48 & 0x3FFF) | 0x8000,
        rand_b & 0xFFFF_FFFF_FFFF,
    )
}

fn pseudo_rand() -> u64 {
    let mut buf = [0u8; 8];
    getrandom::getrandom(&mut buf).unwrap_or_default();
    u64::from_ne_bytes(buf)
}
