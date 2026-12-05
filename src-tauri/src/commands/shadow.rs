use crate::commands::window_guard::require_main;
use crate::state::{AppState, ShadowEntry};
use serde::{Deserialize, Serialize};
use std::path::PathBuf;
use tauri::{AppHandle, Manager, WebviewWindow};

const SEPARATOR: &str = "\n---ZPAD_SHADOW---\n";

#[derive(Serialize, Deserialize)]
struct ShadowHeader {
    origin_path: Option<String>,
    encoding: String,
    eol: String,
    base_mtime: u64,
}

#[derive(Serialize)]
pub struct ShadowInfo {
    pub buffer_uuid: String,
    pub origin_path: Option<String>,
    pub content: String,
    pub encoding: String,
    pub eol: String,
}

fn shadows_dir(app: &AppHandle) -> Result<PathBuf, String> {
    let base = app
        .path()
        .app_local_data_dir()
        .map_err(|e| format!("Cannot get app local data dir: {e}"))?;
    let dir = base.join("shadows");
    std::fs::create_dir_all(&dir).map_err(|e| format!("Cannot create shadows dir: {e}"))?;
    restrict_dir_permissions(&dir);
    Ok(dir)
}

#[cfg(unix)]
fn restrict_dir_permissions(dir: &PathBuf) {
    use std::fs::{set_permissions, Permissions};
    use std::os::unix::fs::PermissionsExt;
    let _ = set_permissions(dir, Permissions::from_mode(0o700));
}

#[cfg(not(unix))]
fn restrict_dir_permissions(_dir: &PathBuf) {}

fn validate_uuid(uuid: &str) -> Result<(), String> {
    if uuid.is_empty()
        || uuid.len() > 64
        || !uuid.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
    {
        return Err("Invalid buffer UUID".to_string());
    }
    Ok(())
}

fn origin_mtime(path: &str) -> u64 {
    std::fs::metadata(path)
        .ok()
        .and_then(|m| m.modified().ok())
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs())
        .unwrap_or(0)
}

#[tauri::command]
pub async fn write_shadow(
    window: WebviewWindow,
    buffer_uuid: String,
    content: String,
    origin_path: Option<String>,
    encoding: String,
    eol: String,
    app: AppHandle,
) -> Result<(), String> {
    require_main(&window)?;
    validate_uuid(&buffer_uuid)?;
    let dir = shadows_dir(&app)?;
    let file_path = dir.join(format!("{}.zpad", buffer_uuid));

    let base_mtime = origin_path.as_deref().map(origin_mtime).unwrap_or(0);

    let header = ShadowHeader {
        origin_path,
        encoding,
        eol,
        base_mtime,
    };
    let header_json = serde_json::to_string(&header).map_err(|e| e.to_string())?;
    let full = format!("{}{}{}", header_json, SEPARATOR, content);

    let tmp_path = dir.join(format!("{}.zpad.tmp", buffer_uuid));
    tokio::fs::write(&tmp_path, full)
        .await
        .map_err(|e| format!("Write shadow failed: {e}"))?;
    tokio::fs::rename(&tmp_path, &file_path)
        .await
        .map_err(|e| format!("Shadow rename failed: {e}"))
}

#[tauri::command]
pub async fn update_shadow_state(
    window: WebviewWindow,
    buffer_uuid: String,
    content: String,
    origin_path: Option<String>,
    encoding: String,
    eol: String,
    app: AppHandle,
) -> Result<(), String> {
    require_main(&window)?;
    validate_uuid(&buffer_uuid)?;
    let state = app.state::<AppState>();
    let mut map = state.shadow_map.lock().map_err(|e| e.to_string())?;
    map.insert(
        buffer_uuid,
        ShadowEntry {
            content,
            origin_path,
            encoding,
            eol,
        },
    );
    Ok(())
}

#[cfg_attr(not(unix), allow(dead_code))]
pub fn flush_shadow_map_to_disk_sync(app: &AppHandle) {
    let state = match app.try_state::<AppState>() {
        Some(s) => s,
        None => return,
    };
    let entries: Vec<(String, ShadowEntry)> = {
        let map = match state.shadow_map.lock() {
            Ok(m) => m,
            Err(e) => e.into_inner(),
        };
        map.iter().map(|(k, v)| (k.clone(), v.clone())).collect()
    };
    if entries.is_empty() {
        return;
    }

    let dir = match shadows_dir(app) {
        Ok(d) => d,
        Err(_) => return,
    };

    for (uuid, entry) in entries {
        if validate_uuid(&uuid).is_err() {
            continue;
        }
        let header = ShadowHeader {
            origin_path: entry.origin_path,
            encoding: entry.encoding,
            eol: entry.eol,
            base_mtime: 0,
        };
        if let Ok(header_json) = serde_json::to_string(&header) {
            let full = format!("{}{}{}", header_json, SEPARATOR, entry.content);
            let file_path = dir.join(format!("{}.zpad", uuid));
            let tmp_path = dir.join(format!("{}.zpad.tmp", uuid));
            let _ = std::fs::write(&tmp_path, &full);
            let _ = std::fs::rename(&tmp_path, &file_path);
        }
    }
}

#[tauri::command]
pub async fn scan_shadows(
    window: WebviewWindow,
    app: AppHandle,
) -> Result<Vec<ShadowInfo>, String> {
    require_main(&window)?;
    let dir = shadows_dir(&app)?;
    let mut shadows = Vec::new();

    let mut entries = tokio::fs::read_dir(&dir)
        .await
        .map_err(|e| format!("Read dir error: {e}"))?;

    while let Ok(Some(entry)) = entries.next_entry().await {
        let path = entry.path();
        if path
            .to_str()
            .map(|s| s.ends_with(".zpad.tmp"))
            .unwrap_or(false)
        {
            let _ = tokio::fs::remove_file(&path).await;
            continue;
        }
        if path.extension().and_then(|e| e.to_str()) != Some("zpad") {
            continue;
        }

        let buffer_uuid = path
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or_default()
            .to_string();

        let raw = match tokio::fs::read_to_string(&path).await {
            Ok(s) => s,
            Err(_) => continue,
        };

        if let Some(sep_pos) = raw.find(SEPARATOR) {
            let header_str = &raw[..sep_pos];
            let content = raw[sep_pos + SEPARATOR.len()..].to_string();

            if let Ok(header) = serde_json::from_str::<ShadowHeader>(header_str) {
                shadows.push(ShadowInfo {
                    buffer_uuid,
                    origin_path: header.origin_path,
                    content,
                    encoding: header.encoding,
                    eol: header.eol,
                });
            }
        }
    }

    Ok(shadows)
}

#[tauri::command]
pub async fn delete_shadow(
    window: WebviewWindow,
    buffer_uuid: String,
    app: AppHandle,
) -> Result<(), String> {
    require_main(&window)?;
    validate_uuid(&buffer_uuid)?;

    if let Some(state) = app.try_state::<AppState>() {
        if let Ok(mut map) = state.shadow_map.lock() {
            map.remove(&buffer_uuid);
        }
    }
    let dir = shadows_dir(&app)?;
    let file_path = dir.join(format!("{}.zpad", buffer_uuid));
    tokio::fs::remove_file(&file_path)
        .await
        .or_else(|e| {
            if e.kind() == std::io::ErrorKind::NotFound {
                Ok(())
            } else {
                Err(e)
            }
        })
        .map_err(|e| format!("Delete shadow failed: {e}"))?;
    Ok(())
}
