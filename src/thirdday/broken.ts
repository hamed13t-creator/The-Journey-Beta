/** Half of a small sailing boat that a rock has broken in two: the stern lies on its side, boards and ribs stick out. The break looks to +z. */
import * as THREE from 'three';
import { BOX, CYL, M, add, bake, grp } from '../island/kit';
import { LONG, hull, skin } from '../crossing/hull';

const BLUE: [number, number, string][] = [[0, 0.16, '#5A4636'], [0.16, 0.32, '#6B5542'], [0.32, 0.5, '#2F6FA6'], [0.5, 0.7, '#3A7FB8'], [0.7, 0.9, '#E9EEF0'], [0.9, 1, '#6B4A2E']];
const EDGE = 0.4, torn = (z: number, y: number, x: number) => z < EDGE + Math.sin(y * 23 + (x > 0 ? 2 : 0)) * 0.3 + Math.sin(y * 9) * 0.16;
export function brokenBoat(): THREE.Group {
  const g = grp(), wood = M('#8A6B4C'), pale = M('#D2B48C'), raw = hull(BLUE).toNonIndexed(), p = raw.attributes.position, c = raw.attributes.color, P: number[] = [], C: number[] = [];
  // small triangles first, so that the break is ragged and not in steps of a whole board
  const cut = (a: number[], b: number[], d: number[], n: number) => { if (n) { const m = (u: number[], v: number[]) => u.map((q, i) => (q + v[i]) / 2), ab = m(a, b), bd = m(b, d), da = m(d, a); cut(a, ab, da, n - 1); cut(ab, b, bd, n - 1); cut(da, bd, d, n - 1); cut(ab, bd, da, n - 1); return; } if ([a, b, d].every((q) => torn(q[2], q[1], q[0]))) for (const q of [a, b, d]) { P.push(q[0], q[1], q[2]); C.push(q[3], q[4], q[5]); } };
  const v = (i: number) => [p.getX(i), p.getY(i), p.getZ(i), c.getX(i), c.getY(i), c.getZ(i)]; for (let i = 0; i < p.count; i += 3) cut(v(i), v(i + 1), v(i + 2), 2);
  const h = new THREE.BufferGeometry(); h.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); h.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); h.computeVertexNormals(); h.userData.own = true;
  const shell = new THREE.Mesh(h, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })); shell.castShadow = shell.receiveShadow = true; g.add(shell);
  const parts = grp(); g.add(parts);
  const stick = (a: THREE.Vector3, b: THREE.Vector3, w: number, m: THREE.Material) => { const o = add(BOX(w, w * 0.5, a.distanceTo(b)), m, 0, 0, 0, parts); o.position.copy(a).add(b).multiplyScalar(0.5); o.lookAt(b); };
  for (const z of [-1.7, -1.1, -0.5, 0.1]) for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const at = (q: number) => new THREE.Vector3(...skin(z / LONG + 0.5, q, s)).multiply(new THREE.Vector3(0.95, 1, 1)); stick(at(0.06 + k * 0.23), at(0.06 + (k + 1) * 0.23), 0.07, wood); }
  for (let i = 0; i < 9; i++) { const s = i % 2 ? 1 : -1, q = 0.2 + ((i * 37) % 70) / 100, a = new THREE.Vector3(...skin(0.5, q, s)), b = a.clone().add(new THREE.Vector3(s * 0.08 * (i % 3), (i % 4) * 0.05 - 0.06, 0.75 + (i % 3) * 0.28)); stick(a, b, 0.09, i % 3 ? pale : wood); }
  add(BOX(1.45, 0.06, 0.34), wood, 0, 0.42, -1.55, parts); add(BOX(1.45, 0.06, 0.34), wood, 0, 0.42, -0.3, parts); add(BOX(0.05, 0.75, 0.3), M('#5B3F28'), 0, 0.12, -2.62, parts);
  const mast = add(CYL(0.045, 0.057, 2.6, 10), wood, 0.9, 0.5, 0.6, parts); mast.rotation.set(1.35, 0, 0.5); bake(parts); return g;
}
