use std::path::{Path, PathBuf};
use std::sync::Mutex;

#[derive(Default)]
pub struct LaunchQueue(Mutex<Vec<String>>);

impl LaunchQueue {
    pub fn push_all(&self, paths: Vec<String>) {
        if paths.is_empty() {
            return;
        }
        if let Ok(mut queue) = self.0.lock() {
            for p in paths {
                if !queue.contains(&p) {
                    queue.push(p);
                }
            }
        }
    }

    pub fn take(&self) -> Vec<String> {
        self.0
            .lock()
            .map(|mut queue| std::mem::take(&mut *queue))
            .unwrap_or_default()
    }
}

pub fn paths_from_args<I, S>(args: I, cwd: &Path) -> Vec<String>
where
    I: IntoIterator<Item = S>,
    S: AsRef<str>,
{
    let mut out: Vec<String> = Vec::new();
    for arg in args.into_iter().skip(1) {
        if let Some(p) = resolve_launch_arg(arg.as_ref(), cwd) {
            if !out.contains(&p) {
                out.push(p);
            }
        }
    }
    out
}

pub fn resolve_launch_arg(raw: &str, cwd: &Path) -> Option<String> {
    let raw = raw.trim();
    if raw.is_empty() || raw.contains('\0') || raw.starts_with('-') {
        return None;
    }
    let decoded = if raw.starts_with("file://") {
        file_url_to_path(raw)?
    } else {
        raw.to_string()
    };
    let candidate = PathBuf::from(&decoded);
    let full = if candidate.is_absolute() {
        candidate
    } else {
        cwd.join(candidate)
    };
    resolve_existing_file(&full)
}

pub fn resolve_existing_file(path: &Path) -> Option<String> {
    let meta = std::fs::metadata(path).ok()?;
    if !meta.is_file() {
        return None;
    }
    let canon = std::fs::canonicalize(path).ok()?;
    Some(strip_verbatim(&canon.to_string_lossy()))
}

pub fn strip_verbatim(path: &str) -> String {
    if let Some(rest) = path.strip_prefix(r"\\?\UNC\") {
        return format!(r"\\{rest}");
    }
    if let Some(rest) = path.strip_prefix(r"\\?\") {
        return rest.to_string();
    }
    path.to_string()
}

pub fn file_url_to_path(url: &str) -> Option<String> {
    let rest = url.strip_prefix("file://")?;
    let rest = match rest.find('/') {
        Some(0) => rest,
        Some(i) if rest[..i].eq_ignore_ascii_case("localhost") => &rest[i..],
        _ => return None,
    };
    let decoded = percent_decode(rest)?;
    let bytes = decoded.as_bytes();
    let is_windows_drive = bytes.len() >= 3
        && bytes[0] == b'/'
        && bytes[1].is_ascii_alphabetic()
        && (bytes[2] == b':' || bytes[2] == b'|');
    if is_windows_drive {
        let mut s = decoded[1..].to_string();
        s.replace_range(1..2, ":");
        return Some(s);
    }
    Some(decoded)
}

fn percent_decode(input: &str) -> Option<String> {
    let bytes = input.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            let hex = input.get(i + 1..i + 3)?;
            out.push(u8::from_str_radix(hex, 16).ok()?);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp_dir(name: &str) -> PathBuf {
        let dir = std::env::temp_dir().join(format!("zpad-launch-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&dir);
        std::fs::create_dir_all(&dir).unwrap();
        dir
    }

    #[test]
    fn skips_program_name_flags_and_missing_files() {
        let dir = temp_dir("skip");
        let file = dir.join("notes.txt");
        std::fs::write(&file, "hi").unwrap();
        let args = vec![
            "zpad".to_string(),
            "--flag".to_string(),
            dir.join("gone.txt").to_string_lossy().into_owned(),
            file.to_string_lossy().into_owned(),
        ];
        let got = paths_from_args(args, &dir);
        assert_eq!(got.len(), 1);
        assert!(got[0].ends_with("notes.txt"));
    }

    #[test]
    fn resolves_relative_paths_against_the_given_cwd() {
        let dir = temp_dir("relative");
        std::fs::write(dir.join("formulas.txt"), "=SUM(A1)").unwrap();
        let got = paths_from_args(["zpad", "formulas.txt"], &dir);
        assert_eq!(got.len(), 1);
        assert!(got[0].ends_with("formulas.txt"));
        let other = temp_dir("relative-other");
        assert!(paths_from_args(["zpad", "formulas.txt"], &other).is_empty());
    }

    #[test]
    fn opens_every_file_argument_once() {
        let dir = temp_dir("multi");
        std::fs::write(dir.join("a.txt"), "a").unwrap();
        std::fs::write(dir.join("b.md"), "b").unwrap();
        let got = paths_from_args(["zpad", "a.txt", "b.md", "a.txt"], &dir);
        assert_eq!(got.len(), 2);
        assert!(got[0].ends_with("a.txt"));
        assert!(got[1].ends_with("b.md"));
    }

    #[test]
    fn directories_are_not_opened() {
        let dir = temp_dir("dir");
        assert!(resolve_launch_arg(&dir.to_string_lossy(), &dir).is_none());
    }

    #[test]
    fn large_files_are_not_filtered_out() {
        let dir = temp_dir("large");
        let file = dir.join("big.log");
        let f = std::fs::File::create(&file).unwrap();
        f.set_len(60_000_000).unwrap();
        assert!(resolve_launch_arg(&file.to_string_lossy(), &dir).is_some());
    }

    #[test]
    fn file_urls_are_decoded() {
        assert_eq!(
            file_url_to_path("file:///home/me/my%20notes.txt").as_deref(),
            Some("/home/me/my notes.txt")
        );
        assert_eq!(
            file_url_to_path("file://localhost/tmp/x.md").as_deref(),
            Some("/tmp/x.md")
        );
        assert_eq!(
            file_url_to_path("file:///C:/Users/me/a.txt").as_deref(),
            Some("C:/Users/me/a.txt")
        );
        assert_eq!(file_url_to_path("file://server/share/a.txt"), None);
        assert_eq!(file_url_to_path("file:///bad%zz"), None);
    }

    #[test]
    fn file_url_arguments_open_the_file() {
        let dir = temp_dir("url");
        let file = dir.join("with space.txt");
        std::fs::write(&file, "x").unwrap();
        let url = format!("file://{}", file.to_string_lossy().replace(' ', "%20"));
        assert!(resolve_launch_arg(&url, Path::new("/")).is_some());
    }

    #[test]
    fn windows_verbatim_prefix_is_removed() {
        assert_eq!(strip_verbatim(r"\\?\D:\FORMULAS.txt"), r"D:\FORMULAS.txt");
        assert_eq!(
            strip_verbatim(r"\\?\UNC\server\share\a.txt"),
            r"\\server\share\a.txt"
        );
        assert_eq!(strip_verbatim("/home/me/a.txt"), "/home/me/a.txt");
    }

    #[test]
    fn queue_hands_out_each_path_once() {
        let q = LaunchQueue::default();
        q.push_all(vec!["/a".into(), "/b".into()]);
        q.push_all(vec!["/a".into()]);
        assert_eq!(q.take(), vec!["/a".to_string(), "/b".to_string()]);
        assert!(q.take().is_empty());
    }
}
