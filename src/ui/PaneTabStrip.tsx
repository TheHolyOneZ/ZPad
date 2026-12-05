import { useRef, useState } from "react";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore } from "../store/layoutStore";
import { walkLeaves } from "../util/paneTree";
import { Icon } from "./primitives/Icon";
import { Menu, type MenuEntry } from "./primitives/Menu";
import { formatKeys } from "../util/keys";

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
  const [menu, setMenu] = useState<{ x: number; y: number; tabId: string | null } | null>(null);

  const tabs = tabIds
    .map((id) => buffers.find((b) => b.id === id))
    .filter((b): b is NonNullable<typeof b> => b != null);

  function entries(tabId: string | null): MenuEntry[] {
    const layout = useLayoutStore.getState();
    const panes = walkLeaves(layout.root).length;
    return [
      tabId && { label: "Close tab", onSelect: () => onCloseTab(paneId, tabId) },
      "sep",
      { label: "Split right", disabled: panes >= 4, onSelect: () => layout.splitActive("row") },
      { label: "Split down", disabled: panes >= 4, onSelect: () => layout.splitActive("column") },
      "sep",
      tabId && {
        label: "Move to a new pane on the right",
        disabled: panes >= 4,
        onSelect: () => {
          layout.removeTabEverywhere(tabId);
          useLayoutStore.getState().splitActive("row", tabId);
        },
      },
      tabId && {
        label: "Move to a new pane below",
        disabled: panes >= 4,
        onSelect: () => {
          layout.removeTabEverywhere(tabId);
          useLayoutStore.getState().splitActive("column", tabId);
        },
      },
      "sep",
      onClosePane && { label: "Close pane", hint: formatKeys("Mod+Shift+W"), disabled: panes === 1, onSelect: onClosePane },
    ];
  }

  return (
    <div
      className="flex items-stretch h-8 shrink-0 zp-glass-1"
      style={{
        borderBottom: "1px solid var(--zp-border-hair)",
        boxShadow: isActivePane ? "inset 0 2px 0 var(--zp-accent)" : undefined,
      }}
      onMouseDown={() => setActivePane(paneId)}
    >
      <div className="zp-tablist" role="tablist" aria-label="Tabs in this pane" style={{ flex: 1 }}>
        {tabs.map((buf, i) => {
          const isActive = buf.id === activeTabId;
          const linked = (pinLockedBuffers?.has(buf.id) ?? false) || (linkedBufferIds?.has(buf.id) ?? false);
          return (
            <div
              key={buf.id}
              role="tab"
              aria-selected={isActive}
              draggable
              data-dirty={buf.isDirty && !linked ? "" : undefined}
              className="zp-tab"
              title={buf.path ?? buf.title}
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
                dragIndexRef.current = null;
                if (from == null || from === i) return;
                reorderTabInPane(paneId, from, i);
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
                setMenu({ x: e.clientX, y: e.clientY, tabId: buf.id });
              }}
            >
              {linked && (
                <button
                  type="button"
                  className="zp-tab-link"
                  title="Pinned as a floating note. Click to bring it forward."
                  aria-label="Show linked pin"
                  onClick={(e) => {
                    e.stopPropagation();
                    onFocusPinForBuffer?.(buf.id);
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
                aria-label={`Close ${buf.title}`}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onCloseTab(paneId, buf.id);
                }}
              >
                {buf.isDirty && !linked && <span className="zp-tab-dot" aria-hidden="true" />}
                <Icon name="x" size={12} stroke={1.7} />
              </button>
            </div>
          );
        })}
        <div
          style={{ flex: 1, minWidth: 16 }}
          onContextMenu={(e) => {
            e.preventDefault();
            setActivePane(paneId);
            setMenu({ x: e.clientX, y: e.clientY, tabId: null });
          }}
        />
      </div>
      {onClosePane && (
        <button
          type="button"
          className="zp-iconbtn"
          onClick={(e) => {
            e.stopPropagation();
            setActivePane(paneId);
            onClosePane();
          }}
          title={`Close this pane (${formatKeys("Mod+Shift+W")})`}
          aria-label="Close pane"
        >
          <Icon name="x" size={13} />
        </button>
      )}
      {menu && (
        <Menu
          anchor={{ kind: "point", x: menu.x, y: menu.y }}
          entries={entries(menu.tabId)}
          label="Pane"
          onClose={() => setMenu(null)}
        />
      )}
    </div>
  );
}
