import { useLayoutEffect, useRef } from "react";
import { useToastStore, type Toast, type ToastKind } from "../store/toastStore";
import { Flip, enter, gsap, leave, reducedMotion } from "../motion/motion";
import { Icon, type IconName } from "./primitives/Icon";

const KIND: Record<ToastKind, { icon: IconName; color: string }> = {
  error: { icon: "error", color: "var(--zp-danger)" },
  success: { icon: "success", color: "var(--zp-success)" },
  info: { icon: "info", color: "var(--zp-info)" },
  warning: { icon: "alert", color: "var(--zp-warning)" },
};

export function ToastHost() {
  const toasts = useToastStore((s) => s.toasts);
  const hostRef = useRef<HTMLDivElement>(null);
  const flipState = useRef<Flip.FlipState | null>(null);

  useLayoutEffect(() => {
    const state = flipState.current;
    flipState.current = null;
    if (!state || reducedMotion()) return;
    Flip.from(state, { duration: 0.3, ease: "power3.out", targets: hostRef.current?.querySelectorAll("[data-toast]") });
  }, [toasts]);

  function captureLayout() {
    const els = hostRef.current?.querySelectorAll("[data-toast]");
    if (els && els.length) flipState.current = Flip.getState(els);
  }

  return (
    <div ref={hostRef} className="zp-toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <ToastCard key={t.id} toast={t} beforeRemove={captureLayout} />
      ))}
    </div>
  );
}

function ToastCard({ toast, beforeRemove }: { toast: Toast; beforeRemove: () => void }) {
  const dismissToast = useToastStore((s) => s.dismissToast);
  const ref = useRef<HTMLDivElement>(null);
  const leaving = useRef(false);
  const kind = KIND[toast.kind];

  useLayoutEffect(() => {
    enter(ref.current, "toast");
  }, []);

  useLayoutEffect(() => {
    if (!toast.durationMs) return;
    const el = ref.current;
    if (!el) return;
    const timer = gsap.delayedCall(toast.durationMs / 1000, () => handleDismiss());
    const pause = () => timer.pause();
    const resume = () => timer.resume();
    el.addEventListener("mouseenter", pause);
    el.addEventListener("mouseleave", resume);
    return () => {
      timer.kill();
      el.removeEventListener("mouseenter", pause);
      el.removeEventListener("mouseleave", resume);
    };
  }, [toast.durationMs]);

  function handleDismiss() {
    if (leaving.current) return;
    leaving.current = true;
    leave(ref.current, { autoAlpha: 0, x: 28, duration: 0.2, ease: "power2.in" }, () => {
      beforeRemove();
      dismissToast(toast.id);
    });
  }

  return (
    <div
      ref={ref}
      data-toast
      role={toast.kind === "error" || toast.kind === "warning" ? "alert" : "status"}
      className="zp-toast"
    >
      <Icon name={kind.icon} size={17} className="zp-toast-icon" style={{ color: kind.color }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="zp-toast-title">{toast.title}</div>
        {toast.message && <div className="zp-toast-msg">{toast.message}</div>}
        {toast.action && (
          <button
            type="button"
            className="zp-btn"
            onClick={() => {
              toast.action?.onClick();
              handleDismiss();
            }}
          >
            {toast.action.label}
          </button>
        )}
      </div>
      <button type="button" className="zp-close" onClick={handleDismiss} aria-label="Dismiss">
        <Icon name="x" size={13} />
      </button>
    </div>
  );
}
