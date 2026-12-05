import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { gsap, reducedMotion } from "../motion/motion";
import { formatKeys } from "../util/keys";

interface Step {
  id: string;
  target?: string;
  pad?: number;
  side?: "top" | "bottom";
  title: string;
  body: ReactNode;
}

const K = ({ children }: { children: ReactNode }) => <kbd className="zp-kbd">{children}</kbd>;

function steps(mac: boolean): Step[] {
  const k = (combo: string) => formatKeys(combo, mac);
  return [
    {
      id: "welcome",
      title: "Welcome to ZPad",
      body: <>A quick look at where things are. It takes about half a minute, and <K>F1</K> brings it back later.</>,
    },
    {
      id: "tabs",
      target: "#zp-tabbar",
      pad: 2,
      side: "bottom",
      title: "Tabs and the menu",
      body: (
        <>
          Each file gets its own tab. <K>{k("Mod+N")}</K> opens a new one, <K>{k("Mod+W")}</K> closes it and <K>{k("Mod+Shift+T")}</K> brings
          back the last one you closed. The Z button holds Save, Save as and the rest of the menu.
        </>
      ),
    },
    {
      id: "editor",
      target: "#zp-editor-area",
      pad: -24,
      side: "bottom",
      title: "Editing",
      body: (
        <>
          <K>{k("Mod+F")}</K> finds and replaces, <K>{k("Mod+D")}</K> adds the next match to the selection and <K>{k("Mod+G")}</K> jumps to a
          line. Click a line number to select the whole line, or drag over several.
        </>
      ),
    },
    {
      id: "status",
      target: "#zp-statusbar",
      pad: 2,
      side: "top",
      title: "Status bar",
      body: <>Shows where the cursor is. Click Wrap, Numbers or Autosave to switch them, or the line ending and encoding to change how the file is saved.</>,
    },
    {
      id: "md",
      target: "#zp-md-pill",
      pad: 4,
      side: "top",
      title: "Markdown preview",
      body: <>Preview opens a live rendered view next to the text, with tables, math, diagrams and footnotes.</>,
    },
    {
      id: "pin",
      target: "#zp-pin-btn",
      pad: 4,
      side: "bottom",
      title: "Floating notes",
      body: <>Pins the current tab as a small window that stays above other apps. Edits go back to the tab. <K>{k("Mod+Shift+P")}</K></>,
    },
    {
      id: "done",
      title: "That's everything",
      body: <>Want to see every Markdown feature rendered? The showcase opens in a new tab, close it whenever you like.</>,
    },
  ];
}

const CARD_W = 320;
const GAP = 12;
const EDGE = 12;

interface OnboardingProps {
  isMac?: boolean;
  onFinish: () => void;
  onSkip: () => void;
}

export function Onboarding({ isMac = false, onFinish, onSkip }: OnboardingProps) {
  const STEPS = steps(isMac);
  const [index, setIndex] = useState(0);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [, setTick] = useState(0);
  const spotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const placed = useRef(false);
  const step = STEPS[index];
  const centered = !step.target || !rect;
  const last = index === STEPS.length - 1;

  useLayoutEffect(() => {
    if (!step.target) {
      setRect(null);
      return;
    }
    const el = document.querySelector(step.target);
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) {
      setRect(null);
      return;
    }
    const p = step.pad ?? 6;
    setRect(new DOMRect(r.left - p, r.top - p, r.width + p * 2, r.height + p * 2));
  }, [index, step.target, step.pad]);

  useEffect(() => {
    const onResize = () => setTick((t) => t + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  useLayoutEffect(() => {
    const spot = spotRef.current;
    if (!spot) return;
    const target = rect
      ? { x: rect.left, y: rect.top, width: rect.width, height: rect.height, outlineColor: "var(--zp-accent)" }
      : { x: window.innerWidth / 2, y: window.innerHeight / 2, width: 0, height: 0, outlineColor: "rgba(0,0,0,0)" };
    if (!placed.current || reducedMotion()) {
      gsap.set(spot, target);
      placed.current = true;
    } else {
      gsap.to(spot, { ...target, duration: 0.45, ease: "power3.inOut" });
    }
  }, [rect]);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (card && !reducedMotion()) {
      gsap.fromTo(card, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.3, delay: placed.current && rect ? 0.12 : 0 });
    }
    primaryRef.current?.focus({ preventScroll: true });
  }, [index]);

  function next() {
    if (last) onFinish();
    else setIndex((i) => i + 1);
  }

  function back() {
    setIndex((i) => Math.max(0, i - 1));
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        onSkip();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        next();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        back();
      }
    }
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  });

  let cardStyle: React.CSSProperties = {};
  if (!centered && rect) {
    const left = Math.max(EDGE, Math.min(rect.left + rect.width / 2 - CARD_W / 2, window.innerWidth - CARD_W - EDGE));
    const below = step.side !== "top";
    cardStyle = below
      ? { left, top: Math.min(rect.bottom + GAP, window.innerHeight - 220) }
      : { left, bottom: Math.max(EDGE, window.innerHeight - rect.top + GAP) };
    if (step.id === "editor") cardStyle = { left: rect.left + 32, top: rect.top + 32 };
  }

  return createPortal(
    <div className="zp-ob-layer" role="dialog" aria-modal="true" aria-labelledby="ob-title">
      <div style={{ position: "fixed", inset: 0, pointerEvents: "auto" }} />
      <div ref={spotRef} className="zp-ob-spot" style={{ outline: "2px solid transparent", outlineOffset: 0 }} />
      <div ref={cardRef} className={`zp-ob-card ${centered ? "zp-ob-card-center" : ""}`} style={cardStyle}>
        <div className="zp-ob-step">
          {index === 0 ? "Tour" : last ? "Done" : `${index} of ${STEPS.length - 2}`}
        </div>
        <h2 id="ob-title" className="zp-ob-title">{step.title}</h2>
        <p className="zp-ob-body">{step.body}</p>
        <div className="zp-ob-actions">
          {index === 0 ? (
            <button type="button" className="zp-btn zp-btn-quiet" onClick={onSkip}>Skip</button>
          ) : last ? (
            <button type="button" className="zp-btn zp-btn-quiet" onClick={onSkip}>Done</button>
          ) : (
            <button type="button" className="zp-btn zp-btn-quiet" onClick={back}>Back</button>
          )}
          <span className="zp-spacer" />
          {!centered && (
            <div className="zp-ob-progress" aria-hidden="true">
              {STEPS.slice(1, -1).map((s, i) => (
                <span key={s.id} data-on={i < index ? "" : undefined} />
              ))}
            </div>
          )}
          <button ref={primaryRef} type="button" className="zp-btn zp-btn-primary" onClick={next}>
            {index === 0 ? "Show me" : last ? "Open the showcase" : "Next"}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
