import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";

interface OnboardingStep {
  id: string;
  targetSelector?: string;
  targetPadding?: number;
  tooltipPosition: "top" | "bottom" | "left" | "right" | "center";
  title: string;
  body: string;
  cta?: string;
}

const STEPS: OnboardingStep[] = [
  {
    id: "welcome",
    tooltipPosition: "center",
    title: "Welcome to ZPad",
    body: "A fast, native text editor built for focus. Let's take a 30-second tour.",
    cta: "Start tour",
  },
  {
    id: "tabbar",
    targetSelector: "#zp-tabbar",
    targetPadding: 4,
    tooltipPosition: "bottom",
    title: "Tabs",
    body: "Every file opens in its own tab. Ctrl+T to open a new one, Ctrl+W to close, Ctrl+Tab to cycle.",
  },
  {
    id: "editor",
    targetSelector: "#zp-editor-area",
    targetPadding: 0,
    tooltipPosition: "center",
    title: "Editor",
    body: "Powered by CodeMirror 6. Multi-cursor with Ctrl+D, go to line with Ctrl+G, word wrap with Alt+Z.",
  },
  {
    id: "statusbar",
    targetSelector: "#zp-statusbar",
    targetPadding: 4,
    tooltipPosition: "top",
    title: "Status Bar",
    body: "Click any pill to toggle options: word wrap, line numbers, auto-save, encoding, and font size.",
  },
  {
    id: "md",
    targetSelector: "#zp-md-pill",
    targetPadding: 8,
    tooltipPosition: "top",
    title: "Markdown Preview",
    body: "Click MD to open a live side-by-side preview. Supports math, Mermaid diagrams, callouts, footnotes and more.",
  },
  {
    id: "pin",
    targetSelector: "#zp-pin-btn",
    targetPadding: 8,
    tooltipPosition: "bottom",
    title: "Floating Pins",
    body: "Pin any buffer as an always-on-top sticky note — stays visible while you work in other apps. Press Ctrl+Shift+P.",
  },
  {
    id: "finish",
    tooltipPosition: "center",
    title: "You're all set.",
    body: "Here's ZPad's built-in Markdown Showcase — every feature rendered live. Close the tab whenever you're done.",
    cta: "Open Showcase",
  },
];

const GAP = 12;
const TOOLTIP_MAX_W = 320;
const VIEWPORT_PAD = 12;

function computeTooltipStyle(
  pos: OnboardingStep["tooltipPosition"],
  rect: DOMRect | null
): React.CSSProperties {
  if (pos === "center" || !rect) {
    return {};
  }

  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const clampX = (x: number) =>
    Math.max(VIEWPORT_PAD, Math.min(x, vw - TOOLTIP_MAX_W - VIEWPORT_PAD));
  const clampY = (y: number) =>
    Math.max(VIEWPORT_PAD, y);

  switch (pos) {
    case "bottom":
      return {
        top: clampY(rect.bottom + GAP),
        left: clampX(rect.left + rect.width / 2 - TOOLTIP_MAX_W / 2),
      };
    case "top":
      return {
        bottom: Math.max(VIEWPORT_PAD, vh - rect.top + GAP),
        left: clampX(rect.left + rect.width / 2 - TOOLTIP_MAX_W / 2),
      };
    case "right":
      return {
        top: clampY(rect.top + rect.height / 2 - 60),
        left: Math.min(rect.right + GAP, vw - TOOLTIP_MAX_W - VIEWPORT_PAD),
      };
    case "left":
      return {
        top: clampY(rect.top + rect.height / 2 - 60),
        right: Math.max(VIEWPORT_PAD, window.innerWidth - rect.left + GAP),
      };
  }
}

interface OnboardingProps {
  onFinish: () => void;
  onSkip: () => void;
}

export function Onboarding({ onFinish, onSkip }: OnboardingProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [spotlightRect, setSpotlightRect] = useState<DOMRect | null>(null);

  const step = STEPS[stepIndex];
  const isCenter = step.tooltipPosition === "center";
  const isLast = stepIndex === STEPS.length - 1;


  useLayoutEffect(() => {
    if (!step.targetSelector) {
      setSpotlightRect(null);
      return;
    }
    const el = document.querySelector(step.targetSelector);
    if (!el) { setSpotlightRect(null); return; }
    const pad = step.targetPadding ?? 6;
    const r = el.getBoundingClientRect();
    setSpotlightRect(new DOMRect(
      r.left - pad,
      r.top - pad,
      r.width + pad * 2,
      r.height + pad * 2,
    ));
  }, [stepIndex, step.targetSelector, step.targetPadding]);


  useEffect(() => {
    function handler(e: KeyboardEvent) {
      if (e.key === "Escape") { onSkip(); return; }
      if (e.key === "ArrowRight" || e.key === "Enter") {
        e.preventDefault();
        advance();
      }
    }
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);

  }, [stepIndex]);

  function advance() {
    if (isLast) { onFinish(); return; }
    setStepIndex((i) => i + 1);
  }

  const spotlightStyle: React.CSSProperties | undefined = spotlightRect
    ? {
        position: "fixed",
        left: spotlightRect.left,
        top: spotlightRect.top,
        width: spotlightRect.width,
        height: spotlightRect.height,
        borderRadius: 6,
        boxShadow: [
          "0 0 0 9999px rgba(0,0,0,0.65)",
          "0 0 0 2px rgba(122,162,255,0.55)",
          "0 0 32px rgba(122,162,255,0.25)",
        ].join(", "),
        pointerEvents: "none",
        zIndex: 9000,
        transition: "all 220ms cubic-bezier(0.22, 1, 0.36, 1)",
      }
    : undefined;

  const tooltipStyle = computeTooltipStyle(step.tooltipPosition, spotlightRect);

  const dots = (
    <div className="zp-ob-dots">
      {STEPS.map((s, i) => (
        <div
          key={s.id}
          className={`zp-ob-dot${i === stepIndex ? " zp-ob-dot-active" : i < stepIndex ? " zp-ob-dot-done" : ""}`}
        />
      ))}
    </div>
  );

  const panel = isCenter ? (
    <div
      key={step.id}
      className="zp-ob-welcome"
      onClick={(e) => e.stopPropagation()}
    >
      <div className="zp-ob-brand">Z</div>
      {dots}
      <div className="zp-ob-title-hero">{step.title}</div>
      <div className="zp-ob-body-center">{step.body}</div>
      <div className="zp-ob-buttons-center">
        <button className="zp-ob-btn-primary" onClick={advance}>
          {step.cta ?? "Next →"}
        </button>
        {!isLast && (
          <button className="zp-ob-btn-skip" onClick={onSkip}>Skip tour</button>
        )}
      </div>
    </div>
  ) : (
    <div
      key={step.id}
      className="zp-ob-panel"
      style={tooltipStyle}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="zp-ob-title">{step.title}</div>
      <div className="zp-ob-body">{step.body}</div>
      <div className="zp-ob-buttons">
        {dots}
        <div style={{ flex: 1 }} />
        <button className="zp-ob-btn-skip" onClick={onSkip}>Skip</button>
        <button className="zp-ob-btn-primary" onClick={advance}>
          {step.cta ?? "Next →"}
        </button>
      </div>
    </div>
  );

  return createPortal(
    <>

      <div className="zp-ob-overlay" />

      {spotlightStyle && <div style={spotlightStyle} aria-hidden="true" />}

      {panel}
    </>,
    document.body
  );
}
