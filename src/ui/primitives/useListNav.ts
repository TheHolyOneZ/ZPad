import { useEffect, useRef, useState } from "react";

export function useListNav(count: number, resetKey: unknown, onPick: (index: number) => void) {
  const [selected, setSelected] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelected(0);
  }, [resetKey]);

  useEffect(() => {
    listRef.current?.querySelector(`[data-idx="${selected}"]`)?.scrollIntoView({ block: "nearest" });
  }, [selected]);

  function onKeyDown(e: React.KeyboardEvent) {
    if (count === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelected((s) => (s + 1) % count);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelected((s) => (s - 1 + count) % count);
    } else if (e.key === "PageDown") {
      e.preventDefault();
      setSelected((s) => Math.min(count - 1, s + 8));
    } else if (e.key === "PageUp") {
      e.preventDefault();
      setSelected((s) => Math.max(0, s - 8));
    } else if (e.key === "Enter") {
      e.preventDefault();
      onPick(Math.min(selected, count - 1));
    }
  }

  return { selected: Math.min(selected, Math.max(0, count - 1)), setSelected, listRef, onKeyDown };
}
