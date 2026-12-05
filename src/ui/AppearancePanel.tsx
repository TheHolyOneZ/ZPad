import { useSettingsStore, type EditorFont } from "../store/settingsStore";
import { THEME_ORDER, THEMES, type ThemeName } from "../theme/themes";
import { Dialog } from "./primitives/Dialog";
import { Icon } from "./primitives/Icon";

export const EDITOR_FONTS: Array<{ id: EditorFont; label: string; stack: string }> = [
  { id: "hyperlegible", label: "Hyperlegible Mono", stack: "var(--font-mono)" },
  { id: "system-mono", label: "System mono", stack: 'ui-monospace, "Cascadia Mono", Consolas, "SF Mono", "Ubuntu Mono", "DejaVu Sans Mono", monospace' },
  { id: "sans", label: "Sans", stack: "var(--font-ui)" },
];

export function applyEditorFont(font: EditorFont) {
  const entry = EDITOR_FONTS.find((f) => f.id === font) ?? EDITOR_FONTS[0];
  document.documentElement.style.setProperty("--font-editor", entry.stack);
}

function rgb(c: [number, number, number]) {
  return `rgb(${c.join(",")})`;
}

function ThemeSwatch({ name, selected, onSelect }: { name: ThemeName; selected: boolean; onSelect: () => void }) {
  const t = THEMES[name];
  const chrome = `rgba(${t.glass[1].slice(0, 3).join(",")},1)`;
  return (
    <button type="button" role="radio" aria-checked={selected} className="zp-swatch" onClick={onSelect}>
      <div style={{ background: rgb(t.bg1), height: 70, position: "relative" }}>
        <div style={{ height: 12, background: chrome, display: "flex", alignItems: "flex-end", paddingLeft: 6, gap: 3 }}>
          <span style={{ width: 22, height: 9, background: rgb(t.bg1), borderBottom: `2px solid ${t.accent}` }} />
          <span style={{ width: 18, height: 3, marginBottom: 3, borderRadius: 2, background: t.text3 }} />
        </div>
        <div style={{ padding: "8px 8px 0", display: "flex", flexDirection: "column", gap: 5 }}>
          <span style={{ width: "78%", height: 4, borderRadius: 2, background: t.text1 }} />
          <span style={{ display: "flex", alignItems: "center", gap: 2 }}>
            <span style={{ width: "34%", height: 8, borderRadius: 2, background: t.accent, opacity: 0.38 }} />
            <span style={{ width: 2, height: 10, background: t.accent }} />
          </span>
          <span style={{ width: "60%", height: 4, borderRadius: 2, background: t.text2 }} />
          <span style={{ width: "44%", height: 4, borderRadius: 2, background: t.text3 }} />
        </div>
      </div>
      <span className="zp-swatch-label">
        {t.label}
        {selected && <Icon name="check" size={13} stroke={2} style={{ color: "var(--zp-accent)" }} />}
      </span>
    </button>
  );
}

export function AppearancePanel({ onClose, opaque = false }: { onClose: () => void; opaque?: boolean }) {
  const {
    theme, windowOpacity, lineNumbers, lineNumberStyle, editorFont,
    setTheme, setWindowOpacity, setLineNumberStyle, setLineNumbers, setEditorFont,
  } = useSettingsStore();
  const translucent = (THEMES[theme]?.translucent ?? true) && !opaque;
  const numbersMode = !lineNumbers ? "off" : lineNumberStyle;

  return (
    <Dialog onClose={onClose} labelledBy="appearance-title" width={560}>
      <div style={{ overflowY: "auto" }}>
        <div className="zp-dialog-pad" style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <h2 id="appearance-title" className="zp-dialog-title">Appearance</h2>
          <button type="button" className="zp-close" onClick={onClose} aria-label="Close">
            <Icon name="x" size={14} />
          </button>

          <section aria-labelledby="ap-theme">
            <h3 id="ap-theme" className="zp-section-title">Theme</h3>
            <div role="radiogroup" aria-labelledby="ap-theme" style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginTop: 10 }}>
              {THEME_ORDER.map((name) => (
                <ThemeSwatch key={name} name={name} selected={theme === name} onSelect={() => setTheme(name)} />
              ))}
            </div>
          </section>

          {translucent && (
            <section>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
                <h3 className="zp-section-title"><label htmlFor="ap-opacity">Window opacity</label></h3>
                <span className="zp-section-sub" style={{ fontVariantNumeric: "tabular-nums" }}>{Math.round(windowOpacity * 100)}%</span>
              </div>
              <p className="zp-section-sub">Lower values let the desktop show through behind the text.</p>
              <input
                id="ap-opacity"
                className="zp-range"
                type="range"
                min={15}
                max={100}
                value={Math.round(windowOpacity * 100)}
                onChange={(e) => setWindowOpacity(Number(e.target.value) / 100)}
                style={{ marginTop: 10 }}
              />
            </section>
          )}

          <section>
            <h3 className="zp-section-title">Editor font</h3>
            <div className="zp-seg" role="group" aria-label="Editor font" style={{ marginTop: 10 }}>
              {EDITOR_FONTS.map((f) => (
                <button key={f.id} type="button" aria-pressed={editorFont === f.id} onClick={() => setEditorFont(f.id)}>
                  {f.label}
                </button>
              ))}
            </div>
            <p
              style={{
                margin: "10px 0 0",
                padding: "10px 12px",
                borderRadius: 7,
                background: "var(--zp-bg-1)",
                border: "1px solid var(--zp-border-hair)",
                fontFamily: "var(--font-editor)",
                fontSize: 14,
                color: "var(--zp-text-1)",
                whiteSpace: "pre",
                overflowX: "auto",
              }}
            >
              {"0O 1lI 5S 8B   =IF(G2=\"CASIO\",\"BRANDED\",\"LOW\")"}
            </p>
          </section>

          <section>
            <h3 className="zp-section-title">Line numbers</h3>
            <div className="zp-seg" role="group" aria-label="Line numbers" style={{ marginTop: 10 }}>
              <button type="button" aria-pressed={numbersMode === "off"} onClick={() => setLineNumbers(false)}>Hidden</button>
              <button type="button" aria-pressed={numbersMode === "on"} onClick={() => { setLineNumbers(true); setLineNumberStyle("on"); }}>Numbered</button>
              <button type="button" aria-pressed={numbersMode === "relative"} onClick={() => { setLineNumbers(true); setLineNumberStyle("relative"); }}>Relative to cursor</button>
            </div>
            <p className="zp-section-sub" style={{ marginTop: 8 }}>
              Click a line number, or the strip left of the text, to select that whole line. Drag to select several.
            </p>
          </section>
        </div>
      </div>
    </Dialog>
  );
}
