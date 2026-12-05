import { Fragment, useLayoutEffect, useRef, useState } from "react";
import { gsap, reducedMotion } from "../motion/motion";
import { keyCaps } from "../util/keys";
import { useSettingsStore } from "../store/settingsStore";
import { fitHints, hintTop, HINT_BOTTOM } from "./hintsLayout";

interface EmptyStateOverlayProps {
  isMac: boolean;
}

const HINTS: Array<[combo: string, label: string]> = [
  ["Mod+N", "New tab"],
  ["Mod+O", "Open a file"],
  ["Mod+S", "Save"],
  ["Mod+F", "Find and replace"],
  ["Mod+Shift+O", "Recent files"],
  ["Mod+G", "Go to line"],
  ["Mod+Shift+F", "Search every open tab"],
  ["Mod+\\", "Split the editor"],
  ["Mod+Shift+P", "Pin as a floating note"],
  ["F11", "Focus mode"],
];

let playedOnce = false;

export function EmptyStateOverlay({ isMac }: EmptyStateOverlayProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const fontSize = useSettingsStore((s) => s.fontSize);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const top = hintTop(fontSize);

  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const measure = () => {
      const r = box.getBoundingClientRect();
      setSize((prev) => (prev && prev.w === Math.round(r.width) && prev.h === Math.round(r.height) ? prev : { w: Math.round(r.width), h: Math.round(r.height) }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  const fit = size ? fitHints(size.w, size.h, HINTS.length, top) : { rows: 0, foot: false };
  const visible = fit.rows > 0 || fit.foot;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !visible) return;
    if (playedOnce || reducedMotion()) {
      gsap.set(el, { autoAlpha: 1 });
      return;
    }
    playedOnce = true;
    const rows = el.querySelectorAll("[data-row]");
    const tl = gsap.timeline();
    tl.set(el, { autoAlpha: 1 })
      .from(rows, { autoAlpha: 0, y: 6, duration: 0.32, stagger: 0.035, ease: "power2.out" });
    return () => {
      tl.progress(1).kill();
    };
  }, [visible]);

  return (
    <div
      ref={boxRef}
      className="absolute inset-0 flex items-center justify-center"
      style={{ pointerEvents: "none", zIndex: 1, overflow: "hidden", paddingTop: top, paddingBottom: HINT_BOTTOM }}
      aria-hidden="true"
      data-hint-rows={fit.rows}
    >
      {visible && (
        <div ref={ref} className="zp-hints" style={{ visibility: "hidden" }}>
          {HINTS.slice(0, fit.rows).map(([combo, label]) => (
            <Fragment key={label}>
              <span className="zp-keys" data-row>
                {keyCaps(combo, isMac).map((k, i) => (
                  <kbd key={i} className="zp-kbd">{k}</kbd>
                ))}
              </span>
              <span data-row>{label}</span>
            </Fragment>
          ))}
          {fit.foot && (
            <span className={`zp-hints-foot${fit.rows === 0 ? " zp-hints-foot-only" : ""}`} data-row>
              Start typing, or drop a file anywhere in the window.
            </span>
          )}
        </div>
      )}
    </div>
  );
}
