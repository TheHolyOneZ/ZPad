import type { Text } from "@codemirror/state";
import { EditorView, gutter, type BlockInfo } from "@codemirror/view";

export function lineRangeSelection(doc: Text, anchorLine: number, headLine: number) {
  const a = Math.max(1, Math.min(anchorLine, doc.lines));
  const h = Math.max(1, Math.min(headLine, doc.lines));
  if (h >= a) {
    return { anchor: doc.line(a).from, head: Math.min(doc.line(h).to + 1, doc.length) };
  }
  return { anchor: Math.min(doc.line(a).to + 1, doc.length), head: doc.line(h).from };
}

const anchors = new WeakMap<EditorView, number>();

function lineAtClientY(view: EditorView, clientY: number): number {
  const rect = view.scrollDOM.getBoundingClientRect();
  const y = Math.max(rect.top + 1, Math.min(clientY, rect.bottom - 1));
  const block = view.lineBlockAtHeight(y - view.documentTop);
  return view.state.doc.lineAt(block.from).number;
}

export function startLineSelect(view: EditorView, block: BlockInfo, event: Event): boolean {
  const e = event as MouseEvent;
  if (e.button !== 0) return false;
  const doc = view.state.doc;
  const clicked = doc.lineAt(block.from).number;
  const stored = anchors.get(view);
  const anchorLine = e.shiftKey
    ? stored ?? doc.lineAt(view.state.selection.main.anchor).number
    : clicked;
  anchors.set(view, anchorLine);

  let lastHead = -1;
  const select = (headLine: number) => {
    if (headLine === lastHead) return;
    lastHead = headLine;
    view.dispatch({
      selection: lineRangeSelection(view.state.doc, anchorLine, headLine),
      userEvent: "select.pointer",
    });
  };
  select(clicked);
  view.focus();

  let lastY = e.clientY;
  let raf = 0;
  const tick = () => {
    raf = 0;
    const rect = view.scrollDOM.getBoundingClientRect();
    const over = lastY < rect.top ? lastY - rect.top : lastY > rect.bottom ? lastY - rect.bottom : 0;
    if (over === 0) return;
    view.scrollDOM.scrollTop += Math.max(-40, Math.min(40, over / 2));
    select(lineAtClientY(view, lastY));
    raf = requestAnimationFrame(tick);
  };
  const onMove = (ev: MouseEvent) => {
    lastY = ev.clientY;
    select(lineAtClientY(view, ev.clientY));
    if (!raf) raf = requestAnimationFrame(tick);
  };
  const onUp = () => {
    if (raf) cancelAnimationFrame(raf);
    window.removeEventListener("mousemove", onMove);
    window.removeEventListener("mouseup", onUp);
  };
  window.addEventListener("mousemove", onMove);
  window.addEventListener("mouseup", onUp);
  return true;
}

export const lineSelectHandlers = { mousedown: startLineSelect };

const ROW_CURSOR =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 20 20'><path d='M16 1 L16 15.5 L12.6 12.3 L10.4 17.6 L8.3 16.7 L10.5 11.5 L5.8 11.5 Z' fill='white' stroke='black' stroke-width='1.1' stroke-linejoin='round'/></svg>\") 16 1, default";

export const lineSelectMargin = [
  gutter({
    class: "cm-zp-select-margin",
    domEventHandlers: lineSelectHandlers,
  }),
  EditorView.theme({
    ".cm-gutters": { cursor: ROW_CURSOR },
    ".cm-zp-select-margin": { width: "12px", minWidth: "12px" },
  }),
];
