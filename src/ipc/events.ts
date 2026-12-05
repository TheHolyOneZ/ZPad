import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export const onFileChangedOnDisk = (cb: (path: string) => void): Promise<UnlistenFn> =>
  listen<string>("file:changed-on-disk", (e) => cb(e.payload));

export const onOpenFile = (cb: (path: string) => void): Promise<UnlistenFn> =>
  listen<string>("open-file", (e) => cb(e.payload));

export const onLaunchPaths = (cb: () => void): Promise<UnlistenFn> =>
  listen("launch-paths", () => cb());

export const onNewTab = (cb: () => void): Promise<UnlistenFn> =>
  listen("new-tab", () => cb());

export const onPinClosedRestoring = (
  cb: (payload: { content: string; uuid: string }) => void
): Promise<UnlistenFn> =>
  listen("pin:closed-restoring", (e) => cb(e.payload as { content: string; uuid: string }));

export const onPinBufferSync = (
  cb: (payload: { pinUuid: string; originBufferUuid: string; content: string }) => void
): Promise<UnlistenFn> =>
  listen("pin:buffer-sync", (e) => cb(e.payload as { pinUuid: string; originBufferUuid: string; content: string }));

export const onPinEditStarted = (
  cb: (payload: { pinUuid: string; originBufferUuid: string }) => void
): Promise<UnlistenFn> =>
  listen("pin:edit-started", (e) => cb(e.payload as { pinUuid: string; originBufferUuid: string }));

export const onPinEditEnded = (
  cb: (payload: { pinUuid: string; originBufferUuid: string; content: string }) => void
): Promise<UnlistenFn> =>
  listen("pin:edit-ended", (e) => cb(e.payload as { pinUuid: string; originBufferUuid: string; content: string }));

export const onPinsRestored = (cb: () => void): Promise<UnlistenFn> =>
  listen("pins:restored", () => cb());

export const onTrayGnomeWaylandWarning = (cb: () => void): Promise<UnlistenFn> =>
  listen("toast:tray-gnome-wayland", () => cb());
