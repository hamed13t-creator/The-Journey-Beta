/** The things in the old house that can be carried, opened or used: how they look. What they do is in inside.ts. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, TOR, add, bake, grp, part } from '../island/kit';
import type { Fuel } from './night';
import type { Light } from './gale';
import type { PotId } from './leaks';
import { CARPET, SEEN } from './plan';

const IRON = '#4B4C50', TIN = '#8E9396', COPPER = '#9A6242', WOOD = '#8A6A48', DARKWOOD = '#5E4530';
const WATER = new THREE.MeshStandardMaterial({ color: '#7FA6B5', roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.85 });

export interface PotModel { obj: THREE.Group; /** The surface of the water, and how high it can rise. */ water: THREE.Mesh; bottom: number; top: number }
const POT: Record<PotId, { r0: number; r1: number; h: number; c: string }> = { saucepan: { r0: 0.115, r1: 0.12, h: 0.1, c: COPPER }, stewpot: { r0: 0.15, r1: 0.16, h: 0.17, c: IRON }, bucket: { r0: 0.13, r1: 0.18, h: 0.31, c: TIN } };
export function potModel(id: PotId): PotModel {
  const p = POT[id], g = grp(), mat = M(p.c, { roughness: 0.45, metalness: 0.35 });
  const wall = add(CYL(p.r1, p.r0, p.h, 20, true), M(p.c, { roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide }), 0, p.h / 2, 0, g); wall.castShadow = true;
  add(CYL(p.r0, p.r0, 0.01, 20), mat, 0, 0.006, 0, g); add(TOR(p.r1, 0.008, 6, 22), mat, 0, p.h, 0, g).rotation.x = Math.PI / 2;
  if (id === 'saucepan') { const s = add(RB(0.26, 0.022, 0.03, 0.01), M(DARKWOOD), 0.25, p.h - 0.02, 0, g); s.rotation.z = 0.12; }
  else if (id === 'stewpot') for (const s of [-1, 1]) add(TOR(0.04, 0.009, 6, 12), mat, s * (p.r1 + 0.02), p.h - 0.03, 0, g).rotation.x = Math.PI / 2;
  else { const b = add(TOR(0.185, 0.007, 5, 22), mat, 0, p.h, 0, g); b.scale.y = 0.95; for (const y of [0.09, 0.22]) add(TOR(p.r0 + (p.r1 - p.r0) * (y / p.h) + 0.003, 0.006, 5, 22), mat, 0, y, 0, g).rotation.x = Math.PI / 2; }
  bake(g);
  const water = new THREE.Mesh(CYL(1, 1, 0.002, 20), WATER); water.scale.set(p.r0 * 0.95, 1, p.r0 * 0.95); water.visible = false; g.add(water);
  return { obj: g, water, bottom: 0.015, top: p.h - 0.02 };
}
export function fillPot(p: PotModel, id: PotId, k: number) { const c = POT[id], y = p.bottom + (p.top - p.bottom) * k, r = (c.r0 + (c.r1 - c.r0) * (y / c.h)) * 0.97; p.water.visible = k > 0.01; p.water.position.y = y; p.water.scale.set(r, 1, r); }

export function kettleModel(): THREE.Group {
  const g = grp(), m = M('#3F6F78', { roughness: 0.35, metalness: 0.2 }), b = add(SPH(0.15, 18, 12), m, 0, 0.12, 0, g); b.scale.y = 0.82;
  add(CYL(0.075, 0.085, 0.03, 16), m, 0, 0.235, 0, g); add(SPH(0.02), M(DARKWOOD), 0, 0.265, 0, g); add(CYL(0.12, 0.13, 0.03, 18), M(IRON), 0, 0.012, 0, g);
  const s = add(CYL(0.018, 0.034, 0.17, 10), m, 0.165, 0.165, 0, g); s.rotation.z = -0.85;
  const t = add(TOR(0.115, 0.011, 6, 18), M(IRON), 0, 0.24, 0, g); t.scale.y = 1.1;
  return bake(g) as THREE.Group;
}
export function mattressModel(): THREE.Group {
  const g = grp(), base = add(RB(0.9, 0.17, 1.72, 0.07), M('#D8CCB2'), 0, 0.085, 0, g); base.castShadow = true;
  for (let i = -3; i <= 3; i++) add(RB(0.035, 0.172, 1.6, 0.017), M('#8FA5A6'), i * 0.125, 0.085, 0, g);
  add(RB(0.56, 0.13, 0.32, 0.06), M('#EDE4D0'), 0, 0.22, -0.63, g);
  return bake(g) as THREE.Group;
}
/** A blanket on the mattress (`over` = somebody lies under it), with a turned edge at the top. */
export function blanketModel(colour: string, edge: string, over: boolean): THREE.Mesh {
  const nx = 28, nz = 34, w = 1.04, z0 = over ? -0.4 : -0.16, z1 = over ? 0.98 : 0.88, g = new THREE.PlaneGeometry(1, 1, nx, nz); g.rotateX(-Math.PI / 2); g.userData.own = true; const p = g.attributes.position, c: number[] = [], main = new THREE.Color(colour), rim = new THREE.Color(edge), soft = (a: number, b: number, v: number) => { const k = Math.min(1, Math.max(0, (v - a) / (b - a))); return k * k * (3 - 2 * k); };
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i) * w, k = p.getZ(i) + 0.5, z = z0 + (z1 - z0) * k, side = Math.abs(x), fold = 0.008 * Math.sin(x * 21 + z * 9) + 0.009 * Math.sin(z * 17 - x * 6) + 0.006 * Math.sin((x + z) * 31);
    const body = over ? (0.27 - 0.07 * soft(0, 0.45, k) + 0.2 * soft(0.66, 0.84, k) - 0.36 * soft(0.95, 1, k)) * (1 - soft(0.2, 0.44, side)) : 0; p.setXYZ(i, x * (1 - 0.02 * Math.sin(z * 13)), 0.19 + body + fold - 0.13 * soft(0.44, 0.52, side), z); (k < 0.13 ? rim : main).toArray(c, c.length);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.castShadow = m.receiveShadow = true; return m;
}
/** The enamel jug for the water that has to get cold. */
export function jugModel(): THREE.Group {
  const g = grp(), m = M('#D9DDD2', { roughness: 0.4 }), blue = M('#3F6F78', { roughness: 0.4 }); add(CYL(0.075, 0.095, 0.2, 18, true), M('#D9DDD2', { roughness: 0.4, side: THREE.DoubleSide }), 0, 0.1, 0, g); add(CYL(0.095, 0.095, 0.01, 18), m, 0, 0.006, 0, g); add(TOR(0.075, 0.006, 6, 20), blue, 0, 0.2, 0, g).rotation.x = Math.PI / 2;
  const t = add(TOR(0.055, 0.009, 6, 14), blue, -0.105, 0.115, 0, g); t.scale.y = 1.25; add(CYL(0.075, 0.075, 0.004, 18), M('#7FA6B5', { roughness: 0.12 }), 0, 0.165, 0, g); return bake(g) as THREE.Group;
}
/** The same mattress, rolled up around its blanket: so one person can carry it. */
export function rollModel(): THREE.Group {
  const g = grp(), R = 0.2, c = add(CYL(R, R, 0.9, 26), M('#D8CCB2'), 0, 0, 0, g); c.rotation.z = Math.PI / 2; c.castShadow = true;
  for (let i = -3; i <= 3; i++) add(CYL(R + 0.003, R + 0.003, 0.035, 26), M('#8FA5A6'), i * 0.125, 0, 0, g).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { for (const [r, col] of [[0.155, '#A35A44'], [0.115, '#D8CCB2'], [0.07, '#A35A44']] as const) add(CYL(r, r, 0.006 + (0.155 - r) * 0.06, 22), M(col), s * 0.452, 0, 0, g).rotation.z = Math.PI / 2; add(TOR(R + 0.006, 0.012, 6, 26), M('#C9B283'), s * 0.25, 0, 0, g).rotation.y = Math.PI / 2; }
  return bake(g) as THREE.Group;
}
export function fuelModel(f: Fuel): THREE.Group {
  const g = grp();
  if (f === 'grass') for (let i = 0; i < 16; i++) { const s = add(CYL(0.003, 0.005, 0.26, 4), M(i % 2 ? '#C9A95E' : '#B3914B'), Math.sin(i * 2.4) * 0.05, 0.03 + (i % 4) * 0.008, Math.cos(i * 1.7) * 0.05, g); s.rotation.set(Math.PI / 2, 0, i * 0.9); }
  else if (f === 'sticks') for (let i = 0; i < 6; i++) { const s = add(CYL(0.009, 0.012, 0.36, 6), M(i % 2 ? WOOD : DARKWOOD), (i - 2.5) * 0.035, 0.06 + (i % 2) * 0.02, 0, g); s.rotation.set(Math.PI / 2, 0, (i - 2.5) * 0.14); }
  else if (f === 'shavings') for (let i = 0; i < 12; i++) { const s = add(TOR(0.022 + (i % 3) * 0.008, 0.0045, 4, 10), M(i % 2 ? '#E2C48F' : '#CFA96C'), Math.sin(i * 2.4) * 0.06, 0.04 + (i % 4) * 0.018, Math.cos(i * 1.7) * 0.08, g); s.rotation.set(i * 1.3, i * 0.8, 0); }
  else { const wet = f === 'wetlog', s = add(CYL(0.055, 0.062, 0.4, 10), M(wet ? '#3C332C' : '#80603F', wet ? { roughness: 0.3 } : undefined), 0, 0.11, 0, g); s.rotation.x = Math.PI / 2; for (const z of [-0.2, 0.2]) add(CYL(0.045, 0.045, 0.008, 10), M(wet ? '#7A6A56' : '#D0AE7D'), 0, 0.11, z, g).rotation.x = Math.PI / 2; }
  return bake(g) as THREE.Group;
}
/** What may hold the door or the window: a little stool, the broom, a coil of rope, a split log. */
export function holdModel(id: Light): THREE.Group {
  const g = grp();
  if (id === 'stool') { add(CYL(0.17, 0.165, 0.035, 18), M(WOOD), 0, 0.42, 0, g); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, l = add(CYL(0.016, 0.021, 0.43, 8), M(DARKWOOD), Math.sin(a) * 0.125, 0.21, Math.cos(a) * 0.125, g); l.rotation.set(-Math.cos(a) * 0.16, 0, Math.sin(a) * 0.16); } }
  else if (id === 'broom') { add(CYL(0.012, 0.014, 1.3, 8), M(WOOD), 0, 0.72, 0, g); for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 0.015 + (i % 4) * 0.014, s = add(CYL(0.005, 0.009, 0.3, 4), M(i % 2 ? '#C2A05C' : '#A98645'), Math.sin(a) * r, 0.14, Math.cos(a) * r, g); s.rotation.set(-Math.cos(a) * r * 3, 0, Math.sin(a) * r * 3); } add(TOR(0.03, 0.008, 6, 14), M('#7A3A2C'), 0, 0.27, 0, g).rotation.x = Math.PI / 2; }
  else if (id === 'wood') { const l = add(CYL(0.075, 0.075, 0.5, 5), M('#80603F'), 0, 0.06, 0, g); l.rotation.set(0, 0, Math.PI / 2); l.scale.set(1, 1, 0.8); for (const s of [-1, 1]) add(CYL(0.068, 0.068, 0.006, 5), M('#D0AE7D'), s * 0.251, 0.06, 0, g).rotation.z = Math.PI / 2; }
  else for (let i = 0; i < 4; i++) add(TOR(0.105 + (i % 2) * 0.012, 0.011, 6, 22), M('#C9B283'), 0, 0, (i - 1.5) * 0.018, g);
  return bake(g) as THREE.Group;
}
/** Boards nailed over the window (their middle at the foot of the window). */
export function planksModel(): THREE.Group {
  const g = grp(); for (let i = 0; i < 4; i++) { const b = add(RB(1.7, 0.2, 0.025, 0.006), M(i % 2 ? WOOD : '#9A7A54'), 0, 0.2 + i * 0.32, 0, g); b.rotation.z = (i % 2 ? 1 : -1) * 0.03; for (const x of [-0.79, 0.79]) add(SPH(0.012, 8, 6), M(IRON), x, 0.2 + i * 0.32, 0.016, g); }
  return bake(g) as THREE.Group;
}
/** The family on the kitchen wall, in its frame: five of them, if the dog counts. */
export function pictureModel(): THREE.Group {
  const g = grp(SEEN.picture.x, SEEN.picture.y, SEEN.picture.z + 0.02), w = 0.5, h = 0.36; add(BOX(w, h, 0.01), M('#D9C49A'), 0, 0, 0, g); add(BOX(w, h * 0.4, 0.012), M('#A58F62'), 0, -h * 0.3, 0, g);
  for (const [x, y, k, c] of [[-0.14, 0, 1, '#4A5A66'], [-0.04, 0, 0.95, '#8A5A4A'], [0.05, -0.05, 0.65, '#7A6A3A'], [0.12, -0.05, 0.62, '#4E6A52']] as const) { add(BOX(0.06 * k, 0.12 * k, 0.014), M(c), x, y - 0.05, 0, g); add(CYL(0.026 * k, 0.026 * k, 0.014, 12), M('#C79A72'), x, y + 0.04 * k, 0, g).rotation.x = Math.PI / 2; }
  add(BOX(0.07, 0.04, 0.014), M('#6B4A30'), 0.18, -0.11, 0, g);
  for (const s of [-1, 1]) { add(BOX(w + 0.06, 0.035, 0.03), M(DARKWOOD), 0, s * h / 2, 0, g); add(BOX(0.035, h, 0.03), M(DARKWOOD), s * w / 2, 0, 0, g); }
  return bake(g) as THREE.Group;
}
/** The rope from one knob of the window to the other, with a knot in the middle (0.2 metres wide, looking to +z). */
export function tieModel(): THREE.Group {
  const g = grp(), m = M('#D6BF8E'); for (const y of [-0.012, 0.012]) add(CYL(0.0075, 0.0075, 0.2, 8), m, 0, y, 0, g).rotation.z = Math.PI / 2;
  for (const x of [-0.1, 0.1]) add(TOR(0.024, 0.008, 6, 14), m, x, 0, 0, g); add(SPH(0.026, 10, 8), m, 0, 0, 0.004, g); for (const s of [-1, 1]) add(CYL(0.006, 0.007, 0.13, 6), m, s * 0.025, -0.07, 0.01, g).rotation.z = s * 0.35;
  return bake(g) as THREE.Group;
}
/** A bowl of hot lentils. */
export function bowlModel(): THREE.Group { const g = grp(); add(CYL(0.1, 0.055, 0.06, 18), M('#B9CBC4', { roughness: 0.4 }), 0, 0.03, 0, g); add(CYL(0.088, 0.088, 0.006, 18), M('#8A5630', { roughness: 0.5 }), 0, 0.058, 0, g); return bake(g) as THREE.Group; }

export function lanternModel(): THREE.Group {
  const g = grp(); add(CYL(0.05, 0.055, 0.03, 12), M(IRON), 0, 0.015, 0, g); add(CYL(0.02, 0.05, 0.035, 12), M(IRON), 0, 0.16, 0, g); add(TOR(0.04, 0.005, 5, 14), M(IRON), 0, 0.2, 0, g);
  for (let i = 0; i < 4; i++) add(CYL(0.004, 0.004, 0.12, 4), M(IRON), Math.cos(i * 1.57) * 0.045, 0.085, Math.sin(i * 1.57) * 0.045, g);
  bake(g); const l = add(CYL(0.034, 0.034, 0.1, 10), new THREE.MeshBasicMaterial({ color: '#FFD890', toneMapped: false }), 0, 0.085, 0, g); l.name = 'flame'; return g;
}

/** The hatch in the floor: strong boards, two iron bands and a ring. It turns on its west side; under it steps go down into the dark. */
export function hatchModel(): { obj: THREE.Group; lid: THREE.Group } {
  const g = grp(), lid = part(grp(-0.52, 0, 0)), door = grp(0.52, -0.03, 0); lid.add(door); g.add(lid);
  for (let i = 0; i < 5; i++) add(RB(0.2, 0.035, 1.02, 0.008), M(i % 2 ? '#8A7458' : '#937C5F'), (i - 2) * 0.206, 0, 0, door);
  for (const z of [-0.33, 0.33]) { add(RB(1.02, 0.012, 0.08, 0.004), M('#3B3A3C', { roughness: 0.5 }), 0, 0.021, z, door); for (const x of [-0.42, -0.14, 0.14, 0.42]) add(SPH(0.012, 8, 6), M('#55545A'), x, 0.027, z, door); }
  const r = add(TOR(0.07, 0.01, 7, 18), M('#6A696F', { roughness: 0.45 }), 0.3, 0.03, 0, door); r.rotation.x = Math.PI / 2;
  const hole = new THREE.Mesh(new THREE.PlaneGeometry(1.02, 1.02), new THREE.MeshBasicMaterial({ map: depth(), toneMapped: false })); hole.geometry.userData.own = true; hole.rotation.x = -Math.PI / 2; hole.position.y = -0.052; g.add(hole);
  bake(g); return { obj: g, lid };
}
let DEPTH: THREE.Texture | null = null;
/** Steps that get darker the deeper they are, seen from above. */
function depth(): THREE.Texture {
  if (DEPTH) return DEPTH; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!; g.fillStyle = '#060403'; g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 5; i++) { const k = 1 - i / 5, x = 112 - i * 19, w = 15 - i * 1.6, s = 8 + i * 5; g.fillStyle = `rgb(${Math.round(92 * k)},${Math.round(68 * k)},${Math.round(44 * k)})`; g.fillRect(x - w / 2, s, w, 128 - 2 * s); g.fillStyle = `rgba(0,0,0,.45)`; g.fillRect(x - w / 2, s, 3, 128 - 2 * s); }
  return (DEPTH = new THREE.CanvasTexture(c)); 
}

let CHALKED: THREE.Texture | null = null;
/** Two quick strokes of chalk on old wood. */
export function chalkCross(): THREE.Texture {
  if (CHALKED) return CHALKED; const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d')!, r = (n: number) => { const s = Math.sin(n * 91.7) * 43758.5; return s - Math.floor(s); };
  for (const [x0, y0, x1, y1, k] of [[26, 30, 104, 100, 1], [100, 24, 30, 106, 2]] as const) for (let i = 0; i < 900; i++) { const t = r(i * k), w = (r(i + k * 40) - 0.5) * 11 * (0.6 + 0.4 * Math.sin(t * 3.1)); if (r(i * 3 + k) > 0.45 + 0.4 * Math.abs(w) / 6) continue; g.fillStyle = `rgba(236,232,220,${0.35 + r(i * 5) * 0.5})`; g.fillRect(x0 + (x1 - x0) * t + w * 0.7 + Math.sin(t * 5) * 2, y0 + (y1 - y0) * t - w * 0.7, 2.2, 2.2); }
  CHALKED = new THREE.CanvasTexture(c); CHALKED.colorSpace = THREE.SRGBColorSpace; return CHALKED;
}
/** A woven carpet that can be rolled away from the east to the west (k = 0 flat, 1 rolled). */
export class Carpet {
  readonly mesh: THREE.Mesh; private flat: Float32Array; private done = -1;
  constructor() {
    const g = new THREE.PlaneGeometry(CARPET.w, CARPET.d, 46, 8); g.rotateX(-Math.PI / 2); g.userData.own = true;
    this.flat = (g.attributes.position.array as Float32Array).slice();
    this.mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: weave(), roughness: 1, side: THREE.DoubleSide })); this.mesh.receiveShadow = true; this.mesh.position.set(CARPET.x, 0.026, CARPET.z); this.roll(0);
  }
  roll(k: number) {
    if (Math.abs(k - this.done) < 1e-4) return; this.done = k;
    const p = this.mesh.geometry.attributes.position, f = CARPET.w / 2 - k * (CARPET.w - 0.05);
    for (let i = 0; i < p.count; i++) {
      const x = this.flat[i * 3], z = this.flat[i * 3 + 2]; let X = x, Y = Math.sin(x * 5 + z * 3) * 0.004;
      if (x > f) { const d = x - f, r = 0.045 + (0.018 * d) / (2 * Math.PI) + 0.03 * k, a = d / r; X = f + Math.sin(a) * r * 0.98; Y = r * 1.05 - Math.cos(a) * r; }
      p.setXYZ(i, X, Y, z);
    }
    p.needsUpdate = true; this.mesh.geometry.computeVertexNormals();
  }
}
let WEAVE: THREE.Texture | null = null;
function weave(): THREE.Texture {
  if (WEAVE) return WEAVE;
  const c = document.createElement('canvas'); c.width = 512; c.height = 344; const g = c.getContext('2d')!;
  g.fillStyle = '#7E3B2F'; g.fillRect(0, 0, 512, 344);
  const band = (i: number, w: number, col: string) => { g.strokeStyle = col; g.lineWidth = w; g.strokeRect(i, i, 512 - 2 * i, 344 - 2 * i); };
  band(14, 12, '#D7B276'); band(30, 8, '#2F5A60'); band(44, 5, '#D7B276');
  const diamond = (x: number, y: number, r: number, col: string) => { g.fillStyle = col; g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.fill(); };
  for (const [x, y, r] of [[256, 172, 92], [120, 172, 58], [392, 172, 58]]) { diamond(x, y, r, '#D7B276'); diamond(x, y, r * 0.8, '#2F5A60'); diamond(x, y, r * 0.5, '#C98A4E'); diamond(x, y, r * 0.25, '#7E3B2F'); }
  for (let i = 0; i < 8; i++) for (const y of [74, 270]) diamond(74 + i * 52, y, 14, i % 2 ? '#C98A4E' : '#2F5A60');
  for (let y = 0; y < 344; y += 4) { g.fillStyle = `rgba(20,12,8,${y % 8 ? 0.16 : 0.06})`; g.fillRect(0, y, 512, 2); }
  for (let i = 0; i < 600; i++) { g.fillStyle = `rgba(${i % 2 ? '235,215,180' : '30,20,14'},.08)`; g.fillRect((i * 97) % 512, (i * 57) % 344, 9, 5); }
  WEAVE = new THREE.CanvasTexture(c); WEAVE.colorSpace = THREE.SRGBColorSpace; WEAVE.anisotropy = 4; return WEAVE;
}

/** How high the knob of a window leaf is (a part of its height). */
export const GRIP = 0.46;
/** One leaf of the kitchen window: a wooden frame with four panes, hinged on its left side. */
export function windowLeaf(w: number, h: number): THREE.Group {
  const g = grp(), wood = M('#7C6248');
  for (const [x, y, a, b] of [[w / 2, 0.03, w, 0.06], [w / 2, h - 0.03, w, 0.06], [0.03, h / 2, 0.06, h], [w - 0.03, h / 2, 0.06, h], [w / 2, h / 2, 0.03, h], [w / 2, h * 0.52, w, 0.03]]) add(RB(a, b, 0.045, 0.008), wood, x, y, 0, g);
  add(CYL(0.012, 0.016, 0.05, 8), M(IRON), w - 0.035, h * GRIP, 0.04, g).rotation.x = Math.PI / 2; add(SPH(0.021, 10, 8), M(IRON), w - 0.035, h * GRIP, 0.07, g);
  bake(g); add(BOX(w - 0.08, h - 0.08, 0.006), new THREE.MeshStandardMaterial({ color: '#A9C6CF', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }), w / 2, h / 2, 0, g); return g;
}
