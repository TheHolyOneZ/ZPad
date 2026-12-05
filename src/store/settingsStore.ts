import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { getSetting, setSetting } from "../ipc/bridge";
import type { ThemeName } from "../theme/themes";

export type { ThemeName };
export type LineNumberStyle = "on" | "relative";
export type EditorFont = "hyperlegible" | "system-mono" | "sans";

interface SettingsStore {
  wordWrap: boolean;
  lineNumbers: boolean;
  fontSize: number;
  tabSize: number;
  distractionFree: boolean;
  hotkey: string;
  theme: ThemeName;
  windowOpacity: number;
  lineNumberStyle: LineNumberStyle;
  autoSave: boolean;
  editorFont: EditorFont;

  setWordWrap: (v: boolean) => void;
  setLineNumbers: (v: boolean) => void;
  setFontSize: (v: number) => void;
  adjustFontSize: (delta: number) => void;
  setTabSize: (v: number) => void;
  toggleDistractionFree: () => void;
  setHotkey: (v: string) => void;
  setTheme: (v: ThemeName) => void;
  setWindowOpacity: (v: number) => void;
  setLineNumberStyle: (v: LineNumberStyle) => void;
  setAutoSave: (v: boolean) => void;
  setEditorFont: (v: EditorFont) => void;
}

const ipcStorage: StateStorage = {
  getItem: async (name) => {
    try {
      return await getSetting(name);
    } catch {
      return typeof localStorage !== "undefined" ? localStorage.getItem(name) : null;
    }
  },
  setItem: async (name, value) => {
    try {
      await setSetting(name, value);
    } catch {
      if (typeof localStorage !== "undefined") localStorage.setItem(name, value);
    }
  },
  removeItem: async (name) => {
    try {
      await setSetting(name, "");
    } catch {
      if (typeof localStorage !== "undefined") localStorage.removeItem(name);
    }
  },
};

export const useSettingsStore = create<SettingsStore>()(
  persist(
    (set) => ({
      wordWrap: true,
      lineNumbers: true,
      fontSize: 14,
      tabSize: 4,
      distractionFree: false,
      hotkey: "CmdOrControl+Shift+Space",
      theme: "dark-glass" as ThemeName,
      windowOpacity: 1.0,
      lineNumberStyle: "on" as LineNumberStyle,
      autoSave: false,
      editorFont: "hyperlegible" as EditorFont,

      setWordWrap: (v) => set({ wordWrap: v }),
      setLineNumbers: (v) => set({ lineNumbers: v }),
      setFontSize: (v) => set({ fontSize: Math.max(8, Math.min(32, v)) }),
      adjustFontSize: (delta) =>
        set((s) => ({ fontSize: Math.max(8, Math.min(32, s.fontSize + delta)) })),
      setTabSize: (v) => set({ tabSize: [2, 4, 8].includes(v) ? v : 4 }),
      toggleDistractionFree: () => set((s) => ({ distractionFree: !s.distractionFree })),
      setHotkey: (v) => set({ hotkey: v }),
      setTheme: (v) => set({ theme: v }),
      setWindowOpacity: (v) => set({ windowOpacity: Math.max(0.15, Math.min(1.0, v)) }),
      setLineNumberStyle: (v) => set({ lineNumberStyle: v }),
      setAutoSave: (v) => set({ autoSave: v }),
      setEditorFont: (v) => set({ editorFont: v }),
    }),
    {
      name: "zpad-settings",
      storage: createJSONStorage(() => ipcStorage),
      partialize: (s) => ({
        wordWrap: s.wordWrap,
        lineNumbers: s.lineNumbers,
        fontSize: s.fontSize,
        tabSize: s.tabSize,
        hotkey: s.hotkey,
        theme: s.theme,
        windowOpacity: s.windowOpacity,
        lineNumberStyle: s.lineNumberStyle,
        autoSave: s.autoSave,
        editorFont: s.editorFont,
      }),
    }
  )
);
