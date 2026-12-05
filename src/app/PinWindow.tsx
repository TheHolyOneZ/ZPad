import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getCurrentWindow, PhysicalSize, PhysicalPosition } from "@tauri-apps/api/window";
import { listen } from "@tauri-apps/api/event";
import {
  pinUpdateContent, pinUpdateGeometry, pinSetOpacity,
  pinSetAlwaysOnTop, pinClose, pinGet,
} from "../ipc/bridge";
import type { EditorApi } from "../editor/Editor";
import { applyEditorFont } from "../ui/AppearancePanel";
import { applyTheme, THEME_ORDER, THEMES } from "../theme/themes";
import { useSettingsStore, type ThemeName } from "../store/settingsStore";
import { Icon } from "../ui/primitives/Icon";
import { ResizeHandles } from "../ui/ResizeHandles";
import { IS_MAC } from "../util/keys";

const Editor = lazy(() => import("../editor/Editor"));
const MarkdownPreview = lazy(() => import("../ui/MarkdownPreview"));

const params = new URLSearchParams(window.location.search);
const PIN_UUID = params.get("id") ?? "";
const SOLID_TEXT_KEY = "zpad-pin-solid-text";

function readSolidText() {
  try {
    return localStorage.getItem(SOLID_TEXT_KEY) === "1";
  } catch {
    return false;
  }
}

export function PinWindow() {
  const [content, setContent] = useState("");
  const [opacity, setOpacity] = useState(0.9);
  const [solidText, setSolidText] = useState(readSolidText);
  const [alwaysOnTop, setAlwaysOnTop] = useState(true);
  const opaque = useMemo(() => document.documentElement.classList.contains("zp-opaque"), []);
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
  const editorFont = useSettingsStore((s) => s.editorFont);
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

  const fade = opaque ? 1 : opacity;
  const windowFade = solidText ? 1 : fade;

  useEffect(() => {
    document.documentElement.style.opacity = String(windowFade);
  }, [windowFade]);

  useEffect(() => {
    applyTheme(pinTheme ?? appTheme, solidText ? fade : 1, solidText);
  }, [pinTheme, appTheme, solidText, fade]);

  useEffect(() => {
    applyEditorFont(editorFont);
  }, [editorFont]);

  useEffect(() => {
    if (!autoHide) return;
    const unBlur = win.onFocusChanged(({ payload: focused }) => {
      document.documentElement.style.opacity = focused ? String(windowFade) : "0.15";
    });
    return () => {
      unBlur.then((fn) => fn());
      document.documentElement.style.opacity = String(windowFade);
    };
  }, [autoHide, windowFade]);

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
    const next = !alwaysOnTop;
    setAlwaysOnTop(next);
    pinSetAlwaysOnTop(PIN_UUID, next).catch(() => {});
  }

  function handleToggleSolidText() {
    const next = !solidText;
    setSolidText(next);
    try {
      localStorage.setItem(SOLID_TEXT_KEY, next ? "1" : "0");
    } catch {
      return;
    }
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
      <div className="zp-pin-head zp-glass-3" data-tauri-drag-region>
        <Icon name="grip" size={14} stroke={2.4} style={{ color: "var(--zp-text-3)", flexShrink: 0 }} data-tauri-drag-region />
        <span className="zp-pin-label" data-tauri-drag-region>
          {isLinked ? "Linked note" : "Note"}
        </span>
        <PinButton label={mdMode ? "Edit as text" : "Show Markdown preview"} pressed={mdMode} onClick={() => setMdMode((v) => !v)}>
          <span style={{ fontSize: 11, fontWeight: 700 }}>MD</span>
        </PinButton>
        <PinButton label="Note settings" pressed={showSettings} onClick={() => setShowSettings((v) => !v)}>
          <Icon name="sliders" size={14} />
        </PinButton>
        <PinButton label={alwaysOnTop ? "Stays on top of other windows. Click to stop." : "Keep on top of other windows"} pressed={alwaysOnTop} onClick={handleToggleAlwaysOnTop}>
          <Icon name="onTop" size={14} />
        </PinButton>
        <PinButton label="Close and open as a tab" onClick={() => handleClose(true)}>
          <Icon name="toTab" size={14} />
        </PinButton>
        <PinButton label="Close without opening a tab" danger onClick={() => handleClose(false)}>
          <Icon name="x" size={13} />
        </PinButton>
      </div>

      {showSettings && (
        <div className="zp-pin-settings zp-glass-2">
          {!opaque && (
            <>
              <label className="zp-pin-row">
                <span className="zp-pin-key">Opacity</span>
                <input
                  className="zp-range"
                  type="range" min={0.1} max={1} step={0.05} value={opacity}
                  onChange={(e) => handleOpacityChange(parseFloat(e.target.value))}
                />
                <span className="zp-pin-val">{Math.round(opacity * 100)}%</span>
              </label>
              <div className="zp-pin-row">
                <span className="zp-pin-key" />
                <PinToggle
                  label="Keep text solid"
                  title="Only the background fades. Text stays at full strength."
                  on={solidText}
                  onClick={handleToggleSolidText}
                />
              </div>
            </>
          )}
          <div className="zp-pin-row">
            <span className="zp-pin-key">Text size</span>
            <button type="button" className="zp-sb-item zp-sb-step" aria-label="Smaller text" onClick={() => setFontSize((v) => Math.max(9, v - 1))}>A−</button>
            <span className="zp-pin-val" style={{ minWidth: 34, textAlign: "center" }}>{fontSize}px</span>
            <button type="button" className="zp-sb-item zp-sb-step" aria-label="Larger text" onClick={() => setFontSize((v) => Math.min(24, v + 1))}>A+</button>
          </div>
          <div className="zp-pin-row" style={{ flexWrap: "wrap", gap: 2 }}>
            <PinToggle label="Wrap" on={wordWrap} onClick={() => setWordWrap((v) => !v)} />
            <PinToggle label="Numbers" on={showLineNumbers} onClick={() => setShowLineNumbers((v) => !v)} />
            <PinToggle label="Fade when unfocused" on={autoHide} onClick={() => setAutoHide((v) => !v)} />
            <PinToggle label="Read only" on={readOnly} onClick={() => setReadOnly((v) => !v)} />
          </div>
          <div className="zp-pin-row" role="radiogroup" aria-label="Note theme" style={{ flexWrap: "wrap", gap: 6 }}>
            <span className="zp-pin-key">Theme</span>
            <button
              type="button"
              role="radio"
              aria-checked={pinTheme === null}
              className="zp-pin-swatch zp-pin-swatch-auto"
              onClick={() => setPinTheme(null)}
              title="Same as the main window"
            >
              Same as app
            </button>
            {THEME_ORDER.map((name) => (
              <button
                key={name}
                type="button"
                role="radio"
                aria-checked={pinTheme === name}
                aria-label={THEMES[name].label}
                title={THEMES[name].label}
                className="zp-pin-swatch"
                onClick={() => setPinTheme(name)}
                style={{ background: `rgb(${THEMES[name].bg1.join(",")})`, color: THEMES[name].accent }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 2, background: THEMES[name].accent }} />
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="zp-pin-body flex-1 min-h-0 relative" style={{ background: "var(--zp-bg-1)" }}>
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
      {!IS_MAC && <ResizeHandles />}
    </div>
  );
}

function PinButton({ label, pressed, danger, onClick, children }: {
  label: string;
  pressed?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      className={`zp-pin-btn${danger ? " zp-pin-btn-danger" : ""}`}
      aria-pressed={pressed}
      aria-label={label}
      title={label}
      onMouseDown={(e) => e.stopPropagation()}
      onClick={onClick}
    >
      {children}
    </button>
  );
}

function PinToggle({ label, on, onClick, title }: { label: string; on: boolean; onClick: () => void; title?: string }) {
  return (
    <button type="button" className="zp-sb-item" aria-pressed={on} onClick={onClick} title={title}>
      <span className="zp-led" aria-hidden="true" />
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
