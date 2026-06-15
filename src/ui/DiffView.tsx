import { ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { MergeView, goToNextChunk, goToPreviousChunk } from "@codemirror/merge";
import { EditorView, lineNumbers } from "@codemirror/view";
import { EditorState } from "@codemirror/state";

interface DiffViewProps {
  leftTitle: string;
  rightTitle: string;
  leftContent: string;
  rightContent: string;

  onReload?: () => void;

  onSwap?: () => void;
  onClose: () => void;
}

const baseTheme = EditorView.theme({
  "&": { height: "100%", fontFamily: "var(--font-mono)", backgroundColor: "var(--zp-bg-solid)" },
  ".cm-scroller": { fontFamily: "var(--font-mono)", lineHeight: "1.55" },
  ".cm-editor": { height: "100%", backgroundColor: "var(--zp-bg-solid)" },
  ".cm-content": { color: "var(--zp-text-1)", caretColor: "var(--zp-accent)", padding: "8px 0" },
  ".cm-gutters": {
    background: "var(--zp-bg-solid-elevated)",
    border: "none",
    color: "var(--zp-text-3)",
    minWidth: "3.4em",
    borderRight: "1px solid var(--zp-border-hair)",
  },
  ".cm-lineNumbers .cm-gutterElement": { padding: "0 10px 0 6px", fontSize: "11px" },
  ".cm-activeLineGutter": { background: "transparent" },
  ".cm-changedLine": { background: "rgba(122,162,255,0.10)" },
  ".cm-changedText": { background: "rgba(122,162,255,0.28)", borderRadius: "2px" },
  ".cm-deletedChunk": { background: "rgba(247,118,142,0.10)" },
  ".cm-deletedText": { background: "rgba(247,118,142,0.26)", borderRadius: "2px" },
});

function countDiffChunks(left: string, right: string) {
  const a = left.split("\n");
  const b = right.split("\n");
  let added = 0, removed = 0;
  const max = Math.max(a.length, b.length);
  for (let i = 0; i < max; i++) {
    const la = a[i];
    const lb = b[i];
    if (la === undefined) added++;
    else if (lb === undefined) removed++;
    else if (la !== lb) { added++; removed++; }
  }
  return { added, removed };
}

export function DiffView({
  leftTitle, rightTitle, leftContent, rightContent,
  onReload, onSwap, onClose,
}: DiffViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mvRef = useRef<MergeView | null>(null);


  const [syncScroll, setSyncScroll] = useState(true);
  const [onlyChanges, setOnlyChanges] = useState(false);
  const [wordWrap, setWordWrap] = useState(true);
  const [fontSize, setFontSize] = useState(13);

  const stats = useMemo(
    () => countDiffChunks(leftContent, rightContent),
    [leftContent, rightContent],
  );


  useEffect(() => {
    if (!containerRef.current) return;
    const host = containerRef.current;

    const mkExt = () => [
      EditorState.readOnly.of(true),
      lineNumbers(),
      ...(wordWrap ? [EditorView.lineWrapping] : []),
      baseTheme,
    ];

    const mv = new MergeView({
      a: { doc: leftContent, extensions: mkExt() },
      b: { doc: rightContent, extensions: mkExt() },
      parent: host,
      orientation: "a-b",
      highlightChanges: true,
      gutter: true,
      collapseUnchanged: onlyChanges ? { margin: 3, minSize: 4 } : undefined,
    });
    mvRef.current = mv;

    return () => {
      mv.destroy();
      if (mvRef.current === mv) mvRef.current = null;
    };
  }, [leftContent, rightContent, wordWrap, onlyChanges]);


  function scrollPosIntoView(pos: number) {
    const mv = mvRef.current;
    if (!mv) return;
    const aCoords = mv.a.coordsAtPos(pos);
    const bCoords = mv.b.coordsAtPos(pos);
    const coords = aCoords ?? bCoords;
    if (!coords) return;


    let containers: HTMLElement[];
    if (syncScroll) {
      containers = [mv.dom];
    } else {

      const wrapA = mv.a.dom.closest(".cm-mergeViewEditor") as HTMLElement | null;
      const wrapB = mv.b.dom.closest(".cm-mergeViewEditor") as HTMLElement | null;
      containers = [wrapA, wrapB].filter(Boolean) as HTMLElement[];
    }
    const margin = 80;
    for (const el of containers) {
      const rect = el.getBoundingClientRect();
      if (coords.top < rect.top + margin) {
        el.scrollTop += coords.top - rect.top - margin;
      } else if (coords.bottom > rect.bottom - margin) {
        el.scrollTop += coords.bottom - rect.bottom + margin;
      }
    }
  }

  function jumpChunk(dir: "next" | "prev") {
    const mv = mvRef.current;
    if (!mv) return;
    const view = mv.b;
    const cmd = dir === "next" ? goToNextChunk : goToPreviousChunk;
    cmd({ state: view.state, dispatch: view.dispatch });


    requestAnimationFrame(() => {
      scrollPosIntoView(view.state.selection.main.head);
    });
  }
  const goNext = () => jumpChunk("next");
  const goPrev = () => jumpChunk("prev");


  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (!e.altKey) return;
      if (e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); goNext(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); goPrev(); }
    }
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  return (
    <div
      className="absolute inset-0 flex flex-col"
      style={{
        backgroundColor: "var(--zp-bg-solid)",
        zIndex: 30,
        animation: "zp-modal-backdrop-in 160ms ease-out both",
        fontSize,
      }}
    >

      <div
        className="flex items-stretch shrink-0"
        style={{
          backgroundColor: "var(--zp-bg-solid-elevated)",
          borderBottom: "1px solid var(--zp-border-hair)",
          height: 42,
        }}
      >
        <DiffPaneLabel title={leftTitle} kind="left" />
        <div
          className="flex items-center px-3 shrink-0"
          style={{
            borderLeft: "1px solid var(--zp-border-hair)",
            borderRight: "1px solid var(--zp-border-hair)",
            background: "var(--zp-bg-solid)",
            gap: 8,
            fontFamily: "var(--font-mono)",
            fontSize: 11,
          }}
        >
          <span style={{ color: "rgb(122,162,255)" }}>+{stats.added}</span>
          <span style={{ color: "var(--zp-text-3)" }}>·</span>
          <span style={{ color: "rgb(247,118,142)" }}>−{stats.removed}</span>
        </div>
        <DiffPaneLabel title={rightTitle} kind="right" />
        <CloseButton onClose={onClose} />
      </div>


      <div
        className="flex items-center shrink-0"
        style={{
          height: 34,
          padding: "0 10px",
          gap: 6,
          background: "var(--zp-bg-solid-elevated)",
          borderBottom: "1px solid var(--zp-border-strong)",
          fontFamily: "var(--font-ui)",
          fontSize: 11,
          color: "var(--zp-text-2)",
        }}
      >
        <ToolBtn label="Prev change" onClick={goPrev} title="Previous change (Alt+↑)">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2.5,7 5.5,4 8.5,7" />
          </svg>
        </ToolBtn>
        <ToolBtn label="Next change" onClick={goNext} title="Next change (Alt+↓)">
          <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="2.5,4 5.5,7 8.5,4" />
          </svg>
        </ToolBtn>

        <ToolDivider />

        <ToolToggle on={syncScroll} onClick={() => setSyncScroll((v) => !v)} title="Sync scrolling between sides">
          Sync scroll
        </ToolToggle>
        <ToolToggle on={onlyChanges} onClick={() => setOnlyChanges((v) => !v)} title="Hide unchanged lines">
          Only changes
        </ToolToggle>
        <ToolToggle on={wordWrap} onClick={() => setWordWrap((v) => !v)} title="Wrap long lines">
          Wrap
        </ToolToggle>

        <ToolDivider />

        <ToolBtn label="A−" onClick={() => setFontSize((s) => Math.max(9, s - 1))} title="Decrease font size">A−</ToolBtn>
        <ToolBtn label="A+" onClick={() => setFontSize((s) => Math.min(22, s + 1))} title="Increase font size">A+</ToolBtn>

        <div style={{ flex: 1 }} />

        {onSwap && (
          <ToolBtn label="Swap" onClick={onSwap} title="Swap left and right">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 3.5h6l-1.5-1.5M9 7.5H3l1.5 1.5" />
            </svg>
            <span style={{ marginLeft: 4 }}>Swap</span>
          </ToolBtn>
        )}
        {onReload && (
          <ToolBtn label="Reload" onClick={onReload} title="Reload right file from disk">
            <svg width="11" height="11" viewBox="0 0 11 11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M2 5.5a3.5 3.5 0 1 1 1 2.5" />
              <polyline points="2,3 2,5.5 4.5,5.5" />
            </svg>
            <span style={{ marginLeft: 4 }}>Reload</span>
          </ToolBtn>
        )}
      </div>


      <div
        ref={containerRef}
        tabIndex={0}
        data-sync={syncScroll ? "on" : "off"}
        className="flex-1 overflow-hidden zp-diff-host"
        style={{ minHeight: 0, backgroundColor: "var(--zp-bg-solid)", outline: "none" }}
      />
    </div>
  );
}

function ToolBtn({
  children, onClick, title, label,
}: { children: ReactNode; onClick: () => void; title: string; label: string }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={title}
      aria-label={label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 4,
        height: 24,
        padding: "0 8px",
        borderRadius: 6,
        border: "1px solid transparent",
        borderColor: hover ? "var(--zp-border-strong)" : "transparent",
        background: hover ? "rgba(255,255,255,0.05)" : "transparent",
        color: hover ? "var(--zp-text-1)" : "var(--zp-text-2)",
        fontFamily: "var(--font-ui)",
        fontSize: 11,
        fontWeight: 500,
        cursor: "pointer",
        transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
      }}
    >
      {children}
    </button>
  );
}

function ToolToggle({
  children, on, onClick, title,
}: { children: ReactNode; on: boolean; onClick: () => void; title: string }) {
  const [hover, setHover] = useState(false);
  const accent = "var(--zp-accent)";
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={title}
      aria-pressed={on}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        height: 24,
        padding: "0 8px",
        borderRadius: 6,
        border: "1px solid",
        borderColor: on ? "var(--zp-accent-dim)" : (hover ? "var(--zp-border-strong)" : "transparent"),
        background: on ? "rgba(122,162,255,0.10)" : (hover ? "rgba(255,255,255,0.05)" : "transparent"),
        color: on ? accent : (hover ? "var(--zp-text-1)" : "var(--zp-text-2)"),
        fontFamily: "var(--font-ui)",
        fontSize: 11,
        fontWeight: 500,
        cursor: "pointer",
        transition: "background 120ms ease, border-color 120ms ease, color 120ms ease",
      }}
    >
      <span
        style={{
          width: 6, height: 6, borderRadius: 999,
          background: on ? accent : "var(--zp-text-3)",
          transition: "background 120ms ease",
        }}
      />
      {children}
    </button>
  );
}

function ToolDivider() {
  return (
    <span
      style={{
        width: 1,
        height: 16,
        background: "var(--zp-border-hair)",
        margin: "0 4px",
      }}
    />
  );
}

function DiffPaneLabel({ title, kind }: { title: string; kind: "left" | "right" }) {
  const accent = kind === "left" ? "rgb(122,162,255)" : "rgb(127,219,140)";
  const tag = kind === "left" ? "CURRENT" : "COMPARE";
  return (
    <div
      className="flex items-center flex-1 min-w-0"
      style={{ fontFamily: "var(--font-ui)", paddingLeft: 14, paddingRight: 14, gap: 10 }}
    >
      <span
        style={{
          width: 8, height: 8, borderRadius: 999,
          background: accent,
          boxShadow: `0 0 0 3px ${accent.replace("rgb", "rgba").replace(")", ",0.18)")}`,
          flexShrink: 0,
        }}
      />
      <span
        style={{
          color: "var(--zp-text-1)",
          fontSize: 13,
          fontWeight: 500,
          whiteSpace: "nowrap",
          overflow: "hidden",
          textOverflow: "ellipsis",
          minWidth: 0,
        }}
        title={title}
      >
        {title}
      </span>
      <span
        style={{
          fontSize: 9,
          letterSpacing: "0.1em",
          fontWeight: 600,
          color: accent,
          padding: "2px 6px",
          borderRadius: 4,
          border: `1px solid ${accent.replace("rgb", "rgba").replace(")", ",0.30)")}`,
          background: accent.replace("rgb", "rgba").replace(")", ",0.08)"),
          flexShrink: 0,
        }}
      >
        {tag}
      </span>
    </div>
  );
}

function CloseButton({ onClose }: { onClose: () => void }) {
  return (
    <button
      onClick={onClose}
      className="flex items-center justify-center shrink-0 transition-colors"
      style={{
        width: 42,
        color: "var(--zp-text-3)",
        borderLeft: "1px solid var(--zp-border-hair)",
        background: "transparent",
        cursor: "pointer",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.background = "rgba(255,255,255,0.06)";
        e.currentTarget.style.color = "var(--zp-text-1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.background = "transparent";
        e.currentTarget.style.color = "var(--zp-text-3)";
      }}
      title="Close diff view (Escape)"
    >
      <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        <line x1="2.5" y1="2.5" x2="10.5" y2="10.5" />
        <line x1="10.5" y1="2.5" x2="2.5" y2="10.5" />
      </svg>
    </button>
  );
}
