// The few icons figlets draws, as SVG in one stroke weight (1.5 on a 16 grid, round joins), coloured
// by currentColor. `ICON_SVG` has the same as strings for DOM built without React (tips, settings).
import type { CSSProperties } from "react";

const P: Record<string, string> = {
  settings: "M6.7 2h2.6l.4 1.7 1.2.6 1.5-.9 1.8 1.8-.9 1.5.6 1.2 1.7.4v2.6l-1.7.4-.6 1.2.9 1.5-1.8 1.8-1.5-.9-1.2.6-.4 1.7H6.7l-.4-1.7-1.2-.6-1.5.9-1.8-1.8.9-1.5-.6-1.2L.4 9.3V6.7l1.7-.4.6-1.2-.9-1.5 1.8-1.8 1.5.9 1.2-.6Z M8 5.6a2.4 2.4 0 1 0 0 4.8 2.4 2.4 0 0 0 0-4.8Z",
  info: "M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13Z M8 7.2v4 M8 4.8v.1",
  close: "M3.5 3.5l9 9 M12.5 3.5l-9 9",
  play: "M5 3.2v9.6L12.6 8Z",
  pause: "M5 3.5v9 M11 3.5v9",
  prev: "M10 3.5L5.5 8l4.5 4.5",
  next: "M6 3.5L10.5 8 6 12.5",
  down: "M3.5 6l4.5 4.5L12.5 6",
  sound: "M2.5 6h2.5l3.5-3v10l-3.5-3H2.5Z M11 5.5a3.5 3.5 0 0 1 0 5 M12.8 3.6a6 6 0 0 1 0 8.8",
  mute: "M2.5 6h2.5l3.5-3v10l-3.5-3H2.5Z M11 6l3.5 4 M14.5 6L11 10",
  out: "M6 3.5h6.5V10 M12.5 3.5l-8 8",
  theme: "M8 1.5a6.5 6.5 0 1 0 0 13Z M8 1.5a6.5 6.5 0 0 1 0 13",
};
const FILLED = new Set(["play"]);
export type IconName = keyof typeof P;

/** an icon at `size` px (default 14), aria-hidden: label the button, not the icon */
export function Icon({ name, size = 14, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  const fill = FILLED.has(name);
  return (
    <svg className="fg-icon" width={size} height={size} viewBox="0 0 16 16" aria-hidden="true" style={style}
      fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth={fill ? 0 : 1.5} strokeLinecap="round" strokeLinejoin="round">
      <path d={P[name]} />
    </svg>
  );
}

/** the same icons as SVG strings */
export const ICON_SVG = (name: IconName, size = 14) => {
  const fill = FILLED.has(name);
  return `<svg class="fg-icon" width="${size}" height="${size}" viewBox="0 0 16 16" aria-hidden="true" fill="${fill ? "currentColor" : "none"}" stroke="currentColor" stroke-width="${fill ? 0 : 1.5}" stroke-linecap="round" stroke-linejoin="round"><path d="${P[name]}"/></svg>`;
};

/** the settings gear as a Path2D on the 16 grid, for canvases */
export const gearPath = () => new Path2D(P.settings);
