/** The south side of the old house: its roof with a hole, the ladder, the tiles, and the rain that tests the work. */
import * as THREE from 'three';
import { drip, type DripId } from '../../house/leaks';
import { rainAround } from '../../house/weather';
import { oldHouse, roofAt } from '../../island/homestead';
import { CYL, M, TOR, add, bake, grp } from '../../island/kit';
import type { Spot } from '../../island/nature';
import type { Look } from '../../island/people';
import { lighthouse } from '../../island/tower3d';
import { Mason } from '../../stage/mason';
import { AFTERNOON, type Dusk, Outdoors, RAINY, chance, meadow, tufts } from '../../stage/outdoors';
import { ease } from '../../stage/stage';
import { partOf } from '../../stage/village';
import { EAVE, type Laid } from './rules';

/** The holes in the order in which they are mended: the first one is over the ladder, the others are on the other side of the roof. */
const MEND: DripId[] = ['slow', 'fast', 'steady'], SLOPE = Math.atan(roofAt(1) - roofAt(2)), WALL = 4.45;
/** A tile is longer than the row it covers: the rest lies under the next one. */
const TILE = { w: 0.3, row: 0.32, long: 0.45 };
export const LADDER = { x: 3.25, long: 3.5 };
/** So far beside a hole lies the flat ladder. */
const ASIDE = 0.97;

function plants(): Spot[] {
  const out: Spot[] = []; for (let i = 0; i < 34; i++) { const a = -2.6 + (i / 34) * 5.2, r = 13 + chance(i * 3) * 12; const x = Math.sin(a) * r, z = -Math.cos(a) * r - 2; if (x > 5 && z > -1) continue;          // from there somebody watches the ladder
    out.push({ m: (['tree1', 'pine1', 'tree2', 'pine2', 'tree3'] as const)[i % 5], x, y: 0, z, ry: i, s: 1.8 + chance(i * 7) * 1.1 }); }
  for (const [m, x, z, s] of [['bushf', -5.9, 3.2, 1.5], ['bush', 6.1, 2.6, 1.4], ['bush', 7.4, 5.2, 1.1], ['fern', 0.1, 4.75, 1.2], ['fern', 4.5, 4.8, 1.3], ['plant', -5.2, 4.8, 1.0], ['rock2', 5.9, 6.4, 0.7]] as const) out.push({ m, x, y: 0, z, ry: x, s });
  return [...out, ...tufts(420, { w: 10, d: 10 }, (x, z) => (Math.abs(x) < 5.4 && Math.abs(z) < 4.5) || (Math.abs(x + 3) < 1 && z > 4) || Math.hypot(x - 2.6, z - 5.6) < 1.1, 1.3)];
}

export class RoofYard extends Outdoors {
  /** How far the foot of the ladder stands from the wall, and what happens to it. */
  out = 1.9; touching: 'none' | 'ladder' | 'tiles' = 'none'; readonly ladder = grp(); lying = true; tipped = 0;
  onSlot: (row: number, col: number) => void = () => {}; onMove: () => void = () => {};
  readonly stack = grp(); private patches: THREE.Group[]; private nth = 0; private tiles: THREE.Mesh[] = []; private marks: THREE.InstancedMesh; private here: THREE.Mesh; private water: THREE.InstancedMesh; private flow: { t: number; col: number; stop: number; wob: number }[] = []; private pushX = 0; private rain = rainAround({ w: 1.5, d: 1 }); private wet = 0; private house: THREE.Group; private lamp = new THREE.MeshBasicMaterial({ color: '#FFB65C', transparent: true, opacity: 0 });
  private tile = tileShape();

  constructor(look: Look, private sizes: { rows: number; cols: number }[]) {
    super(look, { half: { w: 9, d: 9 }, yaw: 0.35, pitch: 0.36, dist: 9.4, y: 1.7, x: [-2.5, 3.4], z: [4.2, 6.5], fov: [32, 46] }, { hour: AFTERNOON, height: hills, paint: meadow((x, z) => (Math.abs(x + 3.05) < 0.8 && z > 4 ? 0.8 : 0) + Math.max(0, 0.9 - Math.hypot(x - 2.6, z - 5.4) * 0.45)), plants: plants() });
    const s = this.scene; this.solid.push({ x: 0, z: 0, w: 10.4, d: 8.7 });
    this.house = oldHouse([], (p) => sizes.some(({ rows, cols }, i) => { const q = drip(MEND[i]); return p.z * q.z > 0 && Math.abs(p.x - q.x) < (cols * TILE.w) / 2 - 0.02 && Math.abs(p.z - q.z) < ((rows * TILE.row) / 2) * Math.cos(SLOPE) - 0.02; })); s.add(this.house); const door = partOf('door', '#C9A67E'); door.position.set(-3.58, 0, 4.02); door.scale.set(0.95, 1, 1); s.add(door);
    for (const [x, w] of [[-1.05, 1.2], [1.75, 1.4]]) { const g = new THREE.PlaneGeometry(w, 1.15); g.userData.own = true; const l = new THREE.Mesh(g, this.lamp); l.position.set(x, 1.5, 3.76); s.add(l); }          // the lamp in the kitchen, in the evening
    this.patches = sizes.map((q, i) => this.hole(MEND[i], q)); s.add(...this.patches); const most = Math.max(...sizes.map((q) => q.rows * q.cols));
    const mark = new THREE.PlaneGeometry(TILE.w * 0.8, TILE.row * 0.8); mark.rotateX(-Math.PI / 2); mark.userData.own = true; this.marks = new THREE.InstancedMesh(mark, new THREE.MeshBasicMaterial({ color: '#FFE3A6', transparent: true, opacity: 0.3, depthWrite: false }), most); this.marks.frustumCulled = false;
    this.here = new THREE.Mesh(mark, new THREE.MeshBasicMaterial({ color: '#FFF3CF', transparent: true, opacity: 0.75, depthWrite: false })); this.here.visible = false;
    const drop = new THREE.SphereGeometry(0.012, 7, 5); drop.scale(1, 0.5, 4.2); drop.userData.own = true; this.water = new THREE.InstancedMesh(drop, new THREE.MeshStandardMaterial({ color: '#BFE0EA', roughness: 0.05, emissive: '#6FA9BD', emissiveIntensity: 0.55, transparent: true, opacity: 0.72 }), 90); this.water.frustumCulled = false; this.water.count = 0; this.goTo(0);
    // the ladder, a second one that hangs over the ridge, the stack of tiles, rope and bucket from the well
    for (const k of [-1, 1]) add(CYL(0.028, 0.032, LADDER.long, 7), M('#A98558'), k * 0.21, LADDER.long / 2, 0, this.ladder); for (let i = 0; i < 11; i++) add(CYL(0.02, 0.02, 0.44, 6), M('#C09A68'), 0, 0.25 + i * 0.3, 0, this.ladder).rotation.z = Math.PI / 2; bake(this.ladder); s.add(this.ladder);
    for (let i = 0; i < 14; i++) { const t = add(this.tile, M(i % 3 ? '#B0573F' : '#A34E3A'), (i % 2) * 0.36, 0.05 + Math.floor(i / 2) * 0.05, 0, this.stack); t.rotation.y = (chance(i) - 0.5) * 0.12; } bake(this.stack); this.stack.position.set(1.7, 0, 5.3); s.add(this.stack);
    const coil = grp(2.45, 0, 5.75); for (let i = 0; i < 5; i++) add(TOR(0.19, 0.02, 6, 20), M('#D2B983'), 0, 0.03 + i * 0.035, 0, coil).rotation.x = Math.PI / 2; bake(coil); s.add(coil);
    this.rain.visible = false; s.add(this.rain); const tower = lighthouse(); tower.scale.setScalar(4.3); tower.position.set(12.5, 1, -26); s.add(tower);
    this.hero.put(-1.4, 6.7, 2.7); this.dog.put(-2.2, 6.9, 2.4); this.marks.visible = false; this.cut();
  }
  get rows() { return this.sizes[this.nth].rows; } get cols() { return this.sizes[this.nth].cols; } get holes() { return this.sizes.length; } private get patch() { return this.patches[this.nth]; }
  /** The next hole gets the marks, the water and the light; the tiles of the last one stay where they lie. */
  goTo(i: number) { this.nth = i; this.tiles = []; this.flow = []; this.patch.add(this.marks, this.here, this.water); }
  /** A hole: rafters and battens with dark behind them, old tiles around its ragged edge, and a flat ladder that hangs over the ridge. Its rows run from the ridge down, on both sides of the roof. */
  private hole(id: DripId, { rows, cols }: { rows: number; cols: number }): THREE.Group {
    const q = drip(id), g = new THREE.Group(), w = (cols * TILE.w) / 2, m = new Mason(), depth = rows * TILE.row; g.position.set(q.x, roofAt(q.z) + 0.02, q.z); g.rotation.set(SLOPE, q.z < 0 ? Math.PI : 0, 0, 'YXZ');
    m.box('plaster', -w - 0.1, -0.5, -depth / 2 - 0.1, w + 0.1, -0.42, depth / 2 + 0.1, { tint: '#1A130E' }); for (let i = 0; i <= cols; i += cols > 2 ? 1.5 : 1) m.block('wood', -w + i * TILE.w, -0.22, 0, 0.07, 0.13, depth + 0.3, { grain: 'dark' }); for (let r = 0; r <= rows; r++) m.block('wood', 0, -0.09, -depth / 2 + r * TILE.row, w * 2 + 0.24, 0.045, 0.05, { grain: 'light', tint: '#D8B98C' });
    const old = M('#93463A'), rim = grp(); for (let r = -1; r <= rows; r++) for (let c = -1; c <= cols; c++) { if (r >= 0 && r < rows && c >= 0 && c < cols) continue; const t = add(this.tile, old, (c - (cols - 1) / 2) * TILE.w, 0.045, (r - (rows - 1) / 2) * TILE.row, rim); t.rotation.x = 0.07; t.rotation.y = (chance(r * 7 + c) - 0.5) * 0.06; }
    const flat = grp(ASIDE, 0.09, 0, rim); for (const k of [-1, 1]) add(CYL(0.026, 0.026, 3.4, 6), M('#8F7450'), k * 0.2, 0, -0.35, flat).rotation.x = Math.PI / 2; for (let i = 0; i < 11; i++) add(CYL(0.018, 0.018, 0.42, 5), M('#A98B60'), 0, 0.01, -1.9 + i * 0.31, flat).rotation.z = Math.PI / 2; bake(rim); g.add(m.build(), rim); return g;
  }
  protected light(x: number, z: number) { super.light(x + 0.5, z + 3); }

  /* ---------- the ladder ---------- */
  steer(x: number, y: number) { if (this.touching === 'none') super.steer(x, y); else { super.steer(0, 0); this.pushX = this.touching === 'ladder' ? x : 0; } }
  drag(dx: number) { if (this.touching === 'ladder') this.move(-dx * 5); }
  private move(by: number) { this.out = Math.min(2.25, Math.max(0.18, this.out + by)); this.onMove(); }
  hands(on: 'none' | 'ladder' | 'tiles') { this.touching = on; this.pushX = 0; this.marks.visible = on === 'tiles'; }
  /** Halfway up, so that a climb can be shown: 0 = on the ground, 1 = at the edge of the roof. */
  climb(k: number) { const z = WALL + this.out * (1 - k); this.hero.obj.position.set(LADDER.x, EAVE * k * 0.93, z + 0.12); this.hero.heading = this.hero.obj.rotation.y = Math.PI; }
  /** On the flat ladder, beside the hole. */
  onRoof() { const q = drip(MEND[this.nth]), k = Math.sign(q.z), z = q.z + k * 0.4; this.hero.put(q.x + k * ASIDE, z, -k * (Math.PI / 2) - 0.35, roofAt(z) + 0.1); }
  /** Which way the camera looks at this side of the roof. */
  get side() { return drip(MEND[this.nth]).z < 0 ? Math.PI : 0; }

  /* ---------- the tiles ---------- */
  at(row: number, col: number, over = 0.05): THREE.Vector3 { this.patch.updateMatrixWorld(); return this.patch.localToWorld(new THREE.Vector3((col - (this.cols - 1) / 2) * TILE.w, over, (row - (this.rows - 1) / 2) * TILE.row)); }
  /** The gap that the keyboard has reached: its mark is brighter. */
  reach(row: number, col: number) { const on = row >= 0; this.here.visible = on; if (on) this.here.position.set((col - (this.cols - 1) / 2) * TILE.w, 0.13, (row - (this.rows - 1) / 2) * TILE.row); }
  tap(ndc: THREE.Vector2) {
    if (this.touching === 'none') { super.tap(ndc); return; } if (this.touching !== 'tiles') return;
    const r = new THREE.Raycaster(); r.setFromCamera(ndc, this.camera); this.patch.updateMatrixWorld(); const n = new THREE.Vector3(0, 1, 0).applyQuaternion(this.patch.quaternion), hit = r.ray.intersectPlane(new THREE.Plane().setFromNormalAndCoplanarPoint(n, this.patch.position), new THREE.Vector3()); if (!hit) return;
    const p = this.patch.worldToLocal(hit), col = Math.round(p.x / TILE.w + (this.cols - 1) / 2), row = Math.round(p.z / TILE.row + (this.rows - 1) / 2); if (row >= 0 && col >= 0 && row < this.rows && col < this.cols) this.onSlot(row, col);
  }
  /** Show the tiles as they were laid: whoever was laid later lies on top. */
  show(l: Laid) {
    for (const t of this.tiles) this.patch.remove(t); const when = (r: number, c: number) => l.findIndex((t) => t.row === r && t.col === c), M4 = new THREE.Matrix4(); let k = 0;
    this.tiles = l.map(({ row, col }, i) => {
      const below = when(row + 1, col), above = when(row - 1, col), t = new THREE.Mesh(this.tile, M((row * 3 + col) % 3 ? '#B9604A' : '#AC5640')); t.castShadow = t.receiveShadow = true;
      const tucked = below > i, over = above >= 0 && above < i; t.position.set((col - (this.cols - 1) / 2) * TILE.w, tucked ? 0.02 : 0.055, (row - (this.rows - 1) / 2) * TILE.row); t.rotation.x = tucked ? 0.03 : over ? -0.1 : 0.07; if (over) t.position.y += 0.05; this.patch.add(t); return t;
    });
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (when(r, c) < 0) this.marks.setMatrixAt(k++, M4.makeTranslation((c - (this.cols - 1) / 2) * TILE.w, 0.02, (r - (this.rows - 1) / 2) * TILE.row)); this.marks.count = k; this.marks.instanceMatrix.needsUpdate = true;
  }
  /** Water from the ridge: in the columns of `bad` it runs in at that row, everywhere else it runs over the tiles and off. */
  pour(bad: { row: number; col: number }[]) { this.flow = Array.from({ length: 84 }, (_, i) => { const col = i % this.cols, b = bad.filter((q) => q.col === col).sort((a, c) => a.row - c.row)[0]; return { t: -chance(i * 3) * 1.5, col, stop: b ? b.row + 0.5 : Infinity, wob: chance(i * 5) - 0.5 }; }); }
  /** An evening under heavy clouds, before the first drop. */
  late(k: number) { this.wet = k; this.dusk(SUNDOWN, 1); this.sun.color.set('#FFB47C'); this.lamp.opacity = k * 0.8; }
  storm(k: number) { this.wet = k; this.sun.color.set('#C9D3DC'); this.rain.visible = k > 0; this.rain.material.uniforms.uK.value = 0.55; this.dusk(RAINY, k); this.lamp.opacity = k * 0.9; }

  protected live(dt: number, t: number) {
    super.live(dt, t); if (this.pushX) this.move(-this.pushX * dt * 0.9); this.rain.material.uniforms.uT.value = t;
    if (this.lying) { this.ladder.position.set(LADDER.x + 0.6, 0.05, WALL + 1.1); this.ladder.rotation.set(0, 0, 1.52); this.ladder.rotation.order = 'YXZ'; this.ladder.rotation.y = 0.12; } else { const a = Math.atan2(this.out, EAVE); this.ladder.rotation.set(-a + this.tipped, 0, 0); this.ladder.position.set(LADDER.x, 0, WALL + this.out); }
    const M4 = new THREE.Matrix4(); let n = 0; for (const f of this.flow) { f.t += dt; const v = -1.1 + Math.max(0, f.t) * 1.1 + Math.max(0, f.t) ** 2 * 0.6, row = v / TILE.row + (this.rows - 1) / 2, x = (f.col - (this.cols - 1) / 2) * TILE.w + f.wob * TILE.w * 0.7; if (f.t < 0 || row > f.stop + 0.9 || v > 1.9) continue; const sunk = row > f.stop ? (row - f.stop) * 0.5 : 0; this.water.setMatrixAt(n++, M4.makeTranslation(x, 0.12 - sunk, v)); } this.water.count = n; if (n) this.water.instanceMatrix.needsUpdate = true;
    const target = 3.5 - this.wet * 2.1; this.sun.intensity = ease(this.sun.intensity, target, 1.5, dt);
  }
}
/** The last hour of light, with the clouds already over the mountain. */
const SUNDOWN: Dusk = { top: '#3C4F68', low: '#C99A78', glow: '#A8552C', night: 0.5, hemi: ['#CDC0C4', 0.92] };
/** Behind the garden the land goes up to the mountain, and down to the sea in front. */
const hills = (x: number, z: number) => { const back = Math.min(1, Math.max(0, (Math.hypot(x, Math.min(z, 0) * 1.1) - 17) / 26)); return z > 14 ? 0 : back * back * (3 - 2 * back) * (9 + 5 * Math.sin(x * 0.11 + 1.3) + 3 * Math.sin(x * 0.29 - z * 0.17)) * Math.min(1, (14 - z) / 16); };
/** A roof tile: a shallow arch of clay, a little wider at its lower end. */
function tileShape(): THREE.BufferGeometry {
  const arc = 1.5, r = TILE.w / (2 * Math.sin(arc / 2)), g = new THREE.CylinderGeometry(r, r, TILE.long, 7, 1, true, -arc / 2, arc), inner = new THREE.CylinderGeometry(r - 0.02, r - 0.02, TILE.long, 7, 1, true, -arc / 2, arc);
  const P: number[] = [], put = (q: THREE.BufferGeometry, flip: boolean) => { const n = q.toNonIndexed().attributes.position; for (let i = 0; i < n.count; i += 3) for (const k of flip ? [0, 2, 1] : [0, 1, 2]) P.push(n.getX(i + k), n.getY(i + k), n.getZ(i + k)); }; put(g, false); put(inner, true);
  const a0 = -arc / 2, at = (rad: number, a: number, y: number) => [Math.sin(a) * rad, y, Math.cos(a) * rad]; for (const y of [-TILE.long / 2, TILE.long / 2]) for (let i = 0; i < 7; i++) { const a = a0 + (arc * i) / 7, b = a0 + (arc * (i + 1)) / 7, q = [at(r, a, y), at(r, b, y), at(r - 0.02, b, y), at(r - 0.02, a, y)]; for (const k of y > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]) P.push(...q[k]); }
  const out = new THREE.BufferGeometry(); out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); out.rotateX(-Math.PI / 2); out.translate(0, -r * Math.cos(arc / 2) + 0.02, 0); out.computeVertexNormals(); out.userData.own = true;
  return out;
}
