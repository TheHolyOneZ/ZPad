import { composite, hexToRgb, rgba, type Rgb, type Rgba } from "./contrast";

export type ThemeName = "dark-glass" | "light" | "midnight" | "warm" | "ocean" | "forest" | "nord" | "rose";

export interface ThemeTokens {
  label: string;
  scheme: "dark" | "light";
  bg0: Rgb;
  bg1: Rgb;
  glass: [Rgba, Rgba, Rgba];
  tint: Rgb;
  text1: string;
  text2: string;
  text3: string;
  accent: string;
  onAccent: string;
  translucent: boolean;
  blur: [number, number];
  saturate: number;
}

export const THEMES: Record<ThemeName, ThemeTokens> = {
  "dark-glass": {
    label: "Dark Glass",
    scheme: "dark",
    bg0: [14, 16, 20],
    bg1: [19, 21, 26],
    glass: [[24, 27, 33, 0.62], [30, 33, 41, 0.76], [38, 42, 52, 0.88]],
    tint: [255, 255, 255],
    text1: "#eceef2",
    text2: "#b6bbc6",
    text3: "#8e95a2",
    accent: "#f2c14e",
    onAccent: "#1c1505",
    translucent: true,
    blur: [16, 28],
    saturate: 140,
  },
  light: {
    label: "Light",
    scheme: "light",
    bg0: [232, 234, 239],
    bg1: [250, 250, 252],
    glass: [[255, 255, 255, 0.6], [255, 255, 255, 0.74], [255, 255, 255, 0.9]],
    tint: [20, 24, 36],
    text1: "#14161c",
    text2: "#3c4250",
    text3: "#5a6170",
    accent: "#1f5ecc",
    onAccent: "#ffffff",
    translucent: true,
    blur: [16, 28],
    saturate: 160,
  },
  midnight: {
    label: "Midnight",
    scheme: "dark",
    bg0: [0, 0, 0],
    bg1: [8, 8, 8],
    glass: [[12, 12, 12, 0.98], [16, 16, 16, 0.99], [22, 22, 22, 1]],
    tint: [255, 255, 255],
    text1: "#e8e8e8",
    text2: "#adadad",
    text3: "#8c8c8c",
    accent: "#22d3ee",
    onAccent: "#00191d",
    translucent: false,
    blur: [0, 0],
    saturate: 100,
  },
  warm: {
    label: "Warm",
    scheme: "dark",
    bg0: [20, 16, 12],
    bg1: [27, 22, 18],
    glass: [[30, 24, 16, 0.62], [36, 28, 18, 0.76], [46, 36, 22, 0.88]],
    tint: [255, 214, 160],
    text1: "#f0e6d6",
    text2: "#c9b8a0",
    text3: "#a08e76",
    accent: "#e8a35e",
    onAccent: "#1f1306",
    translucent: true,
    blur: [16, 28],
    saturate: 155,
  },
  ocean: {
    label: "Ocean",
    scheme: "dark",
    bg0: [5, 12, 26],
    bg1: [10, 18, 38],
    glass: [[10, 20, 45, 0.62], [14, 26, 54, 0.76], [18, 33, 65, 0.88]],
    tint: [120, 200, 255],
    text1: "#dbe8fb",
    text2: "#a3bbda",
    text3: "#7f99bd",
    accent: "#38d6ff",
    onAccent: "#001b26",
    translucent: true,
    blur: [16, 28],
    saturate: 150,
  },
  forest: {
    label: "Forest",
    scheme: "dark",
    bg0: [6, 14, 7],
    bg1: [11, 20, 16],
    glass: [[12, 22, 14, 0.62], [16, 28, 18, 0.76], [20, 36, 22, 0.88]],
    tint: [150, 230, 160],
    text1: "#d9eedc",
    text2: "#a6c8ab",
    text3: "#82a589",
    accent: "#4cdb7d",
    onAccent: "#03170a",
    translucent: true,
    blur: [16, 28],
    saturate: 150,
  },
  nord: {
    label: "Nord",
    scheme: "dark",
    bg0: [26, 30, 40],
    bg1: [34, 39, 51],
    glass: [[46, 52, 64, 0.82], [59, 66, 82, 0.9], [67, 76, 94, 0.96]],
    tint: [216, 222, 233],
    text1: "#eceff4",
    text2: "#c3cad8",
    text3: "#a0aabe",
    accent: "#88c0d0",
    onAccent: "#0f1c22",
    translucent: true,
    blur: [16, 28],
    saturate: 130,
  },
  rose: {
    label: "Rose",
    scheme: "dark",
    bg0: [16, 10, 13],
    bg1: [23, 13, 18],
    glass: [[36, 18, 26, 0.62], [44, 22, 32, 0.76], [56, 28, 40, 0.88]],
    tint: [255, 190, 215],
    text1: "#f6e1e8",
    text2: "#d3acb9",
    text3: "#ad8693",
    accent: "#f278a6",
    onAccent: "#23060f",
    translucent: true,
    blur: [16, 28],
    saturate: 155,
  },
};

export const THEME_ORDER: ThemeName[] = ["dark-glass", "light", "midnight", "warm", "ocean", "forest", "nord", "rose"];

export function isThemeName(v: unknown): v is ThemeName {
  return typeof v === "string" && v in THEMES;
}

export function chromeSurface(t: ThemeTokens): Rgb {
  return composite(t.glass[0], t.bg0);
}

export function themeVariables(name: ThemeName, opacity: number, anyTheme = false): Record<string, string> {
  const t = THEMES[name];
  const sc = t.translucent || anyTheme ? Math.max(0.15, Math.min(1, opacity)) : 1;
  const dark = t.scheme === "dark";
  const accent = hexToRgb(t.accent);
  const [g1, g2, g3] = t.glass;
  const glass = (g: Rgba) => rgba([g[0], g[1], g[2]], g[3] * sc);
  const solid = (g: Rgba) => rgba([g[0], g[1], g[2]], 0.98);
  const tint = (a: number) => rgba(t.tint, a);
  const ink: Rgb = dark ? [255, 255, 255] : [0, 0, 0];

  return {
    "--zp-bg-0": rgba(t.bg0, sc),
    "--zp-bg-1": rgba(t.bg1, Math.min(sc + 0.05, 1)),
    "--zp-bg-solid": `rgb(${t.bg0.join(",")})`,
    "--zp-bg-solid-elevated": `rgb(${t.bg1.join(",")})`,
    "--zp-glass-1": glass(g1),
    "--zp-glass-2": glass(g2),
    "--zp-glass-3": glass(g3),
    "--zp-glass-1-solid": solid(g1),
    "--zp-glass-2-solid": solid(g2),
    "--zp-glass-3-solid": solid(g3),
    "--zp-border-hair": tint(dark ? 0.07 : 0.09),
    "--zp-border-strong": tint(dark ? 0.13 : 0.16),
    "--zp-highlight": `inset 0 1px 0 ${rgba(ink, dark ? 0.05 : 0.6)}`,
    "--zp-shadow-1": dark ? "0 6px 20px rgba(0,0,0,0.42)" : "0 4px 14px rgba(20,24,36,0.10)",
    "--zp-shadow-2": dark ? "0 18px 48px rgba(0,0,0,0.58)" : "0 14px 40px rgba(20,24,36,0.16)",
    "--zp-text-1": t.text1,
    "--zp-text-2": t.text2,
    "--zp-text-3": t.text3,
    "--zp-accent": t.accent,
    "--zp-on-accent": t.onAccent,
    "--zp-accent-dim": rgba(accent, dark ? 0.3 : 0.22),
    "--zp-accent-soft": rgba(accent, dark ? 0.12 : 0.1),
    "--zp-accent-line": rgba(accent, 0.5),
    "--zp-hover": rgba(ink, dark ? 0.07 : 0.06),
    "--zp-press": rgba(ink, dark ? 0.12 : 0.1),
    "--zp-field": rgba(ink, dark ? 0.06 : 0.04),
    "--zp-scroll": rgba(ink, dark ? 0.2 : 0.24),
    "--zp-scroll-hover": rgba(ink, dark ? 0.32 : 0.36),
    "--zp-danger": dark ? "#ff7a72" : "#c42b22",
    "--zp-danger-soft": dark ? "rgba(255,122,114,0.14)" : "rgba(196,43,34,0.10)",
    "--zp-success": dark ? "#6fd39b" : "#1d7a46",
    "--zp-warning": dark ? "#f0b46a" : "#9a5a00",
    "--zp-info": dark ? "#7fb6ff" : "#1f5ecc",
    "--zp-scrim": dark ? "rgba(0,0,0,0.5)" : "rgba(20,24,36,0.28)",
    "--zp-syn-keyword": dark ? "#d9a2ff" : "#8a2bb8",
    "--zp-syn-string": dark ? "#a8dc95" : "#2f7a22",
    "--zp-syn-number": dark ? "#ffb877" : "#a14d00",
    "--zp-syn-func": dark ? "#8ec2ff" : "#1f5ecc",
    "--zp-blur-soft": `${t.blur[0]}px`,
    "--zp-blur-strong": `${t.blur[1]}px`,
    "--zp-saturate": `${t.saturate}%`,
  };
}

export function applyTheme(name: ThemeName, opacity: number, anyTheme = false) {
  const theme = isThemeName(name) ? name : "dark-glass";
  const root = document.documentElement;
  root.setAttribute("data-theme", theme);
  root.style.colorScheme = THEMES[theme].scheme;
  const vars = themeVariables(theme, opacity, anyTheme);
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
}
