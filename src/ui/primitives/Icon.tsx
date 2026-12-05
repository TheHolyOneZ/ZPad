import type { SVGProps } from "react";

const PATHS = {
  plus: "M8 3v10M3 8h10",
  x: "M4 4l8 8M12 4l-8 8",
  check: "M3.5 8.5l3 3 6-7",
  chevron: "M4.5 6.5L8 10l3.5-3.5",
  pin: "M9.6 2.2l4.2 4.2-1.6 1.6-1.2-.3-2.6 2.6.4 2.2-1 1-6-6 1-1 2.2.4 2.6-2.6-.3-1.2zM2.6 13.4l3.2-3.2",
  pinPlus: "M9.6 2.2l4.2 4.2-1.6 1.6-1.2-.3-2.6 2.6.4 2.2-1 1-6-6 1-1 2.2.4 2.6-2.6-.3-1.2zM2.6 13.4l3.2-3.2M12.5 10.5v4M10.5 12.5h4",
  compare: "M2.5 3.5h4v9h-4zM9.5 3.5h4v9h-4zM6.5 6h3M6.5 10h3",
  palette: "M8 2.2a5.8 5.8 0 100 11.6c.9 0 1.3-.6 1.3-1.2 0-.8-.7-1-.7-1.8 0-.7.6-1.2 1.3-1.2h1.4a2.5 2.5 0 002.5-2.5C13.8 4.5 11.2 2.2 8 2.2zM5 7.2h.01M6.8 4.8h.01M9.6 4.8h.01",
  splitRight: "M2.5 3h11v10h-11zM8 3v10",
  splitDown: "M2.5 3h11v10h-11zM2.5 8h11",
  closePane: "M2.5 3h11v10h-11zM8 3v10M9.8 6.2l2.4 3.6M12.2 6.2l-2.4 3.6",
  help: "M6.2 6.1a1.9 1.9 0 113 1.5c-.7.5-1.2.9-1.2 1.8M8 11.6h.01M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4z",
  minimize: "M3.5 8h9",
  maximize: "M3.5 3.5h9v9h-9z",
  restore: "M3.5 5.5h7v7h-7zM5.5 5.5v-2h7v7h-2",
  link: "M6.7 9.3l2.6-2.6M5.3 7.9L4 9.2a2 2 0 002.8 2.8l1.3-1.3M10.7 8.1L12 6.8A2 2 0 009.2 4L7.9 5.3",
  info: "M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4zM8 7.4v3.8M8 5h.01",
  alert: "M8 2.2l6.2 11H1.8zM8 6.4v3.2M8 11.4h.01",
  success: "M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4zM5.3 8.2l1.8 1.8 3.6-3.8",
  error: "M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4zM5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4",
  swap: "M3 5.5h9.5M10 3l2.5 2.5L10 8M13 10.5H3.5M6 8l-2.5 2.5L6 13",
  reload: "M13 4.5V7h-2.5M12.6 7A5 5 0 103.4 9.5",
  github: "M8 1.8a6.2 6.2 0 00-2 12.1c.3 0 .4-.1.4-.3v-1.1c-1.7.4-2.1-.8-2.1-.8-.3-.7-.7-.9-.7-.9-.6-.4 0-.4 0-.4.6 0 1 .6 1 .6.5.9 1.4.7 1.8.5 0-.4.2-.7.4-.8-1.4-.2-2.8-.7-2.8-3.1 0-.7.2-1.2.6-1.7 0-.1-.3-.8.1-1.6 0 0 .5-.2 1.7.6a5.9 5.9 0 013.1 0c1.2-.8 1.7-.6 1.7-.6.3.8.1 1.5.1 1.6.4.5.6 1 .6 1.7 0 2.4-1.4 2.9-2.8 3.1.2.2.4.6.4 1.1v1.7c0 .2.1.4.4.3A6.2 6.2 0 008 1.8z",
  globe: "M8 14.2A6.2 6.2 0 108 1.8a6.2 6.2 0 000 12.4zM1.8 8h12.4M8 1.8c1.6 1.7 2.4 3.8 2.4 6.2S9.6 12.5 8 14.2C6.4 12.5 5.6 10.4 5.6 8S6.4 3.5 8 1.8z",
  external: "M9.5 2.5h4v4M13.5 2.5L8 8M12 9.5v3.5H3V4h3.5",
  sliders: "M2.5 4.5h7M12.5 4.5h1M2.5 11.5h2M7.5 11.5h6M11 3v3M6 10v3",
  toTab: "M13.5 2.5L8 8M8 4v4h4M2.5 5.5v8h8",
  onTop: "M8 13.5V5.5M4.5 9L8 5.5 11.5 9M3 2.5h10",
  grip: "M6 4h.01M10 4h.01M6 8h.01M10 8h.01M6 12h.01M10 12h.01",
} as const;

export type IconName = keyof typeof PATHS;

const FILLED: ReadonlySet<IconName> = new Set<IconName>(["github"]);

interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name" | "stroke"> {
  name: IconName;
  size?: number;
  stroke?: number;
}

export function Icon({ name, size = 16, stroke = 1.5, ...rest }: IconProps) {
  const filled = FILLED.has(name);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
