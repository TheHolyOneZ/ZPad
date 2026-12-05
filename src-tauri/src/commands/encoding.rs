use encoding_rs::{
    Encoding, BIG5, EUC_JP, EUC_KR, GB18030, GBK, ISO_2022_JP, ISO_8859_10, ISO_8859_13,
    ISO_8859_14, ISO_8859_15, ISO_8859_16, ISO_8859_2, ISO_8859_3, ISO_8859_4, ISO_8859_5,
    ISO_8859_6, ISO_8859_7, ISO_8859_8, KOI8_R, KOI8_U, MACINTOSH, SHIFT_JIS, UTF_16BE, UTF_16LE,
    UTF_8, WINDOWS_1250, WINDOWS_1251, WINDOWS_1252, WINDOWS_1253, WINDOWS_1254, WINDOWS_1255,
    WINDOWS_1256, WINDOWS_1257, WINDOWS_1258, X_MAC_CYRILLIC,
};
use serde::Serialize;
use tauri::WebviewWindow;

use crate::commands::path_guard::validate_read_path;
use crate::commands::window_guard::require_main;

fn encoding_for_label(label: &str) -> &'static Encoding {
    match label {
        "UTF-8" => UTF_8,
        "UTF-16 LE" => UTF_16LE,
        "UTF-16 BE" => UTF_16BE,
        "Windows-1250" => WINDOWS_1250,
        "Windows-1251" => WINDOWS_1251,
        "Windows-1252" => WINDOWS_1252,
        "Windows-1253" => WINDOWS_1253,
        "Windows-1254" => WINDOWS_1254,
        "Windows-1255" => WINDOWS_1255,
        "Windows-1256" => WINDOWS_1256,
        "Windows-1257" => WINDOWS_1257,
        "Windows-1258" => WINDOWS_1258,
        "ISO-8859-1" => encoding_rs::WINDOWS_1252,
        "ISO-8859-2" => ISO_8859_2,
        "ISO-8859-3" => ISO_8859_3,
        "ISO-8859-4" => ISO_8859_4,
        "ISO-8859-5" => ISO_8859_5,
        "ISO-8859-6" => ISO_8859_6,
        "ISO-8859-7" => ISO_8859_7,
        "ISO-8859-8" => ISO_8859_8,
        "ISO-8859-10" => ISO_8859_10,
        "ISO-8859-13" => ISO_8859_13,
        "ISO-8859-14" => ISO_8859_14,
        "ISO-8859-15" => ISO_8859_15,
        "ISO-8859-16" => ISO_8859_16,
        "KOI8-R" => KOI8_R,
        "KOI8-U" => KOI8_U,
        "Shift_JIS" => SHIFT_JIS,
        "EUC-JP" => EUC_JP,
        "ISO-2022-JP" => ISO_2022_JP,
        "EUC-KR" => EUC_KR,
        "GBK" => GBK,
        "GB18030" => GB18030,
        "Big5" => BIG5,
        "Macintosh" => MACINTOSH,
        "Mac Cyrillic" => X_MAC_CYRILLIC,
        _ => UTF_8,
    }
}

#[derive(Serialize, Debug)]
pub struct FileContent {
    pub content: String,
    pub encoding: String,
    pub bom: bool,
    pub eol: String,
}

fn detect_and_decode(bytes: &[u8]) -> (String, &'static str, bool) {
    if bytes.starts_with(&[0xFF, 0xFE]) {
        let (decoded, _, _) = UTF_16LE.decode(&bytes[2..]);
        return (decoded.into_owned(), "UTF-16 LE", true);
    }
    if bytes.starts_with(&[0xFE, 0xFF]) {
        let (decoded, _, _) = UTF_16BE.decode(&bytes[2..]);
        return (decoded.into_owned(), "UTF-16 BE", true);
    }
    if bytes.starts_with(&[0xEF, 0xBB, 0xBF]) {
        let (decoded, _, _) = UTF_8.decode(&bytes[3..]);
        return (decoded.into_owned(), "UTF-8", true);
    }
    if std::str::from_utf8(bytes).is_ok() {
        return (
            String::from_utf8(bytes.to_vec()).unwrap_or_default(),
            "UTF-8",
            false,
        );
    }
    let (decoded, _, _) = WINDOWS_1252.decode(bytes);
    (decoded.into_owned(), "Windows-1252", false)
}

fn detect_eol(content: &str) -> &'static str {
    let check_len = content.len().min(65536);
    let safe_len = content
        .char_indices()
        .take_while(|(i, _)| *i < check_len)
        .last()
        .map(|(i, _)| i + 1)
        .unwrap_or(0);
    let chunk = &content[..safe_len];
    let crlf = chunk.matches("\r\n").count();
    let lf_only = chunk
        .chars()
        .filter(|&c| c == '\n')
        .count()
        .saturating_sub(crlf);
    let cr_only = chunk
        .chars()
        .filter(|&c| c == '\r')
        .count()
        .saturating_sub(crlf);
    if crlf >= lf_only && crlf >= cr_only {
        "CRLF"
    } else if lf_only >= cr_only {
        "LF"
    } else {
        "CR"
    }
}

fn normalize_to_lf(content: &str) -> String {
    content.replace("\r\n", "\n").replace('\r', "\n")
}

pub fn encode_content(
    content: &str,
    encoding: &str,
    bom: bool,
    eol: &str,
) -> Result<Vec<u8>, String> {
    let with_eol: String = match eol {
        "CRLF" => {
            let lf = content.replace("\r\n", "\n").replace('\r', "\n");
            lf.replace('\n', "\r\n")
        }
        "CR" => {
            let lf = content.replace("\r\n", "\n").replace('\r', "\n");
            lf.replace('\n', "\r")
        }
        _ => content.to_string(),
    };

    let enc = encoding_for_label(encoding);
    let (encoded, _, _) = enc.encode(&with_eol);
    let mut result = Vec::new();

    if bom {
        match encoding {
            "UTF-16 LE" => result.extend_from_slice(&[0xFF, 0xFE]),
            "UTF-16 BE" => result.extend_from_slice(&[0xFE, 0xFF]),
            "UTF-8" => result.extend_from_slice(&[0xEF, 0xBB, 0xBF]),
            _ => {}
        }
    }

    result.extend_from_slice(&encoded);
    Ok(result)
}

#[derive(Serialize, Debug)]
pub struct FilePreview {
    pub lines: Vec<String>,
    pub total_lines: u32,
    pub total_bytes: u64,
    pub mtime_secs: i64,
    pub encoding: String,
    pub truncated: bool,
}

#[tauri::command]
pub async fn file_preview(
    window: WebviewWindow,
    path: String,
    max_lines: u32,
    max_bytes: u32,
) -> Result<FilePreview, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;

    let meta = tokio::fs::metadata(&canon)
        .await
        .map_err(|e| format!("Failed to stat '{}': {}", path, e))?;
    if !meta.is_file() {
        return Err("Not a regular file".to_string());
    }
    let total_bytes = meta.len();
    let mtime_secs = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
        .map(|d| d.as_secs() as i64)
        .unwrap_or(0);

    let read_cap = (max_bytes as u64).min(total_bytes) as usize;
    let mut bytes = vec![0u8; read_cap];
    use tokio::io::AsyncReadExt;
    let mut file = tokio::fs::File::open(&canon)
        .await
        .map_err(|e| format!("Open failed: {e}"))?;
    let n = file
        .read(&mut bytes)
        .await
        .map_err(|e| format!("Read failed: {e}"))?;
    bytes.truncate(n);

    let (content_raw, encoding, _bom) = detect_and_decode(&bytes);
    let normalized = content_raw.replace("\r\n", "\n").replace('\r', "\n");

    let mut lines: Vec<String> = normalized
        .split('\n')
        .take(max_lines as usize)
        .map(|l| {
            if l.len() > 200 {
                let mut end = 200;
                while !l.is_char_boundary(end) && end > 0 {
                    end -= 1;
                }
                format!("{}…", &l[..end])
            } else {
                l.to_string()
            }
        })
        .collect();

    if lines.last().map(|s| s.is_empty()).unwrap_or(false) && (n as u64) >= total_bytes {
        lines.pop();
    }

    let truncated = (n as u64) < total_bytes;
    let total_lines = if truncated {
        let sample_lines = normalized.matches('\n').count() as u32 + 1;
        let factor = (total_bytes as f64 / n.max(1) as f64).max(1.0);
        (sample_lines as f64 * factor) as u32
    } else {
        normalized.split('\n').count() as u32
    };

    Ok(FilePreview {
        lines,
        total_lines,
        total_bytes,
        mtime_secs,
        encoding: encoding.to_string(),
        truncated,
    })
}

const REGULAR_READ_LIMIT: u64 = 10_000_000;

const HARD_LIMIT: u64 = 512_000_000;

#[derive(Serialize)]
pub struct FileMeta {
    pub size: u64,
    pub encoding: String,
    pub bom: bool,
    pub eol: String,

    pub large: bool,
}

#[tauri::command]
pub async fn read_file_meta(window: WebviewWindow, path: String) -> Result<FileMeta, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;
    let meta = tokio::fs::metadata(&canon)
        .await
        .map_err(|e| format!("stat failed: {e}"))?;
    if !meta.is_file() {
        return Err("Not a regular file".to_string());
    }
    let size = meta.len();
    if size > HARD_LIMIT {
        return Err(format!(
            "File is {:.0} MB — ZPad supports up to 512 MB. Use a terminal pager for larger files.",
            size as f64 / 1_000_000.0
        ));
    }

    use tokio::io::AsyncReadExt;
    let mut f = tokio::fs::File::open(&canon)
        .await
        .map_err(|e| format!("open failed: {e}"))?;
    let probe_size = size.min(65536) as usize;
    let mut probe = vec![0u8; probe_size];
    f.read_exact(&mut probe)
        .await
        .map_err(|e| format!("probe read failed: {e}"))?;

    let (probe_text, encoding, bom) = detect_and_decode(&probe);
    let eol = detect_eol(&probe_text);

    Ok(FileMeta {
        size,
        encoding: encoding.to_string(),
        bom,
        eol: eol.to_string(),
        large: size > REGULAR_READ_LIMIT,
    })
}

#[derive(Serialize)]
pub struct ChunkResult {
    pub text: String,
    pub bytes_read: u64,
}

#[tauri::command]
pub async fn read_file_chunk(
    window: WebviewWindow,
    path: String,
    offset: u64,
    max_bytes: u64,
) -> Result<ChunkResult, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;

    use tokio::io::{AsyncReadExt, AsyncSeekExt};
    let mut f = tokio::fs::File::open(&canon)
        .await
        .map_err(|e| format!("open failed: {e}"))?;
    f.seek(std::io::SeekFrom::Start(offset))
        .await
        .map_err(|e| format!("seek failed: {e}"))?;

    let cap = max_bytes.min(20_000_000) as usize;
    let mut buf = vec![0u8; cap];
    let n = f
        .read(&mut buf)
        .await
        .map_err(|e| format!("read failed: {e}"))?;
    buf.truncate(n);

    let (text, bytes_consumed) = match std::str::from_utf8(&buf) {
        Ok(s) => (s.to_string(), n as u64),
        Err(e) => {
            let valid_up_to = e.valid_up_to();
            (
                String::from_utf8_lossy(&buf[..valid_up_to]).into_owned(),
                valid_up_to as u64,
            )
        }
    };

    let normalized = if text.contains("\r\n") || text.contains('\r') {
        text.replace("\r\n", "\n").replace('\r', "\n")
    } else {
        text
    };

    Ok(ChunkResult {
        text: normalized,
        bytes_read: bytes_consumed,
    })
}

#[tauri::command]
pub async fn read_file(window: WebviewWindow, path: String) -> Result<FileContent, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;

    let meta = tokio::fs::metadata(&canon)
        .await
        .map_err(|e| format!("Failed to stat '{}': {}", path, e))?;
    if !meta.is_file() {
        return Err("Refusing to read: not a regular file".to_string());
    }
    let size = meta.len();
    if size > HARD_LIMIT {
        return Err(format!(
            "File is {:.0} MB — ZPad supports up to 512 MB. Use a terminal pager for larger files.",
            size as f64 / 1_000_000.0
        ));
    }
    if size > REGULAR_READ_LIMIT {
        tracing::warn!(
            "read_file called for large file ({} bytes): {} — caller should use chunked path",
            size,
            path
        );
    }

    let bytes = tokio::fs::read(&canon)
        .await
        .map_err(|e| format!("Failed to read '{}': {}", path, e))?;

    let (content_raw, encoding, bom) = detect_and_decode(&bytes);
    let eol = detect_eol(&content_raw);
    let content = normalize_to_lf(&content_raw);

    Ok(FileContent {
        content,
        encoding: encoding.to_string(),
        bom,
        eol: eol.to_string(),
    })
}
