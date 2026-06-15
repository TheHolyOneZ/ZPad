import { useEffect, useRef } from "react";
import { EditorView } from "@codemirror/view";
import { EditorState } from "@codemirror/state";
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
            if (!isProgrammaticUpdateRef.current) onChange(c);
          },
          onCursorMove,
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

  return (
    <div
      ref={containerRef}
      className="h-full w-full overflow-hidden"
      style={{ background: "var(--zp-bg-1)" }}
    />
  );
}

export default Editor;
