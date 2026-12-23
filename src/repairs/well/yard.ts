/** The old well behind the house: its ring of stones, the frame with the wheel, the deep shaft with the water, and what the hero brings. */
import * as THREE from 'three';
import { oldHouse } from '../../island/homestead';
import { BOX, CYL, M, TOR, add, bake, grp } from '../../island/kit';
import type { Look } from '../../island/people';
import { lighthouse } from '../../island/tower3d';
import { blobShadow } from '../../stage/light';
import { Mason } from '../../stage/mason';
import { MORNING, Outdoors, chance, meadow, tufts } from '../../stage/outdoors';
import { ease } from '../../stage/stage';
import type { Spot } from '../../island/nature';
import { BUCKETS, DEEP, type BucketId, type Water } from './rules';

/** The middle of the well, the radius inside, the height of the rim, and where the wheel hangs. */
export const WELL = { x: 0, z: -0.9, r: 0.62, rim: 0.78 }, WHEEL = 2.2;
export const PULL = { x: 0, z: WELL.z + 1.15 };
const INK: Record<Water, string> = { brown: '#6B5233', cloudy: '#8C9A83', clear: '#7FB4BE' };
const WOOD = { grain: 'dark' as const };

function plants(): Spot[] {
  const far: Spot[] = []; for (let i = 0; i < 46; i++) { const a = -2.9 + (i / 46) * 5.4 + chance(i) * 0.1, r = 10 + chance(i * 3) * 13, x = Math.sin(a) * r, z = -Math.cos(a) * r; if ((x < -6 && x > -17 && z < 2 && z > -18) || (x > 7 && x < 13 && z < -12)) continue; far.push({ m: (['tree1', 'tree2', 'pine1', 'tree3', 'pine2'] as const)[i % 5], x, y: 0, z, ry: i, s: 1.7 + chance(i * 7) * 1.1 }); }
  for (let i = 0; i < 20; i++) { const a = i * 2.4, r = 4.6 + chance(i + 60) * 5; far.push({ m: i % 3 ? 'bush' : i % 2 ? 'fern' : 'bushf', x: Math.sin(a) * r, y: 0, z: -Math.abs(Math.cos(a) * r) - 0.6, ry: i, s: 1.2 + chance(i) * 0.8 }); }
  for (const [m, x, z, s] of [['rock1', 2.9, -2.2, 1.3], ['rock2', -2.7, -2.7, 1.1], ['rock3', 3.8, 0.4, 0.8], ['fern', 1.05, -1.7, 1.2], ['fern', -0.95, -1.75, 1.4], ['plant', -1.2, -0.9, 0.8]] as const) far.push({ m, x, y: 0, z, ry: x * 3, s });
  return [...far, ...tufts(560, { w: 9, d: 8 }, (x, z) => Math.hypot(x - WELL.x, z - WELL.z) < 1.15 || Math.hypot(x * 0.8, z - 1) < 1.25, 1.35)];
}

export class WellYard extends Outdoors {
  readonly wheel = new THREE.Group(); readonly rustyWheel = new THREE.Group(); readonly oldRope: THREE.Group; readonly coil: THREE.Group; readonly stone: THREE.Mesh; readonly buckets = {} as Record<BucketId, { obj: THREE.Group; water: THREE.Mesh }>;
  /** Metres of new rope that hang over the wheel, and how deep the bucket is under the rim (negative = above it). */
  rope = 0; depth = -1.1; private shown = -1.1; private swing = 0;
  /** The bucket on the hook, and how full it is. */
  hook: BucketId | null = null; full = 0; water: Water = 'brown';
  /** A stone that falls: seconds since it was let go (null = in the hand). */
  falling: number | null = null;
  private line: THREE.Mesh; private hand: THREE.Mesh; private pool: THREE.Mesh; private shaftLight = new THREE.PointLight('#BFD9E6', 0, 9, 1.2); private ring: THREE.Mesh; private ringAt = -1;

  constructor(look: Look) {
    const bare = (x: number, z: number) => Math.max(1.25 - Math.hypot(x, z + 0.2) * 0.42, 0) + (Math.abs(x + z * 0.5 - 1.1) < 0.55 && z > 0.5 ? 0.55 : 0);
    super(look, { half: { w: 5, d: 4 }, yaw: 0.32, pitch: 0.42, dist: 8.4, y: 1.35, x: [-1.6, 1.6], z: [-1.4, 0.8], fov: [32, 44] }, { hour: MORNING, paint: meadow(bare), hole: { x: WELL.x, z: WELL.z, r: WELL.r + 0.04 }, plants: plants() });
    const s = this.scene, m = new Mason();
    this.solid.push({ x: WELL.x, z: WELL.z, w: 1.75, d: 1.75 });
    // the ring: three rows of old stones, and flat ones on top
    for (let row = 0; row < 3; row++) for (let i = 0; i < 13; i++) { const a = ((i + (row % 2) / 2) / 13) * Math.PI * 2, r = WELL.r + 0.15 + (chance(i + row * 20) - 0.5) * 0.04; m.frame(new THREE.Matrix4().makeRotationY(a).setPosition(WELL.x + Math.sin(a) * r, 0, WELL.z + Math.cos(a) * r)); m.box('rock', -0.185, row * 0.23 - 0.05, -0.15, 0.185, row * 0.23 + 0.17, 0.15, { tint: ['#B9AF9F', '#A79D8D', '#C6BCAB', '#9D9A8C'][Math.floor(chance(i * 7 + row) * 4)] }); }
    for (let i = 0; i < 11; i++) { const a = (i / 11) * Math.PI * 2, r = WELL.r + 0.17; m.frame(new THREE.Matrix4().makeRotationY(a).setPosition(WELL.x + Math.sin(a) * r, 0, WELL.z + Math.cos(a) * r)); m.box('rock', -0.235, 0.64, -0.2, 0.235, WELL.rim, 0.2, { tint: i % 3 ? '#CFC6B5' : '#B8AE9D' }); }
    m.frame(null);
    // the frame: two posts, a beam, and a small roof that kept its boards
    for (const k of [-1, 1]) m.block('wood', WELL.x + k * 1.0, -0.05, WELL.z, 0.15, WHEEL + 0.36, 0.15, WOOD).beam(WELL.x + k * 1.0, 1.9, WELL.z, WELL.x + k * 0.66, WHEEL + 0.2, WELL.z, 0.07, 0.07, WOOD);
    m.box('wood', WELL.x - 1.25, WHEEL + 0.18, WELL.z - 0.08, WELL.x + 1.25, WHEEL + 0.35, WELL.z + 0.08, WOOD);
    for (const side of [-1, 1]) for (let i = 0; i < 9; i++) { if (side > 0 && (i === 2 || i === 6)) continue; const x = WELL.x - 1.32 + i * 0.33; m.beam(x, WHEEL + 0.98, WELL.z, x + (chance(i) - 0.5) * 0.05, WHEEL + 0.42, WELL.z + side * 0.74, 0.29, 0.03, { grain: i % 2 ? 'dark' : 'light', tint: i % 3 ? '#B9A98F' : '#9F9079' }); }
    for (const k of [-1, 1]) m.beam(WELL.x + k * 1.1, WHEEL + 0.32, WELL.z, WELL.x + k * 1.1, WHEEL + 0.96, WELL.z, 0.08, 0.08, WOOD); m.part('crate', 1.75, 0, 0.35, 0.3, 0.62, '#C9B59A');
    s.add(m.build());
    // the shaft: stones that get darker, and far down the water
    const shaft = new THREE.CylinderGeometry(WELL.r, WELL.r * 0.97, 8, 30, 20, true); shaft.userData.own = true; const p = shaft.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const down = (4 - p.getY(i)) / 8, k = 0.95 - down * 0.78; c.set([k, k, k * 1.02], i * 3); }
    shaft.setAttribute('color', new THREE.BufferAttribute(c, 3)); const wall = new THREE.Mesh(shaft, new THREE.MeshStandardMaterial({ map: oldWall(), vertexColors: true, roughness: 1, side: THREE.BackSide })); wall.position.set(WELL.x, WELL.rim - 4.05, WELL.z);
    const disc = new THREE.CircleGeometry(WELL.r, 24); disc.rotateX(-Math.PI / 2); disc.userData.own = true; this.pool = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: '#2E4B52', roughness: 0.08, metalness: 0.35, emissive: '#36555E', emissiveIntensity: 0.5 })); this.pool.position.set(WELL.x, WELL.rim - DEEP, WELL.z);
    const rg = new THREE.RingGeometry(0.8, 1, 28); rg.rotateX(-Math.PI / 2); rg.userData.own = true; this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#D5E8EA', transparent: true, opacity: 0, depthWrite: false })); this.ring.position.set(WELL.x, WELL.rim - DEEP + 0.01, WELL.z); this.shaftLight.position.set(WELL.x, WELL.rim - 3.2, WELL.z);
    s.add(wall, this.pool, this.ring, this.shaftLight);
    // the wheels, the ropes, the buckets
    for (const [g, tint] of [[this.wheel, '#B98A52'], [this.rustyWheel, '#7A4A34']] as const) { const w = grp(0, 0, 0, g); add(TOR(0.15, 0.028, 7, 22), M(tint), 0, 0, 0, w); add(CYL(0.035, 0.035, 0.09, 10), M('#4A4643'), 0, 0, 0, w).rotation.x = Math.PI / 2; for (let i = 0; i < 4; i++) add(BOX(0.28, 0.03, 0.02), M(tint), 0, 0, 0, w).rotation.z = i * Math.PI / 4; bake(w); add(BOX(0.03, 0.26, 0.03), M('#4A4643'), 0, 0.14, 0, g); g.position.set(WELL.x, WHEEL, WELL.z); g.rotation.y = Math.PI / 2; g.userData.disc = w; s.add(g); }
    this.wheel.visible = false; this.rustyWheel.rotation.z = 0.3;
    this.oldRope = grp(); add(CYL(0.02, 0.016, 1.5, 6), M('#8E7E5C'), 0, -0.75, 0, this.oldRope); for (let i = 0; i < 4; i++) add(CYL(0.005, 0.004, 0.2, 4), M('#A8976F'), Math.cos(i * 1.6) * 0.02, -1.55, Math.sin(i * 1.6) * 0.02, this.oldRope).rotation.set((chance(i) - 0.5) * 0.7, 0, (chance(i + 5) - 0.5) * 0.7); bake(this.oldRope); this.oldRope.position.set(WELL.x, WHEEL - 0.15, WELL.z); s.add(this.oldRope);
    this.coil = grp(1.0, 0, 0.75); for (let i = 0; i < 7; i++) add(TOR(0.21 - (i % 2) * 0.02, 0.022, 6, 22), M(i % 2 ? '#D8C08C' : '#C9AF78'), 0, 0.03 + i * 0.037, 0, this.coil).rotation.x = Math.PI / 2; bake(this.coil); s.add(this.coil);
    const rope = M('#CDB57F'), one = new THREE.CylinderGeometry(0.017, 0.017, 1, 7); one.userData.own = true; one.translate(0, -0.5, 0); this.line = new THREE.Mesh(one, rope); this.hand = new THREE.Mesh(one, rope); this.line.castShadow = this.hand.castShadow = true; this.line.visible = this.hand.visible = false; s.add(this.line, this.hand);
    this.stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), M('#8E887C')); this.stone.geometry.userData.own = true; this.stone.visible = false; s.add(this.stone);
    for (const id of Object.keys(BUCKETS) as BucketId[]) { const b = bucket(id); this.buckets[id] = b; s.add(b.obj); } this.stand();
    // what stands around: the house below, and the tower on its hill
    const house = oldHouse(); house.position.set(-10.5, -0.6, -8.5); house.rotation.y = 0.75; s.add(house); const tower = lighthouse(); tower.scale.setScalar(4.3); tower.position.set(10.2, 0.6, -17); s.add(tower);
    this.hero.put(1.6, 2.3, -2.7); this.dog.put(2.3, 2.6, -2.6); this.cut();
  }
  private stand() { this.buckets.holed.obj.position.set(1.62, 0, 1.15); this.buckets.small.obj.position.set(2.15, 0, 0.95); this.buckets.tub.obj.position.set(2.45, 0, 1.6); }
  /** Hang a bucket on the hook, or put it down with the others. */
  hang(id: BucketId | null) { this.stand(); this.hook = id; this.full = 0; this.depth = this.shown = -1.1; this.line.visible = this.hand.visible = !!id; }
  drop() { this.stone.visible = true; this.stone.position.set(WELL.x, WELL.rim + 0.5, WELL.z); this.falling = 0; }
  splash(big = 1) { this.ringAt = 0; this.ring.userData.big = big; }
  /** Look down the shaft: it needs light of its own there. */
  inShaft = false;
  /** A push for the bucket, so that it swings. */
  nudge(k: number) { this.swing = Math.min(0.2, this.swing + k); }

  protected live(dt: number, t: number) {
    super.live(dt, t); this.shaftLight.intensity = ease(this.shaftLight.intensity, this.inShaft ? 2.6 : 1, 3, dt); (this.pool.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.42 + Math.sin(t * 1.7) * 0.05;
    if (this.falling !== null) { this.falling += dt; const y = WELL.rim + 0.35 - 4.905 * this.falling ** 2; this.stone.position.y = y; this.stone.rotation.set(t * 5, t * 3, 0); if (y < WELL.rim - DEEP) { this.stone.visible = false; this.falling = null; this.splash(1.3); } }
    if (this.ringAt >= 0) { this.ringAt += dt; const k = this.ringAt / 1.3; this.ring.scale.setScalar(0.05 + k * 0.55 * (this.ring.userData.big ?? 1)); (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - k)); if (k >= 1) this.ringAt = -1; }
    const before = this.shown; this.shown = ease(this.shown, this.depth, 11, dt); this.swing *= Math.exp(-0.7 * dt); const turn = (this.shown - before) / 0.15; (this.wheel.userData.disc as THREE.Group).rotation.z -= turn;
    if (this.hook) {
      const top = WHEEL - 0.02, y = WELL.rim - this.shown, sway = Math.sin(t * 2.1) * this.swing, b = this.buckets[this.hook], high = this.hook === 'tub' ? 0.72 : 0.5; b.obj.position.set(WELL.x + sway * 0.4 - 0.15, y - high, WELL.z); b.obj.rotation.z = sway * 0.5;
      b.water.visible = this.full > 0.02; b.water.position.y = 0.05 + this.full * (high === 0.5 ? 0.21 : 0.3); (b.water.material as THREE.MeshStandardMaterial).color.set(INK[this.water]);
      this.line.position.set(WELL.x - 0.15, top, WELL.z); this.line.scale.set(1, Math.max(0.05, top - y), 1); this.line.rotation.z = sway * 0.18;
      const h = this.hero.at, to = new THREE.Vector3(h.x + 0.02, 1.12, h.z - 0.3), from = new THREE.Vector3(WELL.x + 0.15, top, WELL.z), d = to.clone().sub(from); this.hand.position.copy(from); this.hand.scale.set(1, d.length(), 1); this.hand.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize());
    }
  }
}

/** A bucket with its handle; the tub has two hoops of iron. */
function bucket(id: BucketId): { obj: THREE.Group; water: THREE.Mesh } {
  const g = grp(), big = id === 'tub', r = big ? 0.27 : 0.15, hgt = big ? 0.38 : 0.28, tin = id === 'holed', skin = tin ? '#8E9290' : '#A57C4E';
  add(CYL(r, r * 0.8, hgt, 14, true), M(skin, { side: THREE.DoubleSide }), 0, hgt / 2, 0, g); add(CYL(r * 0.8, r * 0.8, 0.02, 14), M(tin ? '#757977' : '#8A6640'), 0, 0.012, 0, g);
  for (const y of tin ? [hgt - 0.015] : [hgt * 0.25, hgt * 0.8]) add(TOR(r * (0.8 + 0.2 * (y / hgt)) + 0.004, 0.008, 5, 20), M('#55534F'), 0, y, 0, g).rotation.x = Math.PI / 2;
  if (tin) for (const [a, y] of [[0.5, 0.08], [0.9, 0.12], [0.2, 0.15]]) add(CYL(0.02, 0.02, 0.008, 7), M('#1D1A18'), Math.sin(a) * r * 0.9, y, Math.cos(a) * r * 0.9, g).rotation.set(Math.PI / 2, 0, -a);
  const arc = new THREE.TorusGeometry(r, 0.008, 5, 18, Math.PI); arc.userData.own = true; const handle = new THREE.Mesh(arc, M('#4F4C49')); handle.position.y = hgt; handle.scale.y = big ? 1.2 : 1.35; g.add(handle);
  const wg = new THREE.CircleGeometry(r * 0.9, 16); wg.rotateX(-Math.PI / 2); wg.userData.own = true; const water = new THREE.Mesh(wg, new THREE.MeshStandardMaterial({ color: INK.clear, roughness: 0.08, metalness: 0.2 })); water.visible = false;
  g.add(blobShadow(r * 3.2, r * 3.2)); bake(g); g.add(water); return { obj: g, water };
}
/** Rings of old stones with dark joints and some moss, painted once: they go all the way down the shaft. */
function oldWall(): THREE.Texture {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512; const g = cv.getContext('2d')!, rows = 8, high = cv.height / rows; g.fillStyle = '#2b2722'; g.fillRect(0, 0, 512, 512);
  for (let r = 0; r < rows; r++) for (let i = 0, x = (r % 2) * -26; x < 512; i++) {
    const n = r * 17 + i, w = 44 + chance(n) * 34, k = 92 + chance(n * 3) * 52, y = r * high; g.fillStyle = `rgb(${k * 1.04}, ${k * 0.98}, ${k * 0.87})`; g.beginPath(); g.roundRect(x + 3, y + 3, w - 5, high - 6, 9); g.fill();
    g.fillStyle = 'rgba(255, 246, 226, 0.13)'; g.fillRect(x + 9, y + 6, w - 18, 5); g.fillStyle = 'rgba(12, 10, 8, 0.24)'; g.fillRect(x + 8, y + high - 13, w - 16, 7);
    for (let d = 0; d < 7; d++) { g.fillStyle = d % 2 ? 'rgba(20, 16, 12, 0.18)' : 'rgba(250, 240, 220, 0.12)'; g.fillRect(x + 8 + chance(n * 7 + d) * (w - 18), y + 8 + chance(n * 11 + d) * (high - 20), 4 + chance(d + n) * 7, 3); }
    if (chance(n * 13) > 0.72) { g.fillStyle = 'rgba(86, 108, 52, 0.55)'; g.beginPath(); g.ellipse(x + w * 0.5, y + high - 7, w * 0.36, 7, 0, 0, 6.3); g.fill(); }
    x += w;
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 4); t.anisotropy = 4; return t;
}
