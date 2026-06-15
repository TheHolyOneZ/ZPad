import { useEffect, useRef, useState } from "react";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore } from "../store/layoutStore";
import { walkLeaves } from "../util/paneTree";

interface PaneTabStripProps {
  paneId: string;
  tabIds: string[];
  activeTabId: string | null;
  isActivePane: boolean;
  onCloseTab: (paneId: string, tabId: string) => void;
  onClosePane?: () => void;
  pinLockedBuffers?: Set<string>;
  linkedBufferIds?: Set<string>;
  onFocusPinForBuffer?: (bufferId: string) => void;
}

export function PaneTabStrip({
  paneId,
  tabIds,
  activeTabId,
  isActivePane,
  onCloseTab,
  onClosePane,
  pinLockedBuffers,
  linkedBufferIds,
  onFocusPinForBuffer,
}: PaneTabStripProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const setActiveTab = useLayoutStore((s) => s.setActiveTab);
  const setActivePane = useLayoutStore((s) => s.setActivePane);
  const reorderTabInPane = useLayoutStore((s) => s.reorderTabInPane);
  const dragIndexRef = useRef<number | null>(null);
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; tabId: string | null } | null>(null);

  const tabs = tabIds
    .map((id) => buffers.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => b != null);

  return (
    <div
      className="flex items-stretch h-8 shrink-0 overflow-x-auto"
      style={{
        background: "var(--zp-glass-1)",
        borderBottom: "1px solid var(--zp-border-hair)",
        borderTop: isActivePane ? "1px solid var(--zp-accent)" : "1px solid transparent",
        scrollbarWidth: "none",
      }}
      onWheel={(e) => {
        e.currentTarget.scrollLeft += e.deltaY + e.deltaX;
      }}
      onMouseDown={() => setActivePane(paneId)}
    >
      {tabs.map((buf, i) => {
        const isActive = buf.id === activeTabId;
        const isLocked = pinLockedBuffers?.has(buf.id) ?? false;
        const isLinked = linkedBufferIds?.has(buf.id) ?? false;
        return (
          <div
            key={buf.id}
            role="tab"
            aria-selected={isActive}
            draggable
            onDragStart={(e) => {
              dragIndexRef.current = i;
              e.dataTransfer.effectAllowed = "move";
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = "move";
            }}
            onDrop={(e) => {
              e.preventDefault();
              const from = dragIndexRef.current;
              if (from == null || from === i) return;
              reorderTabInPane(paneId, from, i);
              dragIndexRef.current = null;
            }}
            onMouseDown={(e) => {
              if (e.button === 1) {
                e.preventDefault();
                onCloseTab(paneId, buf.id);
                return;
              }
              setActivePane(paneId);
              setActiveTab(paneId, buf.id);
            }}
            onContextMenu={(e) => {
              e.preventDefault();
              setActivePane(paneId);
              setCtxMenu({ x: e.clientX, y: e.clientY, tabId: buf.id });
            }}
            className="flex items-center gap-1.5 px-3 cursor-pointer select-none shrink-0 border-r border-[var(--zp-border-hair)] group"
            style={{
              maxWidth: 200,
              minWidth: 80,
              background: isActive ? "rgba(122,162,255,0.08)" : "transparent",
              color: isActive ? "var(--zp-text-1)" : "var(--zp-text-3)",
              borderBottom: isActive ? "2px solid var(--zp-accent)" : "2px solid transparent",
            }}
            title={buf.path ?? buf.title}
          >
            {(isLocked || isLinked) ? (
              <button
                title="Linked to pin — click to focus"
                aria-label="Linked to pin"
                className="shrink-0 hover:opacity-80"
                onClick={(e) => { e.stopPropagation(); onFocusPinForBuffer?.(buf.id); }}
                style={{ background: "none", border: "none", padding: 0, cursor: "pointer", display: "flex" }}
              >
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="var(--zp-accent)" strokeWidth="1.3" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 7L7 5" />
                  <path d="M4.2 8.3l-.6.6a1.7 1.7 0 11-2.5-2.5l1.8-1.8a1.7 1.7 0 012.5 0" />
                  <path d="M7.8 3.7l.6-.6a1.7 1.7 0 112.5 2.5l-1.8 1.8a1.7 1.7 0 01-2.5 0" />
                </svg>
              </button>
            ) : buf.isDirty ? (
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ background: "var(--zp-accent)", opacity: 0.8 }}
                title="Unsaved changes"
              />
            ) : null}
            <span
              className="truncate text-sm leading-none flex-1"
              style={{ maxWidth: 140, fontFamily: "var(--font-ui)" }}
            >
              {buf.title}
            </span>
            <button
              className="text-xs opacity-0 group-hover:opacity-40 hover:!opacity-100 hover:text-red-400 transition-opacity shrink-0 ml-0.5"
              style={{ lineHeight: 1, padding: "2px 3px" }}
              onClick={(e) => {
                e.stopPropagation();
                onCloseTab(paneId, buf.id);
              }}
              tabIndex={-1}
              aria-label={`Close ${buf.title}`}
            >
              ✕
            </button>
          </div>
        );
      })}
      <div
        className="flex-1"
        onContextMenu={(e) => {
          e.preventDefault();
          setActivePane(paneId);
          setCtxMenu({ x: e.clientX, y: e.clientY, tabId: null });
        }}
      />
      {onClosePane && (
        <button
          onClick={(e) => { e.stopPropagation(); setActivePane(paneId); onClosePane(); }}
          className="px-2 hover:bg-red-500/30 transition-colors shrink-0"
          style={{ color: "var(--zp-text-3)" }}
          title="Close this pane (Ctrl+Shift+W)"
          aria-label="Close pane"
        >
          <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <line x1="2.5" y1="2.5" x2="9.5" y2="9.5" />
            <line x1="9.5" y1="2.5" x2="2.5" y2="9.5" />
          </svg>
        </button>
      )}
      {ctxMenu && (
        <PaneContextMenu
          x={ctxMenu.x}
          y={ctxMenu.y}
          tabId={ctxMenu.tabId}
          paneId={paneId}
          onClose={() => setCtxMenu(null)}
          onCloseTab={(id) => onCloseTab(paneId, id)}
        />
      )}
    </div>
  );
}

interface PaneContextMenuProps {
  x: number;
  y: number;
  tabId: string | null;
  paneId: string;
  onClose: () => void;
  onCloseTab: (tabId: string) => void;
}

function PaneContextMenu({ x, y, tabId, paneId, onClose, onCloseTab }: PaneContextMenuProps) {
  const ref = useRef<HTMLDivElement>(null);
  const splitActive = useLayoutStore((s) => s.splitActive);
  const removeTabEverywhere = useLayoutStore((s) => s.removeTabEverywhere);

  useEffect(() => {
    function onDown(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [onClose]);

  const items: Array<{ label: string; action: () => void; disabled?: boolean } | null> = [
    tabId ? { label: "Close Tab", action: () => onCloseTab(tabId) } : null,
    tabId ? null : null,
    { label: "Split Right  (Ctrl+\\)", action: () => splitActive("row") },
    { label: "Split Down  (Ctrl+Shift+\\)", action: () => splitActive("column") },
    null,
    tabId
      ? {
          label: "Move to New Pane (Right)",
          action: () => {
            removeTabEverywhere(tabId);
            splitActive("row", tabId);
          },
        }
      : null,
    tabId
      ? {
          label: "Move to New Pane (Down)",
          action: () => {
            removeTabEverywhere(tabId);
            splitActive("column", tabId);
          },
        }
      : null,
    null,
    {
      label: "Close Pane",
      action: () => {
        const root = useLayoutStore.getState().root;
        const leaves = walkLeaves(root);
        const leaf = leaves.find((l) => l.id === paneId);
        if (!leaf) return;
        for (const id of [...leaf.tabIds]) onCloseTab(id);
      },
      disabled: walkLeaves(useLayoutStore.getState().root).length === 1,
    },
  ];

  const MENU_W = 240;
  const MENU_H = 220;
  const left = Math.min(x, window.innerWidth - MENU_W);
  const top = Math.min(y, window.innerHeight - MENU_H);

  return (
    <div
      ref={ref}
      className="fixed z-50 py-1 rounded-lg zp-glass-2 border border-[var(--zp-border-strong)]"
      style={{ left, top, minWidth: MENU_W, boxShadow: "var(--zp-shadow-2)" }}
    >
      {items.map((item, i) =>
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
