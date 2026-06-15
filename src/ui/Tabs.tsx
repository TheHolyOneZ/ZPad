import { useEffect, useRef, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { platform } from "@tauri-apps/plugin-os";
import { useBufferStore, type Buffer } from "../store/bufferStore";
import { useLayoutStore } from "../store/layoutStore";

const isMac = platform() === "macos";


function WindowControls() {
  const win = getCurrentWindow();
  return (
    <div className="flex items-stretch shrink-0 ml-1">
      <button
        onClick={() => win.minimize()}
        className="flex items-center justify-center w-10 h-full hover:bg-white/8 transition-colors"
        style={{ color: "var(--zp-text-3)" }}
        title="Minimize"
        tabIndex={-1}
      >
        <svg width="10" height="1" viewBox="0 0 10 1" fill="currentColor">
          <rect width="10" height="1" />
        </svg>
      </button>
      <button
        onClick={() => win.toggleMaximize()}
        className="flex items-center justify-center w-10 h-full hover:bg-white/8 transition-colors"
        style={{ color: "var(--zp-text-3)" }}
        title="Maximize"
        tabIndex={-1}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1">
          <rect x="0.5" y="0.5" width="9" height="9" />
        </svg>
      </button>
      <button
        onClick={() => win.close()}
        className="flex items-center justify-center w-10 h-full hover:bg-red-500/70 hover:text-white transition-colors"
        style={{ color: "var(--zp-text-3)" }}
        title="Close"
        tabIndex={-1}
      >
        <svg width="10" height="10" viewBox="0 0 10 10" fill="none" stroke="currentColor" strokeWidth="1.2">
          <line x1="1" y1="1" x2="9" y2="9" />
          <line x1="9" y1="1" x2="1" y2="9" />
        </svg>
      </button>
    </div>
  );
}


interface ContextMenuProps {
  x: number;
  y: number;
  buf: Buffer;
  index: number;
  totalTabs: number;
  onClose: () => void;
  onCloseTab: () => void;
  onCloseOthers: () => void;
  onCloseLeft: () => void;
  onCloseRight: () => void;
  onCloseAll: () => void;
  onCopyPath: () => void;
}

function TabContextMenu({
  x, y, buf, index, totalTabs,
  onClose, onCloseTab, onCloseOthers, onCloseLeft, onCloseRight, onCloseAll, onCopyPath,
}: ContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, [onClose]);

  const menuItems: Array<{ label: string; action: () => void; disabled?: boolean } | null> = [
    { label: "Close Tab", action: onCloseTab },
    { label: "Close Other Tabs", action: onCloseOthers, disabled: totalTabs < 2 },
    { label: "Close Tabs to the Left", action: onCloseLeft, disabled: index === 0 },
    { label: "Close Tabs to the Right", action: onCloseRight, disabled: index >= totalTabs - 1 },
    { label: "Close All Tabs", action: onCloseAll },
    null,
    { label: "Split Right  (Ctrl+\\)", action: () => useLayoutStore.getState().splitActive("row") },
    { label: "Split Down  (Ctrl+Shift+\\)", action: () => useLayoutStore.getState().splitActive("column") },
    null,
    { label: "Copy File Path", action: onCopyPath, disabled: !buf.path },
  ];

  return (
    <div
      ref={ref}
      className="fixed z-50 py-1 rounded-lg zp-glass-2 border border-[var(--zp-border-strong)]"
      style={{
        left: x,
        top: y,
        minWidth: 190,
        boxShadow: "var(--zp-shadow-2)",
      }}
    >
      {menuItems.map((item, i) =>
        item === null ? (
          <div key={i} className="my-1 border-t border-[var(--zp-border-hair)]" />
        ) : (
          <button
            key={i}
            onClick={() => { item.action(); onClose(); }}
            disabled={item.disabled}
            className="w-full text-left px-4 py-1.5 text-sm hover:bg-white/8 transition-colors disabled:opacity-30"
            style={{ color: "var(--zp-text-1)", fontFamily: "var(--font-ui)" }}
          >
            {item.label}
          </button>
        )
      )}
    </div>
  );
}


interface TabItemProps {
  buf: Buffer;
  isActive: boolean;
  isLocked: boolean;
  index: number;
  onActivate: () => void;
  onClose: () => void;
  onContextMenu: (e: React.MouseEvent, buf: Buffer, index: number) => void;
  onDragStart: (e: React.DragEvent, index: number) => void;
  onDrop: (e: React.DragEvent, index: number) => void;
  onDragOver: (e: React.DragEvent) => void;
  onKeyDown: (e: React.KeyboardEvent, index: number) => void;
  onFocusPin?: () => void;
  tabRef?: (el: HTMLDivElement | null) => void;
}

function TabItem({
  buf, isActive, isLocked, index, onActivate, onClose, onContextMenu, onDragStart, onDrop, onDragOver, onKeyDown, onFocusPin, tabRef,
}: TabItemProps) {
  return (
    <div
      ref={tabRef}
      role="tab"
      aria-selected={isActive}
      aria-controls={`tabpanel-${buf.id}`}
      id={`tab-${buf.id}`}
      tabIndex={isActive ? 0 : -1}
      draggable
      onDragStart={(e) => onDragStart(e, index)}
      onDrop={(e) => onDrop(e, index)}
      onDragOver={onDragOver}
      onMouseDown={(e) => { if (e.button === 1) { e.preventDefault(); onClose(); } }}
      onClick={onActivate}
      onKeyDown={(e) => onKeyDown(e, index)}
      onContextMenu={(e) => { e.preventDefault(); onContextMenu(e, buf, index); }}
      className="flex items-center gap-1.5 px-3 py-1 cursor-pointer select-none shrink-0 border-r border-[var(--zp-border-hair)] transition-colors duration-100 group focus:outline-none focus-visible:ring-1 focus-visible:ring-[var(--zp-accent)]"
      style={{
        maxWidth: 200,
        minWidth: 80,
        background: isActive ? "rgba(122,162,255,0.08)" : "transparent",
        color: isActive ? "var(--zp-text-1)" : "var(--zp-text-3)",
        borderBottom: isActive ? "2px solid var(--zp-accent)" : "2px solid transparent",
      }}
      title={buf.path ?? buf.title}
    >
      {isLocked && (
        <button
          title="Linked to pin — click to focus"
          aria-label="Linked to pin"
          className="shrink-0 hover:opacity-80"
          onClick={(e) => { e.stopPropagation(); onFocusPin?.(); }}
          style={{ background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex" }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="var(--zp-accent)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 7L7 5" />
            <path d="M4.2 8.3l-.6.6a1.7 1.7 0 11-2.5-2.5l1.8-1.8a1.7 1.7 0 012.5 0" />
            <path d="M7.8 3.7l.6-.6a1.7 1.7 0 112.5 2.5l-1.8 1.8a1.7 1.7 0 01-2.5 0" />
          </svg>
        </button>
      )}
      {!isLocked && buf.isDirty && (
        <span
          className="w-1.5 h-1.5 rounded-full shrink-0"
          style={{ background: "var(--zp-accent)", opacity: 0.8 }}
          title="Unsaved changes"
        />
      )}
      <span
        className="truncate text-sm leading-none flex-1"
        style={{ maxWidth: 140, fontFamily: "var(--font-ui)" }}
      >
        {buf.title}
      </span>
      <button
        className="text-xs opacity-0 group-hover:opacity-40 hover:!opacity-100 hover:text-red-400 transition-opacity shrink-0 ml-0.5"
        style={{ lineHeight: 1, padding: "2px 3px" }}
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        tabIndex={-1}
        aria-label={`Close ${buf.title}`}
      >
        ✕
      </button>
    </div>
  );
}


interface TabsProps {
  onOpenFile: () => void;
  onNewTab: () => void;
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
  pinLockedBuffers?: Set<string>;
  onFocusPinForBuffer?: (bufferId: string) => void;

  hideTabList?: boolean;

  paneCount?: number;
  onCloseActivePane?: () => void;
  onReplayOnboarding?: () => void;
  onOpenAbout?: () => void;
}

export function Tabs({
  onOpenFile, onNewTab, onCloseBuffer,
  onCloseOthers, onCloseLeft, onCloseRight, onCloseAll,
  onShowRecent, onPinTab, onNewPin, onShowAppearance, onCompare, pinLockedBuffers, onFocusPinForBuffer,
  hideTabList = false,
  paneCount = 1,
  onCloseActivePane,
  onReplayOnboarding,
  onOpenAbout,
}: TabsProps) {
  const { buffers, activeId, setActive, reorderBuffers } = useBufferStore();
  const dragIndexRef = useRef<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const [overflow, setOverflow] = useState({ left: false, right: false });
  const [ctxMenu, setCtxMenu] = useState<{
    x: number; y: number; buf: Buffer; index: number;
  } | null>(null);

  function handleTabKeyDown(e: React.KeyboardEvent, index: number) {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const dir = e.key === "ArrowRight" ? 1 : -1;
      const next = (index + dir + buffers.length) % buffers.length;
      const nextBuf = buffers[next];
      if (!nextBuf) return;
      setActive(nextBuf.id);
      requestAnimationFrame(() => tabRefs.current.get(nextBuf.id)?.focus());
    } else if (e.key === "Home") {
      e.preventDefault();
      const first = buffers[0];
      if (first) { setActive(first.id); requestAnimationFrame(() => tabRefs.current.get(first.id)?.focus()); }
    } else if (e.key === "End") {
      e.preventDefault();
      const last = buffers[buffers.length - 1];
      if (last) { setActive(last.id); requestAnimationFrame(() => tabRefs.current.get(last.id)?.focus()); }
    }
  }

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    function update() {
      if (!el) return;
      setOverflow({
        left: el.scrollLeft > 1,
        right: el.scrollLeft + el.clientWidth < el.scrollWidth - 1,
      });
    }
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [buffers.length]);

  function handleDragStart(e: React.DragEvent, index: number) {
    dragIndexRef.current = index;
    e.dataTransfer.effectAllowed = "move";
  }

  function handleDrop(e: React.DragEvent, toIndex: number) {
    e.preventDefault();
    const from = dragIndexRef.current;
    if (from == null || from === toIndex) return;
    reorderBuffers(from, toIndex);
    dragIndexRef.current = null;
  }

  function handleDragOver(e: React.DragEvent) {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }

  function handleContextMenu(e: React.MouseEvent, buf: Buffer, index: number) {
    const MENU_W = 200;
    const MENU_H = 140;
    const x = Math.min(e.clientX, window.innerWidth - MENU_W);
    const y = Math.min(e.clientY, window.innerHeight - MENU_H);
    setCtxMenu({ x, y, buf, index });
  }

  function closeTabAt(id: string) {
    onCloseBuffer(id);
    setCtxMenu(null);
  }

  return (
    <>
      <div
        id="zp-tabbar"
        className="zp-glass-1 flex items-stretch h-10 border-b border-[var(--zp-border-hair)] shrink-0"
        style={{ userSelect: "none" }}
        data-tauri-drag-region
      >

        <div
          className="flex items-center px-2 shrink-0 border-r border-[var(--zp-border-hair)]"
          data-tauri-drag-region
        >
          <button
            onMouseDown={(e) => { e.stopPropagation(); onOpenAbout?.(); }}
            title="About ZPad"
            className="flex items-center justify-center w-7 h-7 rounded-lg transition-colors"
            style={{
              fontFamily: "var(--font-ui)",
              fontSize: "0.82rem",
              fontWeight: 800,
              letterSpacing: "-0.02em",
              color: "var(--zp-accent)",
              background: "rgba(122,162,255,0.08)",
              border: "1px solid rgba(122,162,255,0.18)",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = "rgba(122,162,255,0.16)";
              e.currentTarget.style.borderColor = "rgba(122,162,255,0.32)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = "rgba(122,162,255,0.08)";
              e.currentTarget.style.borderColor = "rgba(122,162,255,0.18)";
            }}
          >
            Z
          </button>
        </div>


        {hideTabList ? (
          <div className="flex-1" data-tauri-drag-region />
        ) : (
        <div
          ref={scrollRef}
          role="tablist"
          aria-label="Open buffers"
          className="flex items-stretch overflow-x-auto flex-1 relative"
          style={{ scrollbarWidth: "none" }}
          onWheel={(e) => { e.preventDefault(); e.currentTarget.scrollLeft += e.deltaY + e.deltaX; }}
        >
          {buffers.map((buf, i) => (
            <TabItem
              key={buf.id}
              buf={buf}
              isActive={buf.id === activeId}
              isLocked={pinLockedBuffers?.has(buf.id) ?? false}
              index={i}
              tabRef={(el) => {
                if (el) tabRefs.current.set(buf.id, el);
                else tabRefs.current.delete(buf.id);
              }}
              onActivate={() => setActive(buf.id)}
              onClose={() => closeTabAt(buf.id)}
              onContextMenu={handleContextMenu}
              onDragStart={handleDragStart}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onKeyDown={handleTabKeyDown}
              onFocusPin={() => onFocusPinForBuffer?.(buf.id)}
            />
          ))}

          <div className="flex-1 min-w-4" data-tauri-drag-region />
          {overflow.left && (
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 left-0 pointer-events-none"
              style={{
                width: 24,
                background: "linear-gradient(to right, var(--zp-glass-1), transparent)",
              }}
            />
          )}
          {overflow.right && (
            <div
              aria-hidden="true"
              className="absolute top-0 bottom-0 right-0 pointer-events-none"
              style={{
                width: 24,
                background: "linear-gradient(to left, var(--zp-glass-1), transparent)",
              }}
            />
          )}
        </div>
        )}


        <div className="flex items-stretch shrink-0 border-l border-[var(--zp-border-hair)]">
          <button
            id="zp-new-tab-btn"
            onClick={onNewTab}
            className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
            style={{ color: "var(--zp-text-3)" }}
            title="New tab (Ctrl+N)"
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5">
              <line x1="7" y1="2" x2="7" y2="12" />
              <line x1="2" y1="7" x2="12" y2="7" />
            </svg>
          </button>
          <button
            onClick={onOpenFile}
            className="flex items-center px-3 hover:bg-white/8 transition-colors text-xs"
            style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
            title="Open file (Ctrl+O)"
          >
            Open
          </button>
          {onShowRecent && (
            <button
              onClick={onShowRecent}
              className="flex items-center px-2 hover:bg-white/8 transition-colors text-xs"
              style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)" }}
              title="Recent files (Ctrl+Shift+O)"
            >
              Recent
            </button>
          )}
          {onPinTab && (
            <button
              id="zp-pin-btn"
              onClick={onPinTab}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)" }}
              title="Pin tab as floating note (Ctrl+Shift+P)"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.2 1.6l3.2 3.2-1.5 1.5-1-.3-2.4 2.4.5 1.8-.8.8-5-5 .8-.8 1.8.5 2.4-2.4-.3-1 1.5-1.5z"/>
                <line x1="2.2" y1="10.8" x2="5.0" y2="8.0"/>
              </svg>
            </button>
          )}
          {onNewPin && (
            <button
              onClick={onNewPin}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)" }}
              title="New blank pin (standalone)"
            >
              <svg width="13" height="13" viewBox="0 0 13 13" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8.2 1.6l3.2 3.2-1.5 1.5-1-.3-2.4 2.4.5 1.8-.8.8-5-5 .8-.8 1.8.5 2.4-2.4-.3-1 1.5-1.5z"/>
                <line x1="2.2" y1="10.8" x2="5.0" y2="8.0"/>
                <line x1="10" y1="9" x2="12" y2="9" />
                <line x1="11" y1="8" x2="11" y2="10" />
              </svg>
            </button>
          )}

          {onCompare && (
            <button
              onClick={onCompare}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)" }}
              title="Compare with file…"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round">
                <rect x="1" y="2" width="5" height="10" rx="1" />
                <rect x="8" y="2" width="5" height="10" rx="1" />
                <line x1="6" y1="5" x2="8" y2="5" strokeDasharray="1.5 1" />
                <line x1="6" y1="7" x2="8" y2="7" strokeDasharray="1.5 1" />
                <line x1="6" y1="9" x2="8" y2="9" strokeDasharray="1.5 1" />
              </svg>
            </button>
          )}

          {onShowAppearance && (
            <button
              onClick={onShowAppearance}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)" }}
              title="Appearance (theme, opacity, line numbers)"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="7" cy="7" r="5.5" />
                <path d="M7 1.5v2M7 10.5v2M1.5 7h2M10.5 7h2" strokeWidth="1.2" />
                <circle cx="7" cy="7" r="2" />
              </svg>
            </button>
          )}


          <button
            onClick={() => useLayoutStore.getState().splitActive("row")}
            className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
            style={{ color: "var(--zp-text-3)" }}
            title={`Split pane vertical (Ctrl+\\)${paneCount >= 4 ? " — max 4 panes reached" : ""}`}
            aria-label="Split pane vertical"
            disabled={paneCount >= 4}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="1.5" y="2" width="11" height="10" />
              <line x1="7" y1="2" x2="7" y2="12" />
            </svg>
          </button>
          <button
            onClick={() => useLayoutStore.getState().splitActive("column")}
            className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
            style={{ color: "var(--zp-text-3)" }}
            title={`Split pane horizontal (Ctrl+Shift+\\)${paneCount >= 4 ? " — max 4 panes reached" : ""}`}
            aria-label="Split pane horizontal"
            disabled={paneCount >= 4}
          >
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
              <rect x="1.5" y="2" width="11" height="10" />
              <line x1="1.5" y1="7" x2="12.5" y2="7" />
            </svg>
          </button>
          {paneCount > 1 && onCloseActivePane && (
            <button
              onClick={onCloseActivePane}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors"
              style={{ color: "var(--zp-text-3)" }}
              title="Close active pane (Ctrl+Shift+W)"
              aria-label="Close active pane"
            >
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.3">
                <rect x="1.5" y="2" width="11" height="10" />
                <line x1="7" y1="2" x2="7" y2="12" />
                <line x1="9" y1="5" x2="11" y2="9" strokeWidth="1.5" stroke="#ff8080" />
                <line x1="11" y1="5" x2="9" y2="9" strokeWidth="1.5" stroke="#ff8080" />
              </svg>
            </button>
          )}

          {onReplayOnboarding && (
            <button
              id="zp-question-btn"
              onMouseDown={(e) => { e.stopPropagation(); onReplayOnboarding(); }}
              className="flex items-center justify-center w-9 hover:bg-white/8 transition-colors text-xs border-l border-[var(--zp-border-hair)]"
              style={{ color: "var(--zp-text-3)", fontFamily: "var(--font-ui)", fontWeight: 600 }}
              title="Replay onboarding tour"
            >?</button>
          )}
        </div>


        {!isMac && <WindowControls />}
      </div>

      {ctxMenu && (
        <TabContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          buf={ctxMenu.buf}
          index={ctxMenu.index}
          totalTabs={buffers.length}
          onClose={() => setCtxMenu(null)}
          onCloseTab={() => closeTabAt(ctxMenu.buf.id)}
          onCloseOthers={() => onCloseOthers?.(ctxMenu.buf.id)}
          onCloseLeft={() => onCloseLeft?.(ctxMenu.index)}
          onCloseRight={() => onCloseRight?.(ctxMenu.index)}
          onCloseAll={() => onCloseAll?.()}
          onCopyPath={() => {
            if (ctxMenu.buf.path) navigator.clipboard.writeText(ctxMenu.buf.path);
          }}
        />
      )}
    </>
  );
}
