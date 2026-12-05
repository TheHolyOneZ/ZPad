use crate::commands::window_guard::require_main;
use crate::state::AppState;
use tauri::{State, WebviewWindow};

#[tauri::command]
pub async fn get_setting(
    window: WebviewWindow,
    key: String,
    state: State<'_, AppState>,
) -> Result<Option<String>, String> {
    require_main(&window)?;
    let db = state.db.clone();
    tokio::task::spawn_blocking(move || {
        let guard = db.lock().map_err(|e| format!("DB lock poisoned: {e}"))?;
        let conn = guard.as_ref().ok_or("DB not initialized")?;
        let result = conn.query_row(
            "SELECT value FROM settings WHERE key = ?1",
            rusqlite::params![key],
            |row| row.get::<_, String>(0),
        );
        match result {
            Ok(v) => Ok(Some(v)),
            Err(rusqlite::Error::QueryReturnedNoRows) => Ok(None),
            Err(e) => Err(format!("DB error: {e}")),
        }
    })
    .await
    .map_err(|e| format!("Task error: {e}"))?
}

#[tauri::command]
pub async fn set_setting(
    window: WebviewWindow,
    key: String,
    value: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    require_main(&window)?;
    let db = state.db.clone();
    tokio::task::spawn_blocking(move || {
        let guard = db.lock().map_err(|e| format!("DB lock poisoned: {e}"))?;
        if let Some(conn) = guard.as_ref() {
            conn.execute(
                "INSERT OR REPLACE INTO settings (key, value) VALUES (?1, ?2)",
                rusqlite::params![key, value],
            )
            .map_err(|e| format!("DB error: {e}"))?;
        }
        Ok::<_, String>(())
    })
    .await
    .map_err(|e| format!("Task error: {e}"))?
}
