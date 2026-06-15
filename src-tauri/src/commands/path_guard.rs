use std::path::{Path, PathBuf};


pub fn validate_read_path(path: &str) -> Result<PathBuf, String> {
    reject_obvious_bad(path)?;
    let p = Path::new(path);
    reject_dotdot(p)?;
    let canon = std::fs::canonicalize(p)
        .map_err(|e| format!("Cannot resolve path '{}': {}", path, e))?;
    Ok(canon)
}

pub fn validate_write_path(path: &str) -> Result<PathBuf, String> {
    reject_obvious_bad(path)?;
    let p = Path::new(path);
    reject_dotdot(p)?;

    let parent = p.parent().ok_or_else(|| "Path has no parent directory".to_string())?;
    let file_name = p
        .file_name()
        .and_then(|n| n.to_str())
        .ok_or_else(|| "Path has no filename".to_string())?;


    if file_name.contains('/') || file_name.contains('\\') || file_name.contains('\0') {
        return Err("Invalid filename".to_string());
    }


    let parent_canon = if parent.as_os_str().is_empty() {
        std::env::current_dir().map_err(|e| format!("CWD error: {e}"))?
    } else {
        std::fs::canonicalize(parent)
            .map_err(|e| format!("Cannot resolve parent dir '{}': {}", parent.display(), e))?
    };
    Ok(parent_canon.join(file_name))
}

fn reject_obvious_bad(path: &str) -> Result<(), String> {
    if path.is_empty() {
        return Err("Empty path".to_string());
    }
    if path.contains('\0') {
        return Err("Path contains null byte".to_string());
    }
    Ok(())
}

fn reject_dotdot(p: &Path) -> Result<(), String> {
    for c in p.components() {
        if let std::path::Component::ParentDir = c {
            return Err("Path contains '..'".to_string());
        }
    }
    Ok(())
}
