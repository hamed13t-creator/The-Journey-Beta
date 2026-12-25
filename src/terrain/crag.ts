/**
 * A curved rock in the foot of the big mountain: old lava that bends over like a wave, with black six-sided columns
 * under it. It faces north (-z).
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Mason } from '../stage/mason';
import type { Wall } from './ground';

/** Where it stands (x east, z south). */
export const CRAG = { x: 42, z: -113 };
/** Every ring of the rock, from the inside out to the slope: half its width, its height, how far out it lies, how rough it is, how light. */
const RINGS: [number, number, number, number, number][] = [[1.95, 3.35, -2.2, 0.1, 0.2], [2.0, 3.45, -1.1, 0.16, 0.3], [2.1, 3.6, -0.3, 0.16, 0.5], [2.35, 3.9, 0.42, 0.2, 0.85], [2.9, 4.5, 0.62, 0.34, 1], [3.6, 5.2, 0.35, 0.46, 1.04], [4.3, 5.9, -0.5, 0.5, 1.04], [4.8, 6.4, -1.9, 0.5, 1], [5.1, 6.8, -3.9, 0.4, 1], [5.1, 7.2, -6.5, 0.3, 1]];
const rough = (a: number, b: number) => { const f = (x: number, y: number) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s) - 0.5; }, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, k = (t: number) => t * t * (3 - 2 * t); return (f(i, j) * (1 - k(u)) + f(i + 1, j) * k(u)) * (1 - k(v)) + (f(i, j + 1) * (1 - k(u)) + f(i + 1, j + 1) * k(u)) * k(v); };

function rock(floor: number, uv: (x: number, z: number) => [number, number]): THREE.BufferGeometry {
  const N = 30, P: number[] = [], C: number[] = [], U: number[] = [], I: number[] = [];
  RINGS.forEach(([w, h, out, r, light], k) => {
    for (let i = 0; i <= N + 2; i++) {
      const foot = i === 0 || i === N + 2, a = (Math.min(N, Math.max(0, i - 1)) / N) * Math.PI, bump = r * (rough(i * 0.42 + 3, k * 1.3) * 1.5 + rough(i * 1.1, k * 2.7 + 9) * 0.9), c = Math.cos(a), s = Math.pow(Math.sin(a), 0.72);
      const x = c * (w + bump) * (Math.abs(c) > 0.9 ? 1.05 : 1), y = foot ? -1.4 : s * (h + bump * 1.2), z = out + (k > 2 ? bump * 0.9 : 0), wx = CRAG.x - x, wz = CRAG.z - z;
      P.push(wx, floor + y, wz); const dim = light * (0.93 + rough(i * 0.7, k + 20) * 0.22); C.push(dim, dim * 0.985, dim * 0.96); U.push(...uv(wx, Math.max(wz, CRAG.z + 1.2)));
      if (k && i) { const q = k * (N + 3) + i, p = q - N - 3; I.push(p - 1, p, q, p - 1, q, q - 1); }
    }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g;
}

/** Black lava that cooled slowly breaks into columns with six sides. Here they stand close together under the bend. */
function columns(): THREE.Mesh {
  const list: THREE.BufferGeometry[] = [], R = 0.25, c = new THREE.Color();
  for (let row = 0; row < 3; row++) for (let i = -7; i <= 7; i++) {
    const x = i * R * 1.76 + (row % 2) * R * 0.88, n = rough(i * 3.7 + 11, row * 5.3), h = row === 0 ? 0.35 + Math.abs(n) * 3.4 + Math.abs(x) * 0.25 : row === 1 ? 2.1 + n * 3.2 + Math.abs(x) * 0.2 : 4.4; if (Math.abs(x) > 2.5) continue;
    const g = new THREE.CylinderGeometry(row === 2 ? R * 1.12 : R * 0.985, row === 2 ? R * 1.12 : R, h + 0.6, 6, 1).toNonIndexed(); g.rotateX(rough(i, row + 40) * 0.05); g.rotateZ(rough(i, row + 50) * 0.05); g.translate(x, h / 2 - 0.3, -0.3 - row * R * 1.5 + rough(i, row + 9) * 0.16);
    g.computeVertexNormals(); const k = 0.85 + rough(i * 1.9, row + 70) * 0.7, C: number[] = [], p = g.attributes.position; for (let q = 0; q < p.count; q++) { c.set('#8C857D').multiplyScalar(k * (0.55 + 0.45 * Math.min(1, Math.max(0, p.getY(q)) / 1.2)) * (1 - row * 0.12)); C.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); list.push(g);
  }
  const m = new THREE.Mesh(mergeGeometries(list), new THREE.MeshLambertMaterial({ vertexColors: true })); m.castShadow = m.receiveShadow = true; return m;
}

export function buildCrag(floor: number, stone: THREE.Material, uv: (x: number, z: number) => [number, number]): { group: THREE.Group; walls: Wall[] } {
  const group = new THREE.Group(), crag = new THREE.Mesh(rock(floor, uv), stone); crag.castShadow = crag.receiveShadow = true; const black = columns(); black.position.set(CRAG.x, floor, CRAG.z); black.rotation.y = Math.PI; group.add(crag, black);
  const m = new Mason(); m.frame(new THREE.Matrix4().makeTranslation(CRAG.x, floor, CRAG.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI)));
  for (const [x, y, z, s] of [[-2.0, 4.1, 0.98, 0.9], [2.1, 3.7, 1.0, 0.75], [0.5, 4.3, 0.85, 0.7]]) m.part('vine1', x, y, z, 0, s, '#B9C79A'); group.add(m.build());
  const w = (x: number, z: number, ww: number, d: number, y1 = 6.4): Wall => ({ x: CRAG.x + x, z: CRAG.z + z, w: ww, d, turn: 0, y: floor - 1, y1: floor + y1 });
  return { group, walls: [w(0, 1.65, 4.4, 2.8), w(-3.45, 2.4, 2.8, 5.6), w(3.45, 2.4, 2.8, 5.6), w(0, 4.6, 5, 2, 7)] };
}
