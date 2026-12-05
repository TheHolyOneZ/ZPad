import { useLayoutEffect, useRef } from "react";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore, walkLeaves } from "../store/layoutStore";
import { enter } from "../motion/motion";
import { Icon } from "./primitives/Icon";

interface EmptyPanePickerProps {
  paneId: string;
  onNewTab: () => void;
}

export function EmptyPanePicker({ paneId, onNewTab }: EmptyPanePickerProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const layoutRoot = useLayoutStore((s) => s.root);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    enter(ref.current, "panel");
  }, []);

  const paneByBuffer = new Map<string, number>();
  walkLeaves(layoutRoot).forEach((leaf, idx) => {
    for (const tid of leaf.tabIds) if (!paneByBuffer.has(tid)) paneByBuffer.set(tid, idx + 1);
  });

  function placeBufferHere(bufferId: string) {
    useLayoutStore.getState().addTabToPane(paneId, bufferId, true);
    useLayoutStore.getState().setActivePane(paneId);
    useBufferStore.getState().setActive(bufferId);
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center overflow-auto" style={{ padding: 24 }}>
      <div ref={ref} style={{ width: "min(420px, 100%)", display: "flex", flexDirection: "column", gap: 12 }}>
        <div>
          <h3 className="zp-dialog-title">Show a tab in this pane</h3>
          <p className="zp-section-sub">Pick one of your open tabs, or start a new one here.</p>
        </div>
        {buffers.length > 0 && (
          <div
            className="zp-list"
            style={{ maxHeight: 340, border: "1px solid var(--zp-border-hair)", borderRadius: 10, background: "var(--zp-field)", padding: 4 }}
          >
            {buffers.map((b) => {
              const inPane = paneByBuffer.get(b.id);
              return (
                <button
                  key={b.id}
                  type="button"
                  className="zp-row zp-row-btn"
                  onClick={() => placeBufferHere(b.id)}
                  title={b.path ?? b.title}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className="zp-row-title">
                      {b.title}
                      {b.isDirty && <span style={{ color: "var(--zp-text-2)" }}> (unsaved)</span>}
                    </div>
                    {b.path && <div className="zp-row-sub" style={{ fontFamily: "var(--font-mono)" }}>{b.path}</div>}
                  </div>
                  {inPane !== undefined && <span className="zp-row-meta">Pane {inPane}</span>}
                </button>
              );
            })}
          </div>
        )}
        <button type="button" className="zp-btn" onClick={onNewTab} style={{ alignSelf: "flex-start", display: "inline-flex", alignItems: "center", gap: 6 }}>
          <Icon name="plus" size={13} />
          New tab
        </button>
      </div>
    </div>
  );
}
