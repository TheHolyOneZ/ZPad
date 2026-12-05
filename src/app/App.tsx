import { lazy, Suspense, useCallback, useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { open } from "@tauri-apps/plugin-dialog";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { Tabs } from "../ui/Tabs";
import { StatusBar } from "../ui/StatusBar";
import { AppearancePanel, applyEditorFont } from "../ui/AppearancePanel";
import { applyTheme } from "../theme/themes";
import { DiffView } from "../ui/DiffView";
import { LargeFileViewer } from "../ui/LargeFileViewer";
import { GoToLineModal } from "../ui/GoToLineModal";
import { RecentFilesPanel } from "../ui/RecentFilesPanel";
import { SaveConfirmModal } from "../ui/SaveConfirmModal";
import { DiskChangeModal } from "../ui/DiskChangeModal";
import { CrossTabSearchModal } from "../ui/CrossTabSearchModal";
import { MentionPreviewPopover } from "../ui/MentionPreviewPopover";
import { useBufferStore } from "../store/bufferStore";
import { useLayoutStore, walkLeaves } from "../store/layoutStore";
import { countLeaves } from "../util/paneTree";
import { PaneRenderer } from "../ui/PaneRenderer";
import { useSettingsStore } from "../store/settingsStore";
import { useToastStore } from "../store/toastStore";
import {
  readFile, readFileMeta, writeFile, showSaveDialog, addRecent, removeRecent,
  watchPath, unwatchPath, suppressPath, writeShadow, updateShadowState, scanShadows, deleteShadow,
  pinCreate, pinUpdateContent, pinFocus, pinList, pinClose,
  fileExistsBatch, listDir, listRecent, homeDir,
  getSetting, setSetting, takeLaunchPaths,
} from "../ipc/bridge";
import { describeMissing, parseSession, splitSessionPaths } from "./session";
import { onFileChangedOnDisk, onOpenFile, onLaunchPaths, onNewTab, onPinClosedRestoring, onPinEditStarted, onPinEditEnded, onPinBufferSync, onPinsRestored, onTrayGnomeWaylandWarning } from "../ipc/events";
import type { EditorApi } from "../editor/Editor";
import type { MentionLinksOpts, OpenMode } from "../editor/mentionLinks";
import { invalidateMentionExistence } from "../editor/mentionLinks";
import { expandHome, resolveRelative, isAbsolute, normalizeSeparators } from "../util/path";

import { MARKDOWN_SHOWCASE } from "../data/markdownShowcase";
import { Onboarding } from "../ui/Onboarding";
import { AboutModal } from "../ui/AboutModal";
import { ResizeHandles } from "../ui/ResizeHandles";
import { IS_MAC } from "../util/keys";

const Editor = lazy(() => import("../editor/Editor"));
const MarkdownPreview = lazy(() => import("../ui/MarkdownPreview"));

const AUTOSAVE_MS = 2000;
const SHADOW_MS = 150;

type SegmenterCtor = new (locale?: string | undefined, options?: { granularity?: "grapheme" | "word" | "sentence" }) => {
  segment(input: string): Iterable<{ segment: string; index: number; input: string; isWordLike?: boolean }>;
};
let wordSegmenter: { segment(input: string): Iterable<{ isWordLike?: boolean }> } | null = null;
function countWords(content: string): number {
  if (!content.trim()) return 0;
  const SegmenterImpl = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
  if (SegmenterImpl) {
    if (!wordSegmenter) wordSegmenter = new SegmenterImpl(undefined, { granularity: "word" });
    let n = 0;
    for (const s of wordSegmenter.segment(content)) if (s.isWordLike) n++;
    return n;
  }
  return content.trim().split(/\s+/).filter(Boolean).length;
}

export function App() {
  const {
    buffers, activeId, addBuffer, closeBuffer: _closeBuffer,
    updateContent, markSaved, setBufferMeta, setBufferMetaDirty, getActive,
  } = useBufferStore();

  const pushToast = useToastStore((s) => s.pushToast);
  const isMac = IS_MAC;
  const [opaque, setOpaque] = useState(() => document.documentElement.classList.contains("zp-opaque"));

  const layoutRoot = useLayoutStore((s) => s.root);
  const activePaneId = useLayoutStore((s) => s.activePaneId);
  const paneCount = useMemo(() => countLeaves(layoutRoot), [layoutRoot]);
  const layoutInitRef = useRef(false);

  const {
    wordWrap, lineNumbers, lineNumberStyle, fontSize, tabSize, distractionFree,
    theme, windowOpacity, autoSave, editorFont,
    toggleDistractionFree, setWordWrap, setLineNumbers, adjustFontSize, setAutoSave, setTabSize,
  } = useSettingsStore();

  const [cursorLine, setCursorLine] = useState(1);
  const [cursorCol, setCursorCol] = useState(1);
  const [showRecent, setShowRecent] = useState(false);
  const [showAppearancePanel, setShowAppearancePanel] = useState(false);
  const [diffView, setDiffView] = useState<{
    leftTitle: string; rightTitle: string;
    leftContent: string; rightContent: string;
    rightPath?: string;
  } | null>(null);
  const [goToLine, setGoToLine] = useState(false);
  const [crossTabSearch, setCrossTabSearch] = useState(false);
  const [pinLockedBuffers, setPinLockedBuffers] = useState<Set<string>>(new Set());

  const [mdPreviewBuffers, setMdPreviewBuffers] = useState<Set<string>>(new Set());

  const [linkedBufferIds, setLinkedBufferIds] = useState<Set<string>>(new Set());
  const [savedTick, setSavedTick] = useState(0);
  const [saveConfirm, setSaveConfirm] = useState<{
    title: string;
    mode: "close" | "quit";
    onSave: () => void;
    onDiscard: () => void;
    onCancel: () => void;
  } | null>(null);
  const [diskChange, setDiskChange] = useState<{
    filename: string;
    dirty: boolean;
    onReload: () => void;
  } | null>(null);
  const homeRef = useRef<string>("");
  const [mentionPreview, setMentionPreview] = useState<{
    path: string;
    anchor: DOMRect;
    broken: boolean;
  } | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [showAbout, setShowAbout] = useState(false);

  const autoSaveTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const shadowTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const shadowStateTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const startupDoneRef = useRef(false);
  const skipCloseGuardRef = useRef(false);
  const closedTabsStack = useRef<Array<{
    title: string;
    path: string | null;
    content: string;
    encoding: string;
    bom: boolean;
    eol: "LF" | "CRLF" | "CR";
  }>>([]);
  const CLOSED_STACK_MAX = 20;

  const editorApis = useRef<Map<string, EditorApi>>(new Map());

  const pinsByBufferIdRef = useRef<Map<string, string>>(new Map());
  const pinSyncTimers = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  useEffect(() => {
    if (startupDoneRef.current) return;
    startupDoneRef.current = true;

    async function startup() {
      let sessionPaths: string[] = [];
      try {
        sessionPaths = parseSession(await getSetting("zpad-session"));
      } catch {  }

      let exists: boolean[] = [];
      if (sessionPaths.length) {
        try { exists = await fileExistsBatch(sessionPaths); } catch { exists = []; }
      }
      const { present, missing } = splitSessionPaths(sessionPaths, exists);

      for (const p of present) {
        try { await openPath(p); }
        catch {  }
      }

      await openLaunchPaths();

      if (useBufferStore.getState().buffers.length === 0) addBuffer();

      const gone = describeMissing(missing);
      if (gone) {
        for (const p of missing) removeRecent(p).catch(() => {});
        pushToast({ kind: "info", title: gone.title, message: gone.message, durationMs: 8000 });
      }

      try {
        const LARGE_SHADOW_THRESHOLD = 5_000_000;
        const shadows = await scanShadows();
        for (const s of shadows) {
          if (s.content.length > LARGE_SHADOW_THRESHOLD) {
            deleteShadow(s.buffer_uuid).catch(() => {});
            continue;
          }

          const existing = s.origin_path
            ? useBufferStore.getState().buffers.find((b) => b.path === s.origin_path)
            : null;
          if (existing) {
            if (existing.isLargeFile) {
              deleteShadow(s.buffer_uuid).catch(() => {});
              continue;
            }

            updateContent(existing.id, s.content);
            deleteShadow(s.buffer_uuid).catch(() => {});
            writeShadow({ bufferUuid: existing.id, content: s.content, originPath: existing.path, encoding: s.encoding, eol: s.eol }).catch(() => {});
          } else {
            const newId = addBuffer({
              title: s.origin_path
                ? `Recovered: ${s.origin_path.replace(/\\/g, "/").split("/").pop() ?? "file"}`
                : "Recovered",
              path: null,
              content: s.content,
              savedContent: "",
              encoding: s.encoding,
              eol: s.eol as "LF" | "CRLF" | "CR",
              isDirty: true,
              isRecovered: true,
            });
            deleteShadow(s.buffer_uuid).catch(() => {});
            writeShadow({ bufferUuid: newId, content: s.content, originPath: null, encoding: s.encoding, eol: s.eol }).catch(() => {});
          }
        }
      } catch {  }
    }

    startup();
    refreshPinList();
    homeDir().then((h) => { homeRef.current = h; }).catch(() => {});
  }, []);

  useEffect(() => {
    getSetting("onboarding_complete")
      .then((val) => { if (!val) setShowOnboarding(true); })
      .catch(() => setShowOnboarding(true));
  }, []);

  useEffect(() => {
    const sessionSaveTimer = { id: undefined as ReturnType<typeof setTimeout> | undefined };
    let lastKey = "";

    const unsub = useBufferStore.subscribe(() => {
      const paths = useBufferStore.getState().buffers
        .filter((b) => b.path)
        .map((b) => b.path!);
      const key = paths.join("\0");
      if (key === lastKey) return;
      lastKey = key;

      clearTimeout(sessionSaveTimer.id);
      sessionSaveTimer.id = setTimeout(() => {
        setSetting("zpad-session", JSON.stringify(paths)).catch(() => {});
      }, 200);
    });

    return () => {
      unsub();
      clearTimeout(sessionSaveTimer.id);
    };
  }, []);

  function refreshPinList() {
    pinList().then((pins) => {
      const linked = new Set<string>();
      pins.forEach((p) => {
        if (p.origin_buffer_uuid) {
          pinsByBufferIdRef.current.set(p.origin_buffer_uuid, p.uuid);
          linked.add(p.origin_buffer_uuid);
        }
      });
      if (linked.size > 0) setLinkedBufferIds(linked);
    }).catch(() => {});
  }

  useEffect(() => {
    applyTheme(theme, opaque ? 1 : windowOpacity);
  }, [theme, windowOpacity, opaque]);

  useEffect(() => {
    invoke<boolean>("window_opaque")
      .then((o) => {
        document.documentElement.classList.toggle("zp-opaque", o);
        setOpaque(o);
      })
      .catch(() => {});
    const unsub = listen("menu:about", () => setShowAbout(true));
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    applyEditorFont(editorFont);
  }, [editorFont]);

  useEffect(() => {
    const unsub = onPinsRestored(() => refreshPinList());
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    function syncFromBuffers() {
      const { buffers: bufs, activeId: actId } = useBufferStore.getState();
      const layout = useLayoutStore.getState();
      const leaves = walkLeaves(layout.root);

      if (!layoutInitRef.current) {
        if (bufs.length === 0) return;
        layoutInitRef.current = true;
        layout.initialize(bufs.map((b) => b.id), actId);
        return;
      }

      const known = new Set(bufs.map((b) => b.id));
      for (const leaf of leaves) {
        for (const tid of leaf.tabIds) {
          if (!known.has(tid)) layout.removeTabFromPane(leaf.id, tid);
        }
      }

      const refreshedLeaves = walkLeaves(useLayoutStore.getState().root);
      const placed = new Set<string>();
      for (const leaf of refreshedLeaves) for (const t of leaf.tabIds) placed.add(t);
      for (const b of bufs) {
        if (!placed.has(b.id)) {
          useLayoutStore.getState().addTabToActive(b.id, b.id === actId);
        }
      }

      if (actId) {
        const cur = useLayoutStore.getState();
        const activePane = cur.getActivePane();
        if (activePane.activeTabId === actId) return;
        const owner = walkLeaves(cur.root).find((l) => l.tabIds.includes(actId));
        if (!owner) return;
        cur.setActivePane(owner.id);
        cur.setActiveTab(owner.id, actId);
      }
    }

    syncFromBuffers();
    const unsub = useBufferStore.subscribe(syncFromBuffers);
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = useLayoutStore.subscribe((state, prev) => {
      if (state.root === prev.root && state.activePaneId === prev.activePaneId) return;
      const active = state.getActivePane();
      if (active.activeTabId && active.activeTabId !== useBufferStore.getState().activeId) {
        useBufferStore.getState().setActive(active.activeTabId);
      }
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = onTrayGnomeWaylandWarning(() => {
      pushToast({
        kind: "info",
        title: "Tray icon may not appear",
        message: "On GNOME Wayland the tray icon requires the AppIndicator extension. Install it from extensions.gnome.org if ZPad's tray icon is missing.",
        durationMs: 12000,
      });
    });
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    return () => {
      autoSaveTimers.current.forEach((t) => clearTimeout(t));
      shadowTimers.current.forEach((t) => clearTimeout(t));
      shadowStateTimers.current.forEach((t) => clearTimeout(t));
      pinSyncTimers.current.forEach((t) => clearTimeout(t));
      autoSaveTimers.current.clear();
      shadowTimers.current.clear();
      shadowStateTimers.current.clear();
      pinSyncTimers.current.clear();
    };
  }, []);

  useEffect(() => {
    const unsub = onFileChangedOnDisk(async (changedPath) => {
      const buf = useBufferStore.getState().buffers.find((b) => b.path === changedPath);
      if (!buf) return;

      if (buf.isLargeFile) return;
      let fc;
      try {
        fc = await readFile(changedPath);
      } catch {
        pushToast({
          kind: "warning",
          title: "File deleted on disk",
          message: `${buf.title} was removed externally. Save to recreate it.`,
          durationMs: 0,
        });
        return;
      }

      if (fc.content === buf.savedContent) return;
      if (buf.isDirty) {
        const reload = () => {
          setBufferMeta(buf.id, { encoding: fc.encoding, bom: fc.bom, eol: fc.eol });
          updateContent(buf.id, fc.content);
          markSaved(buf.id);
          deleteShadow(buf.id).catch(() => {});
          setDiskChange(null);
        };
        setDiskChange({ filename: buf.title, dirty: true, onReload: reload });
      } else {
        setBufferMeta(buf.id, { encoding: fc.encoding, bom: fc.bom, eol: fc.eol });
        updateContent(buf.id, fc.content);
        markSaved(buf.id);
      }
    });
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsub = onOpenFile((path) => openPath(path));
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsub = onLaunchPaths(() => { openLaunchPaths(); });
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsub = onNewTab(() => addBuffer());
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const win = getCurrentWindow();
    const unlisten = win.onDragDropEvent((e) => {
      if (e.payload.type !== "drop") return;
      for (const p of e.payload.paths) openPath(p);
    });
    return () => { unlisten.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsub = onPinClosedRestoring(({ content, uuid }) => {
      addBuffer({ title: `Pin (${uuid.slice(0, 6)})`, path: null, content, savedContent: content });

      for (const [bufId, pinUuid] of pinsByBufferIdRef.current) {
        if (pinUuid === uuid) {
          pinsByBufferIdRef.current.delete(bufId);
          setLinkedBufferIds((s) => { const n = new Set(s); n.delete(bufId); return n; });
          break;
        }
      }
    });
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsub = onPinBufferSync(({ originBufferUuid, content }) => {
      const cur = useBufferStore.getState().buffers.find((b) => b.id === originBufferUuid);
      if (cur && cur.content !== content) updateContent(originBufferUuid, content);
    });
    return () => { unsub.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const win = getCurrentWindow();

    async function quitNow() {
      const allBuffers = useBufferStore.getState().buffers;
      await Promise.allSettled(
        allBuffers.map((b) => {
          clearTimeout(shadowTimers.current.get(b.id));
          shadowTimers.current.delete(b.id);
          clearTimeout(shadowStateTimers.current.get(b.id));
          shadowStateTimers.current.delete(b.id);
          if (!b.isDirty || b.content === "") return Promise.resolve();
          return writeShadow({ bufferUuid: b.id, content: b.content, originPath: b.path, encoding: b.encoding, eol: b.eol });
        })
      );
      try {
        const pins = await pinList();
        await Promise.all(pins.map((p) => pinClose(p.uuid, false).catch(() => {})));
      } catch {  }
      try { await win.destroy(); } catch { skipCloseGuardRef.current = true; win.close(); }
    }

    const unlisten = win.onCloseRequested(async (e) => {
      if (skipCloseGuardRef.current) {
        skipCloseGuardRef.current = false;
        return;
      }
      e.preventDefault();
      const dirty = useBufferStore.getState().buffers.filter((b) => b.isDirty && b.content !== "");
      if (dirty.length === 0) {
        await quitNow();
        return;
      }

      async function processNext(remaining: typeof dirty): Promise<boolean> {
        if (remaining.length === 0) return true;
        const [buf, ...rest] = remaining;
        return new Promise<boolean>((resolve) => {
          setSaveConfirm({
            title: buf.title,
            mode: "quit",
            onSave: async () => {
              setSaveConfirm(null);
              const state = useBufferStore.getState();
              const b = state.buffers.find((x) => x.id === buf.id);
              if (b?.path) {
                await suppressPath(b.path, 2500);
                await writeFile({ path: b.path, content: b.content, encoding: b.encoding, bom: b.bom ?? false, eol: b.eol });
                state.markSaved(b.id);
                deleteShadow(b.id).catch(() => {});
              } else {
                const path = await showSaveDialog(b?.title);
                if (path && b) {
                  await suppressPath(path, 2500);
                  await writeFile({ path, content: b.content, encoding: b.encoding, bom: b.bom ?? false, eol: b.eol });
                  state.setBufferMeta(b.id, { path, title: path.replace(/\\/g, "/").split("/").pop() ?? path });
                  state.markSaved(b.id);
                  deleteShadow(b.id).catch(() => {});
                } else {
                  resolve(false);
                  return;
                }
              }
              resolve(await processNext(rest));
            },
            onDiscard: async () => {
              setSaveConfirm(null);

              resolve(await processNext(rest));
            },
            onCancel: () => {
              setSaveConfirm(null);
              resolve(false);
            },
          });
        });
      }

      const proceed = await processNext(dirty);
      if (proceed) await quitNow();
    });
    return () => { unlisten.then((fn) => fn()); };
  }, []);

  useEffect(() => {
    const unsubStart = onPinEditStarted(({ originBufferUuid }) => {
      setPinLockedBuffers((s) => new Set([...s, originBufferUuid]));
    });
    const unsubEnd = onPinEditEnded(({ originBufferUuid, content }) => {
      setPinLockedBuffers((s) => { const n = new Set(s); n.delete(originBufferUuid); return n; });
      updateContent(originBufferUuid, content);
    });
    return () => {
      unsubStart.then((fn) => fn());
      unsubEnd.then((fn) => fn());
    };
  }, []);

  useEffect(() => {
    function handler(e: KeyboardEvent) {
      const ctrl = e.ctrlKey || e.metaKey;

      if (e.key === "Escape" && diffView) { setDiffView(null); return; }

      if (e.key === "F1") { e.preventDefault(); setShowOnboarding(true); return; }

      if (e.key === "F11") { e.preventDefault(); toggleDistractionFree(); return; }

      if (ctrl && (e.key === "\\" || e.key === "|")) {
        e.preventDefault();
        useLayoutStore.getState().splitActive(e.shiftKey ? "column" : "row");
        return;
      }

      if (ctrl && e.shiftKey && (e.key === "W" || e.key === "w")) {
        e.preventDefault();
        useLayoutStore.getState().closeActivePane();
        return;
      }

      if (ctrl && e.altKey) {
        const dirMap: Record<string, "left" | "right" | "up" | "down"> = {
          ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
        };
        const dir = dirMap[e.key];
        if (dir) {
          e.preventDefault();
          useLayoutStore.getState().focusNeighbor(dir);
          return;
        }
      }

      if (!ctrl) return;

      switch (e.key) {
        case "n": case "N":
          e.preventDefault();
          handleNewTab();
          break;

        case "w": case "W":
          e.preventDefault();
          if (activeId) closeBuffer(activeId);
          break;

        case "o":
          if (!e.shiftKey) { e.preventDefault(); handleOpenFile(); }
          else { e.preventDefault(); setShowRecent((v) => !v); }
          break;
        case "O":
          if (!e.shiftKey) { e.preventDefault(); handleOpenFile(); }
          else { e.preventDefault(); setShowRecent((v) => !v); }
          break;

        case "s": case "S":
          e.preventDefault();
          if (e.shiftKey) handleSaveAs();
          else handleSave();
          break;

        case "=": case "+":
          e.preventDefault();
          adjustFontSize(1);
          break;
        case "-": case "_":
          e.preventDefault();
          adjustFontSize(-1);
          break;
        case "0":
          e.preventDefault();
          useSettingsStore.getState().setFontSize(14);
          break;

        case "g": case "G":
          e.preventDefault();
          setGoToLine(true);
          break;

        case "f": case "F":
          if (e.shiftKey) { e.preventDefault(); setCrossTabSearch(true); }
          break;

        case "p": case "P":
          if (e.shiftKey) { e.preventDefault(); handlePinActive(); }
          break;

        case "q": case "Q":
          e.preventDefault();
          getCurrentWindow().close();
          break;

        case "Tab":
          e.preventDefault();
          cycleTab(e.shiftKey ? -1 : 1);
          break;

        case "t": case "T":
          if (e.shiftKey) { e.preventDefault(); reopenLastClosedTab(); }
          break;

        default: {
          const n = parseInt(e.key, 10);
          if (n >= 1 && n <= 9) {
            e.preventDefault();
            const buf = buffers[n - 1];
            if (buf) useBufferStore.getState().setActive(buf.id);
          }
        }
      }
    }

    function altHandler(e: KeyboardEvent) {
      if (e.altKey && !e.ctrlKey && !e.metaKey && e.code === "KeyZ") {
        e.preventDefault();
        setWordWrap(!wordWrap);
      }
    }

    window.addEventListener("keydown", handler);
    window.addEventListener("keydown", altHandler);
    return () => {
      window.removeEventListener("keydown", handler);
      window.removeEventListener("keydown", altHandler);
    };
  }, [buffers, activeId, wordWrap, toggleDistractionFree, adjustFontSize, setWordWrap]);

  function cycleTab(dir: 1 | -1) {
    const idx = buffers.findIndex((b) => b.id === activeId);
    if (idx === -1) return;
    const next = (idx + dir + buffers.length) % buffers.length;
    useBufferStore.getState().setActive(buffers[next].id);
  }

  async function openLaunchPaths() {
    let paths: string[] = [];
    try { paths = await takeLaunchPaths(); } catch { return; }
    for (const p of paths) await openPath(p);
  }

  async function openPath(path: string, existingBufferId?: string, opts?: { background?: boolean }) {
    const priorActive = opts?.background ? useBufferStore.getState().activeId : null;
    if (!existingBufferId) {
      const existing = useBufferStore.getState().buffers.find((b) => b.path === path);
      if (existing) {
        if (!opts?.background) useBufferStore.getState().setActive(existing.id);
        return;
      }
    }
    try {
      const meta = await readFileMeta(path);
      const title = path.replace(/\\/g, "/").split("/").pop() ?? path;

      if (!meta.large) {
        const fc = await readFile(path);
        if (existingBufferId) {
          setBufferMeta(existingBufferId, { path, title, encoding: fc.encoding, bom: fc.bom, eol: fc.eol });
          updateContent(existingBufferId, fc.content);
          markSaved(existingBufferId);
        } else {
          const untitled = useBufferStore.getState().buffers.find((b) => !b.path && !b.isDirty && b.content === "");
          if (untitled) {
            setBufferMeta(untitled.id, { path, title, encoding: fc.encoding, bom: fc.bom, eol: fc.eol });
            updateContent(untitled.id, fc.content);
            markSaved(untitled.id);
            if (!opts?.background) useBufferStore.getState().setActive(untitled.id);
          } else {
            addBuffer({ path, title, content: fc.content, savedContent: fc.content, encoding: fc.encoding, bom: fc.bom, eol: fc.eol });
          }
          watchPath(path).catch(() => {});
        }
      } else {
        let bufferId = existingBufferId;
        if (!bufferId) {
          const untitled = useBufferStore.getState().buffers.find((b) => !b.path && !b.isDirty && b.content === "");
          if (untitled) {
            setBufferMeta(untitled.id, { path, title, encoding: meta.encoding, bom: meta.bom, eol: meta.eol, isLargeFile: true, fileSize: meta.size });
            bufferId = untitled.id;
          } else {
            bufferId = addBuffer({ path, title, content: "", savedContent: "", encoding: meta.encoding, bom: meta.bom, eol: meta.eol, isLargeFile: true, fileSize: meta.size });
          }
        } else {
          setBufferMeta(bufferId, { path, title, encoding: meta.encoding, bom: meta.bom, eol: meta.eol, isLargeFile: true, fileSize: meta.size });
          updateContent(bufferId, "");
        }
        if (!opts?.background) useBufferStore.getState().setActive(bufferId!);
        markSaved(bufferId!);
      }

      if (opts?.background && priorActive) {
        useBufferStore.getState().setActive(priorActive);
      }
      addRecent(path).catch(() => {});
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Couldn't open file", message: msg });
      removeRecent(path).catch(() => {});
    }
  }

  async function handleOpenFile() {
    const result = await open({
      multiple: false,
      filters: [
        { name: "Text files", extensions: ["txt", "md", "log", "conf", "ini", "csv", "json", "yaml", "yml", "toml", "sh", "env"] },
        { name: "All files", extensions: ["*"] },
      ],
    });
    if (typeof result === "string") await openPath(result);
  }

  async function handleCompare() {
    const buf = getActive();
    if (!buf) return;
    const result = await open({ multiple: false, directory: false }).catch(() => null);
    if (!result || typeof result !== "string") return;
    try {
      const fc = await readFile(result);
      const rightTitle = result.replace(/\\/g, "/").split("/").pop() ?? result;
      setDiffView({
        leftTitle: buf.title,
        rightTitle,
        leftContent: buf.content,
        rightContent: fc.content,
        rightPath: result,
      });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Couldn't open comparison file", message: msg });
    }
  }

  async function handleSave() {
    const buf = getActive();
    if (!buf) return;
    if (!buf.path) { await handleSaveAs(); return; }
    try {
      await suppressPath(buf.path, 2500);
      await writeFile({ path: buf.path, content: buf.content, encoding: buf.encoding, bom: buf.bom ?? false, eol: buf.eol });
      markSaved(buf.id);
      deleteShadow(buf.id).catch(() => {});
      addRecent(buf.path).catch(() => {});
      setSavedTick((t) => t + 1);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Save failed", message: msg, durationMs: 0 });
    }
  }

  async function handleSaveAs() {
    const buf = getActive();
    if (!buf) return;
    const defaultPath = buf.path ?? buf.title;
    const path = await showSaveDialog(defaultPath);
    if (!path) return;
    const title = path.replace(/\\/g, "/").split("/").pop() ?? path;
    try {
      await suppressPath(path, 2500);
      await writeFile({ path, content: buf.content, encoding: buf.encoding, bom: buf.bom ?? false, eol: buf.eol });
      setBufferMeta(buf.id, { path, title });
      markSaved(buf.id);
      deleteShadow(buf.id).catch(() => {});
      addRecent(path).catch(() => {});
      watchPath(path).catch(() => {});
      setSavedTick((t) => t + 1);
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Save failed", message: msg, durationMs: 0 });
    }
  }

  function handleNewTab() {
    addBuffer();
  }

  function doCloseBuffer(id: string) {
    const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
    if (buf?.path) unwatchPath(buf.path).catch(() => {});

    if (buf && (buf.path || buf.content.length > 0)) {
      closedTabsStack.current.push({
        title: buf.title,
        path: buf.path,
        content: buf.content,
        encoding: buf.encoding,
        bom: buf.bom,
        eol: buf.eol,
      });
      if (closedTabsStack.current.length > CLOSED_STACK_MAX) {
        closedTabsStack.current.shift();
      }
    }

    const t1 = autoSaveTimers.current.get(id);
    if (t1) { clearTimeout(t1); autoSaveTimers.current.delete(id); }
    const t2 = shadowTimers.current.get(id);
    if (t2) { clearTimeout(t2); shadowTimers.current.delete(id); }
    const t3 = pinSyncTimers.current.get(id);
    if (t3) { clearTimeout(t3); pinSyncTimers.current.delete(id); }

    _closeBuffer(id);
    if (useBufferStore.getState().buffers.length === 0) addBuffer();
  }

  function reopenLastClosedTab() {
    const entry = closedTabsStack.current.pop();
    if (!entry) return;
    if (entry.path) {
      const existing = useBufferStore.getState().buffers.find((b) => b.path === entry.path);
      if (existing) {
        useBufferStore.getState().setActive(existing.id);
        return;
      }
      openPath(entry.path);
      return;
    }
    addBuffer({
      title: entry.title,
      path: null,
      content: entry.content,
      savedContent: entry.content,
      encoding: entry.encoding,
      bom: entry.bom,
      eol: entry.eol,
    });
  }

  function closeBuffer(id: string) {
    const buf = buffers.find((b) => b.id === id);
    if (!buf || !buf.isDirty || buf.content === "") { doCloseBuffer(id); return; }
    setSaveConfirm({
      title: buf.title,
      mode: "close",
      onSave: async () => {
        setSaveConfirm(null);
        await saveBuffer(id);
        doCloseBuffer(id);
      },
      onDiscard: () => {
        setSaveConfirm(null);

        deleteShadow(id).catch(() => {});
        doCloseBuffer(id);
      },
      onCancel: () => setSaveConfirm(null),
    });
  }

  async function closeBuffersSequentially(ids: string[]) {
    for (const id of ids) {
      const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
      if (!buf) continue;
      if (!buf.isDirty || buf.content === "") {
        doCloseBuffer(id);
        continue;
      }
      const proceed = await new Promise<boolean>((resolve) => {
        setSaveConfirm({
          title: buf.title,
          mode: "close",
          onSave: async () => {
            setSaveConfirm(null);
            await saveBuffer(id);
            doCloseBuffer(id);
            resolve(true);
          },
          onDiscard: () => {
            setSaveConfirm(null);

            deleteShadow(id).catch(() => {});
            doCloseBuffer(id);
            resolve(true);
          },
          onCancel: () => {
            setSaveConfirm(null);
            resolve(false);
          },
        });
      });
      if (!proceed) break;
    }
  }

  function closeOthers(keepId: string) {
    const ids = useBufferStore.getState().buffers.filter((b) => b.id !== keepId).map((b) => b.id);
    closeBuffersSequentially(ids);
  }

  function closeLeft(fromIndex: number) {
    const ids = useBufferStore.getState().buffers.slice(0, fromIndex).map((b) => b.id);
    closeBuffersSequentially(ids);
  }

  function closeRight(fromIndex: number) {
    const ids = useBufferStore.getState().buffers.slice(fromIndex + 1).map((b) => b.id);
    closeBuffersSequentially(ids);
  }

  function closeAll() {
    const ids = useBufferStore.getState().buffers.map((b) => b.id);
    closeBuffersSequentially(ids);
  }

  async function saveBuffer(id: string) {
    const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
    if (!buf) return;
    try {
      if (buf.path) {
        await suppressPath(buf.path, 2500);
        await writeFile({ path: buf.path, content: buf.content, encoding: buf.encoding, bom: buf.bom ?? false, eol: buf.eol });
        useBufferStore.getState().markSaved(id);
        deleteShadow(id).catch(() => {});
        setSavedTick((t) => t + 1);
      } else {
        const path = await showSaveDialog(buf.title);
        if (path) {
          const title = path.replace(/\\/g, "/").split("/").pop() ?? path;
          await suppressPath(path, 2500);
          await writeFile({ path, content: buf.content, encoding: buf.encoding, bom: buf.bom ?? false, eol: buf.eol });
          useBufferStore.getState().setBufferMeta(id, { path, title });
          useBufferStore.getState().markSaved(id);
          deleteShadow(id).catch(() => {});
          setSavedTick((t) => t + 1);
          addRecent(path).catch(() => {});
          watchPath(path).catch(() => {});
        }
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Save failed", message: msg, durationMs: 0 });
    }
  }

  async function handlePinActive() {
    const buf = getActive();
    if (!buf) return;
    try {
      const pin = await pinCreate({ content: buf.content, originBufferUuid: buf.id });
      pinsByBufferIdRef.current.set(buf.id, pin.uuid);
      setLinkedBufferIds((s) => new Set([...s, buf.id]));
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Couldn't create pin", message: msg });
    }
  }

  async function handleNewPin() {
    try {
      await pinCreate({ content: "" });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Couldn't create pin", message: msg });
    }
  }

  const handleContentChange = useCallback(
    (id: string, content: string) => {
      updateContent(id, content);

      const linkedPin = pinsByBufferIdRef.current.get(id);
      if (linkedPin) {
        clearTimeout(pinSyncTimers.current.get(id));
        pinSyncTimers.current.set(id, setTimeout(() => {
          pinUpdateContent(linkedPin, content).catch(() => {});
        }, 300));
      }

      clearTimeout(shadowStateTimers.current.get(id));
      shadowStateTimers.current.set(
        id,
        setTimeout(() => {
          const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
          if (!buf) return;
          updateShadowState({ bufferUuid: id, content, originPath: buf.path, encoding: buf.encoding, eol: buf.eol }).catch(() => {});
        }, 50)
      );

      clearTimeout(shadowTimers.current.get(id));
      shadowTimers.current.set(
        id,
        setTimeout(() => {
          const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
          if (!buf) return;
          writeShadow({ bufferUuid: id, content, originPath: buf.path, encoding: buf.encoding, eol: buf.eol }).catch(() => {});
        }, SHADOW_MS)
      );

      clearTimeout(autoSaveTimers.current.get(id));
      if (useSettingsStore.getState().autoSave) {
        autoSaveTimers.current.set(
          id,
          setTimeout(async () => {
            const buf = useBufferStore.getState().buffers.find((b) => b.id === id);
            if (!buf?.path) return;
            try {
              await suppressPath(buf.path, 2500);
              await writeFile({ path: buf.path, content: buf.content, encoding: buf.encoding, bom: buf.bom ?? false, eol: buf.eol });
              markSaved(id);
              deleteShadow(id).catch(() => {});
            } catch (e) {
              const msg = e instanceof Error ? e.message : String(e);
              pushToast({ kind: "error", title: "Auto-save failed", message: msg, durationMs: 0 });
            }
          }, AUTOSAVE_MS)
        );
      }
    },
    [updateContent, markSaved, pushToast]
  );

  function focusPinForBuffer(bufferId: string) {
    const pinUuid = pinsByBufferIdRef.current.get(bufferId);
    if (pinUuid) pinFocus(pinUuid).catch(() => {});
  }

  function handleEditorMount(bufferId: string, api: EditorApi) {
    editorApis.current.set(bufferId, api);
  }
  function handleEditorUnmount(bufferId: string) {
    editorApis.current.delete(bufferId);
  }

  const resolveMentionPath = useCallback((raw: string, anchorPath: string | null): string => {
    const expanded = expandHome(raw.trim(), homeRef.current);
    if (isAbsolute(expanded)) return normalizeSeparators(expanded);
    return resolveRelative(expanded, anchorPath) ?? normalizeSeparators(expanded);
  }, []);

  const handleMentionOpen = useCallback(async (path: string, mode: OpenMode) => {
    if (mode === "reveal") {
      try { await revealItemInDir(path); }
      catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        pushToast({ kind: "error", title: "Reveal failed", message: msg });
      }
      return;
    }
    if (mode === "pin") {
      try {
        const fc = await readFile(path);
        await pinCreate({ content: fc.content });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        pushToast({ kind: "error", title: "Couldn't pin file", message: msg });
      }
      return;
    }
    if (mode === "split") {
      const ok = useLayoutStore.getState().splitActive("row");
      if (!ok) {
        pushToast({ kind: "info", title: "Max 4 panes", message: "Close one first" });
        return;
      }
      await openPath(path);
      return;
    }
    await openPath(path, undefined, { background: mode === "background" });
  }, [pushToast]);

  const handleMentionCreate = useCallback(async (path: string): Promise<boolean> => {
    try {
      await writeFile({ path, content: "", encoding: "UTF-8", bom: false, eol: "LF" });
      pushToast({ kind: "success", title: "Created", message: path, durationMs: 1500 });
      return true;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      pushToast({ kind: "error", title: "Couldn't create file", message: msg });
      return false;
    }
  }, [pushToast]);

  const handleMentionPreviewShow = useCallback((path: string, anchor: DOMRect, broken: boolean) => {
    setMentionPreview({ path, anchor, broken });
  }, []);
  const handleMentionPreviewHide = useCallback(() => {
    setTimeout(() => {
      setMentionPreview((cur) => cur);
    }, 0);
  }, []);

  const buildMentionOpts = useCallback((bufferId: string): MentionLinksOpts => ({
    resolvePath: (raw) => {
      const b = useBufferStore.getState().buffers.find((x) => x.id === bufferId);
      return resolveMentionPath(raw, b?.path ?? null);
    },
    onOpen: handleMentionOpen,
    onCreate: handleMentionCreate,
    onPreviewShow: handleMentionPreviewShow,
    onPreviewHide: handleMentionPreviewHide,
    onAutocompleteRecents: () => listRecent(),
    onAutocompleteDir: (prefix) => {
      const b = useBufferStore.getState().buffers.find((x) => x.id === bufferId);
      const resolved = resolveMentionPath(prefix, b?.path ?? null);
      return listDir(resolved);
    },
    fileExistsBatch: (paths) => fileExistsBatch(paths),
  }), [resolveMentionPath, handleMentionOpen, handleMentionCreate, handleMentionPreviewShow, handleMentionPreviewHide]);

  function openShowcase() {
    const newId = addBuffer({
      title: "Markdown Showcase",
      path: null,
      content: MARKDOWN_SHOWCASE,
      savedContent: MARKDOWN_SHOWCASE,
      isDirty: false,
    });
    setMdPreviewBuffers((prev) => new Set([...prev, newId]));
  }

  function handleFinishOnboarding() {
    setSetting("onboarding_complete", "1").catch(() => {});
    setShowOnboarding(false);
    openShowcase();
  }

  function handleSkipOnboarding() {
    setSetting("onboarding_complete", "1").catch(() => {});
    setShowOnboarding(false);
  }

  function handleGoToLine(line: number) {
    if (activeId) editorApis.current.get(activeId)?.goToLine(line);
  }

  useEffect(() => {
    if (!activeId) return;
    const pos = editorApis.current.get(activeId)?.getCursorPosition();
    if (pos) { setCursorLine(pos.line); setCursorCol(pos.col); }
  }, [activeId]);

  const active = getActive();
  useEffect(() => {
    const win = getCurrentWindow();
    if (!active) { win.setTitle("ZPad").catch(() => {}); return; }
    const dirty = active.isDirty ? "● " : "";
    win.setTitle(`${dirty}${active.title} — ZPad`).catch(() => {});
  }, [active?.title, active?.isDirty]);
  const deferredContent = useDeferredValue(active?.content ?? "");
  const wordCount = useMemo(() => countWords(deferredContent), [deferredContent]);
  const lineCount = useMemo(() => {
    let n = 1;
    for (let i = deferredContent.indexOf("\n"); i !== -1; i = deferredContent.indexOf("\n", i + 1)) n++;
    return n;
  }, [deferredContent]);
  const charCount = active?.content.length ?? 0;

  return (
    <div
      className="flex flex-col h-screen overflow-hidden"
      style={{ background: "var(--zp-bg-0)" }}
    >
      {!distractionFree && (
        <Tabs
          onOpenFile={handleOpenFile}
          onNewTab={handleNewTab}
          onSave={handleSave}
          onSaveAs={handleSaveAs}
          onGoToLine={() => setGoToLine(true)}
          onSearchAll={() => setCrossTabSearch(true)}
          onToggleFocus={toggleDistractionFree}
          onQuit={() => getCurrentWindow().close()}
          isMac={isMac}
          onCloseBuffer={closeBuffer}
          onCloseOthers={closeOthers}
          onCloseLeft={closeLeft}
          onCloseRight={closeRight}
          onCloseAll={closeAll}
          onShowRecent={() => setShowRecent((v) => !v)}
          onPinTab={handlePinActive}
          onNewPin={handleNewPin}
          onShowAppearance={() => setShowAppearancePanel(true)}
          onCompare={handleCompare}
          pinLockedBuffers={linkedBufferIds}
          onFocusPinForBuffer={focusPinForBuffer}
          hideTabList={paneCount > 1}
          paneCount={paneCount}
          onCloseActivePane={() => useLayoutStore.getState().closeActivePane()}
          onReplayOnboarding={() => setShowOnboarding(true)}
          onOpenAbout={() => setShowAbout(true)}
        />
      )}

      <div id="zp-editor-area" className="flex-1 min-h-0 relative">
        <Suspense
          fallback={
            <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--zp-text-3)" }}>
              Loading…
            </div>
          }
        >
          {diffView && (
            <DiffView
              leftTitle={diffView.leftTitle}
              rightTitle={diffView.rightTitle}
              leftContent={diffView.leftContent}
              rightContent={diffView.rightContent}
              onClose={() => setDiffView(null)}
              onSwap={() => setDiffView((d) => d && ({
                ...d,
                leftTitle: d.rightTitle,
                rightTitle: d.leftTitle,
                leftContent: d.rightContent,
                rightContent: d.leftContent,

                rightPath: undefined,
              }))}
              onReload={diffView.rightPath ? async () => {
                try {
                  const fc = await readFile(diffView.rightPath!);
                  setDiffView((d) => d && ({ ...d, rightContent: fc.content }));
                } catch (e) {
                  const msg = e instanceof Error ? e.message : String(e);
                  pushToast({ kind: "error", title: "Couldn't reload file", message: msg });
                }
              } : undefined}
            />
          )}
          <PaneRenderer
            node={layoutRoot}
            activePaneId={activePaneId}
            isMac={isMac}
            showTabStrips={paneCount > 1 && !distractionFree}
            isInSplitView={paneCount > 1}
            onNewTabInPane={(paneId) => {
              const newId = addBuffer();
              useLayoutStore.getState().addTabToPane(paneId, newId, true);
            }}
            pinLockedBuffers={pinLockedBuffers}
            linkedBufferIds={linkedBufferIds}
            onFocusPinForBuffer={focusPinForBuffer}
            onCloseTab={(_paneId, tabId) => closeBuffer(tabId)}
            onClosePane={() => useLayoutStore.getState().closeActivePane()}
            renderEditor={(_paneId, bufferId, isVisible) => {
              const buf = buffers.find((b) => b.id === bufferId);
              if (!buf) return null;
              if (buf.isLargeFile && buf.path) {
                return (
                  <LargeFileViewer
                    path={buf.path}
                    totalBytes={buf.fileSize ?? 0}
                    encoding={buf.encoding}
                    fontSize={fontSize}
                  />
                );
              }
              const editorEl = (
                <Editor
                  bufferId={buf.id}
                  content={buf.content}
                  wordWrap={wordWrap}
                  showLineNumbers={lineNumbers}
                  lineNumberStyle={lineNumberStyle}
                  fontSize={fontSize}
                  tabSize={tabSize}
                  readOnly={pinLockedBuffers.has(buf.id)}
                  onChange={(c) => handleContentChange(buf.id, c)}
                  onCursorMove={isVisible ? (l, c) => {
                    setCursorLine(l);
                    setCursorCol(c);
                  } : undefined}
                  onMount={(api) => handleEditorMount(buf.id, api)}
                  onUnmount={() => handleEditorUnmount(buf.id)}
                  mentionLinks={buildMentionOpts(buf.id)}
                />
              );
              if (!mdPreviewBuffers.has(buf.id)) return editorEl;
              return (
                <div className="flex h-full w-full" style={{ minWidth: 0 }}>
                  <div className="flex-1 min-w-0 h-full">{editorEl}</div>
                  <div
                    style={{
                      width: 1,
                      background: "var(--zp-border-strong)",
                      flexShrink: 0,
                    }}
                  />
                  <div className="flex-1 min-w-0 h-full">
                    <Suspense
                      fallback={
                        <div className="flex items-center justify-center h-full text-sm" style={{ color: "var(--zp-text-3)" }}>
                          Loading preview…
                        </div>
                      }
                    >
                      <MarkdownPreview
                        content={buf.content}
                        title={buf.title}
                        fontSize={fontSize}
                      />
                    </Suspense>
                  </div>
                </div>
              );
            }}
          />
        </Suspense>
      </div>

      {!distractionFree && (
        <StatusBar
          buf={active}
          wordWrap={wordWrap}
          lineNumbers={lineNumbers}
          fontSize={fontSize}
          tabSize={tabSize}
          cursorLine={cursorLine}
          cursorCol={cursorCol}
          wordCount={wordCount}
          charCount={charCount}
          lineCount={lineCount}
          autoSave={autoSave}
          savedTick={savedTick}
          onSetTabSize={setTabSize}
          mdPreview={!!activeId && mdPreviewBuffers.has(activeId)}
          onToggleWordWrap={() => setWordWrap(!wordWrap)}
          onToggleLineNumbers={() => setLineNumbers(!lineNumbers)}
          onToggleAutoSave={() => setAutoSave(!autoSave)}
          onToggleMdPreview={() => {
            if (!activeId) return;
            setMdPreviewBuffers((prev) => {
              const next = new Set(prev);
              if (next.has(activeId)) next.delete(activeId);
              else next.add(activeId);
              return next;
            });
          }}
          onSetEncoding={(enc) => { if (activeId) setBufferMetaDirty(activeId, { encoding: enc }); }}
          onSetEol={(eol) => { if (activeId) setBufferMetaDirty(activeId, { eol }); }}
          onFontSizeChange={adjustFontSize}
          onGoToLine={() => setGoToLine(true)}
        />
      )}


      {showAppearancePanel && (
        <AppearancePanel opaque={opaque} onClose={() => setShowAppearancePanel(false)} />
      )}

      {showRecent && (
        <RecentFilesPanel
          onOpen={(path) => openPath(path)}
          onClose={() => setShowRecent(false)}
        />
      )}

      {goToLine && (
        <GoToLineModal
          maxLine={lineCount || 1}
          onGo={handleGoToLine}
          onClose={() => setGoToLine(false)}
        />
      )}

      {saveConfirm && (
        <SaveConfirmModal
          title={saveConfirm.title}
          mode={saveConfirm.mode}
          onSave={saveConfirm.onSave}
          onDiscard={saveConfirm.onDiscard}
          onCancel={saveConfirm.onCancel}
        />
      )}

      <DiskChangeModal
        open={!!diskChange}
        filename={diskChange?.filename ?? ""}
        dirty={diskChange?.dirty ?? false}
        onReload={() => diskChange?.onReload()}
        onKeep={() => setDiskChange(null)}
        onCancel={() => setDiskChange(null)}
      />

      {crossTabSearch && (
        <CrossTabSearchModal
          onJump={(bufferId, line) => {
            useBufferStore.getState().setActive(bufferId);
            requestAnimationFrame(() => {
              editorApis.current.get(bufferId)?.goToLine(line);
            });
          }}
          onClose={() => setCrossTabSearch(false)}
        />
      )}

      {showOnboarding && (
        <Onboarding
          isMac={isMac}
          onFinish={handleFinishOnboarding}
          onSkip={handleSkipOnboarding}
        />
      )}

      {showAbout && (
        <AboutModal onClose={() => setShowAbout(false)} />
      )}

      {!isMac && <ResizeHandles />}

      {mentionPreview && (
        <MentionPreviewPopover
          path={mentionPreview.path}
          anchor={mentionPreview.anchor}
          broken={mentionPreview.broken}
          onClose={() => setMentionPreview(null)}
          onAction={async (action) => {
            const { path, broken } = mentionPreview;
            setMentionPreview(null);
            if (action === "create") {
              const ok = await handleMentionCreate(path);
              if (ok) {
                invalidateMentionExistence(path);
                await openPath(path);
              }
            } else if (action === "open") {
              await openPath(path);
            } else if (action === "pin") {
              await handleMentionOpen(path, "pin");
            } else if (action === "reveal") {
              await handleMentionOpen(path, "reveal");
            }
            void broken;
          }}
        />
      )}
    </div>
  );
}
