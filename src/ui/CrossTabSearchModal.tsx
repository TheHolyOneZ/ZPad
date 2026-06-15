import { useEffect, useMemo, useRef, useState } from "react";
import { useBufferStore } from "../store/bufferStore";

interface CrossTabSearchModalProps {
  onJump: (bufferId: string, line: number) => void;
  onClose: () => void;
}

interface Match {
  bufferId: string;
  bufferTitle: string;
  line: number;
  preview: string;
}

const MAX_MATCHES = 500;
const MAX_PER_BUFFER = 200;

export function CrossTabSearchModal({ onJump, onClose }: CrossTabSearchModalProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    setSelected(0);
  }, [query]);

  const matches: Match[] = useMemo(() => {
    const q = query.trim();
    if (!q) return [];
    const lower = q.toLowerCase();
    const out: Match[] = [];
    for (const buf of buffers) {
      if (out.length >= MAX_MATCHES) break;
      const lines = buf.content.split(/\r\n|\r|\n/);
      let perBuffer = 0;
      for (let i = 0; i < lines.length; i++) {
        if (lines[i].toLowerCase().includes(lower)) {
          out.push({
            bufferId: buf.id,
            bufferTitle: buf.title,
            line: i + 1,
            preview: lines[i].trim().slice(0, 200),
          });
          perBuffer++;
          if (perBuffer >= MAX_PER_BUFFER) break;
          if (out.length >= MAX_MATCHES) break;
        }
      }
    }
    return out;
  }, [query, buffers]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key === "ArrowDown") {
        e.preventDefault();
        setSelected((s) => Math.min(s + 1, matches.length - 1));
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        setSelected((s) => Math.max(s - 1, 0));
      } else if (e.key === "Enter") {
        const m = matches[selected];
        if (m) { onJump(m.bufferId, m.line); onClose(); }
      } else if (e.key === "Tab") {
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
  }, [matches, selected, onJump, onClose]);

  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-idx="${selected}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center"
      style={{ paddingTop: "12vh", background: "rgba(0,0,0,0.35)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Search across all tabs"
        className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] overflow-hidden"
        style={{ width: 640, maxHeight: "70vh", boxShadow: "var(--zp-shadow-2)", display: "flex", flexDirection: "column" }}
      >
        <div className="p-3 border-b border-[var(--zp-border-hair)]">
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-lg outline-none"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid var(--zp-border-strong)",
              color: "var(--zp-text-1)",
              fontFamily: "var(--font-ui)",
            }}
            placeholder="Search all open tabs…"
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

        <div ref={listRef} className="overflow-y-auto flex-1" style={{ scrollbarWidth: "thin" }}>
          {query.trim() === "" ? (
            <div className="p-6 text-center text-sm" style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}>
              Type to search across {buffers.length} open tab{buffers.length === 1 ? "" : "s"}.
            </div>
          ) : matches.length === 0 ? (
            <div className="p-6 text-center text-sm" style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}>
              No matches.
            </div>
          ) : (
            matches.map((m, i) => (
              <div
                key={`${m.bufferId}-${m.line}-${i}`}
                data-idx={i}
                className="flex items-baseline gap-3 px-4 py-2 cursor-pointer transition-colors"
                style={{
                  background: i === selected ? "rgba(122,162,255,0.10)" : "transparent",
                  borderLeft: i === selected ? "2px solid var(--zp-accent)" : "2px solid transparent",
                }}
                onClick={() => { onJump(m.bufferId, m.line); onClose(); }}
                onMouseEnter={() => setSelected(i)}
              >
                <span
                  className="text-xs shrink-0 truncate"
                  style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)", maxWidth: 160 }}
                  title={m.bufferTitle}
                >
                  {m.bufferTitle}
                </span>
                <span
                  className="text-xs shrink-0 tabular-nums"
                  style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-mono)" }}
                >
                  :{m.line}
                </span>
                <span
                  className="text-xs flex-1 truncate"
                  style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-mono)" }}
                >
                  {m.preview || " "}
                </span>
              </div>
            ))
          )}
        </div>

        <div
          className="px-4 py-2 border-t border-[var(--zp-border-hair)] flex items-center gap-3 text-xs"
          style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
        >
          <span>{matches.length} match{matches.length === 1 ? "" : "es"}</span>
          <span className="ml-auto">↑↓ navigate</span>
          <span>↵ open</span>
          <span>Esc close</span>
        </div>
      </div>
    </div>
  );
}
