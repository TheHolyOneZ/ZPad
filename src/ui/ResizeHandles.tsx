import { useEffect, useState } from "react";
import { getCurrentWindow } from "@tauri-apps/api/window";

type Direction = "North" | "South" | "East" | "West" | "NorthEast" | "NorthWest" | "SouthEast" | "SouthWest";

export const EDGE = 7;
export const CORNER = 14;

const HANDLES: Array<{ dir: Direction; cursor: string; style: React.CSSProperties }> = [
  { dir: "North", cursor: "ns-resize", style: { top: 0, left: CORNER, right: CORNER, height: EDGE } },
  { dir: "South", cursor: "ns-resize", style: { bottom: 0, left: CORNER, right: CORNER, height: EDGE } },
  { dir: "West", cursor: "ew-resize", style: { left: 0, top: CORNER, bottom: CORNER, width: EDGE } },
  { dir: "East", cursor: "ew-resize", style: { right: 0, top: CORNER, bottom: CORNER, width: EDGE } },
  { dir: "NorthWest", cursor: "nwse-resize", style: { top: 0, left: 0, width: CORNER, height: CORNER } },
  { dir: "NorthEast", cursor: "nesw-resize", style: { top: 0, right: 0, width: CORNER, height: CORNER } },
  { dir: "SouthWest", cursor: "nesw-resize", style: { bottom: 0, left: 0, width: CORNER, height: CORNER } },
  { dir: "SouthEast", cursor: "nwse-resize", style: { bottom: 0, right: 0, width: CORNER, height: CORNER } },
];

export function ResizeHandles() {
  const [locked, setLocked] = useState(false);

  useEffect(() => {
    const win = getCurrentWindow();
    let alive = true;
    const check = async () => {
      try {
        const [max, full] = await Promise.all([win.isMaximized(), win.isFullscreen()]);
        if (alive) setLocked(max || full);
      } catch {
        if (alive) setLocked(false);
      }
    };
    check();
    const unlisten = win.onResized(() => { check(); });
    return () => {
      alive = false;
      unlisten.then((fn) => fn());
    };
  }, []);

  if (locked) return null;

  return (
    <div aria-hidden="true" className="zp-resize">
      {HANDLES.map((h) => (
        <div
          key={h.dir}
          data-resize={h.dir}
          className="zp-resize-handle"
          style={{ ...h.style, cursor: h.cursor }}
          onMouseDown={(e) => {
            if (e.button !== 0) return;
            e.preventDefault();
            e.stopPropagation();
            getCurrentWindow().startResizeDragging(h.dir).catch(() => {});
          }}
          onDoubleClick={(e) => e.stopPropagation()}
        />
      ))}
    </div>
  );
}
