import { useDeferredValue, useMemo, useRef, useState } from "react";
import { useBufferStore } from "../store/bufferStore";
import { Dialog } from "./primitives/Dialog";
import { useListNav } from "./primitives/useListNav";

interface CrossTabSearchModalProps {
  onJump: (bufferId: string, line: number) => void;
  onClose: () => void;
}

interface Match {
  bufferId: string;
  bufferTitle: string;
  line: number;
  preview: string;
  at: number;
}

const MAX_MATCHES = 500;
const MAX_PER_BUFFER = 200;

export function findMatches(buffers: Array<{ id: string; title: string; content: string }>, query: string): Match[] {
  const q = query.trim();
  if (!q) return [];
  const lower = q.toLowerCase();
  const out: Match[] = [];
  for (const buf of buffers) {
    if (out.length >= MAX_MATCHES) break;
    const lines = buf.content.split(/\r\n|\r|\n/);
    let perBuffer = 0;
    for (let i = 0; i < lines.length; i++) {
      const at = lines[i].toLowerCase().indexOf(lower);
      if (at === -1) continue;
      const lead = lines[i].length - lines[i].trimStart().length;
      out.push({ bufferId: buf.id, bufferTitle: buf.title, line: i + 1, preview: lines[i].trim().slice(0, 200), at: at - lead });
      perBuffer++;
      if (perBuffer >= MAX_PER_BUFFER || out.length >= MAX_MATCHES) break;
    }
  }
  return out;
}

function Highlight({ text, at, len }: { text: string; at: number; len: number }) {
  if (at < 0 || at >= text.length) return <>{text || " "}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark style={{ background: "var(--zp-accent-dim)", color: "inherit", borderRadius: 2 }}>{text.slice(at, at + len)}</mark>
      {text.slice(at + len)}
    </>
  );
}

export function CrossTabSearchModal({ onJump, onClose }: CrossTabSearchModalProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const [query, setQuery] = useState("");
  const deferred = useDeferredValue(query);
  const inputRef = useRef<HTMLInputElement>(null);
  const matches = useMemo(() => findMatches(buffers, deferred), [buffers, deferred]);

  function pick(i: number) {
    const m = matches[i];
    if (!m) return;
    onClose();
    onJump(m.bufferId, m.line);
  }

  const nav = useListNav(matches.length, deferred, pick);
  const tabs = buffers.length;

  return (
    <Dialog onClose={onClose} label="Search all open tabs" placement="top" initialFocus={inputRef} width={680}>
      <div className="zp-searchbar">
        <input
          ref={inputRef}
          className="zp-field"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={nav.onKeyDown}
          placeholder={`Search ${tabs} open ${tabs === 1 ? "tab" : "tabs"}`}
          aria-label="Search all open tabs"
          aria-controls="xtab-list"
        />
      </div>
      <div ref={nav.listRef} id="xtab-list" role="listbox" aria-label="Matches" className="zp-list" style={{ maxHeight: "55vh" }}>
        {deferred.trim() === "" ? (
          <div className="zp-empty">Matches from every open tab show up here, one row per line.</div>
        ) : matches.length === 0 ? (
          <div className="zp-empty">Nothing in your open tabs matches "{deferred.trim()}".</div>
        ) : (
          matches.map((m, i) => (
            <div
              key={`${m.bufferId}-${m.line}-${i}`}
              data-idx={i}
              role="option"
              aria-selected={i === nav.selected}
              className="zp-row"
              style={{ alignItems: "baseline", paddingTop: 6, paddingBottom: 6 }}
              onClick={() => pick(i)}
              onMouseMove={() => nav.setSelected(i)}
            >
              <span className="zp-row-meta" style={{ width: 150, overflow: "hidden", textOverflow: "ellipsis" }} title={m.bufferTitle}>
                {m.bufferTitle}
              </span>
              <span className="zp-row-meta" style={{ width: 44, textAlign: "right", fontFamily: "var(--font-mono)" }}>{m.line}</span>
              <span className="zp-row-title" style={{ flex: 1, fontFamily: "var(--font-mono)", fontSize: 12.5 }}>
                <Highlight text={m.preview} at={m.at} len={deferred.trim().length} />
              </span>
            </div>
          ))
        )}
      </div>
      <div className="zp-dialog-foot">
        <span style={{ fontVariantNumeric: "tabular-nums" }}>
          {matches.length === MAX_MATCHES ? `First ${MAX_MATCHES} matches` : `${matches.length} ${matches.length === 1 ? "match" : "matches"}`}
        </span>
        <span style={{ marginLeft: "auto" }}><kbd className="zp-kbd">Enter</kbd>jump</span>
        <span><kbd className="zp-kbd">Esc</kbd>close</span>
      </div>
    </Dialog>
  );
}
