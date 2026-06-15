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

export const zpTheme = EditorView.theme({
  "&": {
    backgroundColor: "var(--zp-bg-1)",
    color: "var(--zp-text-1)",
    height: "100%",
  },
  ".cm-scroller": {
    fontFamily: "var(--font-mono)",
    fontSize: "inherit",
    overflow: "auto",
    lineHeight: "1.65",


    marginRight: "14px",
    marginBottom: "14px",
  },
  ".cm-content": {
    padding: "12px 0",
    caretColor: "var(--zp-accent)",
  },
  ".cm-cursor, .cm-dropCursor": {
    borderLeftColor: "var(--zp-accent)",
    borderLeftWidth: "2px",
  },
  ".cm-activeLine": {
    backgroundColor: "rgba(122, 162, 255, 0.04)",
  },
  ".cm-activeLineGutter": {
    backgroundColor: "rgba(122, 162, 255, 0.06)",
    color: "var(--zp-text-2)",
  },
  ".cm-gutters": {
    backgroundColor: "var(--zp-bg-1)",
    color: "var(--zp-text-3)",
    border: "none",
    borderRight: "1px solid var(--zp-border-hair)",
    userSelect: "none",
  },
  ".cm-lineNumbers .cm-gutterElement": {
    minWidth: "3.5em",
    padding: "0 10px 0 14px",
    color: "var(--zp-text-3)",
    fontSize: "0.85em",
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
    color: "var(--zp-accent) !important",
    fontWeight: "bold",
    backgroundColor: "rgba(122, 162, 255, 0.15)",
    borderRadius: "2px",
  },

  ".cm-panels": {
    backgroundColor: "transparent",
    zIndex: 10,
  },
  ".cm-panels.cm-panels-top": {
    borderBottom: "1px solid var(--zp-border-hair)",
  },


  ".cm-panel.cm-search": {
    background: "var(--zp-glass-2)",
    backdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    WebkitBackdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    padding: "10px 40px 10px 14px",
    color: "var(--zp-text-1)",
    borderBottom: "1px solid var(--zp-border-hair)",
    fontFamily: "var(--font-ui)",
    position: "relative",
  },

  ".cm-panel.cm-search input, .cm-panel.cm-search button, .cm-panel.cm-search label": {
    margin: "0",
    verticalAlign: "middle",
    fontFamily: "inherit",
  },


  ".cm-panel.cm-search input[type=text], .cm-panel.cm-search input.cm-textfield": {
    background: "rgba(0,0,0,0.25)",
    border: "1px solid var(--zp-border-strong)",
    borderRadius: "6px",
    color: "var(--zp-text-1)",
    padding: "5px 10px 5px 28px",
    outline: "none",
    fontSize: "0.78rem",
    fontFamily: "var(--font-mono)",
    width: "260px",
    height: "26px",
    boxSizing: "border-box",
    boxShadow: "inset 0 1px 1px rgba(0,0,0,0.20)",
    transition: "border-color 0.1s, background 0.1s, box-shadow 0.1s",
    marginRight: "10px",
  },
  ".cm-panel.cm-search input[name=search]": {

    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa1b1' stroke-width='1.5'><circle cx='7' cy='7' r='4.5'/><path d='M10.5 10.5l3 3'/></svg>\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "8px center",
    backgroundSize: "13px 13px",
  },
  ".cm-panel.cm-search input[name=replace]": {
    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa1b1' stroke-width='1.5'><path d='M2 3l3 3M5 3l-3 3M8 4h5M8 12h5'/></svg>\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "8px center",
    backgroundSize: "13px 13px",
    marginTop: "8px",
  },
  ".cm-panel.cm-search input::placeholder": {
    color: "var(--zp-text-3)",
    fontStyle: "normal",
  },
  ".cm-panel.cm-search input:focus": {
    background: "rgba(0,0,0,0.35)",
    borderColor: "var(--zp-accent)",
    boxShadow: "inset 0 1px 1px rgba(0,0,0,0.25), 0 0 0 2px var(--zp-accent-dim)",
  },


  ".cm-panel.cm-search button": {
    background: "rgba(255,255,255,0.04)",
    border: "1px solid var(--zp-border-hair)",
    borderRadius: "6px",
    color: "var(--zp-text-2)",
    cursor: "pointer",
    padding: "0 12px",
    height: "26px",
    fontSize: "0.72rem",
    fontWeight: "500",
    letterSpacing: "0.02em",
    transition: "background 0.1s, color 0.1s, border-color 0.1s",
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    marginRight: "4px",
  },
  ".cm-panel.cm-search button:hover": {
    background: "rgba(255,255,255,0.10)",
    color: "var(--zp-text-1)",
    borderColor: "var(--zp-border-strong)",
  },
  ".cm-panel.cm-search button:active": {
    background: "rgba(122,162,255,0.18)",
    color: "var(--zp-accent)",
    borderColor: "var(--zp-accent)",
  },


  ".cm-panel.cm-search button[name=next], .cm-panel.cm-search button[name=prev], .cm-panel.cm-search button[name=select]": {
    width: "26px",
    padding: "0",
    fontSize: "0",
    color: "var(--zp-text-2)",
  },
  ".cm-panel.cm-search button[name=next]::before": {
    content: "'↓'",
    fontSize: "13px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
  },
  ".cm-panel.cm-search button[name=prev]::before": {
    content: "'↑'",
    fontSize: "13px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
  },
  ".cm-panel.cm-search button[name=select]::before": {
    content: "'≡'",
    fontSize: "14px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
  },

  ".cm-panel.cm-search button[name=prev]": {
    marginLeft: "0",
  },
  ".cm-panel.cm-search button[name=select]": {
    marginRight: "10px",
  },


  ".cm-panel.cm-search button[name=replace], .cm-panel.cm-search button[name=replaceAll]": {
    background: "rgba(255,255,255,0.06)",
    color: "var(--zp-text-1)",
  },
  ".cm-panel.cm-search button[name=replaceAll]": {
    background: "var(--zp-accent-dim)",
    color: "var(--zp-text-1)",
    borderColor: "var(--zp-accent)",
  },
  ".cm-panel.cm-search button[name=replaceAll]:hover": {
    background: "var(--zp-accent)",
    color: "#0a0b10",
    borderColor: "var(--zp-accent)",
  },


  ".cm-panel.cm-search label": {
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    gap: "5px",
    height: "26px",
    padding: "0 10px",
    marginRight: "4px",
    borderRadius: "6px",
    background: "rgba(255,255,255,0.03)",
    border: "1px solid var(--zp-border-hair)",
    color: "var(--zp-text-3)",
    fontSize: "11px",
    fontFamily: "var(--font-ui)",
    fontWeight: "500",
    cursor: "pointer",
    userSelect: "none",
    transition: "background 0.1s, color 0.1s, border-color 0.1s",
  },
  ".cm-panel.cm-search label:hover": {
    background: "rgba(255,255,255,0.07)",
    color: "var(--zp-text-1)",
    borderColor: "var(--zp-border-strong)",
  },
  ".cm-panel.cm-search label:has(input:checked)": {
    background: "var(--zp-accent-dim)",
    color: "var(--zp-accent)",
    borderColor: "var(--zp-accent)",
  },

  ".cm-panel.cm-search label input[type=checkbox]": {
    position: "absolute",
    width: "1px",
    height: "1px",
    opacity: "0",
    pointerEvents: "none",
    margin: "0",
  },

  ".cm-panel.cm-search label:nth-of-type(1)::before": {
    content: "'Aa'",
    fontSize: "11px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
    letterSpacing: "0",
  },
  ".cm-panel.cm-search label:nth-of-type(2)::before": {
    content: "'.*'",
    fontSize: "12px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
    letterSpacing: "0",
  },
  ".cm-panel.cm-search label:nth-of-type(3)::before": {
    content: "'ab|'",
    fontSize: "11px",
    fontWeight: "700",
    fontFamily: "var(--font-mono)",
    letterSpacing: "0",
  },


  ".cm-panel.cm-search button[name=close]": {
    position: "absolute",
    top: "8px",
    right: "8px",
    margin: "0",
    padding: "0",
    width: "22px",
    height: "22px",
    minWidth: "0",
    fontSize: "16px",
    lineHeight: "1",
    color: "var(--zp-text-3)",
    background: "transparent",
    border: "1px solid transparent",
    borderRadius: "5px",
  },
  ".cm-panel.cm-search button[name=close]:hover": {
    background: "rgba(255,99,99,0.15)",
    color: "#ff8a8a",
    borderColor: "rgba(255,99,99,0.30)",
  },


  ".cm-panel.cm-search br": {
    display: "block",
    content: "''",
    marginBottom: "0",
  },


  ".cm-searchMatch": {
    backgroundColor: "rgba(122,162,255,0.18)",
    outline: "1px solid var(--zp-accent-dim)",
    borderRadius: "2px",
  },
  ".cm-searchMatch-selected": {
    backgroundColor: "rgba(122,162,255,0.40)",
    outline: "1px solid var(--zp-accent)",
  },

  ".cm-specialChar": {
    color: "var(--zp-text-3)",
  },

  ".cm-scroller::-webkit-scrollbar": {
    width: "8px",
    height: "8px",
  },
  ".cm-scroller::-webkit-scrollbar-track": {
    background: "transparent",
  },
  ".cm-scroller::-webkit-scrollbar-thumb": {
    background: "rgba(255,255,255,0.10)",
    borderRadius: "4px",
  },
  ".cm-scroller::-webkit-scrollbar-thumb:hover": {
    background: "rgba(255,255,255,0.18)",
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
  return lineNumbers();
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
