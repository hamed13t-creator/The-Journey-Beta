/** The field next to the old house: the fallen fig tree, one bed with two rows, the pen, a shy goat with her kid, and three hens. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { oldHouse } from '../../island/homestead';
import { CYL, M, SPH, TOR, add, bake, grp } from '../../island/kit';
import { dropNature, type Spot } from '../../island/nature';
import type { Look } from '../../island/people';
import { lighthouse } from '../../island/tower3d';
import { Actor } from '../../stage/actor';
import { Mason } from '../../stage/mason';
import { MORNING, Outdoors, chance, meadow, tufts } from '../../stage/outdoors';
import { partOf } from '../../stage/village';
import type { Rect } from '../../stage/walk';
import type { P } from './rules';

export const ROWS = [0.55, 1.15], PEN = { x: 5.1, z: 1.7, w: 3, d: 2.8, gate: 1.7 }, MUCK = { x: 5.9, z: 2.5 }, BUCKET = { x: -2.1, z: 0.2 }, HEAP = { x: -2.3, z: 1.35 };
export const WEEDS: P[] = [{ x: -0.95, z: 0.5 }, { x: -0.4, z: 1.2 }, { x: 0.15, z: 0.55 }, { x: 0.65, z: 1.15 }, { x: 1.05, z: 0.5 }];
/** Where the goat likes to be when nobody comes too near. */
const MEADOW: P[] = [{ x: -4.4, z: -1.6 }, { x: -3.6, z: 4.4 }, { x: 1.6, z: 4.9 }, { x: -5.6, z: 1.8 }];
const TREE = { from: [-2.9, 0.42, -1.5], to: [1.5, 0.62, -1.9] } as const, HALF = { w: 8, d: 7.5 };

function plants(): Spot[] {
  const out: Spot[] = []; for (let i = 0; i < 40; i++) { const a = -2.4 + (i / 40) * 4.8, r = 12 + chance(i * 3) * 11; out.push({ m: (['tree1', 'pine1', 'tree2', 'bushf', 'tree3'] as const)[i % 5], x: Math.sin(a) * r, y: 0, z: -Math.cos(a) * r, ry: i, s: 1.7 + chance(i * 7) * 1.1 }); }
  // the crown of the fig tree lies on the ground and still has leaves
  for (let i = 0; i < 15; i++) { const a = chance(i * 11) * 6.28, r = 0.2 + chance(i * 13) * 1.15; out.push({ m: 'bush', x: 2.85 + Math.cos(a) * r, y: 0.05 + chance(i * 17) * 1.05, z: -2.0 + Math.sin(a) * r * 0.85, ry: a, s: 0.8 + chance(i * 5) * 0.5, tint: new THREE.Color('#C9D69A') }); }
  for (const [m, x, z, s] of [['bush', -6.6, -2.4, 1.4], ['fern', -3.4, -1.7, 1.1], ['bushf', 7.4, -1.2, 1.3], ['rock2', -4.4, 5.6, 0.7], ['plant', 3.4, 4.6, 1], ['mushroom', -1.7, -1.05, 0.8], ['fern', 0.4, -1.35, 0.9]] as const) out.push({ m, x, y: 0, z, ry: x, s });
  return [...out, ...tufts(420, { w: 9.5, d: 9.5 }, (x, z) => (Math.abs(x) < 1.5 && z > 0.1 && z < 1.6) || (Math.abs(x - PEN.x) < 1.6 && Math.abs(z - PEN.z) < 1.5), 1.25)];
}

/** So many heaps of grain can lie there; the oldest one goes first. */
const HEAPS = 20;

export class FieldYard extends Outdoors {
  readonly goat = Actor.animal('goat', 0.85); readonly kid = Actor.animal('goat', 0.45); readonly hens = [0, 1, 2].map(() => Actor.animal('hen', 0.38));
  readonly weeds: (THREE.Group | null)[] = []; readonly pail = grp(BUCKET.x, 0, BUCKET.z); readonly basket = grp(); readonly eggs: THREE.Object3D[] = []; readonly leaves = grp();
  private heap: THREE.Group; private mulch: THREE.Group; private ridges: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>; private shoots: THREE.InstancedMesh; private seeds: THREE.InstancedMesh; private grains: THREE.InstancedMesh; readonly spread: P[] = [];
  private gate = new THREE.Group(); private gateAt = 0; private gateWant = 0; private closed: Rect = { x: PEN.x - PEN.w / 2, z: PEN.gate, w: 0.16, d: 1.05 }; private tree: THREE.Group; private rock = 0; private soil = { rich: 0, wet: 0 }; carries = false; /** Small steps next to a shy animal. */ private sunAt = 0;

  constructor(look: Look) {
    super(look, { half: HALF, yaw: 0.12, pitch: 0.46, dist: 8.6, y: 0.6, x: [-4.2, 4.4], z: [-0.6, 3.6], fov: [32, 46] }, { hour: MORNING, paint: meadow((x, z) => Math.max(0, 1.15 - Math.max(Math.abs(x) / 1.35, Math.abs(z - 0.85) / 0.78)) * 3 + (Math.abs(x - PEN.x) < 1.5 && Math.abs(z - PEN.z) < 1.4 ? 0.75 : 0) + (Math.hypot(x - 3.1, z - PEN.gate) < 0.6 ? 0.5 : 0), '#8E7350'), plants: plants() });
    const s = this.scene, house = oldHouse([]); house.position.set(-5.4, 0, -11.5); house.rotation.y = 0.35; s.add(house); const door = partOf('door', '#C9A67E'); door.position.set(-3.58, 0, 4.02); door.scale.set(0.95, 1, 1); house.add(door); const tower = lighthouse(); tower.scale.setScalar(4.3); tower.position.set(9.5, 0.6, -27); s.add(tower);
    this.tree = figTree(); s.add(this.tree); this.pen(); s.add(this.gate);
    // the bed: two ridges of earth, bare and grey until somebody works on them
    this.ridges = new THREE.Mesh(ridges(), new THREE.MeshStandardMaterial({ color: '#A58C68', roughness: 1 })); this.ridges.receiveShadow = true; this.ridges.scale.y = 0.01; s.add(this.ridges);
    WEEDS.forEach((w, i) => this.weeds.push(this.plant([{ m: 'plant', x: w.x, y: 0, z: w.z, ry: i, s: 0.75 }, { m: 'grass2', x: w.x + 0.15, y: 0, z: w.z - 0.1, ry: i * 2, s: 1.7 }, { m: 'grass1', x: w.x - 0.14, y: 0, z: w.z + 0.08, ry: i * 3, s: 1.8 }])));
    const litter = (n: number, w: number, d: number, high: number) => { const g = grp(); for (let i = 0; i < n; i++) { const b = add(CYL(0.006, 0.012, 0.26 + chance(i) * 0.2, 4), M(['#8A9A58', '#A3A062', '#6F8349', '#B8A56B'][i % 4]), (chance(i * 3) - 0.5) * w, 0.03 + chance(i * 5) * high, (chance(i * 7) - 0.5) * d, g); b.rotation.set(1.45, chance(i * 9) * 6.28, chance(i * 11), 'YXZ'); } return bake(g) as THREE.Group; };
    this.heap = litter(70, 0.7, 0.6, 0.3); this.heap.position.set(HEAP.x, 0, HEAP.z); this.heap.scale.setScalar(0.001); this.mulch = litter(190, 2.35, 1.15, 0.05); this.mulch.position.set(0, 0.07, 0.85); this.mulch.visible = false; s.add(this.heap, this.mulch);
    const own = (g: THREE.BufferGeometry) => { g.userData.own = true; return g; };
    this.shoots = new THREE.InstancedMesh(own(beanPlant()), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), 60); this.shoots.castShadow = true; this.seeds = new THREE.InstancedMesh(own(new THREE.SphereGeometry(0.028, 7, 6).scale(1.2, 0.75, 1)), new THREE.MeshStandardMaterial({ color: '#D3AC73', roughness: 0.7 }), 60); this.grains = new THREE.InstancedMesh(own(new THREE.SphereGeometry(0.02, 5, 4)), new THREE.MeshStandardMaterial({ color: '#E8C76A', roughness: 0.8 }), 200);
    for (const m of [this.shoots, this.seeds, this.grains]) { m.count = 0; m.frustumCulled = false; s.add(m); }
    // things to carry
    add(CYL(0.17, 0.13, 0.27, 14, true), M('#8A6442', { side: THREE.DoubleSide }), 0, 0.14, 0, this.pail); add(CYL(0.13, 0.13, 0.02, 14), M('#8A6442'), 0, 0.02, 0, this.pail); for (const y of [0.07, 0.22]) add(TOR(0.158 - (0.22 - y) * 0.13, 0.009, 5, 20), M('#5B5A55'), 0, y, 0, this.pail).rotation.x = Math.PI / 2; bake(this.pail); s.add(this.pail);
    add(CYL(0.24, 0.17, 0.22, 12), M('#B08A56'), 0, 0.11, 0, this.basket); add(SPH(0.2, 10, 6), M('#5D4630'), 0, 0.2, 0, this.basket).scale.y = 0.5; bake(this.basket); this.basket.visible = false; s.add(this.basket);
    for (let i = 0; i < 7; i++) { const l = add(SPH(0.07, 6, 4), M(i % 2 ? '#7E9A4E' : '#6E8C45'), (chance(i) - 0.5) * 0.24, 0.04 + chance(i * 3) * 0.16, (chance(i * 5) - 0.5) * 0.12, this.leaves); l.scale.set(1, 0.25, 0.8); l.rotation.set(i, i * 2, 0); } bake(this.leaves); this.leaves.visible = false; this.leaves.position.set(0.12, 1.05, 0.42); this.hero.obj.add(this.leaves);
    for (const [x, z] of [[6.12, 1.22], [5.72, 1.36], [6.02, 1.5]]) { const e = add(SPH(0.036, 10, 8), M('#EAD9BE'), x, 0.05, z, s); e.scale.set(1, 0.85, 1.25); e.rotation.y = x * 9; e.visible = false; this.eggs.push(e); }
    this.goat.put(-6.6, -4.2, 1); this.kid.put(-7.0, -4.6, 1); this.hens.forEach((h, i) => { h.put(-4.4 + i * 0.6, 2.6 + (i % 2) * 0.5, i * 2); h.dogRest('eat'); s.add(h.obj); }); s.add(this.goat.obj, this.kid.obj);
    this.hero.put(-1.7, 3.9, 2.7); this.dog.put(-2.5, 4.1, 2.5); this.cut();
  }
  /** Rails around the pen, a small hen house, straw, and what the goats of old left behind. */
  private pen() {
    const m = new Mason(), { x, z, w, d, gate } = PEN, L = x - w / 2, R = x + w / 2, N = z - d / 2, S = z + d / 2, post = (a: number, b: number) => m.block('wood', a, -0.2, b, 0.11, 1.15, 0.11, { grain: 'dark' });
    const rail = (ax: number, az: number, bx: number, bz: number) => { for (const y of [0.32, 0.72]) m.beam(ax, y, az, bx, y, bz, 0.05, 0.1, { grain: 'light', tint: '#CDB592' }); this.solid.push({ x: (ax + bx) / 2, z: (az + bz) / 2, w: Math.abs(ax - bx) + 0.12, d: Math.abs(az - bz) + 0.12 }); };
    rail(L, N, R, N); rail(R, N, R, S); rail(L, S, R, S); rail(L, N, L, gate - 0.5); rail(L, gate + 0.5, L, S); for (const [a, b] of [[L, N], [x, N], [R, N], [R, z], [R, S], [x, S], [L, S], [L, gate - 0.5], [L, gate + 0.5]]) post(a, b);
    const hx = R - 0.75, hz = N + 0.55; m.block('wood', hx, 0.25, hz, 1.1, 0.6, 0.7, { grain: 'light', tint: '#C9A87E' }); m.block('wood', hx, 0.27, hz + 0.352, 0.3, 0.36, 0.01, { tint: '#2A1C12' }); for (const k of [-1, 1]) { m.beam(hx - 0.68, 1.02 - 0.0, hz + k * 0.22, hx + 0.68, 1.02, hz + k * 0.22, 0.56, 0.05, { grain: 'dark', tint: '#A8573F' }); for (const q of [-1, 1]) m.block('wood', hx + k * 0.45, 0, hz + q * 0.28, 0.07, 0.3, 0.07, { grain: 'dark' }); } m.beam(hx - 0.02, 0.27, hz + 0.36, hx - 0.02, 0.0, hz + 0.95, 0.22, 0.03, {}); this.solid.push({ x: hx, z: hz, w: 1.2, d: 0.8 });
    this.scene.add(m.build()); const g = new Mason(); for (const y of [0.32, 0.72]) g.beam(0, y, 0, 0, y, 0.92, 0.04, 0.09, { tint: '#D8C09A' }); g.beam(0.01, 0.3, 0.04, 0.01, 0.74, 0.9, 0.04, 0.07, {}); this.gate.add(g.build()); this.gate.position.set(L, 0, gate - 0.46);
    const straw = grp(); for (let i = 0; i < 90; i++) { const a = chance(i) * 6.28, r = Math.sqrt(chance(i * 3)) * 0.55, b = add(CYL(0.005, 0.005, 0.24, 3), M(i % 2 ? '#D9BE77' : '#C7A95E'), 5.95 + Math.cos(a) * r, 0.015 + chance(i * 5) * 0.03, 1.4 + Math.sin(a) * r * 0.6, straw); b.rotation.set(1.5, chance(i * 7) * 6.28, 0, 'YXZ'); }
    for (let i = 0; i < 26; i++) { const a = chance(i * 11) * 6.28, r = Math.sqrt(chance(i * 13)) * 0.42; add(SPH(0.09 + chance(i) * 0.05, 7, 5), M(i % 3 ? '#4E3A26' : '#604A32'), MUCK.x + Math.cos(a) * r, 0.05 + (0.42 - r) * 0.5 * chance(i * 17), MUCK.z + Math.sin(a) * r * 0.7, straw); } bake(straw); this.scene.add(straw); this.solid.push({ x: MUCK.x, z: MUCK.z, w: 0.7, d: 0.5 });
    this.solid.push({ x: -3.0, z: -1.5, w: 1.1, d: 1.7 }, { x: -0.7, z: -1.7, w: 4.9, d: 0.75 }, { x: 2.7, z: -2.05, w: 2.3, d: 1.7 });
  }
  protected solidRects() { return this.gateWant ? [...this.solid, this.closed] : this.solid; }
  protected loaded() { return this.carries; }

  /* ---------- the bed ---------- */
  pull(i: number, done: number) { const g = this.weeds[i]; dropNature(g); g?.removeFromParent(); this.weeds[i] = null; this.heap.scale.setScalar(Math.max(0.001, done)); }
  /** The tree gives way by the width of a hair, and lies there again. */
  push(k: number) { this.rock = k; }
  bed(k: number) { this.ridges.scale.y = Math.max(0.01, k); }
  earth(o: { rich?: number; wet?: number }) { Object.assign(this.soil, o); this.ridges.material.color.set('#A58C68').lerp(new THREE.Color('#7A5636'), this.soil.rich).lerp(new THREE.Color('#4A3220'), this.soil.wet * 0.8); }
  place(row: number, i: number, n: number) { return new THREE.Vector3(-1 + ((i + 0.5) * 2) / n, 0.1, ROWS[row]); }
  /** Beans that lie on the row, before the earth covers them. */
  lay(n: number, rows = 1, sunk = 0) { const m = new THREE.Matrix4(); let k = 0; for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { const p = this.place(r, i, n); m.makeTranslation(p.x, p.y + 0.02 - sunk * 0.09, p.z); this.seeds.setMatrixAt(k++, m); } this.seeds.count = k; this.seeds.instanceMatrix.needsUpdate = true; }
  /** How the plants stand: their size, how many are gone at the west end, and how much they hang their heads. */
  grow(n: number, size: number, o: { eaten?: number; droop?: number } = {}) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); let k = 0; if (size > 0) for (let r = 0; r < 2; r++) for (let i = o.eaten ?? 0; i < n; i++) { const p = this.place(r, i, n), v = size * (0.8 + chance(i * 7 + r) * 0.4); q.setFromEuler(e.set((o.droop ?? 0) * (0.7 + chance(i) * 0.5), chance(i * 3 + r) * 6.28, 0, 'YXZ')); this.shoots.setMatrixAt(k++, m.compose(p, q, new THREE.Vector3(v, v * (1 - (o.droop ?? 0) * 0.35), v))); }
    this.shoots.count = k; this.shoots.instanceMatrix.needsUpdate = true; (this.shoots.material as THREE.MeshStandardMaterial).color.set('#FFFFFF').lerp(new THREE.Color('#D9C27A'), o.droop ?? 0);
  }
  cover(on: boolean) { this.mulch.visible = on; this.heap.visible = !on; }

  /* ---------- the animals ---------- */
  /** The goat jumps away to where nobody is. */
  flee() { const h = this.hero.at, to = MEADOW.map((p) => ({ p, d: Math.hypot(p.x - h.x, p.z - h.z) })).filter((q) => q.d > 3.5).sort((a, b) => Math.hypot(a.p.x - this.goat.at.x, a.p.z - this.goat.at.z) - Math.hypot(b.p.x - this.goat.at.x, b.p.z - this.goat.at.z)).find((q) => Math.hypot(q.p.x - this.goat.at.x, q.p.z - this.goat.at.z) > 1.5)?.p ?? MEADOW[0]; void this.lead(this.goat, to.x, to.z, 'run'); void this.lead(this.kid, to.x + 0.7, to.z + 0.4, 'run'); }
  async lead(a: Actor, x: number, z: number, tempo: 'walk' | 'run' = 'walk') { const w = this.way(a, x, z); if (w) await a.go(w, tempo); }
  strew(x: number, z: number) { this.spread.push({ x, z }); if (this.spread.length > HEAPS) this.spread.shift(); this.paintGrain(); }
  pick(i: number) { this.spread.splice(i, 1); this.paintGrain(); }
  private paintGrain() { const m = new THREE.Matrix4(); let k = 0; for (const g of this.spread) for (let i = 0; i < 9; i++) this.grains.setMatrixAt(k++, m.makeTranslation(g.x + (chance(i + g.x * 9) - 0.5) * 0.34, 0.02, g.z + (chance(i * 3 + g.z * 7) - 0.5) * 0.3)); this.grains.count = k; this.grains.instanceMatrix.needsUpdate = true; }
  close(on: boolean) { this.gateWant = on ? 1 : 0; }
  /** The sun walks over the sky: 0 = morning, 1 = evening. */
  day(k: number) { this.sunAt = k; }

  protected light(x: number, z: number) { super.light(x, z); if (this.sunAt) { const a = this.sunAt * Math.PI * 0.9; this.sun.position.set(x - Math.cos(a) * 9, 3 + Math.sin(a) * 8, z + 6); } }
  protected live(dt: number, t: number) {
    super.live(dt, t); this.light(0.6, 1); for (const a of [this.goat, this.kid, ...this.hens]) a.update(dt, t);
    this.gateAt += (this.gateWant - this.gateAt) * (1 - Math.exp(-5 * dt)); this.gate.rotation.y = -(1 - this.gateAt) * 1.75; this.tree.rotation.x = this.rock * 0.012 * Math.sin(t * 26);
    if (this.carries) { const h = this.hero.obj; this.basket.position.set(h.position.x + Math.sin(h.rotation.y) * 0.36, 0.92, h.position.z + Math.cos(h.rotation.y) * 0.36); this.basket.rotation.y = h.rotation.y; } this.basket.visible = this.carries;
  }
}

/** A limb that bends and is not quite round, from thick to thin. */
function limb(way: [number, number, number][], thick: number, thin: number, seed: number, round = 9): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(way.map((p) => new THREE.Vector3(...p))), steps = way.length * 5, g = new THREE.TubeGeometry(curve, steps, 1, round, false), p = g.attributes.position, c = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= steps; i++) { const k = i / steps; curve.getPointAt(k, c); for (let j = 0; j <= round; j++) { const n = i * (round + 1) + j, q = j % round, r = (thick + (thin - thick) * k ** 0.8) * (1 + (chance(seed + q * 3 + Math.floor(i / 2) * 17) - 0.5) * 0.2 + Math.sin(q * 2.1 + i * 0.35 + seed) * 0.07); v.fromBufferAttribute(p, n).sub(c).multiplyScalar(r).add(c); p.setXYZ(n, v.x, v.y, v.z); } }
  g.computeVertexNormals(); return g;
}
/** The old fig tree: it stood here longer than the house. Roots in the air, trunk across the field. */
function figTree(): THREE.Group {
  const [ax, ay, az] = TREE.from, [bx, by, bz] = TREE.to, bark = [
    limb([[ax, ay, az], [ax + 1.1, ay + 0.12, az + 0.14], [ax + 2.4, ay - 0.02, az - 0.16], [ax + 3.5, ay + 0.1, az - 0.1], [bx, by, bz]], 0.46, 0.25, 3, 12),
    limb([[bx - 0.5, by, bz], [bx + 0.5, 1.05, bz + 0.35], [bx + 1.1, 1.3, bz + 0.3], [bx + 1.7, 1.85, bz + 0.6]], 0.2, 0.05, 11), limb([[bx - 0.2, by, bz], [bx + 0.8, 0.5, bz - 0.45], [bx + 1.7, 0.72, bz - 0.7], [bx + 2.3, 1.2, bz - 1]], 0.19, 0.05, 23), limb([[bx, by, bz], [bx + 0.9, 0.85, bz], [bx + 1.8, 0.7, bz + 0.15], [bx + 2.5, 1.0, bz + 0.1]], 0.16, 0.04, 31), limb([[-0.6, 0.75, -1.65], [-0.45, 1.25, -1.5], [-0.62, 1.55, -1.42]], 0.13, 0.07, 41, 7), limb([[0.5, 0.8, -1.7], [0.95, 1.35, -2.05], [1.1, 1.9, -2.0]], 0.13, 0.05, 47, 7) ];
  const roots = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * 6.28 + chance(i) * 0.4, l = 0.6 + chance(i * 3) * 0.55, y = Math.sin(a), z = Math.cos(a); return limb([[ax + 0.15, ay + y * 0.2, az + z * 0.2], [ax - 0.12, ay + 0.1 + y * l * 0.65, az + z * l * 0.65], [ax - 0.42 - chance(i * 5) * 0.3, ay + 0.12 + y * l, az + z * l * 1.05]], 0.12, 0.025, 60 + i, 6); });
  const g = new THREE.Group(), mesh = (parts: THREE.BufferGeometry[], c: string) => { const m = mergeGeometries(parts)!; parts.forEach((q) => q.dispose()); m.userData.own = true; const o = new THREE.Mesh(m, new THREE.MeshStandardMaterial({ color: c, roughness: 0.95, flatShading: true })); o.castShadow = o.receiveShadow = true; g.add(o); }; mesh(bark, '#A2937C'); mesh(roots, '#77624A');
  const clod = new THREE.IcosahedronGeometry(0.62, 2), p = clod.attributes.position; for (let i = 0; i < p.count; i++) { const k = 0.85 + chance(Math.round(p.getX(i) * 50) + Math.round(p.getY(i) * 70) * 3 + Math.round(p.getZ(i) * 90) * 7) * 0.3; p.setXYZ(i, p.getX(i) * 0.42 * k, p.getY(i) * k, p.getZ(i) * 1.05 * k); } clod.translate(ax - 0.05, ay + 0.1, az); mesh([clod], '#6B4E34'); return g;
}
/** Two rows of loose earth. */
function ridges(): THREE.BufferGeometry {
  const one = ROWS.map((z, r) => { const g = new THREE.PlaneGeometry(2.45, 0.56, 56, 14); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), u = p.getZ(i) / 0.28, end = Math.min(1, (1.225 - Math.abs(x)) / 0.16); p.setY(i, Math.max(-0.02, (Math.cos(u * Math.PI) * 0.5 + 0.5) * 0.12 * end + (chance(i * 3 + r) - 0.5) * 0.028 * (1 - Math.abs(u)) - 0.004)); p.setX(i, x + (chance(i * 5) - 0.5) * 0.02); } g.translate(0, 0, z); return g; });
  const g = mergeGeometries(one)!; one.forEach((o) => o.dispose()); g.computeVertexNormals(); g.userData.own = true; return g;
}
/** A young broad bean: a square stem and pairs of grey-green leaves (one unit high). */
function beanPlant(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [], paint = (g: THREE.BufferGeometry, c: string) => { const n = g.attributes.position.count, col = new Float32Array(n * 3), k = new THREE.Color(c); for (let i = 0; i < n; i++) k.toArray(col, i * 3); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); parts.push(g); };
  paint(new THREE.CylinderGeometry(0.028, 0.04, 0.92, 5).translate(0, 0.46, 0), '#8CA45B');
  for (let i = 0; i < 8; i++) { const y = 0.24 + i * 0.095, a = i * 2.1, r = 0.17 - i * 0.008, g = new THREE.SphereGeometry(r, 7, 5); g.scale(1, 0.14, 0.62); g.translate(r * 0.95, 0, 0); g.rotateZ(0.4); g.rotateY(a); g.translate(0, y, 0); paint(g, i % 2 ? '#7E9E62' : '#6E9058'); }
  const g = mergeGeometries(parts)!; parts.forEach((q) => q.dispose()); return g;
}
