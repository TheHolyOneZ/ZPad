// Standalone bench for the large-file indexer. Mirrors the exact logic in
// commands/large_file.rs so we can measure it without the Tauri layer.
//
// Run with:
//   cargo run --release --example bench_large -- /path/to/file
//   cargo run --example bench_large -- /path/to/file    (debug build, like `tauri dev`)

use std::env;
use std::io::{BufRead, BufReader, Read, Seek, SeekFrom};
use std::path::Path;
use std::time::Instant;

const STRIDE: u64 = 512;
const MAX_LINE_BYTES: u64 = 10_000;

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
                if line_count % STRIDE == 0 {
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

fn read_first_line_truncated(path: &Path) -> Result<(usize, u64, bool), String> {
    let mut file = std::fs::File::open(path).map_err(|e| format!("open: {e}"))?;
    file.seek(SeekFrom::Start(0))
        .map_err(|e| format!("seek: {e}"))?;
    let mut reader = BufReader::with_capacity(64 * 1024, file);
    let mut buf: Vec<u8> = Vec::with_capacity(MAX_LINE_BYTES as usize);
    let n = {
        let mut limited = (&mut reader).take(MAX_LINE_BYTES);
        limited
            .read_until(b'\n', &mut buf)
            .map_err(|e| format!("read: {e}"))?
    };
    let hit_newline = buf.last() == Some(&b'\n');
    let truncated = !hit_newline && (n as u64) == MAX_LINE_BYTES;
    Ok((buf.len(), n as u64, truncated))
}

fn main() {
    let args: Vec<String> = env::args().collect();
    if args.len() < 2 {
        eprintln!("usage: bench_large <path>");
        std::process::exit(1);
    }
    let path = Path::new(&args[1]);
    let meta = std::fs::metadata(path).expect("stat");
    let size = meta.len();

    println!("file: {} ({:.2} MB)", path.display(), size as f64 / 1_000_000.0);
    println!("build profile: {}", if cfg!(debug_assertions) { "DEBUG" } else { "RELEASE" });
    println!();

    let t = Instant::now();
    let idx = build_index(path).expect("build_index");
    let elapsed = t.elapsed();
    println!(
        "build_index: {} ms ({} lines, {} stride offsets) → {:.0} MB/s",
        elapsed.as_millis(),
        idx.total_lines,
        idx.offsets.len(),
        (size as f64 / 1_000_000.0) / elapsed.as_secs_f64()
    );

    let t = Instant::now();
    let (buf_len, total_read, truncated) = read_first_line_truncated(path).expect("read line");
    println!(
        "read line 0 (capped): {} ms, buf_len={} bytes, total_consumed={}, truncated={}",
        t.elapsed().as_millis(),
        buf_len,
        total_read,
        truncated
    );
}
