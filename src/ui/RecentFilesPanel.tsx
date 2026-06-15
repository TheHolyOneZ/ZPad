import { useEffect, useRef, useState } from "react";
import { listRecent, removeRecent, type RecentFile } from "../ipc/bridge";

interface RecentFilesPanelProps {
  onOpen: (path: string) => void;
  onClose: () => void;
}

function formatDate(ts: number): string {
  const d = new Date(ts * 1000);
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  if (diff < 60_000) return "just now";
  if (diff < 3_600_000) return `${Math.floor(diff / 60_000)}m ago`;
  if (diff < 86_400_000) return `${Math.floor(diff / 3_600_000)}h ago`;
  if (diff < 7 * 86_400_000) return `${Math.floor(diff / 86_400_000)}d ago`;
  return d.toLocaleDateString();
}

function basename(path: string): string {
  return path.replace(/\\/g, "/").split("/").pop() ?? path;
}

function dirname(path: string): string {
  const parts = path.replace(/\\/g, "/").split("/");
  parts.pop();
  return parts.join("/") || "/";
}

export function RecentFilesPanel({ onOpen, onClose }: RecentFilesPanelProps) {
  const [files, setFiles] = useState<RecentFile[]>([]);
  const [filter, setFilter] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    listRecent().then(setFiles).catch(() => {});
  }, []);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setSelected(0);
  }, [filter]);

  const filtered = filter.trim()
    ? files.filter((f) =>
        f.path.toLowerCase().includes(filter.toLowerCase())
      )
    : files;

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        onClose();
        return;
      }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, filtered.length - 1));
      }
      if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      }
      if (e.key === "Enter" && filtered[selected]) {
        onOpen(filtered[selected].path);
        onClose();
      }
      if (e.key === "Delete" && filtered[selected]) {
        const path = filtered[selected].path;
        removeRecent(path).catch(() => {});
        setFiles((f) => f.filter((r) => r.path !== path));
      }
      if (e.key === "Tab") {
        const root = dialogRef.current;
        if (!root) return;
        const focusables = root.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;
        if (e.shiftKey && active === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && active === last) { e.preventDefault(); first.focus(); }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [filtered, selected, onOpen, onClose]);


  useEffect(() => {
    const el = containerRef.current?.querySelector(`[data-idx="${selected}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-start justify-center"
      style={{ paddingTop: "12vh" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Recent files"
        className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] overflow-hidden"
        style={{ width: 520, maxHeight: "60vh", boxShadow: "var(--zp-shadow-2)", display: "flex", flexDirection: "column" }}
      >

        <div className="p-3 border-b border-[var(--zp-border-hair)]">
          <input
            ref={inputRef}
            type="text"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg outline-none"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid var(--zp-border-strong)",
              color: "var(--zp-text-1)",
              fontFamily: "var(--font-ui)",
            }}
            placeholder="Filter recent files…"
            onFocus={(e) => {
              e.currentTarget.style.outline = "2px solid var(--zp-accent)";
              e.currentTarget.style.borderColor = "transparent";
            }}
            onBlur={(e) => {
              e.currentTarget.style.outline = "";
              e.currentTarget.style.borderColor = "var(--zp-border-strong)";
            }}
          />
        </div>


        <div ref={containerRef} className="overflow-y-auto flex-1" style={{ scrollbarWidth: "thin" }}>
          {filtered.length === 0 ? (
            <div
              className="p-6 text-center text-sm"
              style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
            >
              {files.length === 0 ? "No recent files" : "No matches"}
            </div>
          ) : (
            filtered.map((f, i) => (
              <div
                key={f.path}
                data-idx={i}
                className="flex items-center gap-3 px-4 py-2.5 cursor-pointer transition-colors"
                style={{
                  background: i === selected ? "rgba(122,162,255,0.10)" : "transparent",
                  borderLeft: i === selected ? "2px solid var(--zp-accent)" : "2px solid transparent",
                }}
                onClick={() => { onOpen(f.path); onClose(); }}
                onMouseEnter={() => setSelected(i)}
              >
                <div className="flex-1 min-w-0">
                  <div
                    className="text-sm truncate"
                    style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
                  >
                    {basename(f.path)}
                  </div>
                  <div
                    className="text-xs truncate mt-0.5"
                    style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-mono)", fontSize: "0.7rem" }}
                  >
                    {dirname(f.path)}
                  </div>
                </div>
                <div
                  className="text-xs shrink-0"
                  style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
                >
                  {formatDate(f.last_opened_at)}
                </div>
              </div>
            ))
          )}
        </div>


        <div
          className="px-4 py-2 border-t border-[var(--zp-border-hair)] flex items-center gap-3 text-xs"
          style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
        >
          <span>↑↓ navigate</span>
          <span>↵ open</span>
          <span>Del remove</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
