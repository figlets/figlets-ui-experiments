// Colours for data: categories (regions, units, conditions) and scales, for the theme in use.
// UI colours are tokens (theme.ts); these are the data-1 … data-10 tokens and ramps that read on
// the theme's background.
import { tok, getTheme } from "./theme";

const N = 10;
/** the categorical palette of the theme in use */
export const palette = () => Array.from({ length: N }, (_, i) => tok(`data-${i + 1}`));
/** the categorical palette (live: indexes read the theme in use) */
export const PALETTE: readonly string[] = new Proxy([] as string[], {
  get(_, k) {
    if (k === "length") return N;
    if (typeof k === "string" && /^\d+$/.test(k)) return tok(`data-${(Number(k) % N) + 1}`);
    const p = palette() as any; const v = p[k]; return typeof v === "function" ? v.bind(p) : v;
  },
});

const assigned = new Map<string, number>();
/** a distinct colour per name, in order of first use ("" → neutral); stable for the page's lifetime */
export function categoricalColor(name: string) {
  if (!name) return tok("data-none");
  let i = assigned.get(name);
  if (i === undefined) { i = assigned.size % N; assigned.set(name, i); }
  return tok(`data-${i + 1}`);
}

type RGB = [number, number, number];
const mix = (a: RGB, b: RGB, f: number): RGB => [0, 1, 2].map((k) => Math.round(a[k] + (b[k] - a[k]) * f)) as RGB;
const ramp = (stops: RGB[], x: number): RGB => {
  const t = Math.max(0, Math.min(1, x)) * (stops.length - 1), i = Math.min(stops.length - 2, Math.floor(t));
  return mix(stops[i], stops[i + 1], t - i);
};
// light theme: blue ← paper → red (diverging, neutral = the page), paper → ink-brown (sequential)
const DIV_L: RGB[] = [[38, 96, 156], [122, 167, 204], [244, 241, 234], [226, 150, 112], [170, 46, 38]];
const SEQ_L: RGB[] = [[247, 244, 237], [236, 210, 160], [222, 148, 84], [170, 76, 40], [74, 30, 22]];
// dark theme: blue ← dark grey → orange, dark blue → yellow
const DIV_D: RGB[] = [[64, 140, 255], [120, 170, 235], [70, 76, 88], [240, 160, 90], [255, 110, 60]];
const SEQ_D: RGB[] = [[30, 40, 80], [50, 110, 170], [70, 180, 170], [190, 220, 100], [255, 230, 110]];
// marks that must stay visible at 0 (points in a 3D scene, dots on a plot): a mid neutral
const DIV_MARK: RGB[] = [[50, 120, 210], [120, 160, 215], [160, 158, 150], [235, 150, 95], [215, 80, 40]];

/**
 * Diverging colour for x in [−1, 1] (0 = neutral), as [r, g, b] 0–255. The default neutral is the
 * background's (for heatmaps); pass `light` (= "mark") for marks that must stay visible at 0.
 */
export const divergingRgb = (x: number, light = false): RGB => ramp(light ? DIV_MARK : getTheme() === "dark" ? DIV_D : DIV_L, (x + 1) / 2);
/** Sequential colour for x in [0, 1] (0 = background-like), as [r, g, b] 0–255. */
export const sequentialRgb = (x: number): RGB => ramp(getTheme() === "dark" ? SEQ_D : SEQ_L, x);
export const rgbCss = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;

/** a CSS colour (hex or rgb[a]) as [r, g, b] */
export function parseRgb(c: string): RGB {
  const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) { const h = m[1].length === 3 ? m[1].split("").map((x) => x + x).join("") : m[1]; const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  const r = c.match(/rgba?\(([^)]+)\)/); if (r) { const p = r[1].split(",").map((s) => parseFloat(s)); return [p[0], p[1], p[2]]; }
  return [128, 128, 128];
}
/** from the plot background (f = 0) to `color` (f = 1): a one-colour scale that reads on either theme */
export const toward = (color: RGB, f: number): RGB => mix(parseRgb(tok("plot-bg")), color, Math.max(0, Math.min(1, f)));
