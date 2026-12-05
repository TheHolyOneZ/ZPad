use std::path::{Path, PathBuf};

pub fn validate_read_path(path: &str) -> Result<PathBuf, String> {
    reject_obvious_bad(path)?;
    let p = Path::new(path);
    reject_dotdot(p)?;
    let canon = std::fs::canonicalize(p).map_err(|e| describe_open_error(path, &e))?;
    Ok(canon)
}

pub fn describe_open_error(path: &str, e: &std::io::Error) -> String {
    match e.kind() {
        std::io::ErrorKind::NotFound => {
            format!("{path} isn't there anymore. It may have been moved, renamed or deleted.")
        }
        std::io::ErrorKind::PermissionDenied => {
            format!("ZPad doesn't have permission to read {path}.")
        }
        _ => format!("Couldn't open {path}: {e}"),
    }
}

pub fn validate_write_path(path: &str) -> Result<PathBuf, String> {
    reject_obvious_bad(path)?;
    let p = Path::new(path);
    reject_dotdot(p)?;

    let parent = p
        .parent()
        .ok_or_else(|| "Path has no parent directory".to_string())?;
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
        std::fs::canonicalize(parent).map_err(|e| match e.kind() {
            std::io::ErrorKind::NotFound => format!(
                "The folder {} doesn't exist anymore. Use Save As to pick another place.",
                parent.display()
            ),
            _ => format!("Can't use the folder {}: {e}", parent.display()),
        })?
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

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn missing_file_message_is_plain() {
        let err = validate_read_path("/definitely/not/here/user.dat").unwrap_err();
        assert!(err.contains("user.dat isn't there anymore"), "{err}");
        assert!(!err.contains("os error"), "{err}");
    }

    #[test]
    fn missing_parent_folder_message_mentions_save_as() {
        let err = validate_write_path("/definitely/not/here/out.txt").unwrap_err();
        assert!(err.contains("Save As"), "{err}");
    }

    #[test]
    fn dotdot_and_empty_paths_are_rejected() {
        assert!(validate_read_path("").is_err());
        assert!(validate_read_path("/tmp/../etc/passwd").is_err());
    }
}
