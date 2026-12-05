import { useEffect, useRef, useState } from "react";
import { listRecent, removeRecent, type RecentFile } from "../ipc/bridge";
import { Dialog } from "./primitives/Dialog";
import { useListNav } from "./primitives/useListNav";

interface RecentFilesPanelProps {
  onOpen: (path: string) => void;
  onClose: () => void;
}

const rel = typeof Intl !== "undefined" && "RelativeTimeFormat" in Intl ? new Intl.RelativeTimeFormat(undefined, { numeric: "auto" }) : null;

export function formatWhen(ts: number, now = Date.now()): string {
  const diff = Math.max(0, now - ts * 1000);
  if (diff < 60_000) return "just now";
  const units: Array<[number, Intl.RelativeTimeFormatUnit]> = [
    [3_600_000, "minute"],
    [86_400_000, "hour"],
    [7 * 86_400_000, "day"],
  ];
  const sizes: Record<string, number> = { minute: 60_000, hour: 3_600_000, day: 86_400_000 };
  for (const [limit, unit] of units) {
    if (diff < limit) {
      const n = Math.floor(diff / sizes[unit]);
      return rel ? rel.format(-n, unit) : `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    }
  }
  return new Date(ts * 1000).toLocaleDateString();
}

function basename(path: string): string {
  return path.replace(/\\/g, "/").split("/").pop() ?? path;
}

function dirname(path: string): string {
  const norm = path.replace(/\\/g, "/");
  const i = norm.lastIndexOf("/");
  return i <= 0 ? "/" : path.slice(0, i);
}

export function RecentFilesPanel({ onOpen, onClose }: RecentFilesPanelProps) {
  const [files, setFiles] = useState<RecentFile[] | null>(null);
  const [filter, setFilter] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listRecent().then(setFiles).catch(() => setFiles([]));
  }, []);

  const q = filter.trim().toLowerCase();
  const filtered = (files ?? []).filter((f) => !q || f.path.toLowerCase().includes(q));

  function pick(i: number) {
    const f = filtered[i];
    if (!f) return;
    onClose();
    onOpen(f.path);
  }

  const nav = useListNav(filtered.length, filter, pick);

  function forget(path: string) {
    removeRecent(path).catch(() => {});
    setFiles((list) => (list ?? []).filter((r) => r.path !== path));
  }

  return (
    <Dialog onClose={onClose} label="Recent files" placement="top" initialFocus={inputRef} width={560}>
      <div className="zp-searchbar">
        <input
          ref={inputRef}
          className="zp-field"
          type="text"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Delete" && filtered[nav.selected] && (filter === "" || e.shiftKey)) {
              e.preventDefault();
              forget(filtered[nav.selected].path);
              return;
            }
            nav.onKeyDown(e);
          }}
          placeholder="Filter by name or folder"
          aria-label="Filter recent files"
          aria-controls="recent-list"
        />
      </div>
      <div ref={nav.listRef} id="recent-list" role="listbox" aria-label="Recent files" className="zp-list" style={{ maxHeight: "50vh" }}>
        {files === null ? null : filtered.length === 0 ? (
          <div className="zp-empty">
            {files.length === 0 ? "Files you open show up here." : `No recent file matches "${filter.trim()}".`}
          </div>
        ) : (
          filtered.map((f, i) => (
            <div
              key={f.path}
              data-idx={i}
              role="option"
              aria-selected={i === nav.selected}
              className="zp-row"
              onClick={() => pick(i)}
              onMouseMove={() => nav.setSelected(i)}
              title={f.path}
            >
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="zp-row-title">{basename(f.path)}</div>
                <div className="zp-row-sub" style={{ fontFamily: "var(--font-mono)" }}>{dirname(f.path)}</div>
              </div>
              <span className="zp-row-meta">{formatWhen(f.last_opened_at)}</span>
            </div>
          ))
        )}
      </div>
      <div className="zp-dialog-foot">
        <span><kbd className="zp-kbd">↑</kbd><kbd className="zp-kbd">↓</kbd>move</span>
        <span><kbd className="zp-kbd">Enter</kbd>open</span>
        <span><kbd className="zp-kbd">Del</kbd>forget</span>
        <span style={{ marginLeft: "auto" }}><kbd className="zp-kbd">Esc</kbd>close</span>
      </div>
    </Dialog>
  );
}
