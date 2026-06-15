import { useEffect, useState } from "react";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore, walkLeaves } from "../store/layoutStore";

interface EmptyPanePickerProps {
  paneId: string;
  onNewTab: () => void;
}


export function EmptyPanePicker({ paneId, onNewTab }: EmptyPanePickerProps) {
  const buffers = useBufferStore((s) => s.buffers);
  const layoutRoot = useLayoutStore((s) => s.root);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const r = requestAnimationFrame(() => setVisible(true));
    return () => cancelAnimationFrame(r);
  }, []);


  const paneByBuffer = new Map<string, number>();
  const leaves = walkLeaves(layoutRoot);
  leaves.forEach((leaf, idx) => {
    leaf.tabIds.forEach((tid) => {
      if (!paneByBuffer.has(tid)) paneByBuffer.set(tid, idx + 1);
    });
  });

  function placeBufferHere(bufferId: string) {


    useLayoutStore.getState().addTabToPane(paneId, bufferId, true);
    useLayoutStore.getState().setActivePane(paneId);
    useBufferStore.getState().setActive(bufferId);
  }

  return (
    <div
      className="absolute inset-0 flex items-center justify-center overflow-auto"
      style={{
        opacity: visible ? 1 : 0,
        transition: "opacity 160ms ease-out",
        padding: 24,
      }}
    >
      <div
        className="flex flex-col"
        style={{
          width: "min(420px, 100%)",
          gap: 14,
          fontFamily: "var(--font-ui)",
        }}
      >

        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span
            style={{
              fontSize: 14,
              fontWeight: 600,
              color: "var(--zp-text-1)",
              letterSpacing: "-0.01em",
            }}
          >
            Choose a tab to show here
          </span>
          <span style={{ fontSize: 11, color: "var(--zp-text-3)" }}>
            Pick an open tab to place in this pane, or start a new one.
          </span>
        </div>


        {buffers.length > 0 ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 4,
              maxHeight: 360,
              overflowY: "auto",
              padding: 4,
              borderRadius: 10,
              background: "rgba(255,255,255,0.02)",
              border: "1px solid var(--zp-border-hair)",
            }}
          >
            {buffers.map((b) => {
              const inPane = paneByBuffer.get(b.id);
              return (
                <BufferRow
                  key={b.id}
                  title={b.title}
                  path={b.path}
                  dirty={b.isDirty}
                  inOtherPane={inPane}
                  onClick={() => placeBufferHere(b.id)}
                />
              );
            })}
          </div>
        ) : (
          <span style={{ fontSize: 11, color: "var(--zp-text-3)", padding: "8px 4px" }}>
            No open tabs yet.
          </span>
        )}


        <button
          onClick={onNewTab}
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            padding: "10px 14px",
            border: "1px dashed var(--zp-border-strong)",
            borderRadius: 10,
            background: "transparent",
            color: "var(--zp-text-2)",
            cursor: "pointer",
            fontFamily: "var(--font-ui)",
            fontSize: 12,
            fontWeight: 500,
            transition: "background 160ms ease, border-color 160ms ease, color 160ms ease",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.background = "rgba(255,255,255,0.04)";
            e.currentTarget.style.borderColor = "var(--zp-accent)";
            e.currentTarget.style.color = "var(--zp-accent)";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.borderColor = "var(--zp-border-strong)";
            e.currentTarget.style.color = "var(--zp-text-2)";
          }}
        >
          <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            <line x1="6" y1="2" x2="6" y2="10" />
            <line x1="2" y1="6" x2="10" y2="6" />
          </svg>
          New empty tab
        </button>
      </div>
    </div>
  );
}

function BufferRow({
  title,
  path,
  dirty,
  inOtherPane,
  onClick,
}: {
  title: string;
  path: string | null;
  dirty: boolean;
  inOtherPane?: number;
  onClick: () => void;
}) {
  const [hover, setHover] = useState(false);
  return (
    <button
      onClick={onClick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        padding: "8px 10px",
        border: "1px solid transparent",
        borderColor: hover ? "var(--zp-border-strong)" : "transparent",
        background: hover ? "rgba(255,255,255,0.05)" : "transparent",
        borderRadius: 6,
        cursor: "pointer",
        textAlign: "left",
        transition: "background 120ms ease, border-color 120ms ease",
        minWidth: 0,
      }}
    >

      <svg
        width="13" height="13" viewBox="0 0 13 13" fill="none"
        stroke={hover ? "var(--zp-accent)" : "var(--zp-text-3)"}
        strokeWidth="1.4"
        strokeLinejoin="round"
        style={{ flexShrink: 0, transition: "stroke 120ms ease" }}
      >
        <path d="M3 1.5h5l3 3v7a0.5 0.5 0 0 1-0.5 0.5h-7.5a0.5 0.5 0 0 1-0.5-0.5v-9.5a0.5 0.5 0 0 1 0.5-0.5z" />
        <path d="M8 1.5v3h3" />
      </svg>


      <div style={{ display: "flex", flexDirection: "column", gap: 1, minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
          <span
            style={{
              fontSize: 12,
              fontWeight: 500,
              color: "var(--zp-text-1)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              minWidth: 0,
              flex: 1,
            }}
          >
            {title}
          </span>
          {dirty && (
            <span
              style={{
                width: 6, height: 6, borderRadius: 999,
                background: "var(--zp-accent)",
                flexShrink: 0,
              }}
              title="Unsaved changes"
              aria-hidden
            />
          )}
        </div>
        {path && (
          <span
            style={{
              fontSize: 10,
              color: "var(--zp-text-3)",
              fontFamily: "var(--font-mono)",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {path}
          </span>
        )}
      </div>


      {inOtherPane !== undefined && (
        <span
          style={{
            fontSize: 9,
            letterSpacing: "0.08em",
            fontWeight: 600,
            color: "var(--zp-text-3)",
            padding: "2px 6px",
            borderRadius: 4,
            border: "1px solid var(--zp-border-hair)",
            background: "rgba(255,255,255,0.03)",
            flexShrink: 0,
          }}
        >
          PANE {inOtherPane}
        </span>
      )}
    </button>
  );
}
