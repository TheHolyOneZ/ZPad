import { useEffect, useRef } from "react";

interface DiskChangeModalProps {
  open: boolean;
  filename: string;
  dirty: boolean;
  onReload: () => void;
  onKeep: () => void;
  onCancel: () => void;
}

export function DiskChangeModal({ open, filename, dirty, onReload, onKeep, onCancel }: DiskChangeModalProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const keepRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    keepRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        if (dirty) onCancel();
        else onKeep();
        return;
      }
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
        if (e.shiftKey && active === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, dirty, onCancel, onKeep]);

  if (!open) return null;

  const title = "File changed on disk";
  const body = dirty
    ? `"${filename}" was modified outside ZPad and you have unsaved changes. Reloading will discard your edits.`
    : `"${filename}" was modified outside ZPad.`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.45)" }}
      onClick={(e) => { if (e.target === e.currentTarget) { if (dirty) onCancel(); else onKeep(); } }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="diskchange-title"
        aria-describedby="diskchange-body"
        className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] p-5"
        style={{ width: 400, boxShadow: "var(--zp-shadow-2)" }}
      >
        <div
          id="diskchange-title"
          className="text-sm font-medium mb-1"
          style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
        >
          {title}
        </div>
        <div
          id="diskchange-body"
          className="text-xs mb-5"
          style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
        >
          {body}
        </div>
        <div className="flex gap-2 justify-end">
          {dirty ? (
            <>
              <button
                onClick={onCancel}
                className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
                style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
              >
                Cancel
              </button>
              <button
                onClick={onReload}
                className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
                style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
              >
                Reload (discard mine)
              </button>
              <button
                ref={keepRef}
                onClick={onKeep}
                className="px-4 py-1.5 rounded-lg text-xs transition-colors"
                style={{ background: "var(--zp-accent)", color: "#fff", fontFamily: "var(--font-ui)" }}
              >
                Keep mine
              </button>
            </>
          ) : (
            <>
              <button
                onClick={onReload}
                className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
                style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
              >
                Reload
              </button>
              <button
                ref={keepRef}
                onClick={onKeep}
                className="px-4 py-1.5 rounded-lg text-xs transition-colors"
                style={{ background: "var(--zp-accent)", color: "#fff", fontFamily: "var(--font-ui)" }}
              >
                Keep current
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
