import { useCallback, useRef } from "react";
import { useLayoutStore } from "../store/layoutStore";

interface PaneSplitterProps {
  splitId: string;
  direction: "row" | "column";
  containerRef: React.RefObject<HTMLDivElement | null>;
}

export function PaneSplitter({ splitId, direction, containerRef }: PaneSplitterProps) {
  const setRatio = useLayoutStore((s) => s.setRatio);
  const rafRef = useRef<number | null>(null);

  const onPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      e.preventDefault();
      e.stopPropagation();
      const handle = e.currentTarget;
      handle.setPointerCapture(e.pointerId);

      function onMove(ev: PointerEvent) {
        if (rafRef.current != null) cancelAnimationFrame(rafRef.current);
        rafRef.current = requestAnimationFrame(() => {
          const container = containerRef.current;
          if (!container) return;
          const rect = container.getBoundingClientRect();
          const ratio =
            direction === "row"
              ? (ev.clientX - rect.left) / rect.width
              : (ev.clientY - rect.top) / rect.height;
          setRatio(splitId, ratio);
        });
      }
      function onUp() {
        handle.releasePointerCapture(e.pointerId);
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        if (rafRef.current != null) {
          cancelAnimationFrame(rafRef.current);
          rafRef.current = null;
        }
      }
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
    },
    [containerRef, direction, setRatio, splitId],
  );

  const isRow = direction === "row";
  return (
    <div
      role="separator"
      aria-orientation={isRow ? "vertical" : "horizontal"}
      onPointerDown={onPointerDown}
      className="zp-pane-splitter shrink-0 relative group"
      style={{
        cursor: isRow ? "col-resize" : "row-resize",
        width: isRow ? 4 : "100%",
        height: isRow ? "100%" : 4,
        background: "var(--zp-border-hair)",
        zIndex: 5,
        touchAction: "none",
      }}
    >
      <div
        aria-hidden="true"
        className="absolute opacity-0 group-hover:opacity-100 transition-opacity"
        style={{
          background: "var(--zp-accent)",
          ...(isRow
            ? { left: 1, top: 0, bottom: 0, width: 2 }
            : { top: 1, left: 0, right: 0, height: 2 }),
        }}
      />
    </div>
  );
}
