export type Rgb = [number, number, number];
export type Rgba = [number, number, number, number];

export function hexToRgb(hex: string): Rgb {
  const h = hex.replace("#", "");
  const full = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function channel(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function luminance([r, g, b]: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: Rgb, b: Rgb): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function composite([r, g, b, a]: Rgba, under: Rgb): Rgb {
  return [
    Math.round(r * a + under[0] * (1 - a)),
    Math.round(g * a + under[1] * (1 - a)),
    Math.round(b * a + under[2] * (1 - a)),
  ];
}

export function rgba([r, g, b]: Rgb, a: number): string {
  return `rgba(${r},${g},${b},${Number(a.toFixed(3))})`;
}
