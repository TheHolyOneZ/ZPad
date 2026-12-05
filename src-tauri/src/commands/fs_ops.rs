use crate::commands::encoding::encode_content;
use crate::commands::path_guard::validate_write_path;
use crate::commands::window_guard::require_main;
use crate::state::{AppState, SuppressionEntry};
use serde::Serialize;
use std::time::{Duration, Instant};
use tauri::{State, WebviewWindow};

#[derive(Serialize)]
pub struct RecentFile {
    pub path: String,
    pub last_opened_at: i64,
}

#[tauri::command]
pub async fn write_file(
    window: WebviewWindow,
    path: String,
    content: String,
    encoding: String,
    bom: bool,
    eol: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    require_main(&window)?;
    let target = validate_write_path(&path)?;

    state.suppressions.insert(
        target.clone(),
        SuppressionEntry {
            until: Instant::now() + Duration::from_millis(600),
        },
    );

    let bytes = encode_content(&content, &encoding, bom, &eol)?;

    let file_name = target
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or("Invalid target filename")?;
    let tmp = target.with_file_name(format!("{file_name}.zpad-tmp"));

    tokio::fs::write(&tmp, &bytes)
        .await
        .map_err(|e| format!("Write temp failed: {e}"))?;
    tokio::fs::rename(&tmp, &target).await.map_err(|e| {
        let _ = std::fs::remove_file(&tmp);
        format!("Rename failed: {e}")
    })?;

    Ok(())
}

#[tauri::command]
pub async fn add_recent(
    window: WebviewWindow,
    path: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    require_main(&window)?;
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_secs() as i64;

    let db = state.db.clone();
    tokio::task::spawn_blocking(move || {
        let guard = db.lock().map_err(|e| format!("DB lock poisoned: {e}"))?;
        if let Some(conn) = guard.as_ref() {
            conn.execute(
                "INSERT OR REPLACE INTO recents (path, last_opened_at) VALUES (?1, ?2)",
                rusqlite::params![path, now],
            )
            .map_err(|e| format!("DB error: {e}"))?;
        }
        Ok::<_, String>(())
    })
    .await
    .map_err(|e| format!("Task error: {e}"))?
}

#[tauri::command]
pub async fn list_recent(
    window: WebviewWindow,
    state: State<'_, AppState>,
) -> Result<Vec<RecentFile>, String> {
    require_main(&window)?;
    let db = state.db.clone();
    tokio::task::spawn_blocking(move || {
        let guard = db.lock().map_err(|e| format!("DB lock poisoned: {e}"))?;
        let conn = guard.as_ref().ok_or("DB not initialized")?;
        let mut stmt = conn
            .prepare(
                "SELECT path, last_opened_at FROM recents ORDER BY last_opened_at DESC LIMIT 20",
            )
            .map_err(|e| format!("DB error: {e}"))?;
        let items = stmt
            .query_map([], |row| {
                Ok(RecentFile {
                    path: row.get(0)?,
                    last_opened_at: row.get(1)?,
                })
            })
            .map_err(|e| format!("Query error: {e}"))?
            .filter_map(|r| r.ok())
            .collect();
        Ok(items)
    })
    .await
    .map_err(|e| format!("Task error: {e}"))?
}

#[tauri::command]
pub async fn remove_recent(
    window: WebviewWindow,
    path: String,
    state: State<'_, AppState>,
) -> Result<(), String> {
    require_main(&window)?;
    let db = state.db.clone();
    tokio::task::spawn_blocking(move || {
        let guard = db.lock().map_err(|e| format!("DB lock poisoned: {e}"))?;
        if let Some(conn) = guard.as_ref() {
            conn.execute(
                "DELETE FROM recents WHERE path = ?1",
                rusqlite::params![path],
            )
            .map_err(|e| format!("DB error: {e}"))?;
        }
        Ok::<_, String>(())
    })
    .await
    .map_err(|e| format!("Task error: {e}"))?
}

#[tauri::command]
pub async fn file_exists(window: WebviewWindow, path: String) -> bool {
    if require_main(&window).is_err() {
        return false;
    }
    tokio::fs::metadata(&path).await.is_ok()
}

#[tauri::command]
pub async fn file_exists_batch(
    window: WebviewWindow,
    paths: Vec<String>,
) -> Result<Vec<bool>, String> {
    require_main(&window)?;
    let mut out = Vec::with_capacity(paths.len());
    for p in paths {
        let exists = tokio::fs::metadata(&p)
            .await
            .map(|m| m.is_file())
            .unwrap_or(false);
        out.push(exists);
    }
    Ok(out)
}

#[derive(Serialize)]
pub struct DirEntry {
    pub name: String,
    pub is_dir: bool,
    pub size: Option<u64>,
}

#[tauri::command]
pub async fn list_dir(window: WebviewWindow, prefix: String) -> Result<Vec<DirEntry>, String> {
    require_main(&window)?;
    if prefix.contains('\0') {
        return Err("Invalid prefix".to_string());
    }

    let p = std::path::Path::new(&prefix);
    let (dir, filter_prefix) = if p.is_dir() {
        (p.to_path_buf(), String::new())
    } else if let Some(parent) = p.parent() {
        let parent = if parent.as_os_str().is_empty() {
            std::env::current_dir().map_err(|e| format!("CWD: {e}"))?
        } else {
            parent.to_path_buf()
        };
        let basename = p
            .file_name()
            .and_then(|n| n.to_str())
            .unwrap_or("")
            .to_string();
        (parent, basename)
    } else {
        return Err("Cannot resolve directory".to_string());
    };

    if !dir.is_dir() {
        return Ok(Vec::new());
    }

    let mut entries = Vec::new();
    let mut rd = tokio::fs::read_dir(&dir)
        .await
        .map_err(|e| format!("read_dir failed: {e}"))?;
    let include_dotfiles = filter_prefix.starts_with('.');
    let filter_lower = filter_prefix.to_lowercase();

    while let Some(entry) = rd
        .next_entry()
        .await
        .map_err(|e| format!("read_dir entry: {e}"))?
    {
        let name = entry.file_name().to_string_lossy().to_string();
        if !include_dotfiles && name.starts_with('.') {
            continue;
        }
        if !filter_lower.is_empty() && !name.to_lowercase().contains(&filter_lower) {
            continue;
        }
        let meta = match entry.metadata().await {
            Ok(m) => m,
            Err(_) => continue,
        };
        entries.push(DirEntry {
            name,
            is_dir: meta.is_dir(),
            size: if meta.is_file() {
                Some(meta.len())
            } else {
                None
            },
        });
        if entries.len() >= 100 {
            break;
        }
    }

    entries.sort_by(|a, b| match (a.is_dir, b.is_dir) {
        (true, false) => std::cmp::Ordering::Less,
        (false, true) => std::cmp::Ordering::Greater,
        _ => a.name.to_lowercase().cmp(&b.name.to_lowercase()),
    });

    Ok(entries)
}

#[tauri::command]
pub async fn home_dir(window: WebviewWindow) -> Result<String, String> {
    require_main(&window)?;
    let var = if cfg!(windows) { "USERPROFILE" } else { "HOME" };
    let path = std::env::var_os(var).ok_or("Home directory not available")?;
    Ok(std::path::PathBuf::from(path).to_string_lossy().to_string())
}
