

import {
  Decoration,
  DecorationSet,
  EditorView,
  ViewPlugin,
  ViewUpdate,
  WidgetType,
} from "@codemirror/view";
import {
  EditorState,
  Extension,
  RangeSetBuilder,
  StateEffect,
} from "@codemirror/state";
import {
  autocompletion,
  Completion,
  CompletionContext,
  CompletionResult,
  CompletionSource,
} from "@codemirror/autocomplete";
import { basename, dirname } from "../util/path";

export type OpenMode = "tab" | "background" | "pin" | "reveal" | "split";

export interface MentionRecent {
  path: string;
  last_opened_at: number;
}

export interface MentionDirEntry {
  name: string;
  is_dir: boolean;
  size: number | null;
}

export interface MentionLinksOpts {


  resolvePath: (raw: string) => string;
  onOpen: (path: string, mode: OpenMode) => void;

  onCreate: (path: string) => Promise<boolean>;


  onPreviewShow: (path: string, anchor: DOMRect, broken: boolean) => void;
  onPreviewHide: () => void;
  onAutocompleteRecents: () => Promise<MentionRecent[]>;
  onAutocompleteDir: (prefix: string) => Promise<MentionDirEntry[]>;
  fileExistsBatch: (paths: string[]) => Promise<boolean[]>;
}


interface ExistenceEntry { exists: boolean; checkedAt: number }
const EXISTENCE_TTL_MS = 30_000;
const existenceCache = new Map<string, ExistenceEntry>();

function readExistence(path: string): ExistenceEntry | "unknown" {
  const e = existenceCache.get(path);
  if (!e) return "unknown";
  if (Date.now() - e.checkedAt > EXISTENCE_TTL_MS) return "unknown";
  return e;
}


let pendingCheck: Set<string> | null = null;
let pendingTimer: ReturnType<typeof setTimeout> | null = null;
let pendingListeners: Set<() => void> = new Set();

function scheduleCheck(
  paths: string[],
  exists: (ps: string[]) => Promise<boolean[]>,
  onResolved: () => void,
) {
  if (!pendingCheck) pendingCheck = new Set();
  for (const p of paths) pendingCheck.add(p);
  pendingListeners.add(onResolved);
  if (pendingTimer) return;
  pendingTimer = setTimeout(async () => {
    const batch = Array.from(pendingCheck!);
    const listeners = Array.from(pendingListeners);
    pendingCheck = null;
    pendingTimer = null;
    pendingListeners = new Set();
    if (batch.length === 0) return;
    try {
      const results = await exists(batch);
      const now = Date.now();
      batch.forEach((p, i) => {
        existenceCache.set(p, { exists: results[i] ?? false, checkedAt: now });
      });
    } catch {

    }
    for (const l of listeners) l();
  }, 50);
}


const MENTION_RE = /\[file:([^\]|\n]+)(?:\|([^\]\n]+))?\]/g;

interface MentionMatch {
  from: number;
  to: number;
  rawPath: string;
  label: string | null;
}

function scanRange(text: string, baseOffset: number): MentionMatch[] {
  const out: MentionMatch[] = [];
  MENTION_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = MENTION_RE.exec(text)) !== null) {
    out.push({
      from: baseOffset + m.index,
      to: baseOffset + m.index + m[0].length,
      rawPath: m[1],
      label: m[2] ?? null,
    });
  }
  return out;
}

function overlapsSelection(state: EditorState, from: number, to: number): boolean {
  for (const r of state.selection.ranges) {
    if (r.from <= to && r.to >= from) return true;
  }
  return false;
}

function compactDir(dir: string): string {
  if (dir.length <= 32) return dir;
  const parts = dir.split("/");
  if (parts.length <= 3) return dir;
  return `…/${parts[parts.length - 2]}`;
}


class MentionWidget extends WidgetType {
  constructor(
    readonly rawPath: string,
    readonly resolved: string,
    readonly label: string | null,
    readonly state: "exists" | "broken",
  ) {
    super();
  }

  eq(other: MentionWidget): boolean {
    return (
      other.rawPath === this.rawPath &&
      other.resolved === this.resolved &&
      other.label === this.label &&
      other.state === this.state
    );
  }

  toDOM(): HTMLElement {
    const el = document.createElement("span");
    el.className = "zp-mention-pill";
    el.dataset.path = this.resolved;
    el.dataset.raw = this.rawPath;
    el.dataset.state = this.state;
    el.setAttribute("role", "link");
    el.setAttribute(
      "title",
      this.state === "broken"
        ? `File not found — click to create:\n${this.resolved}`
        : `${this.resolved}\n\nClick: open in tab\nShift+Click: open in split\nAlt+Click: pin to screen\nCtrl+Click: reveal in file manager\nMiddle-Click: open in background\nRight-Click: more actions`,
    );

    const icon = document.createElement("span");
    icon.className = "zp-mention-icon";
    icon.textContent = this.state === "broken" ? "⚠" : "📄";
    el.appendChild(icon);

    const labelText = this.label ?? basename(this.resolved);
    const labelEl = document.createElement("span");
    labelEl.className = "zp-mention-label";
    labelEl.textContent = labelText;
    el.appendChild(labelEl);

    if (!this.label) {
      const dir = dirname(this.resolved);
      if (dir && dir !== "/" && dir !== ".") {
        const dirEl = document.createElement("span");
        dirEl.className = "zp-mention-dir";
        dirEl.textContent = compactDir(dir);
        el.appendChild(dirEl);
      }
    }

    return el;
  }


  ignoreEvent(): boolean { return false; }
}


let openContextMenu: HTMLElement | null = null;
let menuStylesInjected = false;

function injectMenuStyles() {
  if (menuStylesInjected) return;
  menuStylesInjected = true;
  const style = document.createElement("style");
  style.setAttribute("data-zp-mention-menu", "");
  style.textContent = `
.zp-mention-menu {
  min-width: 240px;
  max-width: 360px;
  background: var(--zp-glass-2);
  -webkit-backdrop-filter: blur(var(--zp-blur-strong)) saturate(var(--zp-saturate));
  backdrop-filter: blur(var(--zp-blur-strong)) saturate(var(--zp-saturate));
  border: 1px solid var(--zp-border-strong);
  border-radius: 8px;
  box-shadow: var(--zp-shadow-2);
  padding: 4px;
  font-family: var(--font-ui);
  font-size: 12px;
  color: var(--zp-text-1);
  z-index: 9999;
  user-select: none;
}
.zp-mention-menu-item {
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
  padding: 6px 10px;
  border: 0;
  border-radius: 5px;
  background: transparent;
  color: var(--zp-text-2);
  cursor: pointer;
  text-align: left;
  font: inherit;
  line-height: 1.3;
}
.zp-mention-menu-item:hover,
.zp-mention-menu-item:focus-visible {
  background: var(--zp-accent-dim);
  color: var(--zp-text-1);
  outline: none;
}
.zp-mention-menu-label {
  flex: 1 1 auto;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.zp-mention-menu-hint {
  flex: 0 0 auto;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--zp-text-3);
  letter-spacing: 0.02em;
}
.zp-mention-menu-item:hover .zp-mention-menu-hint,
.zp-mention-menu-item:focus-visible .zp-mention-menu-hint {
  color: var(--zp-text-2);
}
.zp-mention-menu-sep {
  height: 1px;
  margin: 4px 6px;
  background: var(--zp-border-hair);
}
`;
  document.head.appendChild(style);
}

function closeContextMenu() {
  if (!openContextMenu) return;
  openContextMenu.remove();
  openContextMenu = null;
  document.removeEventListener("mousedown", onDocMouseDown, true);
  document.removeEventListener("keydown", onDocKeyDown, true);
  window.removeEventListener("blur", closeContextMenu);
  window.removeEventListener("resize", closeContextMenu);
  window.removeEventListener("scroll", closeContextMenu, true);
}

function onDocMouseDown(e: MouseEvent) {
  if (!openContextMenu) return;
  if (openContextMenu.contains(e.target as Node)) return;
  closeContextMenu();
}

function onDocKeyDown(e: KeyboardEvent) {
  if (e.key === "Escape") {
    e.stopPropagation();
    closeContextMenu();
  }
}

interface MenuItem {
  label: string;
  hint?: string;
  onSelect: () => void;
  separator?: boolean;
}

function showContextMenu(x: number, y: number, items: MenuItem[]) {
  injectMenuStyles();
  closeContextMenu();
  const menu = document.createElement("div");
  menu.className = "zp-mention-menu";
  menu.setAttribute("role", "menu");
  for (const item of items) {
    if (item.separator) {
      const sep = document.createElement("div");
      sep.className = "zp-mention-menu-sep";
      menu.appendChild(sep);
      continue;
    }
    const row = document.createElement("button");
    row.type = "button";
    row.className = "zp-mention-menu-item";
    row.setAttribute("role", "menuitem");
    const label = document.createElement("span");
    label.className = "zp-mention-menu-label";
    label.textContent = item.label;
    row.appendChild(label);
    if (item.hint) {
      const hint = document.createElement("span");
      hint.className = "zp-mention-menu-hint";
      hint.textContent = item.hint;
      row.appendChild(hint);
    }
    row.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeContextMenu();
      item.onSelect();
    });
    menu.appendChild(row);
  }


  menu.style.position = "fixed";
  menu.style.left = "0px";
  menu.style.top = "0px";
  menu.style.visibility = "hidden";
  document.body.appendChild(menu);
  const rect = menu.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  let left = x;
  let top = y;
  if (left + rect.width + 8 > vw) left = Math.max(8, vw - rect.width - 8);
  if (top + rect.height + 8 > vh) top = Math.max(8, vh - rect.height - 8);
  menu.style.left = `${left}px`;
  menu.style.top = `${top}px`;
  menu.style.visibility = "visible";

  openContextMenu = menu;
  document.addEventListener("mousedown", onDocMouseDown, true);
  document.addEventListener("keydown", onDocKeyDown, true);
  window.addEventListener("blur", closeContextMenu);
  window.addEventListener("resize", closeContextMenu);
  window.addEventListener("scroll", closeContextMenu, true);
}


const refreshEffect = StateEffect.define<void>();

function buildDecorations(view: EditorView, opts: MentionLinksOpts): {
  decos: DecorationSet;
  unknown: string[];
} {
  const builder = new RangeSetBuilder<Decoration>();
  const unknown: string[] = [];
  const state = view.state;


  const matches: { m: MentionMatch; resolved: string; existsState: "exists" | "broken" | "unknown" }[] = [];
  for (const { from, to } of view.visibleRanges) {
    const text = state.doc.sliceString(from, to);
    for (const m of scanRange(text, from)) {
      const resolved = opts.resolvePath(m.rawPath);
      const cached = readExistence(resolved);
      const existsState =
        cached === "unknown" ? "unknown" : cached.exists ? "exists" : "broken";
      matches.push({ m, resolved, existsState });
      if (cached === "unknown") unknown.push(resolved);
    }
  }
  matches.sort((a, b) => a.m.from - b.m.from);

  for (const { m, resolved, existsState } of matches) {
    if (existsState === "unknown") continue;
    if (overlapsSelection(state, m.from, m.to)) continue;
    builder.add(
      m.from,
      m.to,
      Decoration.replace({
        widget: new MentionWidget(m.rawPath, resolved, m.label, existsState),
        inclusive: false,
      }),
    );
  }

  return { decos: builder.finish(), unknown };
}

function makeViewPlugin(opts: MentionLinksOpts) {
  return ViewPlugin.fromClass(
    class {
      decorations: DecorationSet;
      hoverTimer: ReturnType<typeof setTimeout> | null = null;
      hoveredEl: HTMLElement | null = null;

      constructor(view: EditorView) {
        const { decos, unknown } = buildDecorations(view, opts);
        this.decorations = decos;
        if (unknown.length > 0) {
          scheduleCheck(unknown, opts.fileExistsBatch, () => {
            view.dispatch({ effects: refreshEffect.of() });
          });
        }
      }

      update(u: ViewUpdate) {
        const needsRebuild =
          u.docChanged ||
          u.viewportChanged ||
          u.selectionSet ||
          u.transactions.some((tr) => tr.effects.some((e) => e.is(refreshEffect)));
        if (!needsRebuild) return;
        const { decos, unknown } = buildDecorations(u.view, opts);
        this.decorations = decos;
        if (unknown.length > 0) {
          scheduleCheck(unknown, opts.fileExistsBatch, () => {
            u.view.dispatch({ effects: refreshEffect.of() });
          });
        }
      }

      destroy() {
        if (this.hoverTimer) clearTimeout(this.hoverTimer);
        this.hoverTimer = null;
        this.hoveredEl = null;
      }
    },
    {
      decorations: (v) => v.decorations,
      eventHandlers: {

        mousedown(e, view) {
          const target = (e.target as HTMLElement | null)?.closest(
            ".zp-mention-pill",
          ) as HTMLElement | null;
          if (!target) return false;
          const me = e as MouseEvent;


          if (me.button === 2) {
            e.preventDefault();
            e.stopPropagation();
            return true;
          }
          if (me.button !== 0) return false;
          e.preventDefault();
          e.stopPropagation();

          const path = target.dataset.path ?? "";
          const broken = target.dataset.state === "broken";

          if (broken) {
            opts.onCreate(path).then((ok) => {
              if (ok) {
                existenceCache.set(path, { exists: true, checkedAt: Date.now() });
                view.dispatch({ effects: refreshEffect.of() });
                opts.onOpen(path, "tab");
              }
            });
            return true;
          }

          let mode: OpenMode = "tab";
          if (me.altKey) mode = "pin";
          else if (me.ctrlKey || me.metaKey) mode = "reveal";
          else if (me.shiftKey) mode = "split";
          opts.onOpen(path, mode);
          return true;
        },
        auxclick(e, _view) {
          const target = (e.target as HTMLElement | null)?.closest(
            ".zp-mention-pill",
          ) as HTMLElement | null;
          if (!target) return false;
          if ((e as MouseEvent).button !== 1) return false;
          e.preventDefault();
          opts.onOpen(target.dataset.path ?? "", "background");
          return true;
        },
        contextmenu(e, view) {
          const target = (e.target as HTMLElement | null)?.closest(
            ".zp-mention-pill",
          ) as HTMLElement | null;
          if (!target) return false;
          e.preventDefault();
          e.stopPropagation();

          const path = target.dataset.path ?? "";
          const broken = target.dataset.state === "broken";
          const me = e as MouseEvent;


          const plugin = view.plugin(pluginRef);
          if (plugin?.hoverTimer) {
            clearTimeout(plugin.hoverTimer);
            plugin.hoverTimer = null;
          }
          plugin && (plugin.hoveredEl = null);
          opts.onPreviewHide();

          if (broken) {
            showContextMenu(me.clientX, me.clientY, [
              {
                label: "Create file",
                onSelect: () => {
                  opts.onCreate(path).then((ok) => {
                    if (ok) {
                      existenceCache.set(path, { exists: true, checkedAt: Date.now() });
                      view.dispatch({ effects: refreshEffect.of() });
                      opts.onOpen(path, "tab");
                    }
                  });
                },
              },
              { label: "", separator: true, onSelect: () => {} },
              {
                label: "Copy path",
                onSelect: () => { void navigator.clipboard.writeText(path); },
              },
            ]);
            return true;
          }

          showContextMenu(me.clientX, me.clientY, [
            { label: "Open in tab",          hint: "Click",        onSelect: () => opts.onOpen(path, "tab") },
            { label: "Open in split",        hint: "Shift+Click",  onSelect: () => opts.onOpen(path, "split") },
            { label: "Open in background",   hint: "Middle-Click", onSelect: () => opts.onOpen(path, "background") },
            { label: "Pin to screen",        hint: "Alt+Click",    onSelect: () => opts.onOpen(path, "pin") },
            { label: "", separator: true, onSelect: () => {} },
            { label: "Reveal in file manager", hint: "Ctrl+Click", onSelect: () => opts.onOpen(path, "reveal") },
            { label: "Copy path",            onSelect: () => { void navigator.clipboard.writeText(path); } },
          ]);
          return true;
        },
        mouseover(e, view) {
          const target = (e.target as HTMLElement | null)?.closest(
            ".zp-mention-pill",
          ) as HTMLElement | null;
          const plugin = view.plugin(pluginRef);
          if (!plugin) return false;
          if (target === plugin.hoveredEl) return false;
          if (plugin.hoverTimer) {
            clearTimeout(plugin.hoverTimer);
            plugin.hoverTimer = null;
          }
          plugin.hoveredEl = target;
          if (target) {
            plugin.hoverTimer = setTimeout(() => {
              const rect = target.getBoundingClientRect();
              opts.onPreviewShow(
                target.dataset.path ?? "",
                rect,
                target.dataset.state === "broken",
              );
            }, 400);
          }
          return false;
        },
        mouseout(e, view) {
          const target = (e.target as HTMLElement | null)?.closest(
            ".zp-mention-pill",
          ) as HTMLElement | null;
          if (!target) return false;
          const related = (e as MouseEvent).relatedTarget as Node | null;
          if (related && target.contains(related)) return false;
          const plugin = view.plugin(pluginRef);
          if (!plugin) return false;
          if (plugin.hoverTimer) {
            clearTimeout(plugin.hoverTimer);
            plugin.hoverTimer = null;
          }
          plugin.hoveredEl = null;

          opts.onPreviewHide();
          return false;
        },
      },
    },
  );
}


let pluginRef: ReturnType<typeof makeViewPlugin>;


function fuzzyScore(query: string, candidate: string): number {


  if (!query) return 1;
  const q = query.toLowerCase();
  const c = candidate.toLowerCase();
  const sub = c.indexOf(q);
  if (sub === 0) return 1000;
  if (sub > 0) return 500 - sub;

  const acro = c.split(/[\/\-_.]/).map((s) => s[0] ?? "").join("");
  if (acro.includes(q)) return 200;
  return 0;
}

function makeCompletionSource(opts: MentionLinksOpts): CompletionSource {
  return async (cx: CompletionContext): Promise<CompletionResult | null> => {
    const line = cx.state.doc.lineAt(cx.pos);
    const before = line.text.slice(0, cx.pos - line.from);
    const m = /\[file:([^\]|\n]*)$/.exec(before);
    if (!m) return null;

    const prefix = m[1];
    const prefixStart = line.from + m.index + "[file:".length;


    const isFsMode = prefix.length > 0 && /[\/~]/.test(prefix);
    const closeIsPresent = line.text.charAt(cx.pos - line.from) === "]";

    const apply = (insertPath: string, isDir: boolean) => {
      return (view: EditorView, _completion: Completion, from: number, to: number) => {


        const needsClose = !closeIsPresent && !isDir;
        const insert = isDir ? insertPath : insertPath + (needsClose ? "]" : "");
        const cursorAfter = from + insert.length - (needsClose ? 1 : 0);
        view.dispatch({
          changes: { from, to, insert },
          selection: { anchor: isDir ? from + insert.length : cursorAfter + (needsClose ? 1 : 0) },
        });
      };
    };

    let options: Completion[] = [];

    if (isFsMode) {
      const entries = await opts.onAutocompleteDir(prefix);


      const lastSlash = prefix.lastIndexOf("/");
      const stemStart = prefixStart + lastSlash + 1;
      const dirPart = prefix.slice(0, lastSlash + 1);
      options = entries.map((e): Completion => {
        const full = dirPart + e.name + (e.is_dir ? "/" : "");
        return {
          label: e.name + (e.is_dir ? "/" : ""),
          apply: (view, completion, _from, to) => {
            apply(dirPart + e.name + (e.is_dir ? "/" : ""), e.is_dir)(view, completion, prefixStart, to);
          },
          type: e.is_dir ? "folder" : "file",
          detail: e.size != null ? `${e.size} B` : undefined,
          boost: e.is_dir ? 10 : 0,
          info: full,
        };
      });
      return {
        from: stemStart,
        to: cx.pos,
        options,
        validFor: /^[^\]|\n\/]*$/,
      };
    }


    const recents = await opts.onAutocompleteRecents();
    const scored = recents
      .map((r) => ({ r, score: fuzzyScore(prefix, basename(r.path)) || fuzzyScore(prefix, r.path) }))
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);

    options = scored.map(({ r }): Completion => ({
      label: basename(r.path),
      apply: (view, completion, _from, to) =>
        apply(r.path, false)(view, completion, prefixStart, to),
      type: "file",
      detail: compactDir(dirname(r.path)),
      info: r.path,
    }));

    return {
      from: prefixStart,
      to: cx.pos,
      options,
      validFor: /^[^\]|\n]*$/,
    };
  };
}


const mentionTheme = EditorView.theme({
  ".zp-mention-pill": {
    display: "inline-flex",
    alignItems: "center",
    gap: "4px",
    padding: "1px 8px 1px 6px",
    margin: "0 1px",
    borderRadius: "5px",
    background: "var(--zp-glass-3)",
    border: "1px solid var(--zp-border-strong)",
    color: "var(--zp-text-1)",
    fontFamily: "var(--font-ui)",
    fontSize: "0.88em",
    lineHeight: "1.4",
    cursor: "pointer",
    verticalAlign: "baseline",
    transition: "background 0.08s, border-color 0.08s, transform 0.08s",
    userSelect: "none",
  },
  ".zp-mention-pill:hover": {
    background: "rgba(122, 162, 255, 0.12)",
    borderColor: "var(--zp-accent-dim)",
    boxShadow: "var(--zp-shadow-1)",
  },
  ".zp-mention-pill:active": {
    transform: "translateY(1px)",
  },
  ".zp-mention-pill[data-state=broken]": {
    background: "transparent",
    border: "1px dashed var(--zp-border-strong)",
    color: "var(--zp-text-2)",
    textDecoration: "underline dashed",
    textDecorationColor: "var(--zp-border-strong)",
    textUnderlineOffset: "3px",
  },
  ".zp-mention-pill[data-state=broken]:hover": {
    borderColor: "rgba(255, 140, 100, 0.50)",
    color: "#ffb38a",
  },
  ".zp-mention-icon": {
    fontSize: "0.85em",
    opacity: "0.85",
    lineHeight: "1",
  },
  ".zp-mention-label": {
    color: "inherit",
    fontWeight: "500",
  },
  ".zp-mention-dir": {
    color: "var(--zp-text-3)",
    fontSize: "0.85em",
    marginLeft: "2px",
  },


  ".cm-tooltip.cm-tooltip-autocomplete": {
    background: "var(--zp-glass-2)",
    backdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    WebkitBackdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    border: "1px solid var(--zp-border-strong)",
    borderRadius: "8px",
    boxShadow: "var(--zp-shadow-2)",
    overflow: "hidden",
    fontFamily: "var(--font-ui)",
    color: "var(--zp-text-1)",
    padding: "0",
    maxWidth: "420px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul": {
    fontFamily: "var(--font-ui)",
    maxHeight: "260px",
    minWidth: "260px",
    margin: "0",
    padding: "4px",
    background: "transparent",
    listStyle: "none",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li": {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "6px 10px",
    borderRadius: "5px",
    color: "var(--zp-text-2)",
    cursor: "pointer",
    fontSize: "12px",
    lineHeight: "1.3",
    overflow: "hidden",
    whiteSpace: "nowrap",
    textOverflow: "ellipsis",
    margin: "0",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li:hover": {
    background: "rgba(255,255,255,0.05)",
    color: "var(--zp-text-1)",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul > li[aria-selected]": {
    background: "var(--zp-accent-dim) !important",
    color: "var(--zp-text-1) !important",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionLabel": {
    color: "inherit",
    fontWeight: "500",
    flex: "0 0 auto",
    minWidth: "0",
    overflow: "hidden",
    textOverflow: "ellipsis",
    maxWidth: "180px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionDetail": {
    color: "var(--zp-text-3)",
    fontStyle: "normal",
    fontSize: "11px",
    fontFamily: "var(--font-mono)",
    marginLeft: "auto",
    paddingLeft: "12px",
    overflow: "hidden",
    textOverflow: "ellipsis",
    minWidth: "0",
    flex: "1 1 auto",
    textAlign: "right",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionMatchedText": {
    color: "var(--zp-accent)",
    textDecoration: "none",
    fontWeight: "700",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon": {
    width: "14px",
    height: "14px",
    opacity: "0.7",
    fontSize: "0",
    flex: "0 0 auto",
    display: "inline-block",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "center",
    backgroundSize: "12px 12px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-file": {
    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%239aa1b1' stroke-width='1.4'><path d='M3 1.5h6l4 4V14a.5.5 0 0 1-.5.5h-9A.5.5 0 0 1 3 14V2a.5.5 0 0 1 .5-.5z'/><path d='M9 1.5V5a.5.5 0 0 0 .5.5H13'/></svg>\")",
  },
  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon-folder": {
    backgroundImage: "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='none' stroke='%237aa2ff' stroke-width='1.4'><path d='M1.5 4.5a1 1 0 0 1 1-1h3l1.5 1.5h6.5a1 1 0 0 1 1 1V13a.5.5 0 0 1-.5.5h-12a.5.5 0 0 1-.5-.5z'/></svg>\")",
  },

  ".cm-tooltip.cm-tooltip-autocomplete .cm-completionIcon::after": {
    display: "none",
  },

  ".cm-tooltip.cm-completionInfo": {
    background: "var(--zp-glass-2)",
    backdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    WebkitBackdropFilter: "blur(var(--zp-blur-strong)) saturate(var(--zp-saturate))",
    border: "1px solid var(--zp-border-strong)",
    borderRadius: "6px",
    boxShadow: "var(--zp-shadow-2)",
    color: "var(--zp-text-2)",
    padding: "8px 10px",
    fontSize: "11px",
    fontFamily: "var(--font-mono)",
    maxWidth: "320px",
    wordBreak: "break-all",
    whiteSpace: "normal",
    lineHeight: "1.4",
    marginLeft: "6px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul::-webkit-scrollbar": {
    width: "6px",
  },
  ".cm-tooltip.cm-tooltip-autocomplete > ul::-webkit-scrollbar-thumb": {
    background: "rgba(255,255,255,0.12)",
    borderRadius: "3px",
  },
});


export function mentionLinks(opts: MentionLinksOpts): Extension {
  pluginRef = makeViewPlugin(opts);
  return [
    pluginRef,
    mentionTheme,
    autocompletion({
      override: [makeCompletionSource(opts)],
      activateOnTyping: true,
      closeOnBlur: true,
    }),
  ];
}


export function invalidateMentionExistence(path?: string): void {
  if (path) existenceCache.delete(path);
  else existenceCache.clear();
}
