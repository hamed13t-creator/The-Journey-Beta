/** The hull of the family's wooden boats as a shape: every point of its skin, its colours, a hole, a board over the hole, and how water stands in it. The bow points to +z. */
import * as THREE from 'three';
import { BOX, M, add, bake, grp, part } from '../island/kit';

export const LONG = 5; const WIDE = 1.75;
/** The hull in sections from stern (0) to bow (1): half its width, the height of its edge, the depth of its keel. */
const section = (u: number) => ({ w: (WIDE / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.27 + u * 0.73)), 0.62) * (u > 0.985 ? 0.05 : 1), edge: 0.56 + Math.pow(Math.abs(u - 0.42) * 1.6, 2.2) * 0.42, keel: -0.3 + Math.pow(u, 5) * 0.42 });
/** Half the width inside the hull at the height of the floor boards. */
export const inner = (z: number) => { const { w, edge, keel } = section(z / LONG + 0.5), v = Math.pow(Math.max(0, 0.085 - keel) / (edge - keel), 1 / 1.6); return w * Math.pow(v, 0.55); };
/** A point on the outside of the hull: from the stern (u = 0) to the bow, from the keel (v = 0) to the edge, on one side (s = -1 or 1). */
export const skin = (u: number, v: number, s: number): [number, number, number] => { const { w, edge, keel } = section(u); return [s * w * Math.pow(v, 0.55), keel + (edge - keel) * Math.pow(v, 1.6), (u - 0.5) * LONG]; };
const FAMILY: [number, number, string][] = [[0, 0.16, '#7A3A2C'], [0.16, 0.32, '#7A3A2C'], [0.32, 0.5, '#2F6A73'], [0.5, 0.7, '#2F6A73'], [0.7, 0.9, '#EADFC3'], [0.9, 1, '#6B4A2E']];
export function hull(BANDS = FAMILY): THREE.BufferGeometry {
  const P: number[] = [], C: number[] = [], I: number[] = [], S = 18, c = new THREE.Color();
  const at = (i: number, v: number, s: number) => skin(i / S, v, s);
  for (const [v0, v1, col] of BANDS) {                             // every board has its own points, so that the colours have sharp edges
    c.set(col);
    for (const s of [-1, 1]) { const base = P.length / 3; for (let i = 0; i <= S; i++) for (const v of [v0, v1]) { P.push(...at(i, v, s)); C.push(c.r, c.g, c.b); } for (let i = 0; i < S; i++) { const a = base + i * 2; if (s > 0) I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } }
    const t = P.length / 3; for (const s of [-1, 1]) for (const v of [v0, v1]) { P.push(...at(0, v, s)); C.push(c.r, c.g, c.b); } I.push(t, t + 1, t + 2, t + 1, t + 3, t + 2);      // the flat stern
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true; return g;
}
/** A hole with a torn edge in the side of the hull, and the ends of the broken boards around it. `sawn` = somebody has cut the splinters away. */
export function breach(s: number, sawn = false): THREE.Group {
  const g = grp(), n = 16, P: number[] = [], I: number[] = [], out = (u: number, v: number, k: number) => { const [x, y, z] = skin(u, v, s); return [x + s * k, y, z]; }, rim = (i: number, r: number): [number, number] => { const a = (i / n) * Math.PI * 2; return [0.6 + Math.cos(a) * 0.052 * r, 0.66 + Math.sin(a) * 0.25 * r]; };
  P.push(...out(0.6, 0.66, 0.012)); for (let i = 0; i < n; i++) { P.push(...out(...rim(i, i % 2 ? 0.72 + (i % 3) * 0.12 : sawn ? 1 : 1.12 + (i % 5) * 0.09), 0.012)); I.push(0, 1 + (s > 0 ? (i + 1) % n : i), 1 + (s > 0 ? i : (i + 1) % n)); }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setIndex(I); q.computeVertexNormals(); q.userData.own = true; g.add(new THREE.Mesh(q, new THREE.MeshBasicMaterial({ color: '#0F0B08', side: THREE.DoubleSide })));
  if (sawn) return g; const chips = part(grp()); for (let i = 0; i < n; i += 2) { const a = new THREE.Vector3(...(out(...rim(i, 1.6), 0.02) as [number, number, number])), b = new THREE.Vector3(...(out(...rim(i, 0.55), 0.05 + (i % 3) * 0.05) as [number, number, number])), c = add(BOX(0.035, 0.018, a.distanceTo(b)), M(i % 4 ? '#D9B98A' : '#B98F62'), 0, 0, 0, chips); c.position.copy(a).add(b).multiplyScalar(0.5); c.lookAt(b); } g.add(bake(chips)); return g;
}
/** An unseen lid over the inside of the hull: the sea is drawn after it, so no wave ever stands inside the boat. */
export function lid(): THREE.Mesh {
  const P: number[] = [], I: number[] = [], S = 18; for (let i = 0; i <= S; i++) { const { w, edge } = section(i / S), z = (i / S - 0.5) * LONG; P.push(-w * 0.97, edge - 0.05, z, w * 0.97, edge - 0.05, z); if (i < S) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; return m;
}

/** A board that is bent over the side of the hull: its middle, its size along the boat and up the side (0..1), and how far it stands off. */
export function plank(u: number, v: number, w: number, h: number, s: number, off = 0.03): THREE.BufferGeometry {
  const N = 6, K = 4, P: number[] = [], I: number[] = [], at = (i: number, j: number, o: number) => { const [x, y, z] = skin(u + (i / N - 0.5) * w, Math.min(1, Math.max(0, v + (j / K - 0.5) * h)), s); return [x + s * o, y, z]; }, quad = (a: number[], b: number[], c: number[], d: number[]) => { const k = P.length / 3; P.push(...a, ...b, ...c, ...d); if (s > 0) I.push(k, k + 1, k + 2, k, k + 2, k + 3); else I.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) quad(at(i + 1, j, off), at(i, j, off), at(i, j + 1, off), at(i + 1, j + 1, off));
  for (let i = 0; i < N; i++) { quad(at(i, 0, off), at(i + 1, 0, off), at(i + 1, 0, 0), at(i, 0, 0)); quad(at(i + 1, K, off), at(i, K, off), at(i, K, 0), at(i + 1, K, 0)); }
  for (let j = 0; j < K; j++) { quad(at(0, j + 1, off), at(0, j, off), at(0, j, 0), at(0, j + 1, 0)); quad(at(N, j, off), at(N, j + 1, off), at(N, j + 1, 0), at(N, j, 0)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true; return g;
}
/** A round spot on the side of the hull with an uneven edge, as a brush leaves it. */
export function blot(u: number, v: number, ru: number, rv: number, s: number, off: number): THREE.BufferGeometry {
  const n = 12, P: number[] = [], I: number[] = [], at = (a: number, b: number, o: number) => { const [x, y, z] = skin(a, Math.min(1, b), s); P.push(x + s * o, y, z); }; at(u, v, off + 0.008); for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, r = 0.8 + ((i * 7) % 5) * 0.09; at(u + Math.cos(a) * ru * r, v + Math.sin(a) * rv * r, off); I.push(0, 1 + (s > 0 ? (i + 1) % n : i), 1 + (s > 0 ? i : (i + 1) % n)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true; return g;
}
/** The water that stands in the boat up to this height. */
export function waterline(y: number): THREE.BufferGeometry {
  const P: number[] = [], I: number[] = [], S = 18; for (let i = 0; i <= S; i++) { const { w, edge, keel } = section(i / S), k = Math.min(1, Math.max(0, (y - keel) / (edge - keel))), a = w * Math.pow(k, 0.55 / 1.6) * 0.97, z = (i / S - 0.5) * LONG; P.push(-a, y, z, a, y, z); if (i < S) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true; return g;
}
