/**
 * What is left of an old ship beside the northern bay. She lay here at anchor when a piece of the mountain came down. From near
 * nobody sees a ship: a long beam in the sand, a piece of a mast that was thrown aside, and one half of some thick boards. The
 * rest of the boards lies around, and somebody has to look for it.
 */
import * as THREE from 'three';
import { Mason } from '../stage/mason';
import { chance } from '../stage/outdoors';
import { drawSign } from '../stage/sign';
import type { Ground } from './ground';

/** The middle of her stern on the beach, where her bow points (radians, 0 = north, over the east), and her size (metres). */
export const WRECK = { x: 56.8, z: -138.2, turn: -0.24, long: 15.5, wide: 2.35 };
/** Half as wide as the ship is, from the stern (0) to the bow (1). */
export const beam = (u: number) => WRECK.wide * (u < 0.42 ? 0.72 + 0.28 * Math.sin((u / 0.42) * (Math.PI / 2)) : Math.pow(Math.max(0, 1 - ((u - 0.42) / 0.58) ** 2.1), 0.72));
/** How high her side is above the foot of the stern: she rises to both ends. */
export const deck = (u: number) => 1.75 + (2 * u - 1) ** 2 * 1.1;
const DARK = ['#BFD2D6', '#AEC0C4', '#CCDCDD', '#B7C8C9'];
/** From the plan of the ship (x = to the side, z = from the stern to the bow) to the island. */
export function onShip(x: number, z: number): { x: number; z: number } { const s = Math.sin(WRECK.turn), c = Math.cos(WRECK.turn); return { x: WRECK.x + s * z + c * x, z: WRECK.z - c * z + s * x }; }

/* The boards of the stern, seen by somebody who stands in front of them: rows from the ground up, and in every row a piece from `v0` to `v1` (metres, 0 = the middle, to the right). */
export const ROW = 0.36, LOW = -0.75, SIGN = { y: 0.66, r: 0.62 };
export type Strip = [row: number, v0: number, v1: number];
/** Half as wide as the stern is in this row. */
const half = (row: number) => 1.18 + Math.min(1, (row * ROW) / 2.2) * 0.52;
/** Where the boards broke. */
const CUT = [-0.9, -0.2, -0.42, 0.1, -0.14, 0.32, 0.24, 1.0];
/** The half that still stands, and the three pieces that are gone. */
export const STANDS: Strip[] = CUT.map((c, r) => [r, c, half(r)]);
export type PieceId = 'low' | 'middle' | 'high';
export const PIECES: Record<PieceId, Strip[]> = { low: [1, 2].map((r) => [r, -half(r), CUT[r]]), middle: [3, 4].map((r) => [r, -half(r), CUT[r]]), high: [5, 6].map((r) => [r, -half(r) + (r - 5) * 0.4, CUT[r]]) };
/** Where they lie, and how they are turned. */
export const LIE: Record<PieceId, { x: number; z: number; turn: number }> = { low: { x: 61.9, z: -143.2, turn: 0.7 }, middle: { x: 50.2, z: -144.4, turn: 2.3 }, high: { x: 69.4, z: -140.8, turn: -0.9 } };
/** The piece of the mast: from where to where. */
const MAST = [{ x: 53.6, z: -136.4 }, { x: 48.4, z: -139.9 }];

/** Bleached by salt and sun: paler than the painted boards of the houses. */
function pale(g: THREE.Group): THREE.Group { g.traverse((o) => { const c = o instanceof THREE.Mesh && (o.geometry as THREE.BufferGeometry).attributes.color; if (c) for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * 1.7, c.getY(i) * 2.3, c.getZ(i) * 2.7); }); return g; }

export class Wreck {
  readonly group = new THREE.Group(); /** The carved boards of the stern look inland. */ readonly sign: THREE.Vector3; readonly foot: number; /** From the plan of the ship (z = to the bow, y = above the sea) to the island. */ readonly plan: THREE.Matrix4; /** Boards that somebody can put a sheet of paper on: which way they look. */ readonly face: THREE.Vector3; /** The strong post at her stern, for a rope. */ readonly post: THREE.Vector3; private ink: THREE.MeshLambertMaterial; private heap: THREE.Mesh; private heapAt: THREE.Vector3; private lying = {} as Record<PieceId, THREE.Group>; private put = {} as Record<PieceId, THREE.Group>;
  constructor(g: Ground) {
    const W = WRECK, m = new Mason(), land = (x: number, z: number) => { const p = onShip(x, z); return Math.max(g.land(p.x, p.z), -0.9); }, y0 = (this.foot = land(0, 0)), at = new THREE.Matrix4().compose(new THREE.Vector3(W.x, 0, W.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -W.turn), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeRotationY(Math.PI));
    this.plan = at; const dark = (i: number, k = 1) => ({ grain: 'dark' as const, tint: DARK[((i % 4) + 4) % 4], shade: k ? 0.25 : 0 });                                       // here z goes to the bow, and x to her left side
    // the keel: one long beam, here and there under the sand, and it breaks where the rocks lie on it. Beside it the last stumps of the ribs, no higher than a foot
    m.frame(at); for (let i = 0; i < 6; i++) { const a = 0.5 + i * 1.62, b = a + 1.66, bump = (k: number) => 0.2 + Math.sin(k * 1.9) * 0.11 - (k > 12 ? 0.1 : 0), up = (z: number) => land(0, z) + bump(z) - 0.17; m.beam(0, up(a), a, 0, up(b), b, 0.34, 0.36, dark(i)); const p = onShip(0, (a + b) / 2); if (bump((a + b) / 2) > 0.12) g.addDeck({ x: p.x, z: p.z, w: 0.34, d: 1.66, turn: -W.turn, y: up((a + b) / 2) + 0.17, solid: true }); }
    for (const [i, u] of [0.16, 0.27, 0.38, 0.5, 0.6, 0.71].entries()) for (const s of [-1, 1]) { const q = chance(i * 17 + (s > 0 ? 5 : 0)); if (q > 0.84) continue; const z = u * W.long + (q - 0.5) * 0.5, w = beam(u) * (0.78 + q * 0.16), y = land(-s * w, z); m.beam(s * (w - 0.16), y - 0.45, z, s * (w + 0.1 * q), y + 0.1 + q * 0.3, z + (q - 0.5) * 0.3, 0.17, 0.2, dark(i)); }
    // a piece of the mast, thrown aside, with an iron ring that is almost gone
    { const [A, B] = MAST, y = (p: { x: number; z: number }) => g.land(p.x, p.z), rod = (r0: number, r1: number, k0: number, k1: number, c: string) => { const a = new THREE.Vector3(A.x, y(A) + 0.1, A.z), b = new THREE.Vector3(B.x, y(B) + 0.02, B.z), p = a.clone().lerp(b, k0), q = a.clone().lerp(b, k1), geo = new THREE.CylinderGeometry(r1, r0, p.distanceTo(q), 14); geo.userData.own = true; const o = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: c })); o.position.copy(p).lerp(q, 0.5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.sub(p).normalize()); o.castShadow = o.receiveShadow = true; this.group.add(o); }; rod(0.2, 0.155, 0, 1, '#8B7F72'); rod(0.215, 0.21, 0.2, 0.23, '#4B3A31');
      m.frame(null); for (let i = 0; i < 5; i++) { const a = i * 1.3, r = 0.1; m.beam(A.x + Math.cos(a) * 0.04, y(A) + 0.1 + Math.sin(a) * r, A.z + Math.cos(a) * r, A.x + 0.35 + chance(i) * 0.3, y(A) + 0.12 + Math.sin(a) * r, A.z + 0.22 + Math.cos(a) * r, 0.05, 0.08, dark(i, 0)); }
      const mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2; g.addWall({ x: mx, z: mz, w: Math.hypot(B.x - A.x, B.z - A.z), d: 0.3, turn: -Math.atan2(B.z - A.z, B.x - A.x), y: -2, y1: y(A) + 0.25 }); }
    // the stern: what still stands leans back and to the side, and only its corner post is as strong as it was
    const back = at.clone().multiply(new THREE.Matrix4().makeTranslation(0, y0, 0)).multiply(new THREE.Matrix4().makeRotationZ(0.07)).multiply(new THREE.Matrix4().makeRotationX(0.2)).multiply(new THREE.Matrix4().makeRotationY(Math.PI)); m.frame(back);
    m.beam(1.3, -0.8, -0.02, 1.82, 2.6, -0.02, 0.24, 0.24, dark(1)); m.beam(0.2, 1.48, -0.13, 1.72, 1.5, -0.13, 0.12, 0.14, dark(0)); this.post = new THREE.Vector3(1.72, 1.95, 0).applyMatrix4(back); this.group.add(pale(m.build()));
    const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d')!; drawSign(q, 128, 128, 124, '#fff'); const tex = new THREE.CanvasTexture(c); this.ink = new THREE.MeshLambertMaterial({ map: tex, transparent: true, color: '#3A2A20', polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false });
    const stands = this.boards(STANDS, 1); stands.applyMatrix4(back); this.group.add(stands); this.face = new THREE.Vector3(0, 0, 1).transformDirection(back); this.sign = new THREE.Vector3(0, SIGN.y, 0.07).applyMatrix4(back);
    for (const id of Object.keys(PIECES) as PieceId[]) {
      const p = (this.put[id] = this.boards(PIECES[id], 3)); p.applyMatrix4(back); p.visible = false; const l = (this.lying[id] = this.boards(PIECES[id], 3)), L = LIE[id], [r0] = PIECES[id][0], mid = new THREE.Vector3(0.75, -(LOW + (r0 + 1) * ROW), 0), h = Math.max(0, g.land(L.x, L.z));
      l.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(L.x, h + 0.06, L.z), new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2 + 0.22, 0, L.turn, 'YXZ')), new THREE.Vector3(1, 1, 1)).multiply(new THREE.Matrix4().makeTranslation(mid.x, mid.y, 0))); this.group.add(p, l);
    }
    g.addWall({ x: W.x, z: W.z, w: 3.4, d: 0.7, turn: -W.turn, y: y0 - 2, y1: y0 + 1.6 });
    // the wind has heaped the sand over the lower half of the boards
    const geo = new THREE.SphereGeometry(1, 26, 12, 0, Math.PI * 2, 0, Math.PI / 2); geo.userData.own = true; const p = geo.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getX(i), p.getZ(i)), k = 1 + Math.sin(a * 3 + 1) * 0.13 + Math.sin(a * 5) * 0.06, y = p.getY(i); p.setXYZ(i, p.getX(i) * k, y ** 2.1 * (1 + Math.sin(p.getX(i) * 5 + 1) * 0.12), p.getZ(i) * k); } geo.computeVertexNormals();
    const h = onShip(0, -0.2); this.heapAt = new THREE.Vector3(h.x, y0 - 0.12, h.z); this.heap = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: '#D3BC8E' })); this.heap.rotation.y = -W.turn; this.heap.receiveShadow = this.heap.castShadow = true; this.group.add(this.heap); this.dug(0);
  }
  /** Thick boards, broken where the strips end, with their part of the carved lines on the front. */
  private boards(l: Strip[], seed: number): THREE.Group {
    const m = new Mason(), out = new THREE.Group(), P: number[] = [], U: number[] = [], I: number[] = [];
    for (const [r, v0, v1] of l) {
      const y = LOW + r * ROW, n = 3, d = ROW / n; for (let i = 0; i < n; i++) { const q = (k: number) => (chance(r * 31 + i * 7 + k) - 0.5) * 0.13, inner = Math.abs(v0) < Math.abs(v1), a = v0 + (inner ? q(1) : 0), b = v1 + (inner ? 0 : q(1)); m.box('wood', a, y + i * d, -0.06, b, y + (i + 1) * d - (i === n - 1 ? 0.018 : 0), 0.06, { tint: DARK[(r + seed) % 4] }); }
      const s0 = Math.max(v0 + 0.05, -SIGN.r), s1 = Math.min(v1 - 0.05, SIGN.r), t0 = Math.max(y, SIGN.y - SIGN.r), t1 = Math.min(y + ROW - 0.018, SIGN.y + SIGN.r); if (s1 <= s0 || t1 <= t0) continue;
      const b = P.length / 3, u = (v: number) => 0.5 + v / (2 * SIGN.r * (128 / 124)); for (const [v, t] of [[s0, t0], [s1, t0], [s1, t1], [s0, t1]]) { P.push(v, t, 0.066); U.push(u(v), u(t - SIGN.y)); } I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    out.add(pale(m.build())); if (I.length) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); const s = new THREE.Mesh(g, this.ink); s.receiveShadow = true; out.add(s); } return out;
  }
  /** Somebody has picked this piece up. */
  take(id: PieceId) { this.lying[id].visible = false; }
  /** All the pieces are back in their place. */
  mend() { for (const id of Object.keys(PIECES) as PieceId[]) { this.take(id); this.put[id].visible = true; } }
  /** The carved lines: worn by salt and sand (0), or black with coal (1). */
  clear(k: number) { this.ink.color.set('#3A2A20').lerp(new THREE.Color('#0B0705'), k); }
  /** 0 = the sand covers the boards up to the middle, 1 = they are free. */
  dug(k: number) { this.heap.visible = k < 0.99; this.heap.position.copy(this.heapAt).setY(this.heapAt.y - k * 0.35); this.heap.scale.set(3 - k * 0.6, Math.max(0.01, 1.2 * (1 - k)), 2 - k * 0.4); }
}
