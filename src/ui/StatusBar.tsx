import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Buffer, Eol } from "../store/bufferStore";

interface StatusBarProps {
  buf: Buffer | undefined;
  wordWrap: boolean;
  lineNumbers: boolean;
  fontSize: number;
  tabSize: number;
  cursorLine: number;
  cursorCol: number;
  wordCount: number;
  charCount: number;
  lineCount: number;
  autoSave: boolean;
  mdPreview: boolean;
  onToggleWordWrap: () => void;
  onToggleLineNumbers: () => void;
  onToggleAutoSave: () => void;
  onToggleMdPreview: () => void;
  onSetEncoding: (enc: string) => void;
  onSetEol: (eol: Eol) => void;
  onFontSizeChange: (delta: number) => void;
  onGoToLine?: () => void;
}

const ENCODINGS = [

  "UTF-8",
  "UTF-16 LE",
  "UTF-16 BE",

  "Windows-1252",
  "ISO-8859-15",
  "ISO-8859-1",
  "Macintosh",

  "Windows-1250",
  "ISO-8859-2",

  "Windows-1251",
  "ISO-8859-5",
  "KOI8-R",
  "KOI8-U",
  "Mac Cyrillic",

  "Windows-1253",
  "ISO-8859-7",

  "Windows-1254",
  "ISO-8859-3",

  "Windows-1255",
  "ISO-8859-8",

  "Windows-1256",
  "ISO-8859-6",

  "Windows-1257",
  "ISO-8859-4",
  "ISO-8859-13",

  "Windows-1258",

  "ISO-8859-10",
  "ISO-8859-14",
  "ISO-8859-16",

  "Shift_JIS",
  "EUC-JP",
  "ISO-2022-JP",

  "EUC-KR",

  "GBK",
  "GB18030",
  "Big5",
];
const EOLS: Eol[] = ["LF", "CRLF", "CR"];

function Pill({
  label, onClick, title, accent, id,
}: {
  label: string; onClick?: () => void; title?: string; accent?: boolean; id?: string;
}) {
  return (
    <button
      id={id}
      onClick={onClick}
      title={title}
      className="px-2 py-0.5 rounded text-xs transition-colors"
      style={{
        color: accent ? "var(--zp-accent)" : "var(--zp-text-2)",
        background: "transparent",
        cursor: onClick ? "pointer" : "default",
        fontFamily: "var(--font-ui)",
      }}
      onMouseEnter={onClick ? (e) => (e.currentTarget.style.background = "rgba(255,255,255,0.06)") : undefined}
      onMouseLeave={onClick ? (e) => (e.currentTarget.style.background = "transparent") : undefined}
    >
      {label}
    </button>
  );
}

function Sep() {
  return <span style={{ color: "var(--zp-border-strong)", padding: "0 1px" }}>│</span>;
}


function DropdownPill({
  label, title, options, value, onSelect,
}: {
  label: string; title?: string;
  options: string[]; value: string;
  onSelect: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (menuRef.current?.contains(t) || btnRef.current?.contains(t)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);


  useLayoutEffect(() => {
    if (!open || !btnRef.current) return;
    setRect(btnRef.current.getBoundingClientRect());
  }, [open]);

  function handleOpen() {
    if (btnRef.current) setRect(btnRef.current.getBoundingClientRect());
    setOpen((v) => !v);
  }


  const MENU_WIDTH_MIN = 160;
  const menuStyle: React.CSSProperties = rect
    ? {
        position: "fixed",
        bottom: window.innerHeight - rect.top + 4,

        right: Math.max(4, window.innerWidth - rect.right),
        minWidth: MENU_WIDTH_MIN,
        maxHeight: Math.max(160, rect.top - 16),
        overflowY: "auto",
        zIndex: 10000,
        boxShadow: "var(--zp-shadow-2)",
      }
    : { display: "none" };

  return (
    <>
      <button
        ref={btnRef}
        onClick={handleOpen}
        title={title}
        className="px-2 py-0.5 rounded text-xs transition-colors"
        style={{
          color: "var(--zp-text-2)", background: open ? "rgba(255,255,255,0.06)" : "transparent",
          cursor: "pointer", fontFamily: "var(--font-ui)",
        }}
        onMouseEnter={(e) => { if (!open) e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
        onMouseLeave={(e) => { if (!open) e.currentTarget.style.background = "transparent"; }}
      >
        {label}
      </button>
      {open && rect && createPortal(
        <div
          ref={menuRef}
          className="zp-glass-2 rounded-lg border border-[var(--zp-border-strong)]"
          style={menuStyle}
          role="menu"
        >
          {options.map((opt) => (
            <button
              key={opt}
              onClick={() => { onSelect(opt); setOpen(false); }}
              role="menuitemradio"
              aria-checked={opt === value}
              className="w-full text-left px-3 py-1.5 text-xs transition-colors"
              style={{
                color: opt === value ? "var(--zp-accent)" : "var(--zp-text-1)",
                background: opt === value ? "rgba(122,162,255,0.08)" : "transparent",
                fontFamily: "var(--font-ui)",
                display: "flex", alignItems: "center", gap: 6,
                border: "none", cursor: "pointer",
              }}
              onMouseEnter={(e) => { if (opt !== value) e.currentTarget.style.background = "rgba(255,255,255,0.06)"; }}
              onMouseLeave={(e) => { if (opt !== value) e.currentTarget.style.background = "transparent"; }}
            >
              {opt === value ? (
                <svg width="8" height="8" viewBox="0 0 8 8" fill="var(--zp-accent)">
                  <circle cx="4" cy="4" r="3"/>
                </svg>
              ) : (
                <span style={{ width: 8 }} />
              )}
              {opt}
            </button>
          ))}
        </div>,
        document.body
      )}
    </>
  );
}

export function StatusBar({
  buf, wordWrap, lineNumbers, fontSize, tabSize,
  cursorLine, cursorCol, wordCount, charCount, lineCount,
  autoSave, mdPreview,
  onToggleWordWrap, onToggleLineNumbers, onToggleAutoSave, onToggleMdPreview,
  onSetEncoding, onSetEol, onFontSizeChange, onGoToLine,
}: StatusBarProps) {
  const enc = buf?.encoding ?? "UTF-8";
  const eol = buf?.eol ?? "LF";
  const bom = buf?.bom ?? false;

  return (
    <div
      id="zp-statusbar"
      className="zp-glass-1 flex items-center h-6 px-1 border-t border-[var(--zp-border-hair)] shrink-0 overflow-x-auto"
      style={{ scrollbarWidth: "none" }}
    >

      <div className="flex items-center gap-0 min-w-0 flex-1">
        <Pill
          label={`Ln ${cursorLine}, Col ${cursorCol}`}
          onClick={onGoToLine}
          title="Go to line (Ctrl+G)"
        />
        <Sep />
        <Pill label={`${lineCount} lines`} title="Total lines" />
        <Sep />
        <Pill label={`${wordCount}w ${charCount}c`} title={`${wordCount} words, ${charCount} characters`} />
      </div>


      <div className="flex items-center gap-0 shrink-0">
        <button
          onClick={() => onFontSizeChange(-1)}
          className="px-1.5 py-0.5 rounded text-xs hover:bg-white/8 transition-colors"
          style={{ color: "var(--zp-text-3)", lineHeight: 1 }}
          title="Decrease font size (Ctrl+-)"
        >A−</button>
        <Pill label={`${fontSize}px`} title="Font size (Ctrl+0 to reset)" />
        <button
          onClick={() => onFontSizeChange(1)}
          className="px-1.5 py-0.5 rounded text-xs hover:bg-white/8 transition-colors"
          style={{ color: "var(--zp-text-3)", lineHeight: 1 }}
          title="Increase font size (Ctrl+=)"
        >A+</button>
        <Sep />
        <Pill label={`Spaces: ${tabSize}`} title="Indent width" />
        <Sep />
        <Pill
          label={`Wrap ${wordWrap ? "On" : "Off"}`}
          onClick={onToggleWordWrap}
          title="Toggle word wrap (Alt+Z)"
        />
        <Pill
          id="zp-md-pill"
          label={mdPreview ? "MD ●" : "MD"}
          onClick={onToggleMdPreview}
          accent={mdPreview}
          title={mdPreview
            ? "Markdown preview ON — rendered preview shown beside the editor. Click to hide."
            : "Markdown preview OFF — click to open a live rendered preview of this buffer."}
        />
        <Pill
          label={`Ln# ${lineNumbers ? "On" : "Off"}`}
          onClick={onToggleLineNumbers}
          title="Toggle line numbers"
        />
        <Pill
          label={autoSave ? "Auto ●" : "Auto"}
          onClick={onToggleAutoSave}
          accent={autoSave}
          title={autoSave
            ? "Auto-save ON — named files save automatically 2s after edits. Click to disable."
            : "Auto-save OFF — files only save on Ctrl+S. Click to enable."}
        />
        <Sep />
        <DropdownPill
          label={eol}
          title="Line endings"
          options={EOLS}
          value={eol}
          onSelect={(v) => onSetEol(v as Eol)}
        />
        <DropdownPill
          label={enc + (bom ? " BOM" : "")}
          title="File encoding"
          options={ENCODINGS}
          value={enc}
          onSelect={onSetEncoding}
        />
        <Sep />
        <Pill label="Plain Text" title="Language mode" />
      </div>
    </div>
  );
}
