use serde::Serialize;
use std::collections::HashMap;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom};
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::{Instant, SystemTime};
use tauri::{State, WebviewWindow};

use crate::commands::path_guard::validate_read_path;
use crate::commands::window_guard::require_main;

const STRIDE: u64 = 512;

const MAX_LINE_BYTES: u64 = 10_000;

const LOAD_MORE_CAP: u64 = 100_000;

#[derive(Serialize)]
pub struct FileIndex {
    pub total_lines: u64,
}

pub struct LineIndex {
    pub total_lines: u64,

    pub offsets: Vec<u64>,
    pub mtime: Option<SystemTime>,
}

pub type LineCache = Arc<Mutex<HashMap<String, LineIndex>>>;

#[derive(Serialize)]
pub struct LineSlice {
    pub text: String,
    pub truncated: bool,
    pub full_length: u64,
    pub line_start: u64,
    pub loaded_bytes: u64,
}

#[derive(Serialize)]
pub struct LineChunk {
    pub text: String,
    pub bytes_read: u64,
    pub has_more: bool,
}

#[tauri::command]
pub async fn index_file(
    window: WebviewWindow,
    path: String,
    cache: State<'_, LineCache>,
) -> Result<FileIndex, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;
    let key = canon.to_string_lossy().into_owned();

    let current_mtime = std::fs::metadata(&canon)
        .ok()
        .and_then(|m| m.modified().ok());

    {
        let guard = cache.lock().map_err(|_| "lock poisoned")?;
        if let Some(idx) = guard.get(&key) {
            if idx.mtime == current_mtime {
                eprintln!(
                    "[zpad/large_file] index_file CACHE HIT path={} lines={}",
                    key, idx.total_lines
                );
                return Ok(FileIndex {
                    total_lines: idx.total_lines,
                });
            }
        }
    }

    eprintln!("[zpad/large_file] index_file START path={}", key);
    let t0 = Instant::now();
    let index = tokio::task::spawn_blocking(move || build_index(&canon))
        .await
        .map_err(|e| format!("spawn_blocking: {e}"))??;
    eprintln!(
        "[zpad/large_file] index_file DONE lines={} stride_offsets={} elapsed_ms={}",
        index.total_lines,
        index.offsets.len(),
        t0.elapsed().as_millis()
    );

    let total_lines = index.total_lines;

    {
        let mut guard = cache.lock().map_err(|_| "lock poisoned")?;
        guard.insert(
            key,
            LineIndex {
                total_lines: index.total_lines,
                offsets: index.offsets,
                mtime: current_mtime,
            },
        );
    }

    Ok(FileIndex { total_lines })
}

#[tauri::command]
pub async fn get_lines(
    window: WebviewWindow,
    path: String,
    start_line: u64,
    count: u64,
    cache: State<'_, LineCache>,
) -> Result<Vec<LineSlice>, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;
    let key = canon.to_string_lossy().into_owned();

    let (byte_offset, lines_to_skip, total_lines) = {
        let guard = cache.lock().map_err(|_| "lock poisoned")?;
        let idx = guard
            .get(&key)
            .ok_or("file not indexed — call index_file first")?;
        let sample_idx = (start_line / STRIDE) as usize;
        let byte_offset = idx.offsets.get(sample_idx).copied().unwrap_or(0);
        let lines_to_skip = start_line % STRIDE;
        (byte_offset, lines_to_skip, idx.total_lines)
    };

    let max_count = total_lines.saturating_sub(start_line).min(count);
    let file_size = std::fs::metadata(&canon).map(|m| m.len()).unwrap_or(0);

    let t0 = Instant::now();
    let result = tokio::task::spawn_blocking(move || {
        read_lines_at(
            &canon,
            byte_offset,
            lines_to_skip,
            max_count,
            start_line,
            total_lines,
            file_size,
        )
    })
    .await
    .map_err(|e| format!("spawn_blocking: {e}"))?;
    if let Ok(ref lines) = result {
        let bytes: usize = lines.iter().map(|l| l.text.len()).sum();
        let truncated = lines.iter().filter(|l| l.truncated).count();
        eprintln!(
            "[zpad/large_file] get_lines start={} count={} max_count={} returned={} bytes={} truncated_lines={} elapsed_ms={}",
            start_line, count, max_count, lines.len(), bytes, truncated, t0.elapsed().as_millis()
        );
    }
    result
}

#[tauri::command]
pub async fn read_line_chunk(
    window: WebviewWindow,
    path: String,
    byte_offset: u64,
    max_bytes: u64,
) -> Result<LineChunk, String> {
    require_main(&window)?;
    let canon = validate_read_path(&path)?;
    let bytes = max_bytes.min(LOAD_MORE_CAP);

    tokio::task::spawn_blocking(move || -> Result<LineChunk, String> {
        let mut file = std::fs::File::open(&canon).map_err(|e| format!("open: {e}"))?;
        file.seek(SeekFrom::Start(byte_offset))
            .map_err(|e| format!("seek: {e}"))?;
        let mut reader = BufReader::with_capacity(64 * 1024, file);
        let mut buf: Vec<u8> = Vec::with_capacity(bytes as usize);

        let n = {
            let mut limited = (&mut reader).take(bytes);
            limited
                .read_until(b'\n', &mut buf)
                .map_err(|e| format!("read: {e}"))?
        };

        let hit_newline = buf.last() == Some(&b'\n');
        let has_more = !hit_newline && (n as u64) == bytes;

        while buf.last() == Some(&b'\n') || buf.last() == Some(&b'\r') {
            buf.pop();
        }

        Ok(LineChunk {
            text: String::from_utf8_lossy(&buf).into_owned(),
            bytes_read: n as u64,
            has_more,
        })
    })
    .await
    .map_err(|e| format!("spawn_blocking: {e}"))?
}

struct RawLineIndex {
    total_lines: u64,
    offsets: Vec<u64>,
}

fn build_index(path: &Path) -> Result<RawLineIndex, String> {
    let file = std::fs::File::open(path).map_err(|e| format!("open: {e}"))?;
    let mut reader = BufReader::with_capacity(256 * 1024, file);

    let mut offsets: Vec<u64> = vec![0];
    let mut byte_pos: u64 = 0;
    let mut line_count: u64 = 0;
    let mut byte_after_last_newline: u64 = 0;

    loop {
        let consumed = {
            let chunk = reader.fill_buf().map_err(|e| format!("read: {e}"))?;
            if chunk.is_empty() {
                break;
            }
            let chunk_base = byte_pos;
            let mut search_from = 0;
            while let Some(pos) = chunk[search_from..].iter().position(|&b| b == b'\n') {
                let nl_offset = search_from + pos;
                let next_line_start = chunk_base + nl_offset as u64 + 1;
                line_count += 1;
                byte_after_last_newline = next_line_start;
                if line_count.is_multiple_of(STRIDE) {
                    offsets.push(next_line_start);
                }
                search_from = nl_offset + 1;
            }
            chunk.len()
        };
        byte_pos += consumed as u64;
        reader.consume(consumed);
    }

    if byte_pos > byte_after_last_newline {
        line_count += 1;
    }

    Ok(RawLineIndex {
        total_lines: line_count,
        offsets,
    })
}

fn skip_one_line(reader: &mut BufReader<std::fs::File>) -> Result<u64, String> {
    let mut total = 0u64;
    loop {
        let (consumed, done) = {
            let chunk = reader.fill_buf().map_err(|e| format!("read: {e}"))?;
            if chunk.is_empty() {
                return Ok(total);
            }
            match chunk.iter().position(|&b| b == b'\n') {
                Some(pos) => (pos + 1, true),
                None => (chunk.len(), false),
            }
        };
        reader.consume(consumed);
        total += consumed as u64;
        if done {
            return Ok(total);
        }
    }
}

fn read_lines_at(
    path: &Path,
    byte_offset: u64,
    skip: u64,
    count: u64,
    start_line_in_file: u64,
    total_lines: u64,
    file_size: u64,
) -> Result<Vec<LineSlice>, String> {
    let mut file = std::fs::File::open(path).map_err(|e| format!("open: {e}"))?;
    file.seek(SeekFrom::Start(byte_offset))
        .map_err(|e| format!("seek: {e}"))?;

    let mut reader = BufReader::with_capacity(64 * 1024, file);
    let mut current_offset = byte_offset;
    let mut buf: Vec<u8> = Vec::with_capacity(MAX_LINE_BYTES as usize);

    for _ in 0..skip {
        let n = skip_one_line(&mut reader)?;
        if n == 0 {
            return Ok(vec![]);
        }
        current_offset += n;
    }

    let mut lines: Vec<LineSlice> = Vec::with_capacity(count as usize);
    for i in 0..count {
        let line_start = current_offset;
        buf.clear();

        let n = {
            let mut limited = (&mut reader).take(MAX_LINE_BYTES);
            limited
                .read_until(b'\n', &mut buf)
                .map_err(|e| format!("read: {e}"))?
        };

        if n == 0 {
            break;
        }

        let hit_newline = buf.last() == Some(&b'\n');
        let truncated = !hit_newline && (n as u64) == MAX_LINE_BYTES;

        let global_line_idx = start_line_in_file + i;
        let is_last_line_in_file = global_line_idx + 1 >= total_lines;
        let is_last_requested = i + 1 >= count;

        let mut full_length = n as u64;
        let mut stop_after = false;
        if truncated {
            if is_last_line_in_file || is_last_requested {
                full_length = file_size.saturating_sub(line_start);
                stop_after = true;
            } else {
                let extra = skip_one_line(&mut reader)?;
                full_length += extra;
            }
        }

        let loaded_bytes = buf.len() as u64;

        while buf.last() == Some(&b'\n') || buf.last() == Some(&b'\r') {
            buf.pop();
        }

        let text = String::from_utf8_lossy(&buf).into_owned();
        lines.push(LineSlice {
            text,
            truncated,
            full_length,
            line_start,
            loaded_bytes,
        });

        current_offset += full_length;

        if stop_after {
            break;
        }

        if !hit_newline && !truncated {
            break;
        }
    }

    Ok(lines)
}
