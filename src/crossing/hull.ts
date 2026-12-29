/** The hull of the family's boat as a shape, with the same numbers as scripts/art/boat.py: every point of its skin, and how water stands in it. The bow points to +z. */
import * as THREE from 'three';

const LONG = 5, WIDE = 1.75;
/** The hull in sections from stern (0) to bow (1): half its width, the height of its edge, the depth of its keel. */
const section = (u: number) => ({ w: (WIDE / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, 0.27 + u * 0.73)), 0.62) * (u > 0.985 ? 0.05 : 1), edge: 0.56 + Math.pow(Math.abs(u - 0.42) * 1.6, 2.2) * 0.42, keel: -0.3 + Math.pow(u, 5) * 0.42 });
/** A point on the outside of the hull: from the stern (u = 0) to the bow, from the keel (v = 0) to the edge, on one side (s = -1 or 1). */
export const skin = (u: number, v: number, s: number): [number, number, number] => { const { w, edge, keel } = section(u); return [s * w * Math.pow(v, 0.55), keel + (edge - keel) * Math.pow(v, 1.6), (u - 0.5) * LONG]; };
/** An unseen lid over the inside of the hull: the sea is drawn after it, so no wave ever stands inside the boat. */
export function lid(): THREE.Mesh {
  const P: number[] = [], I: number[] = [], S = 18; for (let i = 0; i <= S; i++) { const { w, edge } = section(i / S), z = (i / S - 0.5) * LONG; P.push(-w * 0.97, edge - 0.05, z, w * 0.97, edge - 0.05, z); if (i < S) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })); m.renderOrder = 1; return m;
}

/** The water that stands in the boat up to this height. */
export function waterline(y: number): THREE.BufferGeometry {
  const P: number[] = [], I: number[] = [], S = 18; for (let i = 0; i <= S; i++) { const { w, edge, keel } = section(i / S), k = Math.min(1, Math.max(0, (y - keel) / (edge - keel))), a = w * Math.pow(k, 0.55 / 1.6) * 0.97, z = (i / S - 0.5) * LONG; P.push(-a, y, z, a, y, z); if (i < S) { const q = i * 2; I.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true; return g;
}
