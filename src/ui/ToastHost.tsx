import { useEffect, useState } from "react";
import { useToastStore, type Toast, type ToastKind } from "../store/toastStore";

const STRIPE_COLOR: Record<ToastKind, string> = {
  error: "#ff6b6b",
  success: "#7fd1a8",
  info: "#7aa2ff",
  warning: "#f0b36e",
};

const TRANSITION_MS = 160;

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);

  return (
    <div
      className="fixed z-[60] flex flex-col gap-2 pointer-events-none"
      style={{ right: 16, bottom: 16, maxWidth: 360 }}
      aria-live="polite"
      aria-atomic="false"
    >
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} />
      ))}
    </div>
  );
}

function ToastCard({ toast }: { toast: Toast }) {
  const dismissToast = useToastStore((s) => s.dismissToast);
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {

    const raf = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  function handleDismiss() {
    setLeaving(true);
    setTimeout(() => dismissToast(toast.id), TRANSITION_MS);
  }

  const stripe = STRIPE_COLOR[toast.kind];

  return (
    <div
      role={toast.kind === "error" || toast.kind === "warning" ? "alert" : "status"}
      className="zp-glass-2 rounded-xl border border-[var(--zp-border-strong)] pointer-events-auto overflow-hidden"
      style={{
        boxShadow: "var(--zp-shadow-2)",
        width: 340,
        opacity: visible && !leaving ? 1 : 0,
        transform: visible && !leaving ? "translateX(0)" : "translateX(16px)",
        transition: `opacity ${TRANSITION_MS}ms ease-out, transform ${TRANSITION_MS}ms ease-out`,
      }}
    >
      <div className="flex">
        <div style={{ width: 3, background: stripe, flexShrink: 0 }} aria-hidden="true" />
        <div className="flex-1 min-w-0 p-3 pr-2">
          <div className="flex items-start gap-2">
            <div className="flex-1 min-w-0">
              <div
                className="text-sm font-medium"
                style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
              >
                {toast.title}
              </div>
              {toast.message && (
                <div
                  className="text-xs mt-1 break-words"
                  style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
                >
                  {toast.message}
                </div>
              )}
              {toast.action && (
                <button
                  onClick={() => {
                    toast.action?.onClick();
                    handleDismiss();
                  }}
                  className="mt-2 px-2.5 py-1 rounded-md text-xs hover:bg-white/8 transition-colors"
                  style={{
                    background: "rgba(122,162,255,0.12)",
                    color: "var(--zp-accent)",
                    fontFamily: "var(--font-ui)",
                  }}
                >
                  {toast.action.label}
                </button>
              )}
            </div>
            <button
              onClick={handleDismiss}
              aria-label="Dismiss notification"
              className="shrink-0 w-6 h-6 flex items-center justify-center rounded-md hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
            >
              <svg width="12" height="12" viewBox="0 0 12 12" fill="none" aria-hidden="true">
                <path
                  d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
