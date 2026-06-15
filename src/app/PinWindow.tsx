import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow, PhysicalSize, PhysicalPosition } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import {
  pinUpdateContent, pinUpdateGeometry, pinSetOpacity,
  pinSetAlwaysOnTop, pinClose, pinGet,
} from "../ipc/bridge";
import type { EditorApi } from "../editor/Editor";
import { applyTheme } from "../ui/AppearancePanel";
import { useSettingsStore, type ThemeName } from "../store/settingsStore";

const Editor = lazy(() => import("../editor/Editor"));
const MarkdownPreview = lazy(() => import("../ui/MarkdownPreview"));

const params = new URLSearchParams(window.location.search);
const PIN_UUID = params.get("id") ?? "";


const PIN_THEME_SWATCHES: Array<{ name: ThemeName; label: string; accent: string }> = [
  { name: "dark-glass", label: "Dark Glass", accent: "#7aa2ff" },
  { name: "light",      label: "Light",      accent: "#4a6ef7" },
  { name: "midnight",   label: "Midnight",   accent: "#22d3ee" },
  { name: "warm",       label: "Warm",       accent: "#e09a60" },
  { name: "ocean",      label: "Ocean",      accent: "#00d4ff" },
  { name: "forest",     label: "Forest",     accent: "#4cdb7d" },
  { name: "nord",       label: "Nord",       accent: "#88c0d0" },
  { name: "rose",       label: "Rose",       accent: "#f070a0" },
];

export function PinWindow() {
  const [content, setContent] = useState("");
  const [opacity, setOpacity] = useState(0.9);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const [layoutMode, setLayoutMode] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  const [fontSize, setFontSize] = useState(13);
  const [wordWrap, setWordWrap] = useState(true);
  const [showLineNumbers, setShowLineNumbers] = useState(false);
  const [autoHide, setAutoHide] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [isLinked, setIsLinked] = useState(false);
  const [mdMode, setMdMode] = useState(false);

  const [pinTheme, setPinTheme] = useState<ThemeName | null>(null);
  const appTheme = useSettingsStore((s) => s.theme);
  const editorApi = useRef<EditorApi | null>(null);
  const contentTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const externalUpdateRef = useRef(false);
  const win = useMemo(() => getCurrentWindow(), []);


  useEffect(() => {
    pinGet(PIN_UUID).then((pin) => {
      setContent(pin.content);
      setOpacity(pin.opacity);
      setAlwaysOnTop(pin.always_on_top);
      setIsLinked(!!pin.origin_buffer_uuid);
    }).catch(() => {});
  }, []);


  useEffect(() => {
    document.documentElement.style.opacity = String(opacity);
  }, [opacity]);


  useEffect(() => {
    applyTheme(pinTheme ?? appTheme, 1);
  }, [pinTheme, appTheme]);


  useEffect(() => {
    win.setAlwaysOnTop(alwaysOnTop).catch(() => {});
    pinSetAlwaysOnTop(PIN_UUID, alwaysOnTop).catch(() => {});
  }, [alwaysOnTop]);


  useEffect(() => {
    if (!autoHide) return;
    const unBlur = win.onFocusChanged(({ payload: focused }) => {
      document.documentElement.style.opacity = focused ? String(opacity) : "0.15";
    });
    return () => {
      unBlur.then((fn) => fn());
      document.documentElement.style.opacity = String(opacity);
    };
  }, [autoHide, opacity]);


  useEffect(() => {
    const closingRef = { value: false };
    const unlisten = win.onCloseRequested(async (e) => {
      if (closingRef.value) return;
      closingRef.value = true;
      e.preventDefault();
      try { await pinClose(PIN_UUID, false); } catch {  }
      win.destroy().catch(() => win.close());
    });
    return () => { unlisten.then((fn) => fn()); };

  }, []);


  useEffect(() => {
    const unsub = listen<string>("pin:content-updated", (e) => {
      try {
        externalUpdateRef.current = true;
        setContent(e.payload);
      } finally {
        queueMicrotask(() => { externalUpdateRef.current = false; });
      }
    });
    return () => { unsub.then((fn) => fn()); };
  }, []);


  useEffect(() => {
    const unsub = listen<boolean>("pin:layout-mode", (e) => setLayoutMode(e.payload));
    return () => { unsub.then((fn) => fn()); };
  }, []);


  useEffect(() => {
    const unlisten = win.onResized(async () => {
      const pos = await win.outerPosition();
      const size = await win.outerSize();
      await pinUpdateGeometry({ uuid: PIN_UUID, x: pos.x, y: pos.y, w: size.width, h: size.height });
    });
    const unlistenMove = win.onMoved(async (e) => {
      const size = await win.outerSize();
      await pinUpdateGeometry({ uuid: PIN_UUID, x: e.payload.x, y: e.payload.y, w: size.width, h: size.height });
    });
    return () => {
      unlisten.then((fn) => fn());
      unlistenMove.then((fn) => fn());
    };

  }, []);

  const handleChange = useCallback((c: string) => {
    if (externalUpdateRef.current) return;
    setContent(c);
    if (contentTimer.current) clearTimeout(contentTimer.current);
    contentTimer.current = setTimeout(() => {
      pinUpdateContent(PIN_UUID, c).catch(() => {});
    }, 300);
  }, []);

  function handleToggleAlwaysOnTop() {
    setAlwaysOnTop((v) => !v);
  }

  function handleOpacityChange(v: number) {
    setOpacity(v);
    pinSetOpacity(PIN_UUID, v).catch(() => {});
  }

  async function handleClose(restore: boolean) {


    try {
      await pinClose(PIN_UUID, restore);
    } catch {
      win.close();
    }
  }

  return (
    <div
      className="h-screen flex flex-col overflow-hidden"
      style={{ borderRadius: 12, border: "1px solid var(--zp-border-strong)", overflow: "hidden" }}
    >

      <div
        className="zp-glass-3 flex items-center px-2 h-7 gap-1 shrink-0 select-none"
        style={{ borderBottom: "1px solid var(--zp-border-hair)" }}
        data-tauri-drag-region
      >

        <svg width="8" height="12" viewBox="0 0 8 12" fill="var(--zp-text-3)" style={{ flexShrink: 0 }} data-tauri-drag-region>
          <circle cx="2" cy="2" r="1.2"/><circle cx="6" cy="2" r="1.2"/>
          <circle cx="2" cy="6" r="1.2"/><circle cx="6" cy="6" r="1.2"/>
          <circle cx="2" cy="10" r="1.2"/><circle cx="6" cy="10" r="1.2"/>
        </svg>


        <span
          className="text-xs flex-1 truncate"
          style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)", fontSize: "0.65rem" }}
          data-tauri-drag-region
        >
          {isLinked ? "● linked" : "note"} · {PIN_UUID.slice(0, 6)}
        </span>


        <button
          onClick={() => setMdMode((v) => !v)}
          className="flex items-center justify-center h-5 rounded hover:bg-white/10 transition-colors"
          style={{
            color: mdMode ? "var(--zp-accent)" : "var(--zp-text-3)",
            fontSize: "0.6rem",
            fontFamily: "var(--font-ui)",
            fontWeight: 700,
            padding: "0 4px",
            letterSpacing: "0.02em",
          }}
          title={mdMode ? "Switch to plain text editor" : "Switch to Markdown preview"}
          onMouseDown={(e) => e.stopPropagation()}
        >
          MD
        </button>


        <button
          onClick={() => setShowSettings((v) => !v)}
          className="flex items-center justify-center w-5 h-5 rounded hover:bg-white/10 transition-colors"
          style={{ color: showSettings ? "var(--zp-accent)" : "var(--zp-text-3)" }}
          title="Pin settings"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.4">
            <circle cx="5" cy="5" r="1.5"/>
            <path d="M5 1v1M5 8v1M1 5h1M8 5h1M2.1 2.1l.7.7M7.2 7.2l.7.7M7.9 2.1l-.7.7M2.8 7.2l-.7.7"/>
          </svg>
        </button>


        <button
          onClick={handleToggleAlwaysOnTop}
          className="flex items-center justify-center w-5 h-5 rounded hover:bg-white/10 transition-colors"
          style={{ color: alwaysOnTop ? "var(--zp-accent)" : "var(--zp-text-3)" }}
          title={alwaysOnTop ? "Always on top: ON (click to disable)" : "Always on top: OFF (click to enable)"}
          onMouseDown={(e) => e.stopPropagation()}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M5 1v6M2 4l3-3 3 3M2 9h6"/>
          </svg>
        </button>


        <button
          onClick={() => handleClose(true)}
          className="flex items-center justify-center w-5 h-5 rounded hover:bg-white/10 transition-colors"
          style={{ color: "var(--zp-text-3)" }}
          title="Send back to tab and close pin"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="1" y="3" width="8" height="6" rx="1"/>
            <path d="M3 3V2a2 2 0 014 0v1"/>
          </svg>
        </button>


        <button
          onClick={() => handleClose(false)}
          className="flex items-center justify-center w-5 h-5 rounded hover:bg-red-500/30 transition-colors"
          style={{ color: "var(--zp-text-3)" }}
          title="Close and discard (no tab restore)"
          onMouseDown={(e) => e.stopPropagation()}
        >
          <svg width="8" height="8" viewBox="0 0 8 8" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M1 1l6 6M7 1L1 7"/>
          </svg>
        </button>
      </div>


      {showSettings && (
        <div
          className="zp-glass-2 shrink-0 px-3 py-2 border-b border-[var(--zp-border-hair)]"
          style={{ display: "flex", flexDirection: "column", gap: 6 }}
        >

          <div className="flex items-center gap-2">
            <span style={{ color: "var(--zp-text-3)", fontSize: "0.65rem", fontFamily: "var(--font-ui)", minWidth: 52 }}>Opacity</span>
            <input
              type="range" min={0.1} max={1} step={0.05} value={opacity}
              onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
              style={{ flex: 1, accentColor: "var(--zp-accent)", cursor: "pointer" }}
            />
            <span style={{ color: "var(--zp-text-3)", fontSize: "0.65rem", fontFamily: "var(--font-mono)", minWidth: 28 }}>
              {Math.round(opacity * 100)}%
            </span>
          </div>


          <div className="flex items-center gap-2">
            <span style={{ color: "var(--zp-text-3)", fontSize: "0.65rem", fontFamily: "var(--font-ui)", minWidth: 52 }}>Font</span>
            <button onClick={() => setFontSize((v) => Math.max(9, v - 1))} style={settingsBtnStyle}>A−</button>
            <span style={{ color: "var(--zp-text-2)", fontSize: "0.65rem", fontFamily: "var(--font-mono)", minWidth: 24, textAlign: "center" }}>{fontSize}px</span>
            <button onClick={() => setFontSize((v) => Math.min(24, v + 1))} style={settingsBtnStyle}>A+</button>
          </div>


          <div className="flex items-center gap-3 flex-wrap">
            <ToggleChip label="Wrap" active={wordWrap} onClick={() => setWordWrap((v) => !v)} />
            <ToggleChip label="Ln#" active={showLineNumbers} onClick={() => setShowLineNumbers((v) => !v)} />
            <ToggleChip label="Auto-hide" active={autoHide} onClick={() => setAutoHide((v) => !v)} title="Fade when unfocused" />
            <ToggleChip label="Read-only" active={readOnly} onClick={() => setReadOnly((v) => !v)} />
          </div>


          <div className="flex items-center gap-2 flex-wrap">
            <span style={{ color: "var(--zp-text-3)", fontSize: "0.65rem", fontFamily: "var(--font-ui)", minWidth: 52 }}>Theme</span>
            <ThemeSwatch
              label="Auto"
              selected={pinTheme === null}
              onClick={() => setPinTheme(null)}
              accent={null}
              title="Follow the main app theme"
            />
            {PIN_THEME_SWATCHES.map((t) => (
              <ThemeSwatch
                key={t.name}
                label={t.label}
                selected={pinTheme === t.name}
                onClick={() => setPinTheme(t.name)}
                accent={t.accent}
              />
            ))}
          </div>
        </div>
      )}


      <div className="flex-1 min-h-0 relative" style={{ background: "var(--zp-bg-1)" }}>
        <Suspense fallback={null}>
          {mdMode ? (
            <MarkdownPreview
              content={content}
              fontSize={fontSize}
              compact
            />
          ) : (
            <Editor
              bufferId={`pin-${PIN_UUID}`}
              content={content}
              wordWrap={wordWrap}
              showLineNumbers={showLineNumbers}
              fontSize={fontSize}
              tabSize={2}
              readOnly={readOnly}
              onChange={handleChange}
              onMount={(api) => { editorApi.current = api; }}
            />
          )}
        </Suspense>

        {layoutMode && (
          <>
            <ResizeHandle corner="se" uuid={PIN_UUID} win={win} />
            <ResizeHandle corner="sw" uuid={PIN_UUID} win={win} />
            <ResizeHandle corner="ne" uuid={PIN_UUID} win={win} />
            <ResizeHandle corner="nw" uuid={PIN_UUID} win={win} />
          </>
        )}
      </div>
    </div>
  );
}

const settingsBtnStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.06)",
  border: "1px solid var(--zp-border-hair)",
  borderRadius: 4,
  color: "var(--zp-text-2)",
  fontSize: "0.65rem",
  padding: "1px 5px",
  cursor: "pointer",
  fontFamily: "var(--font-ui)",
};

function ThemeSwatch({
  label, selected, onClick, accent, title,
}: { label: string; selected: boolean; onClick: () => void; accent: string | null; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title ?? label}
      style={{
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 4,
        width: accent ? 16 : "auto",
        height: 16,
        padding: accent ? 0 : "0 6px",
        borderRadius: accent ? 999 : 4,
        background: accent ?? "rgba(255,255,255,0.04)",
        border: `1px solid ${selected ? "var(--zp-accent)" : "var(--zp-border-hair)"}`,
        boxShadow: selected ? "0 0 0 2px var(--zp-accent-dim)" : "none",
        color: selected ? "var(--zp-accent)" : "var(--zp-text-3)",
        fontSize: "0.6rem",
        fontFamily: "var(--font-ui)",
        cursor: "pointer",
        transition: "border-color 120ms ease, box-shadow 120ms ease, color 120ms ease",
      }}
      aria-label={label}
    >
      {!accent && label}
    </button>
  );
}

function ToggleChip({ label, active, onClick, title }: { label: string; active: boolean; onClick: () => void; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      style={{
        background: active ? "rgba(122,162,255,0.15)" : "rgba(255,255,255,0.04)",
        border: `1px solid ${active ? "var(--zp-accent)" : "var(--zp-border-hair)"}`,
        borderRadius: 4,
        color: active ? "var(--zp-accent)" : "var(--zp-text-3)",
        fontSize: "0.65rem",
        padding: "1px 6px",
        cursor: "pointer",
        fontFamily: "var(--font-ui)",
      }}
    >
      {label}
    </button>
  );
}

function ResizeHandle({ corner, uuid, win }: { corner: "se" | "sw" | "ne" | "nw"; uuid: string; win: ReturnType<typeof getCurrentWindow> }) {
  const positions: Record<string, React.CSSProperties> = {
    se: { bottom: 0, right: 0, cursor: "se-resize" },
    sw: { bottom: 0, left: 0, cursor: "sw-resize" },
    ne: { top: 0, right: 0, cursor: "ne-resize" },
    nw: { top: 0, left: 0, cursor: "nw-resize" },
  };

  function handleMouseDown(e: React.MouseEvent) {
    e.preventDefault();
    const startX = e.screenX;
    const startY = e.screenY;

    win.outerSize().then((startSize) => {
      win.outerPosition().then((startPos) => {
        function onMove(me: MouseEvent) {
          const dx = me.screenX - startX;
          const dy = me.screenY - startY;
          let newW = startSize.width;
          let newH = startSize.height;
          let newX = startPos.x;
          let newY = startPos.y;

          if (corner.includes("e")) newW = Math.max(200, startSize.width + dx);
          if (corner.includes("s")) newH = Math.max(100, startSize.height + dy);
          if (corner.includes("w")) { newW = Math.max(200, startSize.width - dx); newX = startPos.x + (startSize.width - newW); }
          if (corner.includes("n")) { newH = Math.max(100, startSize.height - dy); newY = startPos.y + (startSize.height - newH); }

          win.setSize(new PhysicalSize(newW, newH));
          win.setPosition(new PhysicalPosition(newX, newY));
        }
        function onUp() {
          document.removeEventListener("mousemove", onMove);
          document.removeEventListener("mouseup", onUp);
          win.outerPosition().then((p) => win.outerSize().then((s) => {
            pinUpdateGeometry({ uuid, x: p.x, y: p.y, w: s.width, h: s.height }).catch(() => {});
          }));
        }
        document.addEventListener("mousemove", onMove);
        document.addEventListener("mouseup", onUp);
      });
    });
  }

  return (
    <div
      style={{
        position: "absolute", width: 16, height: 16,
        background: "var(--zp-accent)", borderRadius: 3, opacity: 0.8, zIndex: 50,
        ...positions[corner],
      }}
      onMouseDown={handleMouseDown}
    />
  );
}
