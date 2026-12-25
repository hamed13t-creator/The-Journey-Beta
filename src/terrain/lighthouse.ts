/**
 * The lighthouse of our island: a long low house on a terrace, the square tower in its middle, corners of brick,
 * balustrades and a green lantern. Built around zero, with the front to the south; the island turns it to the bay.
 */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import type { Deck, Wall } from './ground';

const BRICK = '#DDA384', WALL = '#EFE4CC', TRIM = '#F4ECDA', OLD = '#D9CBAE';
export const HOUSE = { w: 21, d: 7, h: 4.3, base: 1.1 }, TOWER = { w: 5, top: 14.2, gallery: 7.9 };
/** The glass room on top: big enough to stand in, with a door (half as wide as `gap`, in radians) to the south. */
export const ROOM = { r: 1.85, gap: 0.37, high: 2.45 };
type Flat = Omit<Deck, 'turn'>; type Solid = Omit<Wall, 'turn'> & { turn?: number };
export interface Lighthouse { group: THREE.Group; lamp: THREE.Group; /** The lamp burns, or it has been dark for years. */ shine(on: boolean): void; /** Somebody has screwed a new, clear bulb in. */ renew(): void; /** Its door, hung on the left side (0 = shut; it opens outwards). */ leaf: THREE.Group; decks: Flat[]; walls: Solid[]; /** In front of its door, and the middle of the gallery. */ door: [number, number]; up: [number, number, number] }

/** Sun-bleached: the painted pictures of the kit are darker and warmer than walls by the sea. */
function lighten(g: THREE.Group) { const K: Record<string, [number, number, number]> = { plaster: [1.32, 1.3, 1.36], stone: [1.36, 1.24, 1.12] }; for (const o of g.children) { const k = K[o.name]; if (!k) continue; const c = (o as THREE.Mesh).geometry.attributes.color; for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * k[0], c.getY(i) * k[1], c.getZ(i) * k[2]); } }
/** A row of little posts with a rail on top, from a to b (along x or z). */
function rail(m: Mason, ax: number, az: number, bx: number, bz: number, y: number, h = 0.85, every = 0.34) {
  const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / every)), al = Math.abs(bx - ax) > Math.abs(bz - az);
  for (let i = 0; i <= n; i++) { const x = ax + ((bx - ax) * i) / n, z = az + ((bz - az) * i) / n, big = i % 8 === 0; m.block('plaster', x, y, z, big ? 0.26 : 0.11, big ? h + 0.05 : h - 0.1, big ? 0.26 : 0.11, { tint: big ? TRIM : OLD }); }
  m.box('plaster', Math.min(ax, bx) - (al ? 0 : 0.11), y + h - 0.12, Math.min(az, bz) - (al ? 0.11 : 0), Math.max(ax, bx) + (al ? 0 : 0.11), y + h, Math.max(az, bz) + (al ? 0.11 : 0), { tint: TRIM });
}
/** A window with a frame of brick and green shutters, on a wall that looks to `side` (1 = south, -1 = north). */
function window3(m: Mason, x: number, y: number, z: number, s: number, w = 1, h = 1.6) {
  const b = (x0: number, y0: number, x1: number, y1: number, t: number, st: 'stone' | 'plaster' | 'wood', tint: string) => m.box(st, x + x0, y + y0, Math.min(z, z + s * t), x + x1, y + y1, Math.max(z, z + s * t), { tint });
  b(-w / 2 - 0.2, -0.16, w / 2 + 0.2, 0, 0.16, 'plaster', TRIM); b(-w / 2 - 0.2, h, w / 2 + 0.2, h + 0.24, 0.12, 'stone', BRICK); b(-w / 2 - 0.2, 0, -w / 2, h, 0.09, 'stone', BRICK); b(w / 2, 0, w / 2 + 0.2, h, 0.09, 'stone', BRICK);
  b(-w / 2, 0, -0.02, h, 0.05, 'wood', '#6E9C93'); b(0.02, 0, w / 2, h, 0.05, 'wood', '#78A69C'); for (let k = 0; k < 6; k++) b(-w / 2 + 0.07, 0.14 + k * 0.24, w / 2 - 0.07, 0.2 + k * 0.24, 0.075, 'wood', '#547F78');
}

export function buildLighthouse(): Lighthouse {
  const m = new Mason(), { w, d, h, base } = HOUSE, W = w / 2, D = d / 2, t = TOWER.w / 2, top = TOWER.top, G = TOWER.gallery / 2, front = 4.6;
  const decks: Flat[] = [], walls: Solid[] = [];
  // the terrace, its wall and the steps
  const tx = W + 1.8, tz0 = -D - 1.6, tz1 = D + front; m.box('stone', -tx, -2.2, tz0, tx, base, tz1, { tint: '#DCCBA6', shade: 0.25 }); m.box('plaster', -tx - 0.1, base - 0.14, tz0 - 0.1, tx + 0.1, base + 0.02, tz1 + 0.1, { tint: TRIM }); decks.push({ x: 0, z: (tz0 + tz1) / 2, w: tx * 2, d: tz1 - tz0, y: base + 0.02, solid: true });
  for (let i = 0; i < 6; i++) { const y = base - (i + 1) * 0.18, z = tz1 + 0.1 + i * 0.36; m.box('stone', -1.9, -1.2, z - 0.1, 1.9, y - 0.06, z + 0.33, { tint: '#CDBE9E' }); m.box('plaster', -1.9, y - 0.06, z - 0.1, 1.9, y, z + 0.37, { tint: TRIM }); decks.push({ x: 0, z: z + 0.13, w: 3.8, d: 0.46, y, solid: true }); }
  for (const s of [-1, 1]) { rail(m, s * 2.1, tz1 - 0.2, s * (tx - 0.2), tz1 - 0.2, base); rail(m, s * (tx - 0.2), tz0 + 0.2, s * (tx - 0.2), tz1 - 0.2, base); walls.push({ x: s * (tx + 1.9) / 2, z: tz1 - 0.2, w: tx - 1.9, d: 0.25, y: 0, y1: base + 0.9 }, { x: s * (tx - 0.2), z: (tz0 + tz1) / 2, w: 0.25, d: tz1 - tz0, y: 0, y1: base + 0.9 }); m.block('stone', s * 2.05, -0.6, tz1 + 1.1, 0.34, 1.5, 2.3, { tint: '#DCCBA6' }); walls.push({ x: s * 2.05, z: tz1 + 1.1, w: 0.34, d: 2.3, y: 0, y1: 0.9 }); }
  rail(m, -tx + 0.2, tz0 + 0.2, tx - 0.2, tz0 + 0.2, base); walls.push({ x: 0, z: tz0 + 0.2, w: tx * 2, d: 0.25, y: 0, y1: base + 0.9 });
  // the long house
  m.box('plaster', -W, base, -D, W, base + h, D, { tint: WALL, shade: 0.14 }); m.box('stone', -W - 0.06, base, -D - 0.06, W + 0.06, base + 0.5, D + 0.06, { tint: '#B8A88B' }); walls.push({ x: 0, z: 0, w, d, y: 0, y1: base + h });
  for (const x of [-W, -W / 2 - t / 2 + 0.1, W / 2 + t / 2 - 0.1, W]) for (const z of [-D, D]) for (let k = 0; k < 11; k++) { const g = k % 2 ? 0.34 : 0.46; m.block('stone', x, base + 0.5 + k * 0.345, z, g * 1.3, 0.33, 0.24, { tint: k % 2 ? BRICK : '#D2977A' }); if (Math.abs(x) === W) m.block('stone', x, base + 0.5 + k * 0.345, z - Math.sign(z) * 0.2, 0.2, 0.33, g * 1.4, { tint: k % 2 ? BRICK : '#D2977A' }); }
  m.box('stone', -W - 0.12, base + h - 0.34, -D - 0.12, W + 0.12, base + h - 0.16, D + 0.12, { tint: BRICK }); m.box('plaster', -W - 0.25, base + h - 0.16, -D - 0.25, W + 0.25, base + h + 0.06, D + 0.25, { tint: TRIM });
  const y1 = base + h + 0.06; for (const z of [-D + 0.02, D - 0.02]) for (const s of [-1, 1]) rail(m, s * (t + 0.2), z, s * W, z, y1, 0.75); for (const s of [-1, 1]) rail(m, s * W, -D, s * W, D, y1, 0.75);
  for (const s of [-1, 1]) { for (const x of [3.7, 5.55, 7.4, 9.1]) if (x !== 5.55 || s < 2) window3(m, s * x, base + 1.35, D, 1, 0.95); for (const x of [3.8, 6.4, 9]) window3(m, s * x, base + 1.35, -D, -1, 0.95); }
  // the tower in the middle, a little in front of the house, with its door
  const z0 = D - TOWER.w + 0.35, z1 = D + 0.35, cz = (z0 + z1) / 2; m.box('plaster', -t, base, z0, t, top - 0.9, z1, { tint: WALL, shade: 0.1 }); m.box('stone', -t - 0.08, base, z0, t + 0.08, base + 0.6, z1 - 0.02, { tint: '#B8A88B' }); for (const k of [-1, 1]) m.box('stone', Math.min(k * 0.9, k * (t + 0.08)), base, z1 - 0.02, Math.max(k * 0.9, k * (t + 0.08)), base + 0.6, z1 + 0.08, { tint: '#B8A88B' }); walls.push({ x: 0, z: cz, w: TOWER.w, d: TOWER.w, y: 0, y1: top - 1 });
  for (const x of [-t, t]) for (const z of [z0, z1]) for (let k = 0; k < Math.floor((top - 1.7 - base) / 0.36); k++) { const g = k % 2 ? 0.4 : 0.56; m.block('stone', x - Math.sign(x) * (g / 2 - 0.07), base + 0.6 + k * 0.36, z, g, 0.35, 0.16, { tint: k % 2 ? BRICK : '#D2977A' }); m.block('stone', x, base + 0.6 + k * 0.36, z - Math.sign(z - cz) * (g / 2 - 0.07), 0.16, 0.35, g, { tint: k % 2 ? BRICK : '#D2977A' }); }
  for (const y of [base + h + 0.2, 9.3]) { m.box('stone', -t - 0.1, y, z0 - 0.1, t + 0.1, y + 0.18, z1 + 0.1, { tint: BRICK }); } for (const y of [6.6, 10.2]) { window3(m, 0, y, z1, 1, 0.95, 1.7); window3(m, 0, y, z0, -1, 0.95, 1.7); }
  // the door, with an arch of brick
  m.box('plaster', -0.62, base, z1, 0.62, base + 2.15, z1 + 0.012, { tint: '#14100D' }); m.box('stone', -0.9, base, z1, -0.62, base + 2.3, z1 + 0.14, { tint: BRICK }); m.box('stone', 0.62, base, z1, 0.9, base + 2.3, z1 + 0.14, { tint: BRICK }); m.box('stone', -1.02, base + 2.15, z1, 1.02, base + 2.5, z1 + 0.18, { tint: '#D2977A' });
  // the head of the tower grows wider on little arches of brick, up to the gallery
  for (let k = 0; k < 4; k++) { const g = t + 0.06 + ((G - t) * (k + 1)) / 4.3, y = top - 1.15 + k * 0.25; m.box('stone', -g, y, cz - g, g, y + 0.25, cz + g, { tint: k % 2 ? BRICK : '#C98E70' }); }
  for (let i = -3; i <= 3; i++) for (const s of [-1, 1]) { const u = (i / 3) * (t - 0.12); m.block('stone', u, top - 1.75, cz + s * (t + 0.12), 0.22, 0.62, 0.28, { tint: '#C98E70' }); m.block('stone', s * (t + 0.12), top - 1.75, cz + u, 0.28, 0.62, 0.22, { tint: '#C98E70' }); }
  m.box('plaster', -G, top - 0.15, cz - G, G, top, cz + G, { tint: TRIM }); decks.push({ x: 0, z: cz, w: G * 2, d: G * 2, y: top });
  const r = G - 0.14; rail(m, -r, cz - r, r, cz - r, top, 1, 0.3); rail(m, -r, cz + r, r, cz + r, top, 1, 0.3); rail(m, -r, cz - r, -r, cz + r, top, 1, 0.3); rail(m, r, cz - r, r, cz + r, top, 1, 0.3);
  for (const [x, z, ww, dd] of [[0, cz - r, 2 * r, 0.25], [0, cz + r, 2 * r, 0.25], [-r, cz, 0.25, 2 * r], [r, cz, 0.25, 2 * r]]) walls.push({ x, z, w: ww, d: dd, y: top - 0.5, y1: top + 3 });
  // the glass room: a low foot, glass between thin bars, a door that stands open, and the green dome with its ball
  const { r: R, gap, high } = ROOM, put = (g: THREE.BufferGeometry, c: string, y: number, st: 'plaster' | 'tiles' = 'plaster') => m.shape(g, c, new THREE.Matrix4().makeTranslation(0, y, cz), st), spin = (a: number, x = 0, z = cz) => m.frame(new THREE.Matrix4().makeTranslation(x, 0, z).multiply(new THREE.Matrix4().makeRotationY(a)));
  const n = 10, step = (Math.PI * 2 - gap * 2) / n, side = 2 * R * Math.sin(step / 2);
  for (let i = 0; i < n; i++) {
    const a = gap + (i + 0.5) * step, mid = R * Math.cos(step / 2); spin(a); m.block('plaster', 0, top, mid, side + 0.05, 0.42, 0.16, { tint: TRIM }); m.block('plaster', 0, top + 0.42, mid, side + 0.06, 0.07, 0.2, { tint: '#C2E2D6' }); m.block('plaster', 0, top + 1.5, mid, side, 0.035, 0.05, { tint: '#C2E2D6' });
    walls.push({ x: Math.sin(a) * mid, z: cz + Math.cos(a) * mid, w: side, d: 0.12, y: top - 0.5, y1: top + 3, turn: a });
  }
  for (let i = 0; i <= n; i++) { spin(gap + i * step); const post = i === 0 || i === n; m.block('plaster', 0, top, R, post ? 0.12 : 0.06, high, post ? 0.12 : 0.07, { tint: '#C2E2D6' }); }
  spin(0); m.block('plaster', 0, top + 2.12, R * Math.cos(gap), 1.36, high - 2.12, 0.1, { tint: '#C2E2D6' });
  spin(0.42, Math.sin(gap) * R, cz + Math.cos(gap) * R); for (const [x0, y0, x1, y1] of [[0, 0.04, 1.16, 0.5], [0, 0.5, 0.08, 2.08], [1.08, 0.5, 1.16, 2.08], [0, 2, 1.16, 2.08], [0, 1.26, 1.16, 1.31]]) m.box('plaster', x0, top + y0, -0.03, x1, top + y1, 0.03, { tint: '#C2E2D6' }); m.box('wood', 0.98, top + 1.02, 0.03, 1.06, top + 1.1, 0.1, { tint: '#3b3026' }); m.frame(null);
  // inside: the foot of the lamp, and the trapdoor over the stairs
  put(new THREE.CylinderGeometry(0.34, 0.46, 0.95, 12), '#5E8F80', top + 0.47); put(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 14), '#C9A24C', top + 0.97);
  m.box('wood', -1.5, top, cz - 0.95, -0.7, top + 0.05, cz - 0.15, { tint: '#B98F62' }); for (const z of [-0.8, -0.35]) m.box('wood', -1.46, top + 0.05, cz + z, -0.74, top + 0.08, cz + z + 0.1, { grain: 'dark' }); m.box('stone', -0.86, top + 0.05, cz - 0.6, -0.78, top + 0.1, cz - 0.46, { tint: '#4b4a48' });
  put(new THREE.CylinderGeometry(R + 0.02, R + 0.02, 0.04, 20), '#FFFDF4', top + high);
  put(new THREE.CylinderGeometry(R + 0.22, R + 0.14, 0.2, 20), '#7FB09C', top + high + 0.1); put(new THREE.SphereGeometry(R + 0.12, 20, 8, 0, 6.2832, 0, Math.PI / 2).scale(1, 0.72, 1), '#76B49C', top + high + 0.18); put(new THREE.SphereGeometry(0.24, 10, 8), '#C9A24C', top + high + 1.75); put(new THREE.CylinderGeometry(0.025, 0.025, 1.3, 5), '#3d4a46', top + high + 2.5);
  walls.push({ x: 0, z: cz, w: 0.7, d: 0.7, y: top - 0.5, y1: top + 3 });
  const group = m.build(); lighten(group); const l = new Mason(); l.box('wood', 0, 0, 0, 1.24, 2.13, 0.06, { tint: '#7FA89E', grain: 'dark' }); for (const y of [0.35, 1.65]) l.box('wood', 0.06, y, 0.06, 1.18, y + 0.16, 0.085, { tint: '#6B9288', grain: 'dark' }); l.box('wood', 1.04, 1, 0.06, 1.12, 1.1, 0.14, { tint: '#3b3026' }); const leaf = l.build(); leaf.position.set(-0.62, base + 0.01, z1 + 0.014); group.add(leaf); const glass = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.02, high - 0.45, 30, 1, true, gap, Math.PI * 2 - gap * 2), new THREE.MeshStandardMaterial({ color: '#dfe9e4', roughness: 0.1, metalness: 0.1, transparent: true, opacity: 0.13, depthWrite: false, side: THREE.DoubleSide })); glass.position.set(0, top + 0.45 + (high - 0.45) / 2, cz); group.add(glass);
  const lamp = new THREE.Group(); lamp.position.set(0, top + 1.55, cz); const bulb = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#ffd98a', emissiveIntensity: 0.9, roughness: 0.2 }), glassy = new THREE.Mesh(new THREE.SphereGeometry(0.42, 24, 16).scale(1, 1.25, 1), bulb); lamp.add(glassy); group.add(lamp);
  const renew = () => { const core = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), bulb), foot = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.15, 0.36, 12), new THREE.MeshStandardMaterial({ color: '#B99A5B', roughness: 0.45, metalness: 0.4 })); foot.position.y = -0.32; glassy.material = new THREE.MeshStandardMaterial({ color: '#F4FAF6', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.22, depthWrite: false }); lamp.add(core, foot); };
  return { group, lamp, shine: (on) => { bulb.emissiveIntensity = on ? 0.9 : 0; }, renew, leaf, decks, walls, door: [0, z1 + 0.9], up: [0, cz, top] };
}
