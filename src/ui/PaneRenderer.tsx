import { ReactNode, useRef } from "react";
import type { PaneNode, SplitNode } from "../util/paneTree";
import { PaneLeaf } from "./PaneLeaf";
import { PaneSplitter } from "./PaneSplitter";

interface PaneRendererProps {
  node: PaneNode;
  activePaneId: string;
  isMac: boolean;
  showTabStrips: boolean;
  isInSplitView: boolean;
  onNewTabInPane: (paneId: string) => void;
  renderEditor: (paneId: string, bufferId: string, isVisible: boolean) => ReactNode;
  onCloseTab: (paneId: string, tabId: string) => void;
  onClosePane?: (paneId: string) => void;
  pinLockedBuffers?: Set<string>;
  linkedBufferIds?: Set<string>;
  onFocusPinForBuffer?: (bufferId: string) => void;
}

export function PaneRenderer(props: PaneRendererProps) {
  const { node } = props;
  if (node.type === "leaf") {
    return (
      <PaneLeaf
        pane={node}
        isActivePane={node.id === props.activePaneId}
        isMac={props.isMac}
        showTabStrip={props.showTabStrips}
        isInSplitView={props.isInSplitView}
        onNewTabInPane={() => props.onNewTabInPane(node.id)}
        renderEditor={props.renderEditor}
        onCloseTab={props.onCloseTab}
        onClosePane={props.onClosePane}
        pinLockedBuffers={props.pinLockedBuffers}
        linkedBufferIds={props.linkedBufferIds}
        onFocusPinForBuffer={props.onFocusPinForBuffer}
      />
    );
  }
  return <SplitView {...props} node={node} />;
}

function SplitView(props: Omit<PaneRendererProps, "node"> & { node: SplitNode }) {
  const { node } = props;
  const containerRef = useRef<HTMLDivElement>(null);
  return (
    <div
      ref={containerRef}
      className={`flex h-full w-full ${node.direction === "row" ? "flex-row" : "flex-col"}`}
    >
      <div style={{ flex: `${node.ratio} 1 0`, minWidth: 0, minHeight: 0, overflow: "hidden" }}>
        <PaneRenderer {...props} node={node.first} />
      </div>
      <PaneSplitter splitId={node.id} direction={node.direction} containerRef={containerRef} />
      <div style={{ flex: `${1 - node.ratio} 1 0`, minWidth: 0, minHeight: 0, overflow: "hidden" }}>
        <PaneRenderer {...props} node={node.second} />
      </div>
    </div>
  );
}
