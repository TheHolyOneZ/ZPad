import {
  drawSelection,
  EditorView,
  gutter,
  GutterMarker,
  gutters,
  highlightActiveLine,
  highlightSpecialChars,
  keymap,
  lineNumbers,
  rectangularSelection,
  crosshairCursor,
  dropCursor,
} from "@codemirror/view";
import {
  defaultKeymap,
  history,
  historyKeymap,
  indentWithTab,
  moveLineDown,
  moveLineUp,
  copyLineDown,
  selectLine,
  deleteLine,
} from "@codemirror/commands";
import { search, searchKeymap } from "@codemirror/search";
import { EditorState, Compartment } from "@codemirror/state";
import {
  bracketMatching,
  indentOnInput,
} from "@codemirror/language";
import { closeBrackets, closeBracketsKeymap } from "@codemirror/autocomplete";
import { mentionLinks, type MentionLinksOpts } from "./mentionLinks";
import { lineSelectHandlers, lineSelectMargin } from "./lineSelect";

const svgMask = (path: string) =>
  `url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='black' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'>${path}</svg>")`;

const iconButton = (path: string) => ({
  width: "26px",
  padding: "0",
  fontSize: "0",
  "&::before": {
    content: "''",
    width: "14px",
    height: "14px",
    backgroundColor: "currentColor",
    maskImage: svgMask(path),
    WebkitMaskImage: svgMask(path),
    maskSize: "14px 14px",
    WebkitMaskSize: "14px 14px",
  },
});

export const zpTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--zp-bg-1)",
    color: "var(--zp-text-1)",
    height: "100%",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-editor)",
    fontSize: "inherit",
    overflow: "auto",
    lineHeight: "1.6",
    fontVariantLigatures: "none",
    marginRight: "14px",
    marginBottom: "14px",
  },
  ".cm-content": {
    padding: "12px 0",
    caretColor: "var(--zp-accent)",
  },
  ".cm-line": {
    padding: "0 16px 0 4px",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--zp-accent)",
    borderLeftWidth: "2px",
  },
  ".cm-activeLine": {
    backgroundColor: "var(--zp-hover)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "transparent",
    color: "var(--zp-text-1)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--zp-bg-1)",
    color: "var(--zp-text-3)",
    border: "none",
    userSelect: "none",
    paddingLeft: "8px",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    minWidth: "3.2em",
    padding: "0 4px 0 12px",
    color: "var(--zp-text-3)",
    fontSize: "0.86em",
    fontVariantNumeric: "tabular-nums",
  },
  ".cm-lineNumbers .cm-gutterElement.cm-activeLineGutter": {
    color: "var(--zp-text-1)",
  },
  ".cm-gutterElement:hover": {
    color: "var(--zp-text-1)",
  },
  ".cm-selectionBackground": {
    backgroundColor: "var(--zp-accent-dim) !important",
  },
  "&.cm-focused .cm-selectionBackground": {
    backgroundColor: "var(--zp-accent-dim) !important",
  },
  "::selection": {
    backgroundColor: "var(--zp-accent-dim) !important",
  },
  ".cm-matchingBracket": {
    color: "var(--zp-text-1) !important",
    backgroundColor: "var(--zp-accent-soft)",
    outline: "1px solid var(--zp-accent-line)",
    borderRadius: "2px",
  },
  ".cm-panels": {
    backgroundColor: "transparent",
    color: "var(--zp-text-1)",
    zIndex: 10,
  },
  ".cm-panels.cm-panels-top": {
    borderBottom: "1px solid var(--zp-border-hair)",
  },
  ".cm-panel.cm-search": {
    background: "var(--zp-glass-2)",
    backdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    WebkitBackdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    padding: "8px 44px 8px 12px",
    color: "var(--zp-text-1)",
    fontFamily: "var(--font-ui)",
    position: "relative",
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    rowGap: "6px",
  },
  ".cm-panel.cm-search input, .cm-panel.cm-search button, .cm-panel.cm-search label": {
    margin: "0",
    fontFamily: "inherit",
  },
  ".cm-panel.cm-search input[type=text], .cm-panel.cm-search input.cm-textfield": {
    background: "var(--zp-field)",
    border: "1px solid var(--zp-border-strong)",
    borderRadius: "6px",
    color: "var(--zp-text-1)",
    padding: "0 10px",
    outline: "none",
    fontSize: "13px",
    fontFamily: "var(--font-editor)",
    width: "240px",
    height: "28px",
    boxSizing: "border-box",
    marginRight: "8px",
  },
  ".cm-panel.cm-search input::placeholder": {
    color: "var(--zp-text-3)",
  },
  ".cm-panel.cm-search input:focus": {
    borderColor: "var(--zp-accent)",
    boxShadow: "0 0 0 2px var(--zp-accent-dim)",
  },
  ".cm-panel.cm-search button": {
    background: "transparent",
    border: "1px solid var(--zp-border-hair)",
    borderRadius: "6px",
    color: "var(--zp-text-2)",
    cursor: "pointer",
    padding: "0 10px",
    height: "28px",
    fontSize: "12.5px",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    marginRight: "4px",
    transition: "background-color 120ms ease-out, color 120ms ease-out",
  },
  ".cm-panel.cm-search button:hover": {
    background: "var(--zp-hover)",
    color: "var(--zp-text-1)",
  },
  ".cm-panel.cm-search button:active": {
    background: "var(--zp-press)",
  },
  ".cm-panel.cm-search button[name=next]": iconButton("<path d='M8 3v10M4 9l4 4 4-4'/>"),
  ".cm-panel.cm-search button[name=prev]": iconButton("<path d='M8 13V3M4 7l4-4 4 4'/>"),
  ".cm-panel.cm-search button[name=select]": {
    ...iconButton("<path d='M3 4h10M3 8h10M3 12h10'/>"),
    marginRight: "10px",
  },
  ".cm-panel.cm-search button[name=replaceAll]": {
    background: "var(--zp-accent)",
    borderColor: "var(--zp-accent)",
    color: "var(--zp-on-accent)",
  },
  ".cm-panel.cm-search button[name=replaceAll]:hover": {
    background: "var(--zp-accent)",
    color: "var(--zp-on-accent)",
    filter: "brightness(1.08)",
  },
  ".cm-panel.cm-search label": {
    display: "inline-flex",
    alignItems: "center",
    height: "28px",
    padding: "0 9px",
    marginRight: "4px",
    borderRadius: "6px",
    border: "1px solid var(--zp-border-hair)",
    color: "var(--zp-text-2)",
    fontSize: "12px",
    cursor: "pointer",
    userSelect: "none",
    transition: "background-color 120ms ease-out, color 120ms ease-out",
  },
  ".cm-panel.cm-search label:hover": {
    background: "var(--zp-hover)",
    color: "var(--zp-text-1)",
  },
  ".cm-panel.cm-search label:has(input:checked)": {
    background: "var(--zp-accent-soft)",
    color: "var(--zp-text-1)",
    borderColor: "var(--zp-accent-line)",
  },
  ".cm-panel.cm-search label input[type=checkbox]": {
    position: "absolute",
    width: "1px",
    height: "1px",
    opacity: "0",
    pointerEvents: "none",
  },
  ".cm-panel.cm-search button[name=close]": {
    position: "absolute",
    top: "8px",
    right: "10px",
    margin: "0",
    padding: "0",
    width: "28px",
    height: "28px",
    fontSize: "0",
    color: "var(--zp-text-2)",
    border: "1px solid transparent",
    "&::before": {
      content: "''",
      width: "12px",
      height: "12px",
      backgroundColor: "currentColor",
      maskImage: svgMask("<path d='M3 3l10 10M13 3L3 13'/>"),
      WebkitMaskImage: svgMask("<path d='M3 3l10 10M13 3L3 13'/>"),
      maskSize: "12px 12px",
      WebkitMaskSize: "12px 12px",
    },
  },
  ".cm-panel.cm-search button[name=close]:hover": {
    background: "var(--zp-danger-soft)",
    color: "var(--zp-danger)",
  },
  ".cm-panel.cm-search br": {
    flexBasis: "100%",
    height: "0",
    content: "''",
  },
  ".cm-searchMatch": {
    backgroundColor: "var(--zp-accent-soft)",
    outline: "1px solid var(--zp-accent-line)",
    borderRadius: "2px",
  },
  ".cm-searchMatch-selected": {
    backgroundColor: "var(--zp-accent-dim)",
    outline: "1px solid var(--zp-accent)",
  },
  ".cm-specialChar": {
    color: "var(--zp-text-3)",
  },
  ".cm-scroller::-webkit-scrollbar": {
    width: "10px",
    height: "10px",
  },
  ".cm-scroller::-webkit-scrollbar-track": {
    background: "transparent",
  },
  ".cm-scroller::-webkit-scrollbar-thumb": {
    background: "var(--zp-scroll)",
    borderRadius: "5px",
    border: "3px solid transparent",
    backgroundClip: "padding-box",
  },
  ".cm-scroller::-webkit-scrollbar-thumb:hover": {
    background: "var(--zp-scroll-hover)",
    border: "3px solid transparent",
    backgroundClip: "padding-box",
  },
});

const editingKeymap = keymap.of([
  { key: "Alt-ArrowUp", run: moveLineUp },
  { key: "Alt-ArrowDown", run: moveLineDown },
  { key: "Shift-Alt-ArrowDown", run: copyLineDown },
  { key: "Ctrl-Shift-k", run: deleteLine },
  { key: "Ctrl-l", run: selectLine },
]);

export const wordWrapCompartment = new Compartment();
export const lineNumbersCompartment = new Compartment();
export const fontSizeCompartment = new Compartment();
export const tabSizeCompartment = new Compartment();
export const readOnlyCompartment = new Compartment();

export const wordWrapExt = (on: boolean) => on ? EditorView.lineWrapping : [];

class RelativeLineMarker extends GutterMarker {
  constructor(readonly text: string) { super(); }
  eq(other: GutterMarker) {
    return other instanceof RelativeLineMarker && this.text === other.text;
  }
  toDOM() { return document.createTextNode(this.text); }
}

const relativeLineNumberGutter = [
  gutters(),
  gutter({
    class: "cm-lineNumbers",
    domEventHandlers: lineSelectHandlers,
    lineMarker(view, line) {
      const lineNo = view.state.doc.lineAt(line.from).number;
      const curLine = view.state.doc.lineAt(view.state.selection.main.head).number;
      return new RelativeLineMarker(
        lineNo === curLine ? String(lineNo) : String(Math.abs(lineNo - curLine))
      );
    },
    lineMarkerChange: (update) => update.selectionSet || update.docChanged,
    widgetMarker: () => null,
    initialSpacer: (view) => new RelativeLineMarker(String(view.state.doc.lines)),
    updateSpacer: (spacer, update) => {
      const lines = String(update.view.state.doc.lines);
      return (spacer as RelativeLineMarker).text === lines
        ? spacer
        : new RelativeLineMarker(lines);
    },
  }),
];

export const lineNumbersExt = (on: boolean, style: "on" | "relative" = "on") => {
  if (!on) return [];
  if (style === "relative") return relativeLineNumberGutter;
  return lineNumbers({ domEventHandlers: lineSelectHandlers });
};
export const fontSizeExt = (px: number) =>
  EditorView.theme({ "&": { fontSize: `${px}px` } });
export const tabSizeExt = (n: number) => EditorState.tabSize.of(n);
export const readOnlyExt = (on: boolean) =>
  on ? EditorState.readOnly.of(true) : [];

export function buildExtensions(opts: {
  wordWrap: boolean;
  showLineNumbers: boolean;
  lineNumberStyle?: "on" | "relative";
  fontSize: number;
  tabSize: number;
  readOnly?: boolean;
  onChange: (content: string) => void;
  onCursorMove?: (line: number, col: number) => void;
  registerGoToLine?: (fn: (line: number) => void) => void;
  mentionLinks?: MentionLinksOpts;
}) {
  return [
    zpTheme,
    fontSizeCompartment.of(fontSizeExt(opts.fontSize)),
    lineNumbersCompartment.of(lineNumbersExt(opts.showLineNumbers, opts.lineNumberStyle)),
    lineSelectMargin,
    wordWrapCompartment.of(wordWrapExt(opts.wordWrap)),
    readOnlyCompartment.of(readOnlyExt(opts.readOnly ?? false)),
    history(),
    drawSelection(),
    dropCursor(),
    highlightActiveLine(),
    highlightSpecialChars(),
    rectangularSelection(),
    crosshairCursor(),
    bracketMatching(),
    closeBrackets(),
    indentOnInput(),
    search({ top: true }),

    EditorState.phrases.of({
      regexp: "regex",
      "by word": "whole word",
      "match case": "case",
    }),
    tabSizeCompartment.of(tabSizeExt(opts.tabSize)),

    EditorState.allowMultipleSelections.of(true),
    keymap.of([
      indentWithTab,
      ...closeBracketsKeymap,
      ...defaultKeymap,
      ...historyKeymap,
      ...searchKeymap,
    ]),
    editingKeymap,
    opts.mentionLinks ? mentionLinks(opts.mentionLinks) : [],
    EditorView.updateListener.of((update) => {
      if (update.docChanged) {
        opts.onChange(update.state.doc.toString());
      }
      if ((update.docChanged || update.selectionSet) && opts.onCursorMove) {
        const pos = update.state.selection.main.head;
        const line = update.state.doc.lineAt(pos);
        opts.onCursorMove(line.number, pos - line.from + 1);
      }
    }),
  ];
}
