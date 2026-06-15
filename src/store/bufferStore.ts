import { create } from "zustand";
import { nanoid } from "./nanoid";

export type Eol = "LF" | "CRLF" | "CR";

export interface Buffer {
  id: string;
  title: string;
  path: string | null;
  content: string;
  savedContent: string;
  encoding: string;
  bom: boolean;
  eol: Eol;
  isDirty: boolean;
  isLoading: boolean;
  isRecovered?: boolean;
  isLargeFile?: boolean;
  fileSize?: number;
}

interface BufferStore {
  buffers: Buffer[];
  activeId: string | null;

  addBuffer: (partial?: Partial<Buffer>) => string;
  closeBuffer: (id: string) => void;
  setActive: (id: string) => void;
  updateContent: (id: string, content: string) => void;
  markSaved: (id: string) => void;
  setBufferMeta: (
    id: string,
    meta: Partial<Pick<Buffer, "path" | "title" | "encoding" | "bom" | "eol" | "isLoading" | "isLargeFile" | "fileSize">>
  ) => void;
  setBufferMetaDirty: (
    id: string,
    meta: Partial<Pick<Buffer, "path" | "title" | "encoding" | "bom" | "eol" | "isLoading">>
  ) => void;
  reorderBuffers: (from: number, to: number) => void;
  getActive: () => Buffer | undefined;
}

export const useBufferStore = create<BufferStore>((set, get) => ({
  buffers: [],
  activeId: null,

  addBuffer(partial = {}) {
    const id = nanoid();
    let title = partial.title;
    const hasOwnTitle = title !== undefined;
    if (!hasOwnTitle) {
      const used = new Set<number>();
      for (const b of get().buffers) {
        if (b.path) continue;
        const m = /^Untitled (\d+)$/.exec(b.title);
        if (m) used.add(parseInt(m[1], 10));
      }
      let n = 1;
      while (used.has(n)) n++;
      title = `Untitled ${n}`;
    }
    const buffer: Buffer = {
      id,
      path: null,
      content: "",
      savedContent: "",
      encoding: "UTF-8",
      bom: false,
      eol: "LF",
      isDirty: false,
      isLoading: false,
      ...partial,
      title: title!,
    };
    set((s) => ({ buffers: [...s.buffers, buffer], activeId: id }));
    return id;
  },

  closeBuffer(id) {
    set((s) => {
      const idx = s.buffers.findIndex((b) => b.id === id);
      if (idx === -1) return s;
      const next = s.buffers.filter((b) => b.id !== id);
      let activeId = s.activeId;
      if (activeId === id) {
        activeId = next[Math.min(idx, next.length - 1)]?.id ?? null;
      }
      return { buffers: next, activeId };
    });
  },

  setActive(id) {
    set({ activeId: id });
  },

  updateContent(id, content) {
    set((s) => ({
      buffers: s.buffers.map((b) =>
        b.id === id ? { ...b, content, isDirty: content !== b.savedContent } : b
      ),
    }));
  },

  markSaved(id) {
    set((s) => ({
      buffers: s.buffers.map((b) =>
        b.id === id ? { ...b, savedContent: b.content, isDirty: false } : b
      ),
    }));
  },

  setBufferMeta(id, meta) {
    set((s) => ({
      buffers: s.buffers.map((b) => (b.id === id ? { ...b, ...meta } : b)),
    }));
  },

  setBufferMetaDirty(id, meta) {
    set((s) => ({
      buffers: s.buffers.map((b) => (b.id === id ? { ...b, ...meta, isDirty: true } : b)),
    }));
  },

  reorderBuffers(from, to) {
    set((s) => {
      if (from < 0 || from >= s.buffers.length || to < 0 || to >= s.buffers.length) return s;
      const bufs = [...s.buffers];
      const [moved] = bufs.splice(from, 1);
      if (!moved) return s;
      bufs.splice(to, 0, moved);
      return { buffers: bufs };
    });
  },

  getActive() {
    const { buffers, activeId } = get();
    return buffers.find((b) => b.id === activeId);
  },
}));
