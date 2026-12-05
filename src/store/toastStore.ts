import { create } from "zustand";

export type ToastKind = "error" | "success" | "info" | "warning";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface Toast {
  id: string;
  kind: ToastKind;
  title: string;
  message?: string;
  durationMs?: number;
  action?: ToastAction;
}

interface ToastStore {
  toasts: Toast[];
  pushToast: (toast: Omit<Toast, "id"> & { id?: string }) => string;
  dismissToast: (id: string) => void;
}

const DEFAULT_DURATION_MS = 5000;

const MAX_TOASTS = 4;

export const useToastStore = create<ToastStore>((set) => ({
  toasts: [],

  pushToast(toast) {
    const id = toast.id ?? `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
    const duration = toast.durationMs ?? DEFAULT_DURATION_MS;
    const next: Toast = { ...toast, id, durationMs: duration };
    set((s) => {
      const rest = s.toasts.filter((t) => t.id !== id && !(t.title === next.title && t.message === next.message));
      return { toasts: [...rest, next].slice(-MAX_TOASTS) };
    });
    return id;
  },

  dismissToast(id) {
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
  },
}));
