import { invoke } from "@tauri-apps/api/core";
import { save as dialogSave } from "@tauri-apps/plugin-dialog";

export interface FileContent {
  content: string;
  encoding: string;
  bom: boolean;
  eol: "LF" | "CRLF" | "CR";
}

export interface RecentFile {
  path: string;
  last_opened_at: number;
}

export interface ShadowInfo {
  buffer_uuid: string;
  origin_path: string | null;
  content: string;
  encoding: string;
  eol: string;
}

export interface PinRecord {
  id: number;
  uuid: string;
  content: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  always_on_top: boolean;
  origin_buffer_uuid: string | null;
  created_at: number;
  updated_at: number;
}

export const readFile = (path: string) =>
  invoke<FileContent>("read_file", { path });

export const takeLaunchPaths = () => invoke<string[]>("take_launch_paths");

export interface FileMeta {
  size: number;
  encoding: string;
  bom: boolean;
  eol: "LF" | "CRLF" | "CR";
  large: boolean;
}

export const readFileMeta = (path: string) =>
  invoke<FileMeta>("read_file_meta", { path });

export interface ChunkResult {
  text: string;
  bytes_read: number;
}

export const readFileChunk = (path: string, offset: number, maxBytes: number) =>
  invoke<ChunkResult>("read_file_chunk", { path, offset, maxBytes });

const pendingIndex = new Map<string, Promise<{ total_lines: number }>>();
export const indexFile = (path: string) => {
  const existing = pendingIndex.get(path);
  if (existing) return existing;
  const p = invoke<{ total_lines: number }>("index_file", { path });
  pendingIndex.set(path, p);
  p.finally(() => {
    setTimeout(() => {
      if (pendingIndex.get(path) === p) pendingIndex.delete(path);
    }, 5000);
  });
  return p;
};

export interface LineSlice {
  text: string;
  truncated: boolean;
  full_length: number;
  line_start: number;
  loaded_bytes: number;
}

const pendingGetLines = new Map<string, Promise<LineSlice[]>>();
export const getLines = (path: string, startLine: number, count: number) => {
  const key = `${path}\x00${startLine}\x00${count}`;
  const existing = pendingGetLines.get(key);
  if (existing) return existing;
  const p = invoke<LineSlice[]>("get_lines", { path, startLine, count });
  pendingGetLines.set(key, p);
  p.finally(() => {
    setTimeout(() => {
      if (pendingGetLines.get(key) === p) pendingGetLines.delete(key);
    }, 2000);
  });
  return p;
};

export interface LineChunk {
  text: string;
  bytes_read: number;
  has_more: boolean;
}

export const readLineChunk = (path: string, byteOffset: number, maxBytes: number) =>
  invoke<LineChunk>("read_line_chunk", { path, byteOffset, maxBytes });

export const writeFile = (args: {
  path: string;
  content: string;
  encoding: string;
  bom: boolean;
  eol: string;
}) => invoke<void>("write_file", args);

export const fileExists = (path: string) =>
  invoke<boolean>("file_exists", { path });

export const fileExistsBatch = (paths: string[]) =>
  invoke<boolean[]>("file_exists_batch", { paths });

export interface FilePreview {
  lines: string[];
  total_lines: number;
  total_bytes: number;
  mtime_secs: number;
  encoding: string;
  truncated: boolean;
}

export const filePreview = (path: string, maxLines = 12, maxBytes = 8192) =>
  invoke<FilePreview>("file_preview", { path, maxLines, maxBytes });

export interface DirEntry {
  name: string;
  is_dir: boolean;
  size: number | null;
}

export const listDir = (prefix: string) =>
  invoke<DirEntry[]>("list_dir", { prefix });

export const homeDir = () => invoke<string>("home_dir");

export async function showSaveDialog(defaultPath?: string): Promise<string | null> {
  const path = await dialogSave({
    defaultPath,
    filters: [
      { name: "Text files", extensions: ["txt", "md", "log", "conf", "ini", "csv", "json", "yaml", "yml", "toml", "sh", "env"] },
      { name: "All files", extensions: ["*"] },
    ],
  });
  return path ?? null;
}

export const addRecent = (path: string) =>
  invoke<void>("add_recent", { path });

export const listRecent = () => invoke<RecentFile[]>("list_recent");

export const removeRecent = (path: string) =>
  invoke<void>("remove_recent", { path });

export const watchPath = (path: string) =>
  invoke<void>("watch_path", { path });

export const unwatchPath = (path: string) =>
  invoke<void>("unwatch_path", { path });

export const suppressPath = (path: string, ms: number) =>
  invoke<void>("suppress_path", { path, ms });

export const writeShadow = (args: {
  bufferUuid: string;
  content: string;
  originPath: string | null;
  encoding: string;
  eol: string;
}) =>
  invoke<void>("write_shadow", {
    bufferUuid: args.bufferUuid,
    content: args.content,
    originPath: args.originPath,
    encoding: args.encoding,
    eol: args.eol,
  });

export const updateShadowState = (args: {
  bufferUuid: string;
  content: string;
  originPath: string | null;
  encoding: string;
  eol: string;
}) =>
  invoke<void>("update_shadow_state", {
    bufferUuid: args.bufferUuid,
    content: args.content,
    originPath: args.originPath,
    encoding: args.encoding,
    eol: args.eol,
  });

export const scanShadows = () => invoke<ShadowInfo[]>("scan_shadows");

export const deleteShadow = (bufferUuid: string) =>
  invoke<void>("delete_shadow", { bufferUuid });

export const getSetting = (key: string) =>
  invoke<string | null>("get_setting", { key });

export const setSetting = (key: string, value: string) =>
  invoke<void>("set_setting", { key, value });

export const pinCreate = (args: { content: string; originBufferUuid?: string }) =>
  invoke<PinRecord>("pin_create", {
    content: args.content,
    originBufferUuid: args.originBufferUuid ?? null,
  });

export const pinUpdateContent = (uuid: string, content: string) =>
  invoke<void>("pin_update_content", { uuid, content });

export const pinUpdateGeometry = (args: { uuid: string; x: number; y: number; w: number; h: number }) =>
  invoke<void>("pin_update_geometry", args);

export const pinSetOpacity = (uuid: string, opacity: number) =>
  invoke<void>("pin_set_opacity", { uuid, opacity });

export const pinSetAlwaysOnTop = (uuid: string, alwaysOnTop: boolean) =>
  invoke<void>("pin_set_always_on_top", { uuid, alwaysOnTop });

export const pinClose = (uuid: string, restoreAsTab: boolean) =>
  invoke<void>("pin_close", { uuid, restoreAsTab });

export const pinList = () => invoke<PinRecord[]>("pin_list");

export const pinGet = (uuid: string) => invoke<PinRecord>("pin_get", { uuid });

export const pinFocus = (uuid: string) =>
  invoke<void>("pin_focus", { uuid });
