/**
 * An old ship beside the northern bay. She lay here at anchor when a piece of the mountain came down: big rocks have crushed
 * her front, and there only ribs stand. Her back is still good, with its stern to the beach.
 */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import { chance } from '../stage/outdoors';
import { carvedSign } from '../stage/sign';
import type { Ground } from './ground';

/** The middle of her stern on the beach, where her bow points (radians, 0 = north, over the east), and her size (metres). */
export const WRECK = { x: 56.8, z: -138.2, turn: -0.24, long: 15.5, wide: 2.35 };
/** So far from the stern (0) to the bow (1) she is still whole. */
export const GOOD = 0.42;
/** Half as wide as the ship is, from the stern (0) to the bow (1). */
export const beam = (u: number) => WRECK.wide * (u < 0.42 ? 0.72 + 0.28 * Math.sin((u / 0.42) * (Math.PI / 2)) : Math.pow(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.1), 0.72));
/** How high her side is above the foot of the stern: she rises to both ends. */
export const deck = (u: number) => 1.75 + (2 * u - 1) ** 2 * 1.1;
const DARK = ['#B5A08E', '#9C8877', '#C4AE9B', '#A8937F'];
/** From the plan of the ship (x = to the side, z = from the stern to the bow) to the island. */
export function onShip(x: number, z: number): { x: number; z: number } { const s = Math.sin(WRECK.turn), c = Math.cos(WRECK.turn); return { x: WRECK.x + s * z + c * x, z: WRECK.z - c * z + s * x }; }

export class Wreck {
  readonly group = new THREE.Group(); /** The carved boards of the stern look inland. */ readonly sign: THREE.Vector3; readonly foot: number; /** From the plan of the ship (z = to the bow, y = above the sea) to the island. */ readonly plan: THREE.Matrix4; /** Boards that somebody can put a sheet of paper on: which way they look. */ readonly face: THREE.Vector3; /** The strong post at her stern, for a rope. */ readonly post: THREE.Vector3; private ink: THREE.MeshStandardMaterial; private heap: THREE.Mesh; private heapAt: THREE.Vector3;
  constructor(g: Ground) {
    const W = WRECK, m = new Mason(), land = (x: number, z: number) => { const p = onShip(x, z); return Math.max(g.land(p.x, p.z), -0.9); }, y0 = (this.foot = land(0, 0)), at = new THREE.Matrix4().compose(new THREE.Vector3(W.x, 0, W.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -W.turn), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    this.plan = at;                                                                                                    // here z goes to the bow, and x to her left side
    // the good part leans a little to the side, as a ship does without water
    const hull = at.clone().multiply(new THREE.Matrix4().makeTranslation(0, y0, 0)).multiply(new THREE.Matrix4().makeRotationZ(0.05)); m.frame(hull);
    /** A point on her side: `k` = 0 at the keel, 1 at the edge of the deck. */
    const side = (u: number, k: number, s: number): [number, number, number] => [s * beam(u) * (0.3 + 0.7 * Math.sin(Math.min(1, k * 1.25) * (Math.PI / 2))), -0.9 + (deck(u) + 0.9) * k, u * W.long];
    const ROWS = 9, broken = (r: number, s: number) => GOOD - 0.05 + chance(r * 13 + (s > 0 ? 7 : 0)) * 0.12;
    for (const s of [-1, 1]) {
      for (let r = 0; r < ROWS; r++) { const k = (r + 0.5) / ROWS, end = broken(r, s), n = 5; for (let i = 0; i < n; i++) m.beam(...side((end * i) / n, k, s), ...side((end * (i + 1)) / n, k, s), 0.07, (deck(0.2) + 0.9) / ROWS + 0.06, { tint: DARK[(r + i) % 4], grain: r === 7 ? 'dark' : 'light' }); }
      m.beam(...side(0, 1.02, s), ...side(0.2, 1.02, s), 0.2, 0.14, { grain: 'dark', tint: DARK[1] }); m.beam(...side(0.2, 1.02, s), ...side(GOOD, 1.02, s), 0.2, 0.14, { grain: 'dark', tint: DARK[1] });
      // the rail around her raised back
      for (let i = 0; i <= 4; i++) { const [x, y, z] = side(i * 0.045, 1, s); m.box('wood', x - 0.05, y, z - 0.05, x + 0.05, y + 0.62, z + 0.05, { grain: 'dark', tint: DARK[i % 4] }); } const a = side(0, 1, s), b = side(0.18, 1, s); m.beam(a[0], a[1] + 0.64, a[2], b[0], b[1] + 0.64, b[2], 0.12, 0.09, { tint: DARK[2] });
    }
    for (let i = 0; i < 20; i++) { const z = 0.1 + i * 0.31, u = z / W.long, w = beam(u) * 0.97, y = deck(u) - 0.16; if (i > 15 && chance(i * 3) > 0.6) continue; m.box('wood', -w, y, z, w, y + 0.06, z + 0.295, { tint: DARK[(i * 3) % 4] }); }
    m.box('wood', -0.16, -0.7, 0.95 * GOOD * W.long - 0.16, 0.16, 3.6, 0.95 * GOOD * W.long + 0.16, { grain: 'dark', tint: DARK[0] });                                            // what is left of a mast
    // the stern: thick boards that lean back a little, two dark windows, and a beam on top
    const back = hull.clone().multiply(new THREE.Matrix4().makeRotationX(-0.13)); m.frame(back); const wide = (y: number) => 1.18 + Math.min(1, Math.max(0, y + 0.75) / 2.2) * 0.52;
    for (let i = 0; i < 10; i++) { const y = -0.75 + i * 0.36, w = wide(y), t: { tint: string } = { tint: DARK[i % 4] }; if (i === 7 || i === 8) for (const [a, b] of [[-w, -1.02], [-0.42, 0.42], [1.02, w]]) m.box('wood', a, y, -0.06, b, y + 0.345, 0.06, t); else m.box('wood', -w, y, -0.06, w, y + 0.345, 0.06, t); }
    m.box('wood', -1.6, 1.72, 0.3, 1.6, 2.6, 0.34, { grain: 'dark', tint: '#2A211C' }); for (const x of [-0.72, 0.72]) { m.box('wood', x - 0.03, 1.77, -0.03, x + 0.03, 2.49, 0.03, { grain: 'dark', tint: DARK[1] }); m.box('wood', x - 0.36, 1.7, -0.12, x + 0.36, 1.78, 0.05, { grain: 'dark', tint: DARK[2] }); }
    for (const x of [-1.72, 1.72]) m.beam(x * 0.72, -0.8, 0, x, 2.95, 0, 0.2, 0.2, { grain: 'dark', tint: DARK[1] }); m.box('wood', -1.85, 2.84, -0.14, 1.85, 3.04, 0.14, { grain: 'dark', tint: DARK[2] }); m.box('wood', -1.72, 1.42, -0.1, 1.72, 1.54, 0.1, { grain: 'dark', tint: DARK[0] });
    m.box('wood', -1.86, 2.7, 0.05, -1.62, 3.5, 0.29, { grain: 'dark', tint: DARK[0] }); this.post = new THREE.Vector3(-1.74, 3.3, 0.17).applyMatrix4(back);
    // her front: broken ribs between the rocks, and the stem, far out of its place
    m.frame(at); const n = 15;
    for (let i = Math.ceil(GOOD * n) + 1; i < n; i++) {
      const u = i / n, z = u * W.long, w = beam(u); if (w < 0.25) continue;
      for (const s of [-1, 1]) { const q = chance(i * 17 + (s > 0 ? 5 : 0)); if (q > 0.86) continue; const ground = land(-s * w * 0.8, z), high = 0.5 + q * 1.5, tint = DARK[(i + (s > 0 ? 1 : 0)) % 4], P = (k: number): [number, number, number] => [s * w * (0.62 + 0.4 * Math.sin(Math.min(1.35, k * 1.15))) + (q - 0.5) * 0.7 * k, ground - 0.5 + k * (high + 0.5), z + (chance(i * 7) - 0.5) * 0.9 * k]; for (let k = 0; k < 4; k++) m.beam(...P(k / 4), ...P((k + 1) / 4), 0.2 - k * 0.015, 0.23 - k * 0.02, { tint }); const p = onShip(-s * w * 0.92, z); g.addPost({ x: p.x, z: p.z, r: 0.12 }); }
    }
    { const z = W.long * 0.97, gy = land(0, z); m.beam(0.5, gy - 0.4, z - 0.8, -0.5, gy + 2.3, z + 0.7, 0.3, 0.32, { tint: DARK[0] }); for (let i = 0; i < 7; i++) { const u = 0.5 + i * 0.07, s = i % 2 ? 1 : -1, q = chance(i * 5), y = land(-s * 2.6, u * W.long); m.beam(s * (2.2 + q), y + 0.05, u * W.long, s * (2.7 + q * 1.6), y + 0.1 + q * 0.5, u * W.long + 1.2 + q, 0.06, 0.27, { tint: DARK[i % 4] }); } }
    this.group.add(m.build()); const s = carvedSign('#54453A'); this.ink = s.material as THREE.MeshStandardMaterial; this.face = new THREE.Vector3(0, 0, -1).transformDirection(back); s.applyMatrix4(back.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.66, -0.066)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeScale(0.96, 0.96, 0.98))); this.group.add(s); this.sign = new THREE.Vector3(0, 0.66, -0.07).applyMatrix4(back);
    const mid = onShip(0, (GOOD * W.long) / 2 + 0.1); g.addWall({ x: mid.x, z: mid.z, w: W.wide * 1.9, d: GOOD * W.long, turn: -W.turn, y: y0 - 2, y1: y0 + 2.4 });
    // the wind has heaped the sand over the lower half of the stern
    const geo = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); geo.userData.own = true; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.04; p.setXYZ(i, p.getX(i) * k, p.getY(i) ** 1.35, p.getZ(i) * k); } geo.computeVertexNormals();
    const h = onShip(0, -0.35); this.heapAt = new THREE.Vector3(h.x, y0 - 0.12, h.z); this.heap = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#C2AA80' })); this.heap.rotation.y = -W.turn; this.heap.receiveShadow = this.heap.castShadow = true; this.group.add(this.heap); this.dug(0);
  }
  /** The carved lines: worn by salt and sand (0), or black with coal (1). */
  clear(k: number) { this.ink.color.set('#54453A').lerp(new THREE.Color('#0B0705'), k); }
  /** 0 = the sand covers the boards up to the windows, 1 = they are free. */
  dug(k: number) { this.heap.visible = k < 0.99; this.heap.position.copy(this.heapAt).setY(this.heapAt.y - k * 0.35); this.heap.scale.set(2.6 - k * 0.5, Math.max(0.01, 1.6 * (1 - k)), 1.5 - k * 0.3); }
}
