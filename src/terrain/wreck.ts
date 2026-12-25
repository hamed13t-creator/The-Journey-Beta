/** An old ship in the sand of the northern bay. From near there are only black posts; from far above they are ribs, two and two. Her stern lies deep in the beach. */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import { chance } from '../stage/outdoors';
import { carvedSign } from '../stage/sign';
import type { Ground } from './ground';

/** The middle of her stern on the beach, where her bow points (radians, 0 = north, over the east), and her size (metres). */
export const WRECK = { x: 56.4, z: -136.6, turn: 0.4, long: 15.5, wide: 2.35 };
/** Half as wide as the ship is, from the stern (0) to the bow (1). */
export const beam = (u: number) => WRECK.wide * (u < 0.42 ? 0.72 + 0.28 * Math.sin((u / 0.42) * (Math.PI / 2)) : Math.pow(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.1), 0.72));
const DARK = ['#B5A08E', '#9C8877', '#C4AE9B', '#A8937F'];
/** From the plan of the ship (x = to the side, z = from the stern to the bow) to the island. */
export function onShip(x: number, z: number): { x: number; z: number } { const s = Math.sin(WRECK.turn), c = Math.cos(WRECK.turn); return { x: WRECK.x + s * z + c * x, z: WRECK.z - c * z + s * x }; }

export class Wreck {
  readonly group = new THREE.Group(); /** The carved boards of the stern look inland. */ readonly sign: THREE.Vector3; readonly foot: number; /** From the plan of the ship (z = to the bow, y = above the sea) to the island. */ readonly plan: THREE.Matrix4; /** Boards that somebody can put a sheet of paper on: which way they look. */ readonly face: THREE.Vector3; private ink: THREE.MeshStandardMaterial; private heap: THREE.Mesh; private heapAt: THREE.Vector3;
  constructor(g: Ground) {
    const W = WRECK, m = new Mason(), land = (x: number, z: number) => { const p = onShip(x, z); return Math.max(g.land(p.x, p.z), -0.9); }, y0 = (this.foot = land(0, 0)), at = new THREE.Matrix4().compose(new THREE.Vector3(W.x, 0, W.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -W.turn), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    this.plan = at; m.frame(at);                                                                                       // here z goes to the bow, and x to her left side
    const n = 15; for (let i = 1; i < n; i++) {
      const u = i / n, z = u * W.long, w = beam(u); if (w < 0.25) continue;
      for (const s of [-1, 1]) {
        const q = chance(i * 17 + (s > 0 ? 5 : 0)); if (q > 0.94) continue; const ground = land(-s * w * 0.8, z), high = 0.55 + q * 1.15 + (s > 0 ? 0.35 : 0), tint = DARK[(i + (s > 0 ? 1 : 0)) % 4], P = (k: number): [number, number, number] => [s * w * (0.62 + 0.4 * Math.sin(Math.min(1.35, k * 1.15))), ground - 0.5 + k * (high + 0.5), z + (chance(i * 7) - 0.5) * 0.1];
        for (let k = 0; k < 4; k++) m.beam(...P(k / 4), ...P((k + 1) / 4), 0.2 - k * 0.015, 0.23 - k * 0.02, { tint }); const p = onShip(-s * w * 0.92, z); g.addPost({ x: p.x, z: p.z, r: 0.12 });
      }
    }
    // the long keel shows here and there, the stem still stands, and two planks hold on to the ribs
    for (const [a, b, up] of [[2.2, 5.2, 0.05], [6.4, 9.4, 0.12]]) m.beam(0, land(0, a) + up, a, 0.03, land(0, b) + up, b, 0.34, 0.26, { tint: DARK[1] });
    { const z = W.long * 0.97, gy = land(0, z); m.beam(0, gy - 0.5, z - 0.5, 0, gy + 0.9, z + 0.1, 0.3, 0.32, { tint: DARK[0] }); m.beam(0, gy + 0.85, z + 0.05, 0, gy + 2.5, z + 1.15, 0.27, 0.29, { tint: DARK[2] }); const p = onShip(0, z); g.addPost({ x: p.x, z: p.z, r: 0.3 }); }
    for (const [s, a, b, up] of [[1, 0.33, 0.53, 0.42], [1, 0.4, 0.6, 0.7], [-1, 0.2, 0.4, 0.34]]) for (let k = 0; k < 3; k++) { const u0 = a + ((b - a) * k) / 3, u1 = a + ((b - a) * (k + 1)) / 3; m.beam(s * (beam(u0) * 1.0 + 0.1), land(-s * beam(u0), u0 * W.long) + up, u0 * W.long, s * (beam(u1) * 1.0 + 0.1), land(-s * beam(u1), u1 * W.long) + up + 0.03, u1 * W.long, 0.05, 0.27, { tint: DARK[(k + 2) % 4] }); }
    // the stern: thick boards that lean back a little, held by two posts
    const back = at.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(0, y0, 0), new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.2, 0, 0.09)), new THREE.Vector3(1, 1, 1))); m.frame(back);
    for (let i = 0; i < 6; i++) { const y = -0.75 + i * 0.36, w = 1.2 + Math.min(i, 4) * 0.1; m.box('wood', -w + chance(i * 3) * 0.12, y, -0.06, w - chance(i * 5) * 0.16, y + 0.345, 0.06, { tint: DARK[i % 4] }); } for (const x of [-0.78, 0.78]) m.box('wood', x - 0.1, -0.9, 0.05, x + 0.1, 1.75 - Math.abs(x + 0.78) * 0.2, 0.24, { grain: 'dark', tint: DARK[1] }); m.box('wood', -1.5, 1.38, -0.12, 1.42, 1.58, 0.12, { grain: 'dark', tint: DARK[2] });
    this.group.add(m.build()); const s = carvedSign('#54453A'); this.ink = s.material as THREE.MeshStandardMaterial; this.face = new THREE.Vector3(0, 0, -1).transformDirection(back); s.scale.setScalar(0.98); s.applyMatrix4(back.clone().multiply(new THREE.Matrix4().makeTranslation(0, 0.66, -0.066)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)).multiply(new THREE.Matrix4().makeScale(0.98, 0.98, 0.98))); this.group.add(s); this.sign = new THREE.Vector3(0, 0.66, -0.07).applyMatrix4(back);
    g.addWall({ x: W.x, z: W.z, w: 2.9, d: 0.4, turn: -W.turn, y: y0 - 1, y1: y0 + 1.6 });
    // the wind has heaped the sand over it
    const geo = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); geo.userData.own = true; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 3 + 1) * 0.07 + Math.sin(a * 5) * 0.04; p.setXYZ(i, p.getX(i) * k, p.getY(i) ** 1.35, p.getZ(i) * k); } geo.computeVertexNormals();
    const h = onShip(0, -0.35); this.heapAt = new THREE.Vector3(h.x, y0 - 0.12, h.z); this.heap = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#C2AA80' })); this.heap.rotation.y = -W.turn; this.heap.receiveShadow = this.heap.castShadow = true; this.group.add(this.heap); this.dug(0);
  }
  /** The carved lines: worn by salt and sand (0), or black with coal (1). */
  clear(k: number) { this.ink.color.set('#54453A').lerp(new THREE.Color('#0B0705'), k); }
  /** 0 = the sand covers the boards up to the last beam, 1 = they are free. */
  dug(k: number) { this.heap.visible = k < 0.99; this.heap.position.copy(this.heapAt).setY(this.heapAt.y - k * 0.35); this.heap.scale.set(2.5 - k * 0.5, Math.max(0.01, 1.55 * (1 - k)), 1.5 - k * 0.3); }
}
