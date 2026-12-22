// Design tokens: one table per theme, the single source of truth for every colour, font and radius
// figlets draws with. CSS reads them as variables (--fg-<name>, written to :root by installTheme(),
// which @figlets/lib1/layout calls on import); canvas code reads them with tok("<name>"). Light is the
// default; set the theme with setTheme("dark") or <html data-theme="dark">. An app can override any
// token in its own CSS (:root { --fg-accent: … }) and tok() picks that up too.

export type ThemeName = "light" | "dark";
export type Tokens = Record<string, string>;

const FONTS = {
  // one workhorse grotesque for everything (journal figures are set in a plain grotesque), a mono only for
  // times and measurements. "font-serif" is kept for 0.5 code and is the same face.
  font: 'Archivo, "Helvetica Neue", Helvetica, Arial, sans-serif',
  "font-serif": 'Archivo, "Helvetica Neue", Helvetica, Arial, sans-serif',
  "font-mono": '"JetBrains Mono", "SFMono-Regular", Menlo, Consolas, monospace',
  radius: "3px",
  "radius-sm": "3px",
};

/**
 * Light: a journal's figure plates. White panels on a stone ground, black ink, panels lettered a, b, c;
 * the one accent is a highlighter yellow (selection, the current item) over ink. Data colours are the
 * Okabe-Ito palette (distinguishable with colour-vision deficiency), which many labs already use.
 */
const LIGHT: Tokens = {
  ...FONTS,
  bg: "#ebeae6", surface: "#ffffff", sunken: "#f5f5f2", raise: "#e4e3de", overlay: "#ffffff",
  line: "rgba(17, 17, 17, 0.12)", "line-strong": "rgba(17, 17, 17, 0.3)",
  text: "#111111", dim: "#4f4f4a", faint: "#74736c", "on-accent": "#ffffff",
  accent: "#111111", "accent-soft": "rgba(242, 224, 52, 0.55)", "accent-line": "#111111", link: "#111111",
  highlight: "#f2e034",
  ok: "#00805a", err: "#c0392b", warn: "#8f6400",
  shadow: "0 10px 30px -8px rgba(17, 17, 17, 0.22), 0 1px 2px rgba(17, 17, 17, 0.08)",
  "plot-bg": "#ffffff", "plot-grid": "rgba(17, 17, 17, 0.07)", "plot-axis": "rgba(17, 17, 17, 0.5)",
  "plot-label": "#4a4a45", "plot-strong": "#111111", "plot-band": "rgba(17, 17, 17, 0.025)", "plot-mark": "#222222",
  "plot-hover": "rgba(17, 17, 17, 0.5)", "plot-select": "rgba(242, 224, 52, 0.45)", "plot-placeholder": "rgba(17, 17, 17, 0.045)",
  playhead: "#111111",
  "stage-bg": "#e3e2dd", "stage-grid": "rgba(30, 30, 28, ${a})", "stage-label": "#4a4a45",
  "stage-floor": "#d5d4ce", "stage-floor-line": "#bfbeb7", "stage-floor-line2": "#cbcac3", "stage-line": "#3a3a36", "stage-glow": "#2a2a27",
  "stage-sky": "#ffffff", "stage-ground": "#77756e",
  "data-1": "#0072b2", "data-2": "#e69f00", "data-3": "#009e73", "data-4": "#d55e00", "data-5": "#cc79a7",
  "data-6": "#56b4e9", "data-7": "#8a6a2e", "data-8": "#5a5a5a", "data-9": "#b3a100", "data-10": "#7d9a3a",
  "data-none": "#a3a29b",
  good: "#009e73", bad: "#d55e00", cue: "#111111", left: "#0072b2", right: "#e69f00",
};

/** Dark: the original figlets look, kept for screens and talks. */
const DARK: Tokens = {
  ...FONTS,
  bg: "#121211", surface: "#1a1a19", sunken: "#151514", raise: "#252523", overlay: "#1f1f1d",
  line: "rgba(240, 240, 232, 0.12)", "line-strong": "rgba(240, 240, 232, 0.28)",
  text: "#f0f0e8", dim: "#b1b0a7", faint: "#8a8981", "on-accent": "#111111",
  accent: "#f2e034", "accent-soft": "rgba(242, 224, 52, 0.22)", "accent-line": "#f2e034", link: "#f0f0e8",
  highlight: "#f2e034",
  ok: "#3fc49a", err: "#ff7b6b", warn: "#f2c94c",
  shadow: "0 12px 32px -8px rgba(0, 0, 0, 0.6)",
  "plot-bg": "#1a1a19", "plot-grid": "rgba(255, 255, 255, 0.07)", "plot-axis": "rgba(255, 255, 255, 0.45)",
  "plot-label": "#b1b0a7", "plot-strong": "#f0f0e8", "plot-band": "rgba(255, 255, 255, 0.03)", "plot-mark": "#e6e6de",
  "plot-hover": "rgba(255, 255, 255, 0.55)", "plot-select": "rgba(242, 224, 52, 0.25)", "plot-placeholder": "rgba(255, 255, 255, 0.05)",
  playhead: "#f2e034",
  "stage-bg": "#0e0e0d", "stage-grid": "rgba(240, 240, 232, ${a})", "stage-label": "#b1b0a7",
  "stage-floor": "#161615", "stage-floor-line": "#2a2a27", "stage-floor-line2": "#20201e", "stage-line": "#c9c8bf", "stage-glow": "#e6e6de",
  "stage-sky": "#e8e8e0", "stage-ground": "#1a1a18",
  "data-1": "#3a9ad9", "data-2": "#f0a92a", "data-3": "#2bb88d", "data-4": "#ef7a2a", "data-5": "#e09ac0",
  "data-6": "#7cc6f0", "data-7": "#c79a52", "data-8": "#9a9a9a", "data-9": "#e0cf3c", "data-10": "#a6c25e",
  "data-none": "#8a8981",
  good: "#2bb88d", bad: "#ef7a2a", cue: "#f0f0e8", left: "#3a9ad9", right: "#f0a92a",
};

export const THEMES: Record<ThemeName, Tokens> = { light: LIGHT, dark: DARK };

const hasDom = typeof document !== "undefined";
const KEY = "figlets-theme";
const listeners = new Set<(t: ThemeName) => void>();
let cache = new Map<string, string>();
let current: ThemeName = "light";

/** the theme in use */
export function getTheme(): ThemeName {
  if (!hasDom) return current;
  const t = document.documentElement.dataset.theme;
  return t === "dark" ? "dark" : "light";
}

/** switch theme (remembered in this browser unless `persist` is false) */
export function setTheme(t: ThemeName, persist = true) {
  current = t;
  if (hasDom) {
    document.documentElement.dataset.theme = t;
    if (persist) try { localStorage.setItem(KEY, t); } catch { /* storage unavailable */ }
  }
  cache = new Map();
  for (const f of [...listeners]) f(t);
}

/** called on every theme change */
export function onTheme(f: (t: ThemeName) => void) { listeners.add(f); return () => { listeners.delete(f); }; }

/**
 * A token's value: the CSS variable --fg-<name> as the page resolves it (so app overrides count),
 * else the table's. Cached until the theme changes, so it's cheap to call every frame.
 */
export function tok(name: string): string {
  let v = cache.get(name);
  if (v !== undefined) return v;
  if (hasDom) v = getComputedStyle(document.documentElement).getPropertyValue(`--fg-${name}`).trim();
  if (!v) v = THEMES[getTheme()][name] ?? "";
  cache.set(name, v);
  return v;
}

/** a canvas font from the tokens, e.g. tokFont(11) or tokFont(10, 500, "font-mono") */
export const tokFont = (px: number, weight = 400, family: "font" | "font-mono" | "font-serif" = "font") => `${weight} ${px}px ${tok(family)}`;

/** a token's colour at an opacity (hex or rgb[a] tokens), e.g. tokA("accent", 0.2) */
export function tokA(name: string, alpha: number) { return withAlpha(tok(name), alpha); }

/** the 3D stage's grid colour at an opacity (its token has an ${a} slot) */
export const stageGrid = (a: number) => tok("stage-grid").replace("${a}", String(a));

export function withAlpha(c: string, alpha: number): string {
  const m = c.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (m) {
    const h = m[1].length === 3 ? m[1].split("").map((x) => x + x).join("") : m[1];
    const n = parseInt(h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
  }
  const r = c.match(/^rgba?\(([^)]+)\)$/);
  if (r) { const p = r[1].split(",").map((s) => s.trim()); return `rgba(${p[0]},${p[1]},${p[2]},${alpha})`; }
  return c;
}

/** CSS for both themes, plus the names figlets used before 0.5 (kept as aliases). */
export function themeCss(): string {
  const vars = (t: Tokens) => Object.entries(t).filter(([k]) => k !== "stage-grid").map(([k, v]) => `--fg-${k}:${v};`).join("");
  const aliases = "--fg-panel:var(--fg-surface);--fg-panel-solid:var(--fg-surface);--fg-focus:var(--fg-accent);" +
    "--bg:var(--fg-bg);--panel:var(--fg-surface);--line:var(--fg-line);--text:var(--fg-text);--dim:var(--fg-dim);--accent:var(--fg-accent);";
  return `:root{${vars(LIGHT)}${aliases}color-scheme:light;}:root[data-theme="dark"]{${vars(DARK)}color-scheme:dark;}`;
}

let installed = false;
/** write the tokens into the page (once) and apply the saved theme; @figlets/lib1/layout calls this */
export function installTheme() {
  if (!hasDom || installed) return;
  installed = true;
  const el = document.createElement("style");
  el.dataset.figlets = "theme";
  el.textContent = themeCss();
  document.head.prepend(el);   // first, so app CSS overrides it
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch { /* none */ }
  const t = document.documentElement.dataset.theme ?? saved;
  setTheme(t === "dark" ? "dark" : "light", false);
  // someone else setting data-theme directly still flips the caches
  new MutationObserver(() => { if (getTheme() !== current) setTheme(getTheme(), false); })
    .observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
}
