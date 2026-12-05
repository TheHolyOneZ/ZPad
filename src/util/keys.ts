import { platform } from "@tauri-apps/plugin-os";

function detectMac(): boolean {
  try {
    return platform() === "macos";
  } catch {
    return false;
  }
}

export const IS_MAC = detectMac();

const MAC_SYMBOLS: Record<string, string> = { Mod: "⌘", Ctrl: "⌃", Alt: "⌥", Shift: "⇧" };
const MAC_ORDER = ["Ctrl", "Alt", "Shift", "Mod"];

export function formatKeys(combo: string, mac: boolean = IS_MAC): string {
  const parts = combo.split("+").filter(Boolean);
  if (combo.endsWith("++")) parts.push("+");
  if (!mac) return parts.map((p) => (p === "Mod" ? "Ctrl" : p)).join("+");
  const mods = MAC_ORDER.filter((m) => parts.includes(m)).map((m) => MAC_SYMBOLS[m]);
  const rest = parts.filter((p) => !MAC_ORDER.includes(p));
  return mods.join("") + rest.join("");
}

export function keyCaps(combo: string, mac: boolean = IS_MAC): string[] {
  const parts = combo.split("+").filter(Boolean);
  if (!mac) return parts.map((p) => (p === "Mod" ? "Ctrl" : p));
  const mods = MAC_ORDER.filter((m) => parts.includes(m)).map((m) => MAC_SYMBOLS[m]);
  return [...mods, ...parts.filter((p) => !MAC_ORDER.includes(p))];
}
