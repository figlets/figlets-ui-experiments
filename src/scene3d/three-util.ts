import * as THREE from "three";
import { tok, onTheme } from "../core/index";

// Materials whose colour is a theme token (floors, guide lines, glows): set now, and again when the
// theme changes. Objects (the animal, the rig's parts) keep their own colours in every theme.
type Themed = { target: { set(c: string): unknown }; token: string };
const themed = new Set<Themed>();
let watching = false;
/** Keep `color` (a THREE.Color, e.g. material.color or a uniform's value) set to a theme token. */
export function themeColor<C extends { set(c: string): unknown }>(color: C, token: string): C {
  color.set(tok(token)); themed.add({ target: color, token });
  if (!watching) { watching = true; onTheme(() => { for (const t of themed) t.target.set(tok(t.token)); }); }
  return color;
}

/** A camera-facing text label, `h` world units tall. */
export function textSprite(text: string, color = tok("stage-label"), h = 1, weight = 600) {
  const cv = document.createElement("canvas"), g = cv.getContext("2d")!, fs = 64;
  const font = `${weight} ${fs}px ${tok("font")}`;
  g.font = font;
  cv.width = Math.ceil(g.measureText(text).width) + 16; cv.height = fs + 20;
  g.font = font; g.fillStyle = color; g.textBaseline = "middle"; g.fillText(text, 8, cv.height / 2);
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.minFilter = THREE.LinearFilter;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tx, transparent: true, depthWrite: false }));
  sp.scale.set((h * cv.width) / cv.height, h, 1);
  return sp;
}

/** The floor under a rig or track: its colour follows the theme. */
export function floorMaterial() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1 });
  themeColor(m.color, "stage-floor");
  return m;
}

/** A polar grid on the floor in the theme's line colours (radius, sectors, rings). */
export function floorGrid(radius: number, sectors: number, rings: number) {
  const grid = new THREE.PolarGridHelper(radius, sectors, rings, 64);
  const m = grid.material as THREE.LineBasicMaterial;
  m.vertexColors = false; m.needsUpdate = true;
  themeColor(m.color, "stage-floor-line");
  return grid;
}
