/** Old columns on the hill in the north: a floor of big stones, some columns that still carry their beam, others that fell long ago, and steps that lead nowhere. */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import { chance } from '../stage/outdoors';
import type { Ground } from './ground';

/** Is this place on the floor of big stones? */
export const onFloor = (x: number, z: number) => Math.abs(x - COLUMNS.x) < COLUMNS.w / 2 && Math.abs(z - COLUMNS.z) < COLUMNS.d / 2;
/** The middle of the floor, and its size. The hill was made flat for it. */
export const COLUMNS = { x: 3.5, z: -164, w: 12.4, d: 8.6, high: 0.5 };
/** The steps that lead nowhere: from the uppermost one looks down into the bay in the east. */
export const LOOKOUT = { x: 20.6, z: -158.6, steps: 5, rise: 0.24 };
const TALL = 4.1, R = 0.42, PALE = ['#FBFAF8', '#EDEEEE', '#FFFFFF', '#E2E3E4'], own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };
/** x and z on the floor, and how much of each column still stands (metres). */
const STAND: [number, number, number][] = [[-4.6, -2.9, 4.1], [-1.55, -2.9, 4.1], [1.55, -2.9, 4.1], [4.6, -2.9, 2.6], [-4.6, 2.9, 1.1], [-1.55, 2.9, 3.3], [1.55, 2.9, 0.55], [4.6, 2.9, 1.9]];

/** A round stone with twenty grooves, a little narrower at its upper end. */
function drum(r0: number, r1: number, h: number, seed: number, broken = false): THREE.BufferGeometry {
  const N = 40, g = own(new THREE.CylinderGeometry(1, 1, h, N, 3)), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const a = Math.atan2(v.x, v.z), k = v.y / h + 0.5, groove = 1 - 0.055 * Math.pow(Math.abs(Math.cos(a * 10)), 0.6), worn = 1 - 0.05 * chance(Math.round(a * 9) + seed * 31), r = (r0 + (r1 - r0) * k) * (Math.hypot(v.x, v.z) > 0.5 ? groove * worn : 1); p.setXYZ(i, v.x * r, broken && k > 0.99 ? v.y + (Math.sin(a * 2 + seed) * 0.13 + chance(Math.round(a * 4) + seed) * 0.12) * Math.hypot(v.x, v.z) : v.y, v.z * r); }
  g.computeVertexNormals(); return g;
}
export class Columns {
  readonly group = new THREE.Group(); /** The middle of the beam between two columns: something hangs from there. */ readonly nail: THREE.Vector3; readonly floor: number; readonly top: number;
  constructor(g: Ground) {
    const C = COLUMNS, base = g.land(C.x, C.z), y = (this.floor = base + C.high), m = new Mason(), at = (x: number, yy: number, z: number, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, yy, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    m.frame(new THREE.Matrix4().makeTranslation(C.x, 0, C.z));
    // the floor: two low steps of big blocks, some of them sunk or gone
    m.box('stone', -C.w / 2 - 0.5, base - 1.6, -C.d / 2 - 0.5, C.w / 2 + 0.5, base + C.high / 2, C.d / 2 + 0.5, { tint: '#D8D6D0', shade: 0.2 }); m.box('stone', -C.w / 2 + 0.05, base, -C.d / 2 + 0.05, C.w / 2 - 0.05, y - 0.05, C.d / 2 - 0.05, { tint: '#A9A6A0' });
    const nx = 8, nz = 5, bw = C.w / nx, bd = C.d / nz; for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const q = chance(i * 13 + j * 7); if (q > 0.93) continue; const sink = q > 0.75 ? 0.035 : 0, x = -C.w / 2 + (i + 0.5) * bw, z = -C.d / 2 + (j + 0.5) * bd; m.box('plaster', x - bw / 2 + 0.02, y - 0.2, z - bd / 2 + 0.02, x + bw / 2 - 0.02, y - sink, z + bd / 2 - 0.02, { tint: PALE[Math.floor(q * 40) % 4] }); }
    g.addDeck({ x: C.x, z: C.z, w: C.w + 1, d: C.d + 1, turn: 0, y: base + C.high / 2, solid: true }); g.addDeck({ x: C.x, z: C.z, w: C.w, d: C.d, turn: 0, y, solid: true });
    // the columns
    STAND.forEach(([x, z, h], i) => {
      m.box('plaster', x - 0.55, y, z - 0.55, x + 0.55, y + 0.14, z + 0.55, { tint: PALE[i % 4] }); const whole = h >= TALL, parts = Math.max(1, Math.round(h / 1.1)); for (let k = 0; k < parts; k++) { const l = h / parts, u0 = (k * l) / TALL, u1 = ((k + 1) * l) / TALL; m.shape(drum(R * (1 - u0 * 0.17), R * (1 - u1 * 0.17), l - 0.012, i * 5 + k, !whole && k === parts - 1), PALE[(i + k) % 4], at(x, y + 0.14 + (k + 0.5) * l, z, 0, i + k * 0.4)); }
      if (whole) { m.shape(own(new THREE.CylinderGeometry(0.56, 0.37, 0.26, 24)), PALE[2], at(x, y + 0.14 + h + 0.13, z)); m.box('plaster', x - 0.6, y + h + 0.4, z - 0.6, x + 0.6, y + h + 0.6, z + 0.6, { tint: PALE[0] }); } g.addPost({ x: C.x + x, z: C.z + z, r: 0.5 });
    });
    // the beam lies on blocks of wood
    const LIFT = 0.5, over = (this.top = y + TALL + 0.6 + LIFT); for (const x of [-4.6, -1.55, 1.55]) for (const s of [-1, 1]) m.shape(own(new THREE.BoxGeometry(0.34, LIFT, 0.8)), '#8A6440', at(x + s * 0.2, over - LIFT / 2, -2.9, 0, 0, s * 0.09)); m.box('plaster', -5.15, over, -3.42, -1.52, over + 0.62, -2.38, { tint: PALE[1] }); m.box('plaster', -1.5, over, -3.4, 2.1, over + 0.62, -2.4, { tint: PALE[2] }); m.box('stone', -5.25, over + 0.62, -3.52, -0.6, over + 0.8, -2.28, { tint: '#D8D6D0' }); this.nail = new THREE.Vector3(C.x, over, C.z - 2.9);
    // what fell: drums in the grass, a capital, a piece of the beam
    for (const [x, z, turn, l, dy] of [[6.9, 1.4, 0.7, 1.2, 0], [8.1, 2.5, 0.85, 1.1, 0], [9.3, 3.9, 1.3, 1.15, 0], [-7.6, 4.4, 2.2, 1.2, 0], [2.4, 5.9, 1.7, 1.1, 0]] as const) { const gy = g.land(C.x + x, C.z + z); m.shape(drum(R, R * 0.95, l, x * 10), PALE[Math.floor(l * 10) % 4], at(x, gy + R * 0.72 + dy, z, Math.PI / 2, 0, 0).premultiply(new THREE.Matrix4()).multiply(new THREE.Matrix4().makeRotationZ(turn))); g.addWall({ x: C.x + x, z: C.z + z, w: 0.75, d: l, turn: 0, y: gy - 1, y1: gy + 0.75 }); }
    { const gy = g.land(C.x - 7.2, C.z - 1.2); m.shape(own(new THREE.BoxGeometry(2.7, 0.6, 0.95)), PALE[1], at(-7.6, gy + 0.2, -1.2, 0.14, 0.5, -0.09)); g.addWall({ x: C.x - 7.6, z: C.z - 1.2, w: 2.7, d: 1, turn: 0.5, y: gy - 1, y1: gy + 0.5 }); m.shape(own(new THREE.CylinderGeometry(0.56, 0.37, 0.3, 24)), PALE[2], at(5.6, y + 0.32, 0.6, 1.25, 0.3, 0)); }
    for (const [x, yy, z, s, t] of [[-4.6, over + 0.5, -2.3, 1, 0], [-1.6, over + 0.45, -2.3, 0.8, 0], [-1.55, y + 3.1, 3.35, 0.7, 0], [4.6, y + 1.8, 3.3, 0.75, 0]]) m.part('vine1', x, yy, z, t, s, '#B9C79A');
    // steps that lead nowhere
    const L = LOOKOUT, ly = g.land(L.x, L.z); m.frame(null); for (let i = 0; i < L.steps; i++) { const d = (L.steps - i) * 0.42, top = ly + (i + 1) * L.rise, x1 = L.x + 1.2; m.box('stone', x1 - d - 0.6, ly - 1.4, L.z - 1.2, x1, top - 0.05, L.z + 1.2, { tint: '#D8D6D0', shade: 0.15 }); m.box('plaster', x1 - d - 0.64, top - 0.06, L.z - 1.24, x1 + 0.03, top, L.z + 1.24, { tint: PALE[i % 4] }); g.addDeck({ x: x1 - (d + 0.6) / 2, z: L.z, w: d + 0.6, d: 2.4, turn: 0, y: top, solid: true }); }
    this.group.add(m.build(true, 2));
  }
}
/** The feet of somebody on the uppermost step. */
export const lookoutFeet = (g: Ground) => g.land(LOOKOUT.x, LOOKOUT.z) + LOOKOUT.steps * LOOKOUT.rise;
