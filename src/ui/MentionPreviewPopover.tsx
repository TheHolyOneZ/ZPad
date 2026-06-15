import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { filePreview, type FilePreview } from "../ipc/bridge";
import { basename, dirname } from "../util/path";

interface MentionPreviewPopoverProps {
  path: string;
  anchor: DOMRect;
  broken: boolean;
  onClose: () => void;
  onAction: (action: "open" | "pin" | "reveal" | "create") => void;
}


const previewCache = new Map<string, FilePreview>();

function fmtSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

function fmtRelative(mtimeSecs: number): string {
  if (!mtimeSecs) return "";
  const diff = Date.now() / 1000 - mtimeSecs;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86_400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 7 * 86_400) return `${Math.floor(diff / 86_400)}d ago`;
  const d = new Date(mtimeSecs * 1000);
  return d.toLocaleDateString();
}

export function MentionPreviewPopover({
  path,
  anchor,
  broken,
  onClose,
  onAction,
}: MentionPreviewPopoverProps) {
  const [preview, setPreview] = useState<FilePreview | null>(
    () => previewCache.get(path) ?? null,
  );
  const [missing, setMissing] = useState(broken);
  const ref = useRef<HTMLDivElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (broken) {
      setMissing(true);
      return;
    }
    if (previewCache.has(path)) {
      setPreview(previewCache.get(path)!);
      return;
    }
    let cancelled = false;
    filePreview(path, 12, 8192)
      .then((p) => {
        if (cancelled) return;
        previewCache.set(path, p);
        setPreview(p);
      })
      .catch(() => {
        if (cancelled) return;
        setMissing(true);
      });
    return () => {
      cancelled = true;
    };
  }, [path, broken]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    function onDown(e: MouseEvent) {
      if (ref.current?.contains(e.target as Node)) return;
      onClose();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [onClose]);


  const WIDTH = 360;
  const ESTIMATED_HEIGHT = 280;
  const GAP = 6;
  const roomBelow = window.innerHeight - anchor.bottom;
  const placeAbove = roomBelow < ESTIMATED_HEIGHT && anchor.top > ESTIMATED_HEIGHT;
  const top = placeAbove ? Math.max(8, anchor.top - ESTIMATED_HEIGHT - GAP) : anchor.bottom + GAP;
  const left = Math.min(
    Math.max(8, anchor.left),
    window.innerWidth - WIDTH - 8,
  );

  const fileName = basename(path);
  const dir = dirname(path);

  function clearCloseTimer() {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }

  return createPortal(
    <div
      ref={ref}
      className="zp-glass-2 rounded-lg overflow-hidden"
      role="tooltip"
      onMouseEnter={clearCloseTimer}
      onMouseLeave={() => {
        clearCloseTimer();
        closeTimerRef.current = setTimeout(onClose, 200);
      }}
      style={{
        position: "fixed",
        top,
        left,
        width: WIDTH,
        zIndex: 10001,
        fontFamily: "var(--font-ui)",
        boxShadow: "var(--zp-shadow-2)",
      }}
    >
      <div
        style={{
          padding: "10px 12px",
          borderBottom: "1px solid var(--zp-border-hair)",
          display: "flex",
          alignItems: "center",
          gap: 8,
        }}
      >
        <span style={{ fontSize: 14 }}>{missing ? "⚠" : "📄"}</span>
        <span
          style={{
            color: "var(--zp-text-1)",
            fontWeight: 500,
            fontSize: 13,
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            flex: 1,
          }}
          title={fileName}
        >
          {fileName}
        </span>
        <button
          onClick={onClose}
          aria-label="Close"
          style={{
            color: "var(--zp-text-3)",
            background: "transparent",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
            lineHeight: 1,
            padding: 2,
          }}
          onMouseEnter={(e) => (e.currentTarget.style.color = "var(--zp-text-1)")}
          onMouseLeave={(e) => (e.currentTarget.style.color = "var(--zp-text-3)")}
        >
          ×
        </button>
      </div>

      <div
        style={{
          padding: "8px 12px",
          fontSize: 11,
          color: "var(--zp-text-3)",
          fontFamily: "var(--font-mono)",
          overflow: "hidden",
          textOverflow: "ellipsis",
          whiteSpace: "nowrap",
        }}
        title={dir}
      >
        {dir}
      </div>

      {missing ? (
        <div style={{ padding: "12px", color: "var(--zp-text-2)", fontSize: 12 }}>
          File not found at the resolved path.
        </div>
      ) : preview ? (
        <>
          <div
            style={{
              padding: "0 12px 8px",
              fontSize: 11,
              color: "var(--zp-text-3)",
              borderBottom: "1px solid var(--zp-border-hair)",
            }}
          >
            {fmtSize(preview.total_bytes)} · {preview.total_lines} lines · {fmtRelative(preview.mtime_secs)}
            {preview.encoding !== "UTF-8" ? ` · ${preview.encoding}` : ""}
          </div>
          <div
            style={{
              padding: "8px 12px",
              maxHeight: 200,
              overflow: "auto",
              fontFamily: "var(--font-mono)",
              fontSize: 11,
              lineHeight: 1.5,
              color: "var(--zp-text-1)",
              background: "rgba(0,0,0,0.18)",
            }}
          >
            {preview.lines.length === 0 ? (
              <div style={{ color: "var(--zp-text-3)", fontStyle: "italic" }}>
                (empty file)
              </div>
            ) : (
              preview.lines.map((line, i) => (
                <div
                  key={i}
                  style={{ display: "flex", gap: 8, whiteSpace: "pre" }}
                >
                  <span
                    style={{
                      color: "var(--zp-text-3)",
                      minWidth: "2ch",
                      textAlign: "right",
                      userSelect: "none",
                    }}
                  >
                    {i + 1}
                  </span>
                  <span>{line || " "}</span>
                </div>
              ))
            )}
            {preview.truncated && (
              <div style={{ color: "var(--zp-text-3)", paddingTop: 4 }}>…</div>
            )}
          </div>
        </>
      ) : (
        <div style={{ padding: "16px", color: "var(--zp-text-3)", fontSize: 12 }}>
          Loading preview…
        </div>
      )}

      <div
        style={{
          display: "flex",
          gap: 4,
          padding: "8px 12px",
          borderTop: "1px solid var(--zp-border-hair)",
          background: "rgba(0,0,0,0.10)",
        }}
      >
        {missing ? (
          <button
            onClick={() => onAction("create")}
            style={actionButtonStyle(true)}
          >
            Create file
          </button>
        ) : (
          <>
            <button onClick={() => onAction("open")} style={actionButtonStyle(true)}>
              Open
            </button>
            <button onClick={() => onAction("pin")} style={actionButtonStyle(false)}>
              Pin
            </button>
            <button onClick={() => onAction("reveal")} style={actionButtonStyle(false)}>
              Reveal
            </button>
          </>
        )}
      </div>
    </div>,
    document.body,
  );
}

function actionButtonStyle(primary: boolean): React.CSSProperties {
  return {
    flex: 1,
    background: primary ? "var(--zp-accent-dim)" : "rgba(255,255,255,0.04)",
    border: `1px solid ${primary ? "var(--zp-accent)" : "var(--zp-border-hair)"}`,
    borderRadius: 5,
    color: primary ? "var(--zp-text-1)" : "var(--zp-text-2)",
    cursor: "pointer",
    padding: "5px 10px",
    fontSize: 11,
    fontWeight: 500,
    fontFamily: "var(--font-ui)",
    transition: "background 0.1s, color 0.1s, border-color 0.1s",
  };
}
