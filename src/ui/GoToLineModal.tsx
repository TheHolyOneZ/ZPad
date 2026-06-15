import { useEffect, useRef, useState } from "react";

interface GoToLineModalProps {
  maxLine: number;
  onGo: (line: number) => void;
  onClose: () => void;
}

export function GoToLineModal({ maxLine, onGo, onClose }: GoToLineModalProps) {
  const [value, setValue] = useState("");
  const [overMax, setOverMax] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
    inputRef.current?.select();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key === "Tab") {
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
  }, [onClose]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const n = parseInt(value, 10);
    if (isNaN(n) || n < 1) return;
    if (n > maxLine) {
      setOverMax(true);
      onGo(maxLine);
    } else {
      onGo(n);
    }
    onClose();
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center"
      style={{ paddingTop: "20vh" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="goto-title"
        className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] p-4"
        style={{ width: 320, boxShadow: "var(--zp-shadow-2)" }}
      >
        <div
          id="goto-title"
          className="text-sm font-medium mb-3"
          style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
        >
          Go to line <span style={{ color: "var(--zp-text-3)" }}>(1 – {maxLine})</span>
        </div>
        <form onSubmit={handleSubmit}>
          <input
            ref={inputRef}
            type="number"
            min={1}
            max={maxLine}
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              const n = parseInt(e.target.value, 10);
              setOverMax(!isNaN(n) && n > maxLine);
            }}
            className="w-full rounded-lg px-3 py-2 text-sm outline-none"
            style={{
              background: "rgba(255,255,255,0.07)",
              border: "1px solid var(--zp-border-strong)",
              color: "var(--zp-text-1)",
              fontFamily: "var(--font-mono)",
            }}
            placeholder="Line number…"
            onFocus={(e) => {
              e.currentTarget.style.outline = "2px solid var(--zp-accent)";
              e.currentTarget.style.borderColor = "transparent";
            }}
            onBlur={(e) => {
              e.currentTarget.style.outline = "";
              e.currentTarget.style.borderColor = "var(--zp-border-strong)";
            }}
          />
          {overMax && (
            <div
              role="status"
              className="mt-2 text-xs"
              style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
            >
              Maximum is {maxLine} — will jump to last line.
            </div>
          )}
          <div className="flex gap-2 mt-3 justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 rounded-lg text-xs transition-colors"
              style={{
                background: "var(--zp-accent)",
                color: "#fff",
                fontFamily: "var(--font-ui)",
                opacity: value && !isNaN(parseInt(value, 10)) ? 1 : 0.5,
              }}
            >
              Go
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
