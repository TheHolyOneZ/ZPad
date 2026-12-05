import { useEffect, useLayoutEffect, useRef, type ReactNode, type RefObject } from "react";
import { createPortal } from "react-dom";
import { enter } from "../../motion/motion";

const stack: number[] = [];
let nextId = 1;

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

interface DialogProps {
  onClose: () => void;
  label?: string;
  labelledBy?: string;
  describedBy?: string;
  width?: number | string;
  placement?: "center" | "top";
  initialFocus?: RefObject<HTMLElement | null>;
  closeOnScrim?: boolean;
  className?: string;
  role?: "dialog" | "alertdialog";
  children: ReactNode;
}

export function Dialog({
  onClose,
  label,
  labelledBy,
  describedBy,
  width = 380,
  placement = "center",
  initialFocus,
  closeOnScrim = true,
  className = "",
  role = "dialog",
  children,
}: DialogProps) {
  const scrimRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    enter(scrimRef.current, "scrim");
    enter(panelRef.current, placement === "top" ? "panel" : "dialog");
  }, [placement]);

  useEffect(() => {
    const id = nextId++;
    idRef.current = id;
    stack.push(id);
    const previous = document.activeElement as HTMLElement | null;
    const target = initialFocus?.current ?? panelRef.current?.querySelector<HTMLElement>(FOCUSABLE) ?? panelRef.current;
    target?.focus();

    function onKey(e: KeyboardEvent) {
      if (stack[stack.length - 1] !== idRef.current) return;
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key !== "Tab") return;
      const root = panelRef.current;
      if (!root) return;
      const items = Array.from(root.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || !root.contains(active))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && (active === last || !root.contains(active))) {
        e.preventDefault();
        first.focus();
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      const i = stack.indexOf(id);
      if (i !== -1) stack.splice(i, 1);
      if (previous && document.contains(previous)) previous.focus();
    };
  }, []);

  return createPortal(
    <div
      ref={scrimRef}
      className={`zp-scrim ${placement === "top" ? "zp-scrim-top" : ""}`}
      onMouseDown={(e) => {
        if (closeOnScrim && e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        role={role}
        aria-modal="true"
        aria-label={label}
        aria-labelledby={labelledBy}
        aria-describedby={describedBy}
        tabIndex={-1}
        className={`zp-dialog ${className}`}
        style={{ width }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
