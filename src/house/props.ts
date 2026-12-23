/** The things in the old house that can be carried, opened or used: how they look. What they do is in inside.ts. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, TOR, add, bake, grp, part } from '../island/kit';
import type { Fuel } from './night';
import type { PotId } from './leaks';
import { CARPET } from './plan';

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
  const b = add(RB(0.95, 0.1, 1.0, 0.045), M('#A35A44'), 0, 0.17, 0.33, g); b.castShadow = true; add(RB(0.955, 0.102, 0.13, 0.04), M('#D9B777'), 0, 0.171, -0.06, g);
  return bake(g) as THREE.Group;
}
export function fuelModel(f: Fuel): THREE.Group {
  const g = grp();
  if (f === 'grass') for (let i = 0; i < 16; i++) { const s = add(CYL(0.003, 0.005, 0.26, 4), M(i % 2 ? '#C9A95E' : '#B3914B'), Math.sin(i * 2.4) * 0.05, 0.03 + (i % 4) * 0.008, Math.cos(i * 1.7) * 0.05, g); s.rotation.set(Math.PI / 2, 0, i * 0.9); }
  else if (f === 'sticks') for (let i = 0; i < 6; i++) { const s = add(CYL(0.009, 0.012, 0.36, 6), M(i % 2 ? WOOD : DARKWOOD), (i - 2.5) * 0.035, 0.06 + (i % 2) * 0.02, 0, g); s.rotation.set(Math.PI / 2, 0, (i - 2.5) * 0.14); }
  else { const wet = f === 'wetlog', s = add(CYL(0.055, 0.062, 0.4, 10), M(wet ? '#3C332C' : '#80603F', wet ? { roughness: 0.3 } : undefined), 0, 0.11, 0, g); s.rotation.x = Math.PI / 2; for (const z of [-0.2, 0.2]) add(CYL(0.045, 0.045, 0.008, 10), M(wet ? '#7A6A56' : '#D0AE7D'), 0, 0.11, z, g).rotation.x = Math.PI / 2; }
  return bake(g) as THREE.Group;
}
export function lanternModel(): THREE.Group {
  const g = grp(); add(CYL(0.05, 0.055, 0.03, 12), M(IRON), 0, 0.015, 0, g); add(CYL(0.02, 0.05, 0.035, 12), M(IRON), 0, 0.16, 0, g); add(TOR(0.04, 0.005, 5, 14), M(IRON), 0, 0.2, 0, g);
  for (let i = 0; i < 4; i++) add(CYL(0.004, 0.004, 0.12, 4), M(IRON), Math.cos(i * 1.57) * 0.045, 0.085, Math.sin(i * 1.57) * 0.045, g);
  bake(g); const l = add(CYL(0.034, 0.034, 0.1, 10), new THREE.MeshBasicMaterial({ color: '#FFD890', toneMapped: false }), 0, 0.085, 0, g); l.name = 'flame'; return g;
}

/** The hatch in the floor: strong boards, two iron bands, a ring and a lock. */
export function hatchModel(): THREE.Group {
  const g = grp(), door = part(grp(0, -0.03, 0)); g.add(door);
  for (let i = 0; i < 5; i++) add(RB(0.2, 0.035, 1.02, 0.008), M(i % 2 ? '#8A7458' : '#937C5F'), (i - 2) * 0.206, 0, 0, door);
  for (const z of [-0.33, 0.33]) { add(RB(1.02, 0.012, 0.08, 0.004), M('#3B3A3C', { roughness: 0.5 }), 0, 0.021, z, door); for (const x of [-0.42, -0.14, 0.14, 0.42]) add(SPH(0.012, 8, 6), M('#55545A'), x, 0.027, z, door); }
  const r = add(TOR(0.07, 0.01, 7, 18), M('#6A696F', { roughness: 0.45 }), 0.3, 0.03, 0, door); r.rotation.x = Math.PI / 2;
  add(RB(0.18, 0.012, 0.21, 0.01), M('#8A7038', { roughness: 0.4, metalness: 0.4 }), 0.02, 0.022, 0, door); add(CYL(0.018, 0.018, 0.004, 12), M('#120E0A'), 0.02, 0.029, -0.02, door); add(BOX(0.014, 0.004, 0.05), M('#120E0A'), 0.02, 0.029, 0.015, door);
  bake(g); return g;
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

export type BookId = 'plants' | 'engine' | 'photos' | 'recipes';
const COVER: Record<BookId, string> = { plants: '#4F6B3E', engine: '#2F4E63', photos: '#7A3B2E', recipes: '#B78A3E' };
export function bookModel(id: BookId): THREE.Group {
  const g = grp(), big = id === 'photos' || id === 'engine', w = big ? 0.26 : 0.19, d = big ? 0.32 : 0.25, t = big ? 0.05 : 0.035;
  add(RB(w, t, d, 0.006), M(COVER[id]), 0, t / 2, 0, g); add(RB(w - 0.012, t * 0.7, d - 0.02, 0.004), M('#E9DFC6'), 0.01, t / 2, 0, g); add(RB(w * 0.5, 0.003, d * 0.22, 0.001), M('#E4CF96'), 0.01, t + 0.001, -d * 0.18, g);
  if (id === 'plants') add(RB(0.006, 0.004, d * 0.98, 0.001), M('#C4553A'), w * 0.28, t + 0.001, 0, g);
  return bake(g) as THREE.Group;
}
/** One leaf of the kitchen window: a wooden frame with four panes, hinged on its left side. */
export function windowLeaf(w: number, h: number): THREE.Group {
  const g = grp(), wood = M('#7C6248');
  for (const [x, y, a, b] of [[w / 2, 0.03, w, 0.06], [w / 2, h - 0.03, w, 0.06], [0.03, h / 2, 0.06, h], [w - 0.03, h / 2, 0.06, h], [w / 2, h / 2, 0.03, h], [w / 2, h * 0.52, w, 0.03]]) add(RB(a, b, 0.045, 0.008), wood, x, y, 0, g);
  bake(g); add(BOX(w - 0.08, h - 0.08, 0.006), new THREE.MeshStandardMaterial({ color: '#A9C6CF', transparent: true, opacity: 0.28, roughness: 0.1, depthWrite: false }), w / 2, h / 2, 0, g); return g;
}
