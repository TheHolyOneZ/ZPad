import { useEffect, useRef, useCallback, useState } from "react";
import { indexFile, getLines, readLineChunk, type LineSlice } from "../ipc/bridge";

const FETCH_COUNT = 120;
const OVERSCAN = 20;
const LOAD_MORE_BYTES = 2_000;


const MAX_CSS_PX = 30_000_000;


const MAX_DISPLAY_CHARS = 1000;

function formatBytes(n: number): string {
  if (n < 1000) return `${n} B`;
  if (n < 1_000_000) return `${(n / 1000).toFixed(1)} KB`;
  if (n < 1_000_000_000) return `${(n / 1_000_000).toFixed(1)} MB`;
  return `${(n / 1_000_000_000).toFixed(2)} GB`;
}

interface Props {
  path: string;
  totalBytes: number;
  encoding: string;
  fontSize?: number;
}


type ExtendedState = Map<number, { extraText: string; loadedBytes: number; hasMore: boolean }>;

export function LargeFileViewer({ path, totalBytes, encoding, fontSize = 13 }: Props) {
  const [totalLines, setTotalLines] = useState(0);
  const [indexing, setIndexing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [slice, setSlice] = useState<{ start: number; lines: LineSlice[] } | null>(null);
  const [extended, setExtended] = useState<ExtendedState>(() => new Map());
  const loadingMoreRef = useRef<Set<number>>(new Set());

  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTopRef = useRef(0);
  const containerHRef = useRef(600);
  const rafRef = useRef<number | null>(null);
  const reqIdRef = useRef(0);
  const [, setRenderTick] = useState(0);

  const lineH = Math.round(fontSize * 1.46);


  useEffect(() => {
    setIndexing(true);
    setError(null);
    setSlice(null);
    setTotalLines(0);

    setExtended(new Map());
    loadingMoreRef.current.clear();

    indexFile(path)
      .then((r) => {
        setTotalLines(r.total_lines);
        setIndexing(false);
      })
      .catch((e) => {
        setError(String(e));
        setIndexing(false);
      });
  }, [path, totalBytes]);


  const handleLoadMore = useCallback((lineNum: number, line: LineSlice) => {
    if (loadingMoreRef.current.has(lineNum)) return;
    loadingMoreRef.current.add(lineNum);

    const existing = extended.get(lineNum);
    const startedFrom = (existing?.loadedBytes ?? line.loaded_bytes);
    const byteOffset = line.line_start + startedFrom;

    readLineChunk(path, byteOffset, LOAD_MORE_BYTES)
      .then((chunk) => {
        setExtended((cur) => {
          const next = new Map(cur);
          const prev = next.get(lineNum);
          next.set(lineNum, {
            extraText: (prev?.extraText ?? "") + chunk.text,
            loadedBytes: startedFrom + chunk.bytes_read,
            hasMore: chunk.has_more,
          });
          return next;
        });
      })
      .catch(() => {})
      .finally(() => { loadingMoreRef.current.delete(lineNum); });
  }, [path, extended]);


  function getScrollMetrics(total: number) {
    const logicalPx = total * lineH;
    const cssHeight = Math.min(logicalPx, MAX_CSS_PX);
    const scale = logicalPx > MAX_CSS_PX ? cssHeight / logicalPx : 1;
    return { cssHeight, scale };
  }

  function cssToLogical(cssScrollTop: number, scale: number) {
    return scale < 1 ? cssScrollTop / scale : cssScrollTop;
  }

  function logicalToCss(logicalTop: number, scale: number) {
    return scale < 1 ? logicalTop * scale : logicalTop;
  }


  const fetchVisible = useCallback(
    (logicalScrollTop: number, containerH: number, total: number) => {
      if (total === 0) return;
      const firstVisible = Math.floor(logicalScrollTop / lineH);
      const lastVisible = Math.ceil((logicalScrollTop + containerH) / lineH);
      const start = Math.max(0, firstVisible - OVERSCAN);
      const end = Math.min(total, lastVisible + OVERSCAN);
      const count = Math.max(FETCH_COUNT, end - start);
      const reqId = ++reqIdRef.current;

      getLines(path, start, count)
        .then((lines) => {
          if (reqId !== reqIdRef.current) return;
          setSlice({ start, lines });
        })
        .catch(() => {});
    },
    [path, lineH]
  );

  useEffect(() => {
    if (!indexing && totalLines > 0) {
      fetchVisible(0, containerHRef.current, totalLines);
    }
  }, [indexing, totalLines, fetchVisible]);


  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    containerHRef.current = el.clientHeight;
    const ro = new ResizeObserver(([entry]) => {
      containerHRef.current = entry.contentRect.height;
      setRenderTick((n) => n + 1);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);


  const handleScroll = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const el = scrollRef.current;
      if (!el) return;
      scrollTopRef.current = el.scrollTop;
      setRenderTick((n) => n + 1);
      const { scale } = getScrollMetrics(totalLines);
      const logical = cssToLogical(el.scrollTop, scale);
      fetchVisible(logical, containerHRef.current, totalLines);
    });


  }, [fetchVisible, totalLines]);


  const { cssHeight, scale } = getScrollMetrics(totalLines);

  const gutterWidth = Math.max(3, String(totalLines || 1).length) * 8 + 24;

  if (error) {
    return (
      <div
        style={{
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--zp-text-3)",
          fontFamily: "var(--font-ui)",
          fontSize: 13,
        }}
      >
        Failed to open file: {error}
      </div>
    );
  }

  return (
    <div
      style={{
        height: "100%",
        display: "flex",
        flexDirection: "column",
        background: "var(--zp-bg-0)",
        overflow: "hidden",
      }}
    >
      {indexing && (
        <div style={{ height: 2, background: "var(--zp-bg-2)", flexShrink: 0, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: "30%",
              background: "var(--zp-accent)",
              animation: "zp-shimmer 1.2s ease-in-out infinite",
            }}
          />
        </div>
      )}


      <div
        ref={scrollRef}
        onScroll={handleScroll}
        style={{
          flex: 1,
          overflow: "auto",
          position: "relative",
          fontFamily: "var(--font-mono)",
          fontSize,
          lineHeight: `${lineH}px`,
          color: "var(--zp-text-1)",


          marginRight: 14,
          marginBottom: 14,
        }}
      >
        <div style={{ height: cssHeight, position: "relative" }}>
          {slice && slice.lines.length > 0 && (
            <div
              style={{
                position: "absolute",

                top: logicalToCss(slice.start * lineH, scale),
                left: 0,
                right: 0,
              }}
            >
              {slice.lines.map((line, i) => {
                const num = slice.start + i + 1;
                const ext = extended.get(num);
                const stillTruncated = line.truncated && (ext?.hasMore ?? true);
                const remainingBytes = stillTruncated
                  ? line.full_length - (ext?.loadedBytes ?? line.loaded_bytes)
                  : 0;


                const displayBase = line.text.length > MAX_DISPLAY_CHARS
                  ? line.text.slice(0, MAX_DISPLAY_CHARS)
                  : line.text;
                const extText = ext?.extraText ?? "";
                const remainingBudget = Math.max(0, MAX_DISPLAY_CHARS * 4 - displayBase.length);
                const displayExt = extText.length > remainingBudget
                  ? extText.slice(0, remainingBudget)
                  : extText;
                return (
                  <div
                    key={num}
                    style={{
                      display: "flex",
                      height: lineH,
                      alignItems: "center",


                    }}
                  >
                    <span
                      style={{
                        width: gutterWidth,
                        minWidth: gutterWidth,
                        textAlign: "right",
                        paddingRight: 12,
                        color: line.truncated ? "var(--zp-accent)" : "var(--zp-text-3)",
                        userSelect: "none",
                        flexShrink: 0,
                        fontSize: fontSize - 1,


                        position: "sticky",
                        left: 0,
                        zIndex: 2,
                        background: "var(--zp-bg-0)",
                      }}
                    >
                      {num}
                    </span>
                    <span
                      style={{
                        whiteSpace: "pre",


                        flexShrink: 0,
                        contain: "layout style paint",


                        paddingRight: line.truncated ? 220 : 0,
                      }}
                    >
                      {displayBase}{displayExt}
                    </span>
                    {line.truncated && (
                      <span
                        style={{
                          padding: "0 8px",
                          height: lineH - 4,
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          backgroundColor: "var(--zp-bg-0)",
                          backgroundImage:
                            "linear-gradient(rgba(255,180,60,0.12), rgba(255,180,60,0.12))",
                          border: "1px solid rgba(255, 180, 60, 0.30)",
                          borderRadius: 4,
                          color: "rgba(255, 200, 120, 0.90)",
                          fontFamily: "var(--font-ui)",
                          fontSize: 11,
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                          userSelect: "none",


                          position: "sticky",
                          right: 0,
                          zIndex: 1,
                        }}
                        title={`Real line is ${line.full_length.toLocaleString()} bytes — display capped per line to keep the layout engine responsive.`}
                      >
                        <span style={{ opacity: 0.75 }}>⚠ {formatBytes(line.full_length)}</span>
                        {stillTruncated && (
                          <button
                            onClick={() => handleLoadMore(num, line)}
                            style={{
                              background: "rgba(255, 180, 60, 0.18)",
                              border: "1px solid rgba(255, 180, 60, 0.45)",
                              borderRadius: 3,
                              color: "inherit",
                              fontFamily: "inherit",
                              fontSize: 11,
                              padding: "1px 8px",
                              cursor: "pointer",
                            }}
                          >
                            Load more ({formatBytes(remainingBytes)})
                          </button>
                        )}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div
        style={{
          height: 24,
          display: "flex",
          alignItems: "center",
          paddingInline: 12,
          gap: 20,
          background: "var(--zp-bg-1)",
          borderTop: "1px solid var(--zp-border-hair)",
          fontSize: 11,
          color: "var(--zp-text-3)",
          fontFamily: "var(--font-ui)",
          flexShrink: 0,
        }}
      >
        {indexing ? (
          <span>Indexing…</span>
        ) : (
          <span>{totalLines.toLocaleString()} lines</span>
        )}
        <span>{Math.round(totalBytes / 1_000_000)} MB · {encoding} · Read-only</span>
      </div>
    </div>
  );
}
