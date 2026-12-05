export const HINT_ROW = 30;
export const HINT_FOOT = 36;
export const HINT_TOP = 56;
export const HINT_BOTTOM = 16;
export const HINT_MIN_ROWS = 4;
export const HINT_FULL_WIDTH = 320;
export const HINT_FOOT_WIDTH = 220;

export function hintTop(fontSize: number): number {
  return Math.max(HINT_TOP, Math.round(28 + fontSize * 1.6));
}

export function fitHints(
  width: number,
  height: number,
  total: number,
  top: number = HINT_TOP,
): { rows: number; foot: boolean } {
  const space = height - top - HINT_BOTTOM;
  if (width < HINT_FOOT_WIDTH || space < HINT_FOOT) return { rows: 0, foot: false };
  if (width < HINT_FULL_WIDTH) return { rows: 0, foot: true };
  const rows = Math.min(total, Math.floor((space - HINT_FOOT) / HINT_ROW));
  if (rows < HINT_MIN_ROWS) return { rows: 0, foot: true };
  return { rows, foot: true };
}
