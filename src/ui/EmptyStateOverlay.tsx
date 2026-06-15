import { useEffect, useState } from "react";

interface EmptyStateOverlayProps {
  isMac: boolean;
}

const HINTS: Array<[shortcut: string, label: string]> = [
  ["{mod}+N", "New tab"],
  ["{mod}+O", "Open file"],
  ["{mod}+S", "Save"],
  ["{mod}+F", "Find"],
  ["{mod}+Shift+P", "Pin to screen"],
  ["{mod}+\\", "Split pane (vertical)"],
  ["{mod}+Shift+\\", "Split pane (horizontal)"],
  ["{mod}+Shift+W", "Close active pane"],
  ["{mod}+Alt+←/→/↑/↓", "Focus neighbor pane"],
  ["[file:path]", "Link to a file"],
  ["F11", "Distraction-free"],
];

export function EmptyStateOverlay({ isMac }: EmptyStateOverlayProps) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const r = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(r);
  }, []);

  const mod = isMac ? "⌘" : "Ctrl";

  return (
    <div
      className="absolute inset-0 flex items-center justify-center"
      style={{
        pointerEvents: "none",
        zIndex: 1,
        opacity: visible ? 1 : 0,
        transition: "opacity 160ms ease-out",
      }}
      aria-hidden="true"
    >
      <div
        className="flex flex-col gap-1.5"
        style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-mono)" }}
      >
        {HINTS.map(([shortcut, label]) => (
          <div key={label} className="flex items-center gap-3 text-xs">
            <span
              className="px-1.5 py-0.5 rounded text-[10px] tabular-nums"
              style={{
                background: "rgba(255,255,255,0.04)",
                border: "1px solid var(--zp-border-hair)",
                minWidth: 90,
                textAlign: "center",
              }}
            >
              {shortcut.replace("{mod}", mod)}
            </span>
            <span>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
