import { ReactNode } from "react";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore } from "../store/layoutStore";
import type { LeafPane } from "../util/paneTree";
import { PaneTabStrip } from "./PaneTabStrip";
import { EmptyStateOverlay } from "./EmptyStateOverlay";
import { EmptyPanePicker } from "./EmptyPanePicker";

interface PaneLeafProps {
  pane: LeafPane;
  isActivePane: boolean;
  isMac: boolean;
  showTabStrip: boolean;

  isInSplitView: boolean;
  onNewTabInPane: () => void;
  renderEditor: (paneId: string, bufferId: string, isVisible: boolean) => ReactNode;
  onCloseTab: (paneId: string, tabId: string) => void;
  onClosePane?: (paneId: string) => void;
  pinLockedBuffers?: Set<string>;
  linkedBufferIds?: Set<string>;
  onFocusPinForBuffer?: (bufferId: string) => void;
}

export function PaneLeaf({
  pane,
  isActivePane,
  isMac,
  showTabStrip,
  isInSplitView,
  onNewTabInPane,
  renderEditor,
  onCloseTab,
  onClosePane,
  pinLockedBuffers,
  linkedBufferIds,
  onFocusPinForBuffer,
}: PaneLeafProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const setActivePane = useLayoutStore((s) => s.setActivePane);
  const activeBuf = buffers.find((b) => b.id === pane.activeTabId);

  const showPicker = pane.tabIds.length === 0 && isInSplitView;

  const showEmpty =
    !showPicker &&
    (!activeBuf || (activeBuf.content === "" && !activeBuf.isLoading && !activeBuf.isLargeFile));

  return (
    <div
      className="flex flex-col h-full w-full overflow-hidden"
      style={{ background: "var(--zp-bg-0)" }}
      onMouseDownCapture={() => {
        if (!isActivePane) setActivePane(pane.id);
      }}
    >
      {showTabStrip && (
        <PaneTabStrip
          paneId={pane.id}
          tabIds={pane.tabIds}
          activeTabId={pane.activeTabId}
          isActivePane={isActivePane}
          onCloseTab={onCloseTab}
          onClosePane={onClosePane ? () => onClosePane(pane.id) : undefined}
          pinLockedBuffers={pinLockedBuffers}
          linkedBufferIds={linkedBufferIds}
          onFocusPinForBuffer={onFocusPinForBuffer}
        />
      )}
      <div className="flex-1 min-h-0 relative">
        {showEmpty && (!isInSplitView || isActivePane) && <EmptyStateOverlay isMac={isMac} />}
        {showPicker && <EmptyPanePicker paneId={pane.id} onNewTab={onNewTabInPane} />}
        {pane.tabIds.map((bufferId) => (
          <div
            key={bufferId}
            className="absolute inset-0"
            style={{
              display: bufferId === pane.activeTabId ? "block" : "none",
            }}
          >
            {renderEditor(pane.id, bufferId, bufferId === pane.activeTabId)}
          </div>
        ))}
      </div>
    </div>
  );
}
