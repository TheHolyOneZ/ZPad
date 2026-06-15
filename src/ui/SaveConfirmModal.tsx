import { useEffect, useRef } from "react";

interface SaveConfirmModalProps {
  title: string;
  onSave: () => void;
  onDiscard: () => void;
  onCancel: () => void;
}

export function SaveConfirmModal({ title, onSave, onDiscard, onCancel }: SaveConfirmModalProps) {
  const saveRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    saveRef.current?.focus();
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { e.preventDefault(); onCancel(); return; }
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
  }, [onCancel]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,0.45)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onCancel(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="saveconfirm-title"
        aria-describedby="saveconfirm-body"
        className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] p-5"
        style={{ width: 360, boxShadow: "var(--zp-shadow-2)" }}
      >
        <div
          id="saveconfirm-title"
          className="text-sm font-medium mb-1"
          style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
        >
          Save to disk?
        </div>
        <div
          id="saveconfirm-body"
          className="text-xs mb-5"
          style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
        >
          "{title}" has unsaved changes. Your edits are always kept in ZPad — save to also write them to the file on disk.
        </div>
        <div className="flex gap-2 justify-end">
          <button
            onClick={onCancel}
            className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
            style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
          >
            Cancel
          </button>
          <button
            onClick={onDiscard}
            className="px-3 py-1.5 rounded-lg text-xs hover:bg-white/8 transition-colors"
            style={{ color: "var(--zp-text-2)", fontFamily: "var(--font-ui)" }}
          >
            Keep unsaved
          </button>
          <button
            ref={saveRef}
            onClick={onSave}
            className="px-4 py-1.5 rounded-lg text-xs transition-colors"
            style={{ background: "var(--zp-accent)", color: "#fff", fontFamily: "var(--font-ui)" }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
