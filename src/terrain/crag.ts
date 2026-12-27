/**
 * A black wall in the foot of the big mountain: lava that cooled into columns with six sides, higher than three people. On
 * top of it lies a shelf, and at the back of the shelf rocks that fell on each other, with one small hole between them.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Mason } from '../stage/mason';
import { chance, plantsOf } from '../stage/outdoors';
import type { Ground } from './ground';

/** The foot of the wall (x east, z south; it faces north), and how far its top reaches to both sides. */
export const CRAG = { x: 42, z: -113, wide: 6.6 };
/** The small hole at the back of the shelf, and where somebody stands in front of it. */
export const HOLE = { x: 38.6, z: -106.9 }, BEFORE = { x: 38.7, z: -109.4 };
/** What the hands find on the way up: rows from the ground to the top. `dx` = beside the middle of the way, `up` = above the ground (metres). */
export interface Grip { id: string; row: number; dx: number; up: number; loose?: boolean }
const WAY_X = 40.4;
export const GRIPS: Grip[] = [
  { id: 'a1', row: 0, dx: -0.75, up: 1.15, loose: true }, { id: 'a2', row: 0, dx: 0.35, up: 1.05 },
  { id: 'b1', row: 1, dx: -0.35, up: 2.2 }, { id: 'b2', row: 1, dx: 0.85, up: 2.3, loose: true },
  { id: 'c1', row: 2, dx: -1.0, up: 3.35, loose: true }, { id: 'c2', row: 2, dx: 0.1, up: 3.45, loose: true }, { id: 'c3', row: 2, dx: 0.95, up: 3.3 },
  { id: 'd1', row: 3, dx: 0.3, up: 4.5 }, { id: 'd2', row: 3, dx: 1.3, up: 4.4, loose: true },
];
export const ROWS = 4;
const LOOSE = GRIPS.filter((q) => q.loose), one = new THREE.Object3D();
const R = 0.25, c = new THREE.Color();
/** A column with six sides from `y0` to `y1`, in `tint`. */
function column(x: number, y0: number, y1: number, z: number, r: number, tint: string, k: number, lean = 0): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(r, r, y1 - y0, 6, 1).toNonIndexed(); g.rotateX(lean); g.rotateZ(lean * 0.7); g.translate(x, (y0 + y1) / 2, z); g.computeVertexNormals(); const C: number[] = [], p = g.attributes.position;
  for (let q = 0; q < p.count; q++) { c.set(tint).multiplyScalar(k * (0.6 + 0.4 * Math.min(1, Math.max(0, p.getY(q)) / 1.4))); C.push(c.r, c.g, c.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g;
}

export class Crag {
  readonly group = new THREE.Group(); /** The ground at its foot, and the shelf. */ readonly foot: number; readonly top: number; private loose: THREE.InstancedMesh; /** Loose stones, ferns and the hole: nobody sees them from far away. */ readonly near = new THREE.Group();
  constructor(g: Ground) {
    const F = (this.foot = g.land(CRAG.x, CRAG.z - 3)), T = (this.top = g.land(CRAG.x, CRAG.z + 3)), high = T - F, stone = new THREE.MeshLambertMaterial({ vertexColors: true }), list: THREE.BufferGeometry[] = [], n = Math.ceil((CRAG.wide * 2) / (R * 1.76));
    for (let row = 0; row < 3; row++) for (let i = 0; i <= n; i++) {
      const x = -CRAG.wide + i * R * 1.76 + (row % 2) * R * 0.88, q = chance(i * 3 + row * 41), low = Math.abs(x + CRAG.x - WAY_X) < 1.7, h = row === 0 ? (low ? 0.3 + q * 0.4 : 0.4 + q ** 2 * high * 0.8) : row === 1 ? high * (low ? 0.94 : 0.62 + q * 0.4) : high + 0.08 + q * 0.22;
      list.push(column(x, -0.8, h, -0.35 + row * R * 1.5 + (chance(i + row * 9) - 0.5) * 0.1, R * (row === 2 ? 1.12 : 0.99), '#8C857D', 0.8 + q * 0.4 - row * 0.05, (q - 0.5) * 0.05));
    }
    // what one can hold on to: short pieces that stand out; the loose ones are lighter, and a crack goes around them
    for (const q of GRIPS) { const x = WAY_X - CRAG.x + q.dx, z = -0.5; if (!q.loose) list.push(column(x, q.up - 0.42, q.up, z, 0.27, '#8C857D', 1.12)); }
    this.loose = new THREE.InstancedMesh(mergeGeometries([column(0, -0.36, -0.1, 0, 0.26, '#B9AE9C', 1.1), column(0.03, -0.07, 0, 0, 0.25, '#C6BBA8', 1.15, 0.12)]), stone, LOOSE.length); this.loose.frustumCulled = false; this.loose.castShadow = true; this.near.add(this.loose); this.group.add(this.near); for (const q of LOOSE) this.drop(q.id, 0);
    const wall = new THREE.Mesh(mergeGeometries(list), stone); wall.position.set(CRAG.x, F, CRAG.z); wall.castShadow = wall.receiveShadow = true; this.group.add(wall);
    // the hole: dark, low, and a big stone lies over it
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.62, 18), new THREE.MeshBasicMaterial({ color: '#07090A' })); dark.position.set(HOLE.x, T + 0.42, HOLE.z - 0.1); dark.rotation.y = Math.PI; dark.scale.set(1, 0.86, 1);
    this.near.add(dark, plantsOf([{ m: 'rock2', x: HOLE.x - 0.1, y: T + 0.62, z: HOLE.z + 0.55, ry: 0.7, s: 3.7, tint: new THREE.Color(1.75, 1.65, 1.5) }, { m: 'rock1', x: HOLE.x + 0.9, y: T - 0.1, z: HOLE.z - 0.45, ry: 2.2, s: 0.8, tint: new THREE.Color(1.75, 1.65, 1.5) }, { m: 'fern', x: HOLE.x - 1.05, y: T, z: HOLE.z - 0.9, ry: 1, s: 1.1 }, { m: 'fern', x: HOLE.x + 1.5, y: T, z: HOLE.z - 0.9, ry: 3, s: 0.9 }]));
    const m = new Mason(); m.frame(new THREE.Matrix4().makeTranslation(CRAG.x, F, CRAG.z).multiply(new THREE.Matrix4().makeRotationY(Math.PI))); for (const [x, y, s] of [[-4.6, high + 0.1, 1.1], [4.4, high, 1], [-3.2, high - 0.2, 0.8]]) m.part('vine1', x, y, 0.62, 0, s, '#B9C79A'); this.group.add(m.build());
    g.addWall({ x: CRAG.x, z: CRAG.z + 0.35, w: CRAG.wide * 2 + 1, d: 1.7, turn: 0, y: F - 2, y1: T - 0.4 }); g.addWall({ x: HOLE.x, z: HOLE.z + 0.9, w: 3, d: 1.4, turn: 0, y: T - 1, y1: T + 3 });
  }
  /** Where a hand (or a foot) finds this stone. */
  at(q: Grip): THREE.Vector3 { return new THREE.Vector3(WAY_X + q.dx, this.foot + q.up, CRAG.z - 0.5); }
  /** A loose stone on its way down: `k` = how far (0..1). */
  drop(id: string, k: number) {
    const i = LOOSE.findIndex((g) => g.id === id), q = LOOSE[i]; one.position.set(WAY_X + q.dx, k ? this.foot + 0.1 + (q.up - 0.1) * (1 - k * k) : this.foot + q.up, CRAG.z - 0.5 - k * 1.1); one.rotation.set(-k * 5, 0, 0.16); one.updateMatrix();
    this.loose.setMatrixAt(i, one.matrix); this.loose.instanceMatrix.needsUpdate = true;
  }
}
