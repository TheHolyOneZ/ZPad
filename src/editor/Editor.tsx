import { useEffect, useRef, useState } from "react";
import { EditorView } from "@codemirror/view";
import { EditorSelection, EditorState } from "@codemirror/state";
import { redo, redoDepth, selectAll, selectLine, undo, undoDepth } from "@codemirror/commands";
import { Menu, type MenuEntry } from "../ui/primitives/Menu";
import { useToastStore } from "../store/toastStore";
import { formatKeys, IS_MAC } from "../util/keys";
import {
  buildExtensions,
  wordWrapCompartment,
  lineNumbersCompartment,
  fontSizeCompartment,
  tabSizeCompartment,
  readOnlyCompartment,
  wordWrapExt,
  lineNumbersExt,
  fontSizeExt,
  tabSizeExt,
  readOnlyExt,
} from "./extensions";
import type { MentionLinksOpts } from "./mentionLinks";

interface EditorProps {
  bufferId: string;
  content: string;
  wordWrap: boolean;
  showLineNumbers: boolean;
  lineNumberStyle?: "on" | "relative";
  fontSize: number;
  tabSize: number;
  readOnly?: boolean;
  onChange: (content: string) => void;
  onCursorMove?: (line: number, col: number) => void;
  onMount?: (api: EditorApi) => void;
  onUnmount?: () => void;
  mentionLinks?: MentionLinksOpts;
}

export interface EditorApi {
  goToLine: (line: number) => void;
  focus: () => void;
  getLineCount: () => number;
  getCursorPosition: () => { line: number; col: number };
}

export function Editor({
  bufferId,
  content,
  wordWrap,
  showLineNumbers,
  lineNumberStyle = "on",
  fontSize,
  tabSize,
  readOnly = false,
  onChange,
  onCursorMove,
  onMount,
  onUnmount,
  mentionLinks,
}: EditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<EditorView | null>(null);
  const isProgrammaticUpdateRef = useRef(false);
  const lastBufferIdRef = useRef<string | null>(null);
  const onChangeRef = useRef(onChange);
  const onCursorMoveRef = useRef(onCursorMove);

  useEffect(() => {
    onChangeRef.current = onChange;
    onCursorMoveRef.current = onCursorMove;
  });

  useEffect(() => {
    if (!containerRef.current) return;
    if (viewRef.current) {
      viewRef.current.destroy();
      viewRef.current = null;
    }

    const view = new EditorView({
      state: EditorState.create({
        doc: content,
        extensions: buildExtensions({
          wordWrap,
          showLineNumbers,
          lineNumberStyle,
          fontSize,
          tabSize,
          readOnly,
          onChange: (c) => {
            if (!isProgrammaticUpdateRef.current) onChangeRef.current(c);
          },
          onCursorMove: (line, col) => onCursorMoveRef.current?.(line, col),
          mentionLinks,
        }),
      }),
      parent: containerRef.current,
    });

    viewRef.current = view;
    lastBufferIdRef.current = bufferId;

    const api: EditorApi = {
      goToLine: (line: number) => {
        const v = viewRef.current;
        if (!v) return;
        const doc = v.state.doc;
        const clampedLine = Math.max(1, Math.min(line, doc.lines));
        const lineInfo = doc.line(clampedLine);
        v.dispatch({
          selection: { anchor: lineInfo.from },
          effects: EditorView.scrollIntoView(lineInfo.from, { y: "center" }),
        });
        v.focus();
      },
      focus: () => viewRef.current?.focus(),
      getLineCount: () => viewRef.current?.state.doc.lines ?? 0,
      getCursorPosition: () => {
        const v = viewRef.current;
        if (!v) return { line: 1, col: 1 };
        const pos = v.state.selection.main.head;
        const line = v.state.doc.lineAt(pos);
        return { line: line.number, col: pos - line.from + 1 };
      },
    };

    onMount?.(api);

    return () => {
      view.destroy();
      viewRef.current = null;
      onUnmount?.();
    };
  }, [bufferId]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view || lastBufferIdRef.current !== bufferId) return;

    const current = view.state.doc.toString();
    if (current === content) return;

    isProgrammaticUpdateRef.current = true;
    view.dispatch({
      changes: { from: 0, to: current.length, insert: content },
    });
    isProgrammaticUpdateRef.current = false;
  }, [bufferId, content]);

  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    view.dispatch({
      effects: [
        wordWrapCompartment.reconfigure(wordWrapExt(wordWrap)),
        lineNumbersCompartment.reconfigure(lineNumbersExt(showLineNumbers, lineNumberStyle)),
        fontSizeCompartment.reconfigure(fontSizeExt(fontSize)),
        tabSizeCompartment.reconfigure(tabSizeExt(tabSize)),
        readOnlyCompartment.reconfigure(readOnlyExt(readOnly)),
      ],
    });
  }, [wordWrap, showLineNumbers, lineNumberStyle, fontSize, tabSize, readOnly]);

  const [menuAt, setMenuAt] = useState<{ x: number; y: number } | null>(null);

  function openContextMenu(e: React.MouseEvent) {
    const view = viewRef.current;
    if (!view) return;
    e.preventDefault();
    const pos = view.posAtCoords({ x: e.clientX, y: e.clientY });
    const inside = view.state.selection.ranges.some((r) => pos != null && pos >= r.from && pos <= r.to && !r.empty);
    if (pos != null && !inside) view.dispatch({ selection: EditorSelection.cursor(pos) });
    view.focus();
    setMenuAt({ x: e.clientX, y: e.clientY });
  }

  function menuEntries(): MenuEntry[] {
    const view = viewRef.current;
    if (!view) return [];
    const st = view.state;
    const ro = st.readOnly;
    const hasSel = st.selection.ranges.some((r) => !r.empty);
    const selected = () => st.selection.ranges.filter((r) => !r.empty).map((r) => st.sliceDoc(r.from, r.to)).join(st.lineBreak);
    const run = (fn: (v: EditorView) => boolean) => () => {
      fn(view);
      view.focus();
    };
    return [
      { label: "Undo", hint: formatKeys("Mod+Z"), disabled: ro || undoDepth(st) === 0, onSelect: run(undo) },
      { label: "Redo", hint: formatKeys(IS_MAC ? "Mod+Shift+Z" : "Mod+Y"), disabled: ro || redoDepth(st) === 0, onSelect: run(redo) },
      "sep",
      {
        label: "Cut",
        hint: formatKeys("Mod+X"),
        disabled: ro || !hasSel,
        onSelect: () => {
          navigator.clipboard.writeText(selected()).then(() => {
            view.dispatch(view.state.replaceSelection(""), { userEvent: "delete.cut" });
            view.focus();
          }).catch(() => {});
        },
      },
      {
        label: "Copy",
        hint: formatKeys("Mod+C"),
        disabled: !hasSel,
        onSelect: () => {
          navigator.clipboard.writeText(selected()).catch(() => {});
          view.focus();
        },
      },
      {
        label: "Paste",
        hint: formatKeys("Mod+V"),
        disabled: ro,
        onSelect: () => {
          navigator.clipboard.readText().then((text) => {
            view.dispatch(view.state.replaceSelection(text), { userEvent: "input.paste", scrollIntoView: true });
            view.focus();
          }).catch(() => {
            view.focus();
            useToastStore.getState().pushToast({ kind: "info", title: `Use ${formatKeys("Mod+V")} to paste`, message: "This system doesn't let ZPad read the clipboard from the menu." });
          });
        },
      },
      {
        label: "Delete",
        hint: "Del",
        disabled: ro || !hasSel,
        onSelect: () => {
          view.dispatch(view.state.replaceSelection(""), { userEvent: "delete.selection" });
          view.focus();
        },
      },
      "sep",
      { label: "Select line", hint: formatKeys(IS_MAC ? "Ctrl+L" : "Mod+L"), onSelect: run(selectLine) },
      { label: "Select all", hint: formatKeys("Mod+A"), onSelect: run(selectAll) },
    ];
  }

  return (
    <>
      <div
        ref={containerRef}
        className="h-full w-full overflow-hidden"
        style={{ background: "var(--zp-bg-1)" }}
        onContextMenu={openContextMenu}
      />
      {menuAt && (
        <Menu
          anchor={{ kind: "point", x: menuAt.x, y: menuAt.y }}
          entries={menuEntries()}
          label="Edit"
          minWidth={190}
          onClose={() => setMenuAt(null)}
        />
      )}
    </>
  );
}

export default Editor;
