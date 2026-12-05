import { gsap } from "gsap";
import { Flip } from "gsap/Flip";

gsap.registerPlugin(Flip);
gsap.defaults({ ease: "power3.out", duration: 0.22, overwrite: "auto" });

export { gsap, Flip };

export function reducedMotion(): boolean {
  return typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export type EnterPreset = "dialog" | "scrim" | "menu-down" | "menu-up" | "toast" | "panel";

const PRESETS: Record<EnterPreset, gsap.TweenVars> = {
  dialog: { opacity: 0, y: 10, scale: 0.985, duration: 0.26 },
  scrim: { opacity: 0, duration: 0.18, ease: "power1.out" },
  "menu-down": { opacity: 0, y: -4, scale: 0.98, duration: 0.16, transformOrigin: "top left" },
  "menu-up": { opacity: 0, y: 4, scale: 0.98, duration: 0.16, transformOrigin: "bottom right" },
  toast: { opacity: 0, x: 28, duration: 0.3 },
  panel: { opacity: 0, y: 6, duration: 0.24 },
};

export function enter(el: Element | null, preset: EnterPreset, extra?: gsap.TweenVars) {
  if (!el) return null;
  if (reducedMotion()) {
    gsap.set(el, { clearProps: "transform,opacity" });
    return null;
  }
  return gsap.from(el, { ...PRESETS[preset], ...extra, clearProps: "transform,opacity" });
}

export function leave(el: Element | null, vars: gsap.TweenVars, done: () => void) {
  if (!el || reducedMotion()) {
    done();
    return;
  }
  gsap.to(el, { ...vars, onComplete: done });
}
