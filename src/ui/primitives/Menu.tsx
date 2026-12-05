import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { enter } from "../../motion/motion";
import { Icon } from "./Icon";

export interface MenuAction {
  label: string;
  onSelect: () => void;
  disabled?: boolean;
  hint?: string;
  checked?: boolean;
  danger?: boolean;
}

export type MenuEntry = MenuAction | "sep" | null | false | undefined | "";

export function keyshortcuts(hint: string): string {
  return hint
    .replace(/⌃/g, "Control+")
    .replace(/⌥/g, "Alt+")
    .replace(/⇧/g, "Shift+")
    .replace(/⌘/g, "Meta+")
    .replace(/\bCtrl\b/g, "Control")
    .replace(/\bDel\b/g, "Delete")
    .replace(/\+\+/g, "+");
}

export function tidyEntries(entries: MenuEntry[]): Array<MenuAction | "sep"> {
  const out: Array<MenuAction | "sep"> = [];
  for (const e of entries) {
    if (!e) continue;
    if (e === "sep") {
      if (out.length === 0 || out[out.length - 1] === "sep") continue;
      out.push(e);
    } else {
      out.push(e);
    }
  }
  while (out[out.length - 1] === "sep") out.pop();
  return out;
}

export type MenuAnchor =
  | { kind: "point"; x: number; y: number }
  | { kind: "above"; rect: DOMRect };

interface MenuProps {
  anchor: MenuAnchor;
  entries: MenuEntry[];
  onClose: () => void;
  label?: string;
  minWidth?: number;
  maxHeight?: number;
  ignoreRef?: React.RefObject<HTMLElement | null>;
}

const EDGE = 6;

export function Menu({ anchor, entries, onClose, label, minWidth = 200, maxHeight, ignoreRef }: MenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const items = tidyEntries(entries);
  const [pos, setPos] = useState<{ left: number; top: number; up: boolean } | null>(null);
  const onCloseRef = useRef(onClose);
  const anchorKey =
    anchor.kind === "point"
      ? `p:${anchor.x}:${anchor.y}`
      : `a:${anchor.rect.left}:${anchor.rect.top}:${anchor.rect.right}`;

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    if (anchor.kind === "point") {
      const up = anchor.y + h > vh - EDGE && anchor.y - h > EDGE;
      const top = up ? anchor.y - h : Math.min(anchor.y, vh - h - EDGE);
      const left = Math.max(EDGE, Math.min(anchor.x, vw - w - EDGE));
      setPos({ left, top: Math.max(EDGE, top), up });
    } else {
      const left = Math.max(EDGE, Math.min(anchor.rect.right - w, vw - w - EDGE));
      const top = Math.max(EDGE, anchor.rect.top - h - 4);
      setPos({ left, top, up: true });
    }
  }, [anchorKey]);

  useLayoutEffect(() => {
    if (!pos) return;
    enter(ref.current, pos.up ? "menu-up" : "menu-down");
    const checked = ref.current?.querySelector<HTMLElement>('[aria-checked="true"]');
    const first = ref.current?.querySelector<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])');
    (checked ?? first)?.focus();
    checked?.scrollIntoView({ block: "nearest" });
  }, [pos]);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      const t = e.target as Node;
      if (ref.current?.contains(t) || ignoreRef?.current?.contains(t)) return;
      onCloseRef.current();
    }
    function onBlur() {
      onCloseRef.current();
    }
    document.addEventListener("mousedown", onDown, true);
    window.addEventListener("blur", onBlur);
    return () => {
      document.removeEventListener("mousedown", onDown, true);
      window.removeEventListener("blur", onBlur);
    };
  }, [ignoreRef]);

  function focusables() {
    return Array.from(ref.current?.querySelectorAll<HTMLElement>('[role^="menuitem"]:not([aria-disabled="true"])') ?? []);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    const list = focusables();
    const i = list.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape" || e.key === "Tab") {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === "ArrowDown") {
      e.preventDefault();
      list[(i + 1) % list.length]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      list[(i - 1 + list.length) % list.length]?.focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      list[0]?.focus();
    } else if (e.key === "End") {
      e.preventDefault();
      list[list.length - 1]?.focus();
    }
  }

  const hasChecks = items.some((it) => it !== "sep" && it.checked !== undefined);

  return createPortal(
    <div
      ref={ref}
      role="menu"
      aria-label={label}
      className="zp-menu"
      style={{
        left: pos?.left ?? -9999,
        top: pos?.top ?? -9999,
        minWidth,
        maxHeight: maxHeight ?? `calc(100vh - ${EDGE * 2}px)`,
        visibility: pos ? undefined : "hidden",
      }}
      onKeyDown={onKeyDown}
      onContextMenu={(e) => e.preventDefault()}
    >
      {items.map((it, i) =>
        it === "sep" ? (
          <div key={`sep-${i}`} role="separator" className="zp-menu-sep" />
        ) : (
          <button
            key={`${it.label}-${i}`}
            type="button"
            role={it.checked === undefined ? "menuitem" : "menuitemradio"}
            aria-checked={it.checked === undefined ? undefined : it.checked}
            aria-disabled={it.disabled || undefined}
            aria-keyshortcuts={it.hint ? keyshortcuts(it.hint) : undefined}
            tabIndex={-1}
            className={`zp-menu-item${it.danger ? " zp-menu-item-danger" : ""}`}
            onClick={() => {
              if (it.disabled) return;
              onClose();
              it.onSelect();
            }}
            onMouseEnter={(e) => {
              if (!it.disabled) e.currentTarget.focus();
            }}
          >
            {hasChecks && (
              <span className="zp-menu-check">{it.checked ? <Icon name="check" size={14} stroke={1.8} /> : null}</span>
            )}
            <span className="zp-menu-label">{it.label}</span>
            {it.hint && <span className="zp-menu-hint" aria-hidden="true">{it.hint}</span>}
          </button>
        ),
      )}
    </div>,
    document.body,
  );
}
