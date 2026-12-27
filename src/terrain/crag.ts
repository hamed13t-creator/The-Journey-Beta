/**
 * A wall of rock in the foot of the big mountain, higher than three people, with a shelf on top of it and a wide mouth in the
 * rock behind the shelf. From below it is only one more piece of the mountain: ivy, ferns, and stones that stand out a
 * little. Around the rib to the west lies a second, small one. The rock has an overhang, so it is a body of its own
 * (art/isle-rocks.bin) and not only a height of the ground.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { chance, plantsOf } from '../stage/outdoors';
import type { Ground, Wall } from './ground';
import { groundMaterial } from './surface';

/** The foot of the wall (x east, z south; it faces north), and how far its top reaches to both sides. */
export const CRAG = { x: 42, z: -114, wide: 6.6 };
/** The small hole at the back of the mouth, and where somebody stands in front of it. */
export const HOLE = { x: 40.3, z: -102.7 }, BEFORE = { x: 40.4, z: -105.2 };
/** The small place behind the rib, and the branches that hang in front of it. */
export const NOOK = { x: 20.3, z: -108.4 }, BRANCHES = { x: 23.4, z: -117.4 };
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
const LOOSE = GRIPS.filter((q) => q.loose), one = new THREE.Object3D(), c = new THREE.Color(), FROM = [10, 0, -120];

/** Points and triangles of the rock, leaves of ivy, and the places where something grows, as they come over the network. */
export interface Rocks { points: Uint16Array; faces: Uint32Array; /** Colour of every point. */ paint: Uint8Array; ivy: Uint16Array; /** So many leaves grow on the rock; the others are the curtain over the mouth. */ still: number; sprouts: Uint16Array }
export function rocksOf(b: ArrayBuffer): Rocks {
  const [n, t, l, s, still] = new Uint32Array(b, 0, 5), pad = (k: number) => (k + 3) & ~3, P = 20 + t * 12, I = P + pad(n * 6), S = I + pad(l * 6), L = S + pad(s * 6);
  return { still, faces: new Uint32Array(b, 20, t * 3), points: new Uint16Array(b, P, n * 3), ivy: new Uint16Array(b, I, l * 3), sprouts: new Uint16Array(b, S, s * 3), paint: new Uint8Array(b, L, n * 3) };
}
/** A stone that stands out of the wall: flat on top, broken in front. */
function knob(seed: number): THREE.BufferGeometry {
  const g = new THREE.IcosahedronGeometry(0.3, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], q = 0.82 + chance(Math.round(x * 90) * 7 + Math.round(y * 90) * 13 + Math.round(z * 90) * 29 + seed) * 0.34; p.setXYZ(i, x * q * (1.2 + Math.min(0, y)), Math.min(0.02, y * q * 1.7) - 0.02, z * q * 1.1 + Math.max(0, -y) * 0.55); }
  g.computeVertexNormals(); return g;
}

export class Crag {
  readonly group = new THREE.Group(); readonly rock: THREE.Mesh; /** The ground at its foot, and the shelf. */ readonly foot: number; readonly top: number; private loose: THREE.InstancedMesh; /** Loose stones, ferns and the hole: nobody sees them from far away. */ readonly near = new THREE.Group(); /** What stands behind the branches: from far away nobody can see it. */ readonly behind = new THREE.Group(); private front: number[]; private branches: THREE.Group; private curtain: THREE.InstancedMesh; private strands: [number, number, number][]; private shutBy: Wall;
  constructor(g: Ground, R: Rocks) {
    const F = (this.foot = g.land(CRAG.x, CRAG.z - 3)), T = (this.top = g.land(CRAG.x, CRAG.z + 4)), n = R.points.length / 3, at = (a: Uint16Array, i: number, k: number) => a[i * 3 + k] / 500 + FROM[k], P = new Float32Array(n * 3), C = new Float32Array(n * 3);
    for (let i = 0; i < n * 3; i++) P[i] = at(R.points, Math.floor(i / 3), i % 3);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setIndex(new THREE.BufferAttribute(R.faces, 1)); geo.computeVertexNormals();
    for (let i = 0; i < n; i++) c.setRGB(R.paint[i * 3] / 255, R.paint[i * 3 + 1] / 255, R.paint[i * 3 + 2] / 255, THREE.SRGBColorSpace).toArray(C, i * 3);
    geo.setAttribute('color', new THREE.BufferAttribute(C, 3)); const stone = groundMaterial(); stone.vertexColors = true; const rock = (this.rock = new THREE.Mesh(geo, stone)); rock.castShadow = rock.receiveShadow = true; this.group.add(rock, this.near, this.behind);
    // what one can hold on to stands out of the wall. The loose stones are lighter, and a crack goes around them
    const ray = new THREE.Raycaster(), onWall = (x: number, y: number) => { ray.set(new THREE.Vector3(x, y, CRAG.z - 4), new THREE.Vector3(0, 0, 1)); return ray.intersectObject(rock)[0]?.point.z ?? CRAG.z; }; this.front = GRIPS.map((q) => onWall(WAY_X + q.dx, F + q.up - 0.1));
    const colour = (o: THREE.BufferGeometry, k: number, tint = '#7C736B') => { const m = o.attributes.position.count, q = new Float32Array(m * 3); c.set(tint).multiplyScalar(k); for (let i = 0; i < m; i++) c.toArray(q, i * 3); o.setAttribute('color', new THREE.BufferAttribute(q, 3)); o.deleteAttribute('uv'); return o; };
    this.loose = new THREE.InstancedMesh(mergeGeometries([colour(knob(91), 1, '#8F8475'), colour(knob(91).scale(1.13, 1.08, 0.6).translate(0, 0.005, 0.17), 0.3)]), stone, LOOSE.length); this.loose.frustumCulled = false; this.loose.castShadow = true; this.near.add(this.loose); for (const q of LOOSE) this.drop(q.id, 0);
    // ivy: many small leaves, every one a little different
    const leaf = new THREE.BufferGeometry(); leaf.setAttribute('position', new THREE.Float32BufferAttribute([0, 0.05, 0.02, -0.075, 0.03, 0, -0.045, -0.05, -0.01, 0, -0.1, -0.02, 0.045, -0.05, -0.01, 0.075, 0.03, 0], 3)); leaf.setIndex([0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5]); leaf.computeVertexNormals();
    const green = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), ivy = (from: number, to: number) => { const o = new THREE.InstancedMesh(leaf, green, to - from); for (let j = from; j < to; j++) { const q = chance(j); this.leaf(o, j - from, at(R.ivy, j, 0), at(R.ivy, j, 1), at(R.ivy, j, 2), j); o.setColorAt(j - from, c.set('#3F6B2E').lerp(new THREE.Color('#A3C158'), q * q * (0.55 + 0.45 * Math.sin(at(R.ivy, j, 0) * 3.1 + at(R.ivy, j, 1) * 1.3)))); } o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); this.group.add(o); return o; };
    ivy(0, R.still); this.curtain = ivy(R.still, R.ivy.length / 3); this.strands = Array.from({ length: this.curtain.count }, (_, i) => [0, 1, 2].map((k) => at(R.ivy, R.still + i, k)) as [number, number, number]);
    const small = plantsOf(Array.from({ length: R.sprouts.length / 3 }, (_, i) => { const q = chance(i * 11 + 2); return { m: q < 0.45 ? 'fern' : q < 0.8 ? 'plant' : 'bush', x: at(R.sprouts, i, 0), y: at(R.sprouts, i, 1) - 0.06, z: at(R.sprouts, i, 2), ry: q * 40, s: q < 0.8 ? 0.8 + chance(i) * 0.7 : 0.45 + chance(i) * 0.4 } as const; })); small.traverse((o) => { o.castShadow = false; }); this.group.add(small);
    const dark = new THREE.Mesh(new THREE.CircleGeometry(0.85, 18), new THREE.MeshBasicMaterial({ color: '#07090A' })); dark.position.set(HOLE.x, T + 0.42, HOLE.z + 1.3); dark.rotation.y = Math.PI; this.near.add(dark);
    this.branches = plantsOf(Array.from({ length: 13 }, (_, i) => { const x = BRANCHES.x - 3.1 + (i % 7) * 1.02 + chance(i) * 0.3, z = BRANCHES.z + (i > 6 ? 0.5 : -0.2) + chance(i + 5) * 0.5; return { m: i % 4 === 2 ? 'bushf' : 'bush', x, y: g.land(x, z) + (i > 6 ? 0.75 : -0.15), z, ry: i * 2.1, s: 2.1 + chance(i + 9) * 0.6 }; })); this.group.add(this.branches);
    g.addWall((this.shutBy = { x: BRANCHES.x, z: BRANCHES.z, w: 5.4, d: 1, turn: 0, y: 0, y1: 20 }));
    g.addWall({ x: CRAG.x, z: CRAG.z + 0.35, w: CRAG.wide * 2 + 1, d: 1.7, turn: 0, y: F - 2, y1: T - 0.4 }); g.addWall({ x: HOLE.x, z: HOLE.z + 0.9, w: 3, d: 1.4, turn: 0, y: T - 1, y1: T + 3 });
  }
  /** Where a hand (or a foot) finds this stone. */
  at(q: Grip): THREE.Vector3 { return new THREE.Vector3(WAY_X + q.dx, this.foot + q.up, this.front[GRIPS.indexOf(q)] - 0.1); }
  /** A loose stone on its way down: `k` = how far (0..1). */
  drop(id: string, k: number) {
    const i = LOOSE.findIndex((g) => g.id === id), q = LOOSE[i], p = this.at(q); one.position.set(p.x, k ? this.foot + 0.1 + (q.up - 0.1) * (1 - k * k) : p.y, p.z - k * 1.1); one.rotation.set(-k * 5, 0, 0.12); one.scale.setScalar(1); one.updateMatrix();
    this.loose.setMatrixAt(i, one.matrix); this.loose.instanceMatrix.needsUpdate = true;
  }
  private leaf(o: THREE.InstancedMesh, i: number, x: number, y: number, z: number, seed: number) { const q = chance(seed), w = chance(seed * 3 + 1); one.position.set(x, y, z); one.rotation.set((q - 0.5) * 0.9 + 0.25, Math.PI + (w - 0.5) * 1.5, (chance(seed * 7) - 0.5) * 1.4); one.scale.setScalar(1 + w * 0.9); one.updateMatrix(); o.setMatrixAt(i, one.matrix); }
  /** The curtain over the mouth: 0 = nobody sees that there is one, 1 = two hands hold it open. */
  open(k: number) {
    const X = HOLE.x + 0.3; this.strands.forEach(([x, y, z], i) => { const d = x - X, far = Math.max(0, 1 - Math.abs(d) / 2.6), low = Math.min(1, Math.max(0, (this.top + 3.6 - y) / 1.6)); this.leaf(this.curtain, i, x + k * low * Math.sign(d) * far * 1.5, y, z - k * low * far * 0.25, i + 9000); }); this.curtain.instanceMatrix.needsUpdate = true;
  }
  /** Push the branches aside, and walk through. */
  part() { this.shutBy.y1 = -99; this.branches.visible = false; }
}
