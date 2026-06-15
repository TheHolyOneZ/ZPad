import { useEffect, useRef, useState } from "react";
import { useSettingsStore, type ThemeName } from "../store/settingsStore";


const GLASS_BASES: Record<ThemeName, [[number,number,number,number],[number,number,number,number],[number,number,number,number]]> = {
  "dark-glass": [[22,25,34,0.55],[28,32,44,0.65],[38,43,58,0.78]],
  "light":      [[255,255,255,0.55],[255,255,255,0.68],[255,255,255,0.84]],
  "midnight":   [[12,12,12,0.98],[16,16,16,0.99],[20,20,20,1.00]],
  "warm":       [[30,24,16,0.58],[36,28,18,0.70],[46,36,22,0.82]],
  "ocean":      [[10,20,45,0.55],[14,26,54,0.65],[18,33,65,0.78]],
  "forest":     [[12,22,14,0.58],[16,28,18,0.70],[20,36,22,0.82]],
  "nord":       [[46,52,64,0.80],[59,66,82,0.90],[67,76,94,0.96]],
  "rose":       [[36,18,26,0.58],[44,22,32,0.70],[56,28,40,0.82]],
};


const BG_BASES: Record<ThemeName, [[number,number,number],[number,number,number]]> = {
  "dark-glass": [[10,11,16],[15,17,23]],
  "light":      [[234,236,243],[242,244,250]],
  "midnight":   [[0,0,0],[8,8,8]],
  "warm":       [[20,16,12],[28,24,20]],
  "ocean":      [[5,12,26],[10,18,38]],
  "forest":     [[6,14,7],[11,20,16]],
  "nord":       [[26,30,40],[34,39,51]],
  "rose":       [[16,10,13],[23,13,18]],
};


const SUPPORTS_OPACITY: Record<ThemeName, boolean> = {
  "dark-glass": true,
  "light": true,
  "midnight": false,
  "warm": true,
  "ocean": true,
  "forest": true,
  "nord": true,
  "rose": true,
};

export function applyTheme(theme: ThemeName, opacity: number) {
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  const sc = SUPPORTS_OPACITY[theme] ? opacity : 1;


  const [g1, g2, g3] = GLASS_BASES[theme];
  root.style.setProperty("--zp-glass-1", `rgba(${g1[0]},${g1[1]},${g1[2]},${(g1[3]*sc).toFixed(3)})`);
  root.style.setProperty("--zp-glass-2", `rgba(${g2[0]},${g2[1]},${g2[2]},${(g2[3]*sc).toFixed(3)})`);
  root.style.setProperty("--zp-glass-3", `rgba(${g3[0]},${g3[1]},${g3[2]},${(g3[3]*sc).toFixed(3)})`);


  const [b0, b1] = BG_BASES[theme];
  root.style.setProperty("--zp-bg-0", `rgba(${b0[0]},${b0[1]},${b0[2]},${sc.toFixed(3)})`);
  root.style.setProperty("--zp-bg-1", `rgba(${b1[0]},${b1[1]},${b1[2]},${(Math.min(sc + 0.05, 1)).toFixed(3)})`);


  root.style.setProperty("--zp-bg-solid", `rgb(${b0[0]},${b0[1]},${b0[2]})`);
  root.style.setProperty("--zp-bg-solid-elevated", `rgb(${b1[0]},${b1[1]},${b1[2]})`);
}


interface ThemePreview {
  name: ThemeName;
  label: string;
  bg: string;
  panel: string;
  text: string;
  subtext: string;
  accent: string;
  border: string;
}

const THEMES: ThemePreview[] = [
  {
    name: "dark-glass",
    label: "Dark Glass",
    bg: "#0f1117",
    panel: "rgba(28,32,44,0.80)",
    text: "#e6e8ee",
    subtext: "#5a6273",
    accent: "#7aa2ff",
    border: "rgba(255,255,255,0.10)",
  },
  {
    name: "light",
    label: "Light",
    bg: "#f2f4fa",
    panel: "rgba(255,255,255,0.80)",
    text: "#1a1d2e",
    subtext: "#8892aa",
    accent: "#4a6ef7",
    border: "rgba(0,0,0,0.10)",
  },
  {
    name: "midnight",
    label: "Midnight",
    bg: "#000000",
    panel: "rgba(16,16,16,0.99)",
    text: "#e2e2e2",
    subtext: "#3a3a3a",
    accent: "#22d3ee",
    border: "rgba(255,255,255,0.07)",
  },
  {
    name: "warm",
    label: "Warm",
    bg: "#1c1814",
    panel: "rgba(36,28,18,0.80)",
    text: "#e8dcc8",
    subtext: "#5a4c38",
    accent: "#e09a60",
    border: "rgba(255,200,130,0.11)",
  },
  {
    name: "ocean",
    label: "Ocean",
    bg: "#050c1a",
    panel: "rgba(14,26,54,0.85)",
    text: "#c8ddf8",
    subtext: "#2e4060",
    accent: "#00d4ff",
    border: "rgba(0,180,255,0.12)",
  },
  {
    name: "forest",
    label: "Forest",
    bg: "#060e07",
    panel: "rgba(16,28,18,0.85)",
    text: "#c8e8cc",
    subtext: "#2a4a30",
    accent: "#4cdb7d",
    border: "rgba(100,200,100,0.11)",
  },
  {
    name: "nord",
    label: "Nord",
    bg: "#1a1e28",
    panel: "rgba(59,66,82,0.95)",
    text: "#eceff4",
    subtext: "#4c566a",
    accent: "#88c0d0",
    border: "rgba(136,192,208,0.14)",
  },
  {
    name: "rose",
    label: "Rose",
    bg: "#100a0d",
    panel: "rgba(44,22,32,0.80)",
    text: "#f0d8e0",
    subtext: "#5a3a45",
    accent: "#f070a0",
    border: "rgba(255,140,180,0.11)",
  },
];

function ThemeCard({ t, selected, onSelect }: { t: ThemePreview; selected: boolean; onSelect: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onSelect}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        width: "100%",
        position: "relative",
        border: `1px solid ${selected ? "var(--zp-accent)" : "var(--zp-border-strong)"}`,
        borderRadius: 12,
        overflow: "hidden",
        cursor: "pointer",
        background: "transparent",
        padding: 0,
        transition: "border-color 180ms ease, box-shadow 180ms ease, transform 180ms ease",
        boxShadow: selected
          ? "0 0 0 3px var(--zp-accent-dim), 0 10px 24px rgba(0,0,0,0.32)"
          : hover
            ? "0 6px 16px rgba(0,0,0,0.32)"
            : "0 2px 6px rgba(0,0,0,0.18)",
        transform: hover && !selected ? "translateY(-1px)" : "translateY(0)",
      }}
    >
      {selected && (
        <span style={{
          position: "absolute",
          top: 6, right: 6,
          width: 18, height: 18,
          borderRadius: 999,
          background: "var(--zp-accent)",
          color: "#0a0b10",
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 11,
          fontWeight: 700,
          boxShadow: "0 0 0 3px rgba(122,162,255,0.20), 0 2px 6px rgba(0,0,0,0.40)",
          zIndex: 2,
        }} aria-hidden>
          ✓
        </span>
      )}


      <div style={{ background: t.bg, height: 76, position: "relative", overflow: "hidden" }}>

        <div style={{
          position: "absolute", top: 0, left: 0, right: 0, height: 18,
          background: t.panel, borderBottom: `1px solid ${t.border}`,
          display: "flex", alignItems: "center", gap: 3, padding: "0 6px",
        }}>
          {[t.accent, t.subtext, t.subtext].map((c, i) => (
            <div key={i} style={{ width: 18, height: 4, borderRadius: 2, background: i === 0 ? c : t.border }} />
          ))}
        </div>

        <div style={{ position: "absolute", top: 22, left: 0, right: 0, bottom: 0, padding: "4px 8px", display: "flex", flexDirection: "column", gap: 3 }}>
          {[1, 0.6, 0.85, 0.45, 0.7].map((w, i) => (
            <div key={i} style={{
              height: 4, borderRadius: 2,
              background: i === 1 ? t.accent : t.text,
              width: `${w * 80}%`,
              opacity: i === 1 ? 1 : 0.35 + i * 0.1,
            }} />
          ))}
        </div>

        <div style={{
          position: "absolute", bottom: 0, left: 0, right: 0, height: 12,
          background: t.panel, borderTop: `1px solid ${t.border}`,
        }} />
      </div>

      <div style={{
        background: "var(--zp-glass-3)",
        padding: "6px 0",
        textAlign: "center",
        fontSize: 11,
        fontFamily: "var(--font-ui)",
        fontWeight: selected ? 600 : 500,
        color: selected ? "var(--zp-accent)" : "var(--zp-text-2)",
        borderTop: `1px solid var(--zp-border-hair)`,
        letterSpacing: "0.02em",
        transition: "color 180ms ease",
      }}>
        {t.label}
      </div>
    </button>
  );
}


interface AppearancePanelProps {
  onClose: () => void;
}

export function AppearancePanel({ onClose }: AppearancePanelProps) {
  const { theme, windowOpacity, lineNumbers, lineNumberStyle, setTheme, setWindowOpacity, setLineNumberStyle, setLineNumbers } =
    useSettingsStore();
  const panelRef = useRef<HTMLDivElement>(null);


  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.stopPropagation(); onClose(); }
    }
    function onMouse(e: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("mousedown", onMouse, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("mousedown", onMouse, true);
    };
  }, [onClose]);

  const showOpacity = SUPPORTS_OPACITY[theme];

  return (
    <div
      style={{
        position: "fixed", inset: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        zIndex: 500,
        background: "rgba(0,0,0,0.40)",
        backdropFilter: "blur(6px)",
        WebkitBackdropFilter: "blur(6px)",
        animation: "zp-modal-backdrop-in 180ms ease-out both",
      }}
    >
      <div
        ref={panelRef}
        className="zp-glass-2"
        style={{
          width: 600,
          maxHeight: "88vh",
          overflowY: "auto",
          borderRadius: 18,
          padding: 0,
          display: "flex",
          flexDirection: "column",
          boxShadow: "var(--zp-shadow-2), 0 0 0 1px var(--zp-border-hair) inset",
          position: "relative",
          animation: "zp-modal-panel-in 220ms cubic-bezier(0.16, 1, 0.3, 1) both",
        }}
      >

        <div
          style={{
            position: "absolute",
            top: 0, left: 0, right: 0,
            height: 2,
            background: "linear-gradient(90deg, transparent 0%, var(--zp-accent) 50%, transparent 100%)",
            opacity: 0.55,
            pointerEvents: "none",
          }}
        />


        <div style={{
          display: "flex",
          alignItems: "flex-start",
          justifyContent: "space-between",
          padding: "26px 28px 8px 28px",
        }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <span style={{
              fontFamily: "var(--font-ui)", fontSize: 19, fontWeight: 600,
              color: "var(--zp-text-1)", letterSpacing: "-0.012em",
            }}>
              Appearance
            </span>
            <span style={{
              fontFamily: "var(--font-ui)", fontSize: 12,
              color: "var(--zp-text-3)",
            }}>
              Tune the look of your editor and panels.
            </span>
          </div>
          <CloseButton onClick={onClose} />
        </div>


        <div style={{ display: "flex", flexDirection: "column", gap: 30, padding: "16px 28px 28px 28px" }}>


        <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <SectionHeader title="Theme" subtitle="Choose a colour palette for the whole app." />
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10 }}>
            {THEMES.map((t) => (
              <ThemeCard
                key={t.name}
                t={t}
                selected={theme === t.name}
                onSelect={() => setTheme(t.name)}
              />
            ))}
          </div>
        </section>


        {showOpacity && (
          <section style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            <SectionHeader
              title="Background opacity"
              subtitle="Lower values let your desktop wallpaper show through the glass."
              trailing={
                <span style={{
                  fontFamily: "var(--font-mono)", fontSize: 12,
                  color: "var(--zp-text-2)",
                  padding: "2px 8px",
                  borderRadius: 6,
                  background: "rgba(255,255,255,0.04)",
                  border: "1px solid var(--zp-border-hair)",
                }}>
                  {Math.round(windowOpacity * 100)}%
                </span>
              }
            />
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ fontSize: 10, color: "var(--zp-text-3)", fontFamily: "var(--font-ui)", minWidth: 28 }}>15%</span>
              <input
                type="range"
                min={15}
                max={100}
                value={Math.round(windowOpacity * 100)}
                onChange={(e) => setWindowOpacity(Number(e.target.value) / 100)}
                style={{ flex: 1, accentColor: "var(--zp-accent)", cursor: "pointer" }}
              />
              <span style={{ fontSize: 10, color: "var(--zp-text-3)", fontFamily: "var(--font-ui)", minWidth: 28, textAlign: "right" }}>100%</span>
            </div>
          </section>
        )}


        <section style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          <SectionHeader title="Line numbers" subtitle="How line numbers are rendered in the gutter." />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <StyleChip
              active={!lineNumbers}
              onClick={() => setLineNumbers(false)}
              icon="—"
              label="Hidden"
              desc="No numbers"
            />
            <StyleChip
              active={lineNumbers && lineNumberStyle === "on"}
              onClick={() => { setLineNumbers(true); setLineNumberStyle("on"); }}
              icon="1 2 3"
              label="Classic"
              desc="Absolute numbers"
            />
            <StyleChip
              active={lineNumbers && lineNumberStyle === "relative"}
              onClick={() => { setLineNumbers(true); setLineNumberStyle("relative"); }}
              icon="3 2 1"
              label="Relative"
              desc="Distance from cursor"
            />
          </div>
        </section>

        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, subtitle, trailing }: {
  title: string;
  subtitle?: string;
  trailing?: React.ReactNode;
}) {
  return (
    <div style={{
      display: "flex",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 12,
    }}>
      <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
        <span style={{
          fontFamily: "var(--font-ui)", fontSize: 13, fontWeight: 600,
          color: "var(--zp-text-1)", letterSpacing: "-0.005em",
        }}>
          {title}
        </span>
        {subtitle && (
          <span style={{
            fontFamily: "var(--font-ui)", fontSize: 11,
            color: "var(--zp-text-3)", lineHeight: 1.4,
          }}>
            {subtitle}
          </span>
        )}
      </div>
      {trailing}
    </div>
  );
}

function CloseButton({ onClick }: { onClick: () => void }) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title="Close (Esc)"
      style={{
        width: 28,
        height: 28,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        border: "1px solid transparent",
        borderColor: hover ? "var(--zp-border-strong)" : "transparent",
        background: hover ? "rgba(255,255,255,0.05)" : "transparent",
        color: hover ? "var(--zp-text-1)" : "var(--zp-text-3)",
        borderRadius: 8,
        cursor: "pointer",
        transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
        padding: 0,
      }}
    >
      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
        <path d="M2 2 L12 12 M12 2 L2 12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      </svg>
    </button>
  );
}

function StyleChip({ active, onClick, icon, label, desc }: {
  active: boolean; onClick: () => void;
  icon: string; label: string; desc: string;
}) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
        padding: "12px 18px",
        border: `1px solid ${active ? "var(--zp-accent)" : "var(--zp-border-strong)"}`,
        borderRadius: 10,
        background: active
          ? "var(--zp-accent-dim)"
          : hover
            ? "rgba(255,255,255,0.05)"
            : "rgba(255,255,255,0.025)",
        cursor: "pointer",
        transition: "border-color 180ms ease, background 180ms ease, box-shadow 180ms ease, transform 180ms ease",
        boxShadow: active
          ? "0 0 0 3px var(--zp-accent-dim), 0 6px 14px rgba(0,0,0,0.25)"
          : hover
            ? "0 4px 10px rgba(0,0,0,0.22)"
            : "0 1px 3px rgba(0,0,0,0.14)",
        transform: hover && !active ? "translateY(-1px)" : "translateY(0)",
        minWidth: 100,
      }}
    >
      <span style={{
        fontFamily: "var(--font-mono)", fontSize: 13,
        color: active ? "var(--zp-accent)" : "var(--zp-text-2)",
        letterSpacing: "0.06em",
        transition: "color 180ms ease",
      }}>
        {icon}
      </span>
      <span style={{
        fontFamily: "var(--font-ui)", fontSize: 12, fontWeight: 600,
        color: active ? "var(--zp-accent)" : "var(--zp-text-1)",
        transition: "color 180ms ease",
      }}>
        {label}
      </span>
      <span style={{ fontFamily: "var(--font-ui)", fontSize: 10, color: "var(--zp-text-3)" }}>
        {desc}
      </span>
    </button>
  );
}
