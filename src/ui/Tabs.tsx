import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { useBufferStore, type Buffer } from "../store/bufferStore";
import { useLayoutStore } from "../store/layoutStore";
import { gsap, reducedMotion } from "../motion/motion";
import { Icon } from "./primitives/Icon";
import { Menu, type MenuAnchor, type MenuEntry } from "./primitives/Menu";
import { formatKeys } from "../util/keys";

function WindowControls() {
  const win = getCurrentWindow();
  const [maximized, setMaximized] = useState(false);

  useEffect(() => {
    let alive = true;
    const check = () => {
      win.isMaximized().then((m) => { if (alive) setMaximized(m); }).catch(() => {});
    };
    check();
    const unlisten = win.onResized(check);
    return () => {
      alive = false;
      unlisten.then((fn) => fn());
    };
  }, [win]);

  return (
    <div className="flex items-stretch shrink-0">
      <button type="button" className="zp-iconbtn zp-winbtn" onClick={() => win.minimize()} title="Minimize" aria-label="Minimize" tabIndex={-1}>
        <Icon name="minimize" size={14} stroke={1.2} />
      </button>
      <button
        type="button"
        className="zp-iconbtn zp-winbtn"
        onClick={() => win.toggleMaximize()}
        title={maximized ? "Restore" : "Maximize"}
        aria-label={maximized ? "Restore" : "Maximize"}
        tabIndex={-1}
      >
        <Icon name={maximized ? "restore" : "maximize"} size={13} stroke={1.2} />
      </button>
      <button type="button" className="zp-iconbtn zp-winbtn zp-winbtn-close" onClick={() => win.close()} title="Close" aria-label="Close window" tabIndex={-1}>
        <Icon name="x" size={14} stroke={1.2} />
      </button>
    </div>
  );
}

function ZMark() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3.5 3.5h9l-9 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3.5 12.5h9" stroke="var(--zp-accent)" strokeWidth="2.4" strokeLinecap="round" />
    </svg>
  );
}

function DirtyDot({ on }: { on: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(on);
  const mounted = useRef(false);

  useLayoutEffect(() => {
    if (on) setShown(true);
  }, [on]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    if (!el) return;
    if (reducedMotion()) {
      if (!on) setShown(false);
      return;
    }
    if (on) {
      gsap.fromTo(el, { scale: 0 }, { scale: 1, duration: 0.28, ease: "back.out(2.2)" });
    } else {
      gsap.to(el, { scale: 0, duration: 0.24, ease: "power2.in", onComplete: () => setShown(false) });
    }
  }, [on, shown]);

  return shown ? <span ref={ref} className="zp-tab-dot" aria-hidden="true" /> : null;
}

interface TabItemProps {
  buf: Buffer;
  isActive: boolean;
  isLinked: boolean;
  index: number;
  animateIn: boolean;
  onActivate: () => void;
  onClose: () => void;
  onContextMenu: (e: React.MouseEvent, buf: Buffer, index: number) => void;
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  onKeyDown: (e: React.KeyboardEvent, index: number) => void;
  onFocusPin?: () => void;
  tabRef: (el: HTMLDivElement | null) => void;
}

function TabItem({
  buf, isActive, isLinked, index, animateIn, onActivate, onClose, onContextMenu,
  onDragStart, onDrop, onKeyDown, onFocusPin, tabRef,
}: TabItemProps) {
  const localRef = useRef<HTMLDivElement | null>(null);

  useLayoutEffect(() => {
    if (!animateIn || reducedMotion() || !localRef.current) return;
    gsap.from(localRef.current, { autoAlpha: 0, y: -8, duration: 0.24, clearProps: "opacity,visibility,transform" });
  }, []);

  return (
    <div
      ref={(el) => {
        localRef.current = el;
        tabRef(el);
      }}
      role="tab"
      aria-selected={isActive}
      id={`tab-${buf.id}`}
      tabIndex={isActive ? 0 : -1}
      draggable
      data-dirty={buf.isDirty && !isLinked ? "" : undefined}
      data-recovered={buf.isRecovered ? "" : undefined}
      className="zp-tab"
      title={buf.path ?? buf.title}
      onDragStart={(e) => onDragStart(e, index)}
      onDrop={(e) => onDrop(e, index)}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
      }}
      onMouseDown={(e) => {
        if (e.button === 1) {
          e.preventDefault();
          onClose();
        }
      }}
      onClick={onActivate}
      onKeyDown={(e) => onKeyDown(e, index)}
      onContextMenu={(e) => {
        e.preventDefault();
        onContextMenu(e, buf, index);
      }}
    >
      {isLinked && (
        <button
          type="button"
          className="zp-tab-link"
          title="Pinned as a floating note. Click to bring it forward."
          aria-label="Show linked pin"
          onClick={(e) => {
            e.stopPropagation();
            onFocusPin?.();
          }}
        >
          <Icon name="link" size={13} />
        </button>
      )}
      <span className="zp-tab-title">{buf.title}</span>
      <button
        type="button"
        className="zp-tab-close"
        tabIndex={-1}
        aria-label={`Close ${buf.title}${buf.isDirty ? " (unsaved changes)" : ""}`}
        title={buf.isDirty ? "Unsaved changes. Click to close." : `Close (${formatKeys("Mod+W")})`}
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
      >
        <DirtyDot on={buf.isDirty && !isLinked} />
        <Icon name="x" size={12} stroke={1.7} />
      </button>
    </div>
  );
}

interface TabsProps {
  onOpenFile: () => void;
  onNewTab: () => void;
  onSave: () => void;
  onSaveAs: () => void;
  onCloseBuffer: (id: string) => void;
  onCloseOthers?: (keepId: string) => void;
  onCloseLeft?: (fromIndex: number) => void;
  onCloseRight?: (fromIndex: number) => void;
  onCloseAll?: () => void;
  onShowRecent?: () => void;
  onPinTab?: () => void;
  onNewPin?: () => void;
  onShowAppearance?: () => void;
  onCompare?: () => void;
  onGoToLine?: () => void;
  onSearchAll?: () => void;
  onToggleFocus?: () => void;
  onQuit?: () => void;
  pinLockedBuffers?: Set<string>;
  onFocusPinForBuffer?: (bufferId: string) => void;
  hideTabList?: boolean;
  paneCount?: number;
  isMac?: boolean;
  onCloseActivePane?: () => void;
  onReplayOnboarding?: () => void;
  onOpenAbout?: () => void;
}

export function Tabs({
  onOpenFile, onNewTab, onSave, onSaveAs, onCloseBuffer,
  onCloseOthers, onCloseLeft, onCloseRight, onCloseAll,
  onShowRecent, onPinTab, onNewPin, onShowAppearance, onCompare,
  onGoToLine, onSearchAll, onToggleFocus, onQuit,
  pinLockedBuffers, onFocusPinForBuffer,
  hideTabList = false,
  paneCount = 1,
  isMac = false,
  onCloseActivePane,
  onReplayOnboarding,
  onOpenAbout,
}: TabsProps) {
  const { buffers, activeId, setActive, reorderBuffers } = useBufferStore();
  const dragIndexRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const indicatorRef = useRef<HTMLDivElement>(null);
  const markRef = useRef<HTMLButtonElement>(null);
  const tabRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const seenTabs = useRef<Set<string> | null>(null);
  const indicatorPlaced = useRef(false);
  const [overflow, setOverflow] = useState({ left: false, right: false });
  const [menu, setMenu] = useState<{ anchor: MenuAnchor; entries: MenuEntry[]; label: string } | null>(null);

  if (seenTabs.current === null) seenTabs.current = new Set(buffers.map((b) => b.id));

  function focusTab(id: string) {
    setActive(id);
    requestAnimationFrame(() => tabRefs.current.get(id)?.focus());
  }

  function handleTabKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next = buffers[(index + dir + buffers.length) % buffers.length];
      if (next) focusTab(next.id);
    } else if (e.key === "Home" && buffers[0]) {
      e.preventDefault();
      focusTab(buffers[0].id);
    } else if (e.key === "End" && buffers.length) {
      e.preventDefault();
      focusTab(buffers[buffers.length - 1].id);
    } else if (e.key === "Delete") {
      e.preventDefault();
      onCloseBuffer(buffers[index].id);
    }
  }

  useLayoutEffect(() => {
    const ind = indicatorRef.current;
    const el = activeId ? tabRefs.current.get(activeId) : undefined;
    if (!ind) return;
    if (!el) {
      gsap.set(ind, { autoAlpha: 0 });
      return;
    }
    const vars = { x: el.offsetLeft, scaleX: el.offsetWidth / 100, autoAlpha: 1 };
    if (!indicatorPlaced.current || reducedMotion()) {
      gsap.set(ind, vars);
      indicatorPlaced.current = true;
    } else {
      gsap.to(ind, { ...vars, duration: 0.32, ease: "power3.out" });
    }
    el.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [activeId, buffers, hideTabList]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    function update() {
      if (!el) return;
      setOverflow({
        left: el.scrollLeft > 1,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      });
      const ind = indicatorRef.current;
      const act = useBufferStore.getState().activeId;
      const tab = act ? tabRefs.current.get(act) : undefined;
      if (ind && tab) gsap.set(ind, { x: tab.offsetLeft, scaleX: tab.offsetWidth / 100 });
    }
    function onWheel(e: WheelEvent) {
      if (!el) return;
      e.preventDefault();
      el.scrollLeft += e.deltaY + e.deltaX;
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    el.addEventListener("wheel", onWheel, { passive: false });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      el.removeEventListener("wheel", onWheel);
      ro.disconnect();
    };
  }, [buffers.length, hideTabList]);

  useEffect(() => {
    for (const b of buffers) seenTabs.current?.add(b.id);
  });

  function handleDrop(e: React.DragEvent, toIndex: number) {
    e.preventDefault();
    const from = dragIndexRef.current;
    dragIndexRef.current = null;
    if (from == null || from === toIndex) return;
    reorderBuffers(from, toIndex);
  }

  function openTabMenu(e: React.MouseEvent, buf: Buffer, index: number) {
    const total = buffers.length;
    setMenu({
      label: `Tab ${buf.title}`,
      anchor: { kind: "point", x: e.clientX, y: e.clientY },
      entries: [
        { label: "Close", hint: formatKeys("Mod+W"), onSelect: () => onCloseBuffer(buf.id) },
        { label: "Close others", disabled: total < 2, onSelect: () => onCloseOthers?.(buf.id) },
        { label: "Close tabs to the left", disabled: index === 0, onSelect: () => onCloseLeft?.(index) },
        { label: "Close tabs to the right", disabled: index >= total - 1, onSelect: () => onCloseRight?.(index) },
        { label: "Close all", onSelect: () => onCloseAll?.() },
        "sep",
        { label: "Split right", hint: formatKeys("Mod+\\"), disabled: paneCount >= 4, onSelect: () => useLayoutStore.getState().splitActive("row") },
        { label: "Split down", hint: formatKeys("Mod+Shift+\\"), disabled: paneCount >= 4, onSelect: () => useLayoutStore.getState().splitActive("column") },
        "sep",
        {
          label: "Copy file path",
          disabled: !buf.path,
          onSelect: () => {
            if (buf.path) navigator.clipboard.writeText(buf.path).catch(() => {});
          },
        },
      ],
    });
  }

  function openAppMenu() {
    const rect = markRef.current?.getBoundingClientRect();
    if (!rect) return;
    setMenu({
      label: "ZPad menu",
      anchor: { kind: "point", x: rect.left, y: rect.bottom + 4 },
      entries: [
        { label: "New tab", hint: formatKeys("Mod+N"), onSelect: onNewTab },
        { label: "Open file…", hint: formatKeys("Mod+O"), onSelect: onOpenFile },
        onShowRecent && { label: "Recent files…", hint: formatKeys("Mod+Shift+O"), onSelect: onShowRecent },
        "sep",
        { label: "Save", hint: formatKeys("Mod+S"), onSelect: onSave },
        { label: "Save as…", hint: formatKeys("Mod+Shift+S"), onSelect: onSaveAs },
        "sep",
        onSearchAll && { label: "Search all tabs…", hint: formatKeys("Mod+Shift+F"), onSelect: onSearchAll },
        onGoToLine && { label: "Go to line…", hint: formatKeys("Mod+G"), onSelect: onGoToLine },
        onCompare && { label: "Compare with file…", onSelect: onCompare },
        "sep",
        onPinTab && { label: "Pin this tab as a note", hint: formatKeys("Mod+Shift+P"), onSelect: onPinTab },
        onNewPin && { label: "New floating note", onSelect: onNewPin },
        { label: "Split right", hint: formatKeys("Mod+\\"), disabled: paneCount >= 4, onSelect: () => useLayoutStore.getState().splitActive("row") },
        { label: "Split down", hint: formatKeys("Mod+Shift+\\"), disabled: paneCount >= 4, onSelect: () => useLayoutStore.getState().splitActive("column") },
        paneCount > 1 && onCloseActivePane && { label: "Close active pane", hint: formatKeys("Mod+Shift+W"), onSelect: onCloseActivePane },
        "sep",
        onShowAppearance && { label: "Appearance…", onSelect: onShowAppearance },
        onToggleFocus && { label: "Focus mode", hint: "F11", onSelect: onToggleFocus },
        onReplayOnboarding && { label: "Take the tour", hint: "F1", onSelect: onReplayOnboarding },
        onOpenAbout && { label: "About ZPad", onSelect: onOpenAbout },
        "sep",
        onQuit && { label: "Quit", hint: formatKeys("Mod+Q"), onSelect: onQuit },
      ],
    });
  }

  return (
    <>
      <div id="zp-tabbar" className="zp-titlebar zp-glass-1" data-tauri-drag-region>
        {isMac && <div className="shrink-0" style={{ width: 72 }} data-tauri-drag-region />}
        <div className="flex items-center px-1.5 shrink-0" data-tauri-drag-region>
          <button
            ref={markRef}
            type="button"
            className="zp-mark"
            title="Menu"
            aria-label="ZPad menu"
            aria-haspopup="menu"
            aria-expanded={menu?.label === "ZPad menu"}
            onMouseDown={(e) => e.stopPropagation()}
            onClick={() => (menu?.label === "ZPad menu" ? setMenu(null) : openAppMenu())}
          >
            <ZMark />
          </button>
        </div>

        {hideTabList ? (
          <div className="flex-1" data-tauri-drag-region />
        ) : (
          <div className="relative flex min-w-0 flex-1 items-stretch" data-tauri-drag-region>
            <div ref={scrollRef} role="tablist" aria-label="Open tabs" className="zp-tablist">
              {buffers.map((buf, i) => (
                <TabItem
                  key={buf.id}
                  buf={buf}
                  isActive={buf.id === activeId}
                  isLinked={pinLockedBuffers?.has(buf.id) ?? false}
                  index={i}
                  animateIn={!seenTabs.current?.has(buf.id)}
                  tabRef={(el) => {
                    if (el) tabRefs.current.set(buf.id, el);
                    else tabRefs.current.delete(buf.id);
                  }}
                  onActivate={() => setActive(buf.id)}
                  onClose={() => onCloseBuffer(buf.id)}
                  onContextMenu={openTabMenu}
                  onDragStart={(e, index) => {
                    dragIndexRef.current = index;
                    e.dataTransfer.effectAllowed = "move";
                  }}
                  onDrop={handleDrop}
                  onKeyDown={handleTabKeyDown}
                  onFocusPin={() => onFocusPinForBuffer?.(buf.id)}
                />
              ))}
              <button
                id="zp-new-tab-btn"
                type="button"
                className="zp-iconbtn zp-tab-new"
                onClick={onNewTab}
                title={`New tab (${formatKeys("Mod+N")})`}
                aria-label="New tab"
              >
                <Icon name="plus" size={15} />
              </button>
              <div ref={indicatorRef} className="zp-tab-indicator" aria-hidden="true" />
            </div>
            {overflow.left && (
              <div aria-hidden="true" className="zp-tab-fade" style={{ left: 0, background: "linear-gradient(to right, var(--zp-glass-1-solid), transparent)" }} />
            )}
            {overflow.right && (
              <div aria-hidden="true" className="zp-tab-fade" style={{ right: 0, background: "linear-gradient(to left, var(--zp-glass-1-solid), transparent)" }} />
            )}
            <div className="min-w-6 flex-1" data-tauri-drag-region />
          </div>
        )}

        <div className="zp-toolgroup zp-narrow-2">
          <button type="button" className="zp-textbtn" onClick={onOpenFile} title={`Open file (${formatKeys("Mod+O")})`}>
            Open
          </button>
          {onShowRecent && (
            <button type="button" className="zp-textbtn" onClick={onShowRecent} title={`Recent files (${formatKeys("Mod+Shift+O")})`}>
              Recent
            </button>
          )}
        </div>

        <div className="zp-toolgroup zp-narrow-1">
          {onPinTab && (
            <button id="zp-pin-btn" type="button" className="zp-iconbtn" onClick={onPinTab} title={`Pin this tab as a floating note (${formatKeys("Mod+Shift+P")})`} aria-label="Pin this tab as a floating note">
              <Icon name="pin" />
            </button>
          )}
          {onNewPin && (
            <button type="button" className="zp-iconbtn" onClick={onNewPin} title="New empty floating note" aria-label="New empty floating note">
              <Icon name="pinPlus" />
            </button>
          )}
        </div>

        <div className="zp-toolgroup zp-narrow-1">
          {onCompare && (
            <button type="button" className="zp-iconbtn" onClick={onCompare} title="Compare with a file on disk" aria-label="Compare with a file on disk">
              <Icon name="compare" />
            </button>
          )}
          <button
            type="button"
            className="zp-iconbtn"
            onClick={() => useLayoutStore.getState().splitActive("row")}
            disabled={paneCount >= 4}
            title={paneCount >= 4 ? "Four panes is the limit" : `Split right (${formatKeys("Mod+\\")})`}
            aria-label="Split right"
          >
            <Icon name="splitRight" />
          </button>
          <button
            type="button"
            className="zp-iconbtn"
            onClick={() => useLayoutStore.getState().splitActive("column")}
            disabled={paneCount >= 4}
            title={paneCount >= 4 ? "Four panes is the limit" : `Split down (${formatKeys("Mod+Shift+\\")})`}
            aria-label="Split down"
          >
            <Icon name="splitDown" />
          </button>
          {paneCount > 1 && onCloseActivePane && (
            <button type="button" className="zp-iconbtn" onClick={onCloseActivePane} title={`Close active pane (${formatKeys("Mod+Shift+W")})`} aria-label="Close active pane">
              <Icon name="closePane" />
            </button>
          )}
        </div>

        <div className="zp-toolgroup zp-narrow-2">
          {onShowAppearance && (
            <button type="button" className="zp-iconbtn" onClick={onShowAppearance} title="Appearance" aria-label="Appearance">
              <Icon name="palette" />
            </button>
          )}
          {onReplayOnboarding && (
            <button
              id="zp-question-btn"
              type="button"
              className="zp-iconbtn"
              onMouseDown={(e) => e.stopPropagation()}
              onClick={onReplayOnboarding}
              title="Take the tour (F1)"
              aria-label="Take the tour"
            >
              <Icon name="help" />
            </button>
          )}
        </div>

        {!isMac && <div className="zp-toolgroup"><WindowControls /></div>}
      </div>

      {menu && (
        <Menu
          anchor={menu.anchor}
          entries={menu.entries}
          label={menu.label}
          onClose={() => setMenu(null)}
          ignoreRef={markRef}
        />
      )}
    </>
  );
}
