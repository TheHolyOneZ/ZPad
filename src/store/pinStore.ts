import { create } from "zustand";

export interface PinRecord {
  id: number;
  uuid: string;
  content: string;
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  alwaysOnTop: boolean;
  originBufferUuid: string | null;
}

interface PinStore {
  pins: PinRecord[];
  layoutMode: boolean;

  setPins: (pins: PinRecord[]) => void;
  upsertPin: (pin: PinRecord) => void;
  removePin: (uuid: string) => void;
  setLayoutMode: (v: boolean) => void;
}

export const usePinStore = create<PinStore>((set) => ({
  pins: [],
  layoutMode: false,

  setPins: (pins) => set({ pins }),
  upsertPin: (pin) =>
    set((s) => {
      const exists = s.pins.some((p) => p.uuid === pin.uuid);
      return {
        pins: exists
          ? s.pins.map((p) => (p.uuid === pin.uuid ? pin : p))
          : [...s.pins, pin],
      };
    }),
  removePin: (uuid) => set((s) => ({ pins: s.pins.filter((p) => p.uuid !== uuid) })),
  setLayoutMode: (v) => set({ layoutMode: v }),
}));
