use crate::commands::window_guard::require_main;
use crate::state::{AppState, SuppressionEntry};
use dashmap::DashMap;
use notify::RecursiveMode;
use notify_debouncer_full::{new_debouncer_opt, DebounceEventResult, Debouncer, NoCache};
use std::path::PathBuf;
use std::sync::{Arc, Mutex};
use std::time::{Duration, Instant};
use tauri::{AppHandle, Emitter, State, WebviewWindow};

pub struct WatcherState {
    pub debouncer: Mutex<Option<Debouncer<notify::RecommendedWatcher, NoCache>>>,
    pub watched_paths: DashMap<PathBuf, ()>,
    pub watched_dirs: DashMap<PathBuf, u32>,
}

pub fn init_watcher(
    app_handle: AppHandle,
    suppressions: Arc<DashMap<PathBuf, SuppressionEntry>>,
) -> Result<WatcherState, String> {
    let debouncer = new_debouncer_opt::<_, notify::RecommendedWatcher, NoCache>(
        Duration::from_millis(250),
        None,
        move |result: DebounceEventResult| match result {
            Ok(events) => {
                let now = Instant::now();
                for event in events {
                    for path in &event.paths {


                        let state = suppressions
                            .get(path)
                            .map(|e| e.until > now);

                        let suppressed = match state {
                            Some(true) => true,
                            Some(false) => {

                                suppressions.remove(path);
                                false
                            }
                            None => false,
                        };

                        if !suppressed {
                            let path_str = path.to_string_lossy().to_string();
                            let _ = app_handle.emit("file:changed-on-disk", path_str);
                        }
                    }
                }
            }
            Err(errors) => {
                for e in errors {
                    tracing::error!("Watcher error: {}", e);
                }
            }
        },
        NoCache,
        notify::Config::default(),
    )
    .map_err(|e| format!("Failed to create watcher: {e}"))?;

    Ok(WatcherState {
        debouncer: Mutex::new(Some(debouncer)),
        watched_paths: DashMap::new(),
        watched_dirs: DashMap::new(),
    })
}

#[tauri::command]
pub async fn watch_path(
    window: WebviewWindow,
    path: String,
    watcher: State<'_, WatcherState>,
) -> Result<(), String> {
    require_main(&window)?;
    let path_buf = PathBuf::from(&path);
    let watch_target = path_buf
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| path_buf.clone());

    watcher.watched_paths.insert(path_buf, ());

    let mut entry = watcher.watched_dirs.entry(watch_target.clone()).or_insert(0);
    let new_count = *entry + 1;
    *entry = new_count;
    drop(entry);

    if new_count == 1 {
        let mut guard = watcher
            .debouncer
            .lock()
            .map_err(|e| format!("Watcher lock poisoned: {e}"))?;
        if let Some(d) = guard.as_mut() {
            d.watch(&watch_target, RecursiveMode::NonRecursive)
                .map_err(|e| format!("Watch error: {e}"))?;
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn unwatch_path(
    window: WebviewWindow,
    path: String,
    watcher: State<'_, WatcherState>,
) -> Result<(), String> {
    require_main(&window)?;
    let path_buf = PathBuf::from(&path);
    let watch_target = path_buf
        .parent()
        .map(|p| p.to_path_buf())
        .unwrap_or_else(|| path_buf.clone());

    watcher.watched_paths.remove(&path_buf);

    let should_unwatch = {
        let mut zeroed = false;
        if let Some(mut entry) = watcher.watched_dirs.get_mut(&watch_target) {
            if *entry > 0 {
                *entry -= 1;
            }
            if *entry == 0 {
                zeroed = true;
            }
        }
        if zeroed {
            watcher.watched_dirs.remove(&watch_target);
        }
        zeroed
    };

    if should_unwatch {
        let mut guard = watcher
            .debouncer
            .lock()
            .map_err(|e| format!("Watcher lock poisoned: {e}"))?;
        if let Some(d) = guard.as_mut() {
            let _ = d.unwatch(&watch_target);
        }
    }
    Ok(())
}

#[tauri::command]
pub async fn suppress_path(
    window: WebviewWindow,
    path: String,
    ms: u64,
    state: State<'_, AppState>,
) -> Result<(), String> {
    require_main(&window)?;
    let ms = ms.min(30_000);
    let path_buf = PathBuf::from(&path);
    state.suppressions.insert(
        path_buf,
        SuppressionEntry { until: Instant::now() + Duration::from_millis(ms) },
    );
    Ok(())
}
