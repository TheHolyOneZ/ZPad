import { useLayoutEffect, useRef, useState } from "react";
import type { Buffer, Eol } from "../store/bufferStore";
import { gsap, reducedMotion } from "../motion/motion";
import { Menu } from "./primitives/Menu";
import { formatKeys } from "../util/keys";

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
  savedTick: number;
  onToggleWordWrap: () => void;
  onToggleLineNumbers: () => void;
  onToggleAutoSave: () => void;
  onToggleMdPreview: () => void;
  onSetEncoding: (enc: string) => void;
  onSetEol: (eol: Eol) => void;
  onSetTabSize: (n: number) => void;
  onFontSizeChange: (delta: number) => void;
  onGoToLine?: () => void;
}

const ENCODINGS = [
  "UTF-8", "UTF-16 LE", "UTF-16 BE",
  "Windows-1252", "ISO-8859-15", "ISO-8859-1", "Macintosh",
  "Windows-1250", "ISO-8859-2",
  "Windows-1251", "ISO-8859-5", "KOI8-R", "KOI8-U", "Mac Cyrillic",
  "Windows-1253", "ISO-8859-7",
  "Windows-1254", "ISO-8859-3",
  "Windows-1255", "ISO-8859-8",
  "Windows-1256", "ISO-8859-6",
  "Windows-1257", "ISO-8859-4", "ISO-8859-13",
  "Windows-1258",
  "ISO-8859-10", "ISO-8859-14", "ISO-8859-16",
  "Shift_JIS", "EUC-JP", "ISO-2022-JP",
  "EUC-KR",
  "GBK", "GB18030", "Big5",
];

const EOLS: Array<{ id: Eol; label: string }> = [
  { id: "LF", label: "LF (Linux, macOS)" },
  { id: "CRLF", label: "CRLF (Windows)" },
  { id: "CR", label: "CR (classic Mac)" },
];

const num = new Intl.NumberFormat();

function Toggle({ label, on, onClick, title, id, className = "" }: { label: string; on: boolean; onClick: () => void; title: string; id?: string; className?: string }) {
  return (
    <button id={id} type="button" className={`zp-sb-item ${className}`} aria-pressed={on} onClick={onClick} title={title}>
      <span className="zp-led" aria-hidden="true" />
      {label}
    </button>
  );
}

function Picker({
  label, title, options, value, onSelect, maxHeight,
}: {
  label: string;
  title: string;
  options: Array<{ id: string; label: string }>;
  value: string;
  onSelect: (v: string) => void;
  maxHeight?: number;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [rect, setRect] = useState<DOMRect | null>(null);
  return (
    <>
      <button
        ref={ref}
        type="button"
        className="zp-sb-item"
        title={title}
        aria-haspopup="menu"
        aria-expanded={!!rect}
        onClick={() => setRect(rect ? null : ref.current?.getBoundingClientRect() ?? null)}
      >
        {label}
      </button>
      {rect && (
        <Menu
          anchor={{ kind: "above", rect }}
          label={title}
          minWidth={180}
          maxHeight={maxHeight}
          ignoreRef={ref}
          onClose={() => setRect(null)}
          entries={options.map((o) => ({ label: o.label, checked: o.id === value, onSelect: () => onSelect(o.id) }))}
        />
      )}
    </>
  );
}

export function StatusBar({
  buf, wordWrap, lineNumbers, fontSize, tabSize,
  cursorLine, cursorCol, wordCount, charCount, lineCount,
  autoSave, mdPreview, savedTick,
  onToggleWordWrap, onToggleLineNumbers, onToggleAutoSave, onToggleMdPreview,
  onSetEncoding, onSetEol, onSetTabSize, onFontSizeChange, onGoToLine,
}: StatusBarProps) {
  const enc = buf?.encoding ?? "UTF-8";
  const eol = buf?.eol ?? "LF";
  const bom = buf?.bom ?? false;
  const savedRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = savedRef.current;
    if (!el || savedTick === 0) return;
    const rm = reducedMotion();
    const tl = gsap.timeline();
    tl.fromTo(el, { autoAlpha: 0, y: 4 }, { autoAlpha: 1, y: 0, duration: rm ? 0 : 0.18 })
      .to(el, { autoAlpha: 0, duration: rm ? 0 : 0.45, ease: "power1.in" }, "+=1.4");
    return () => {
      tl.kill();
    };
  }, [savedTick]);

  return (
    <div id="zp-statusbar" className="zp-statusbar zp-glass-1" role="status" aria-live="off">
      <div className="zp-sb-group zp-sb-left">
        <button type="button" className="zp-sb-item" onClick={onGoToLine} title={`Go to line (${formatKeys("Mod+G")})`}>
          Ln {num.format(cursorLine)}, Col {num.format(cursorCol)}
        </button>
        <span className="zp-sb-item zp-sb-opt-3">{num.format(lineCount)} {lineCount === 1 ? "line" : "lines"}</span>
        <span className="zp-sb-item zp-sb-opt-1" title={`${num.format(charCount)} characters`}>
          {num.format(wordCount)} {wordCount === 1 ? "word" : "words"}
        </span>
        <span className="zp-sb-item zp-sb-opt-1">{num.format(charCount)} chars</span>
        <span ref={savedRef} className="zp-saved" aria-live="polite">Saved</span>
      </div>

      <div className="zp-sb-group zp-sb-right">
        <span className="zp-sb-group zp-sb-opt-2">
        <button type="button" className="zp-sb-item zp-sb-step" onClick={() => onFontSizeChange(-1)} title={`Smaller text (${formatKeys("Mod+-")})`} aria-label="Smaller text">A−</button>
        <span className="zp-sb-item" title={`Text size (${formatKeys("Mod+0")} resets it)`} style={{ padding: "0 2px" }}>{fontSize}px</span>
        <button type="button" className="zp-sb-item zp-sb-step" onClick={() => onFontSizeChange(1)} title={`Larger text (${formatKeys("Mod+=")})`} aria-label="Larger text">A+</button>
        <span className="zp-sb-rule" />
        <Picker
          label={`Spaces: ${tabSize}`}
          title="Indent width"
          value={String(tabSize)}
          options={[2, 4, 8].map((n) => ({ id: String(n), label: `${n} spaces` }))}
          onSelect={(v) => onSetTabSize(Number(v))}
        />
        <span className="zp-sb-rule" />
        </span>
        <Toggle label="Wrap" on={wordWrap} onClick={onToggleWordWrap} title={`Wrap long lines (${formatKeys("Alt+Z")})`} />
        <Toggle label="Numbers" on={lineNumbers} onClick={onToggleLineNumbers} title="Show line numbers" className="zp-sb-opt-3" />
        <Toggle
          id="zp-md-pill"
          label="Preview"
          on={mdPreview}
          onClick={onToggleMdPreview}
          title="Show a live Markdown preview next to this tab"
        />
        <Toggle
          label="Autosave"
          on={autoSave}
          onClick={onToggleAutoSave}
          title="Save files that have a name 2 seconds after you stop typing"
        />
        <span className="zp-sb-rule" />
        <Picker
          label={eol}
          title="Line endings used when saving"
          value={eol}
          options={EOLS}
          onSelect={(v) => onSetEol(v as Eol)}
        />
        <Picker
          label={enc + (bom ? " with BOM" : "")}
          title="Encoding used when saving"
          value={enc}
          maxHeight={360}
          options={ENCODINGS.map((e) => ({ id: e, label: e }))}
          onSelect={onSetEncoding}
        />
      </div>
    </div>
  );
}
