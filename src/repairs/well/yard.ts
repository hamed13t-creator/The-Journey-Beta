/** The old well with the real island around it: its ring of stones and its small roof (scripts/art/well.py), the deep shaft with the water, and what the hero brings. */
import * as THREE from 'three';
import { CYL, M, add, look as quality } from '../../island/kit';
import type { Look } from '../../island/people';
import { Place } from '../../stage/place';
import { ease, freeScene } from '../../stage/stage';
import type { Rect } from '../../stage/walk';
import { zone } from '../../stage/zone';
import { MORNING, between } from '../../terrain/mood';
import { viewOf, type Vista } from '../../terrain/vista';
import { BUCKETS, DEEP, WELL, WHEEL, type BucketId, type Water } from './rules';

export const PULL = { x: 0, z: WELL.z + 1.15 };
const INK: Record<Water, string> = { brown: '#6B5233', cloudy: '#8C9A83', clear: '#7FB4BE' };
/** From the middle of the wheel to the rope on each side of it: the bucket goes down behind, the hands pull in front. */
const GROOVE = 0.168;
/** How high the hook is over the foot of a bucket, how wide its water is, and where the water stands in it, empty and full. */
const SIZE: Record<BucketId, { hook: number; r: number; low: number; high: number }> = { small: { hook: 0.49, r: 0.13, low: 0.04, high: 0.24 }, holed: { hook: 0.47, r: 0.128, low: 0.03, high: 0.24 }, tub: { hook: 0.76, r: 0.262, low: 0.05, high: 0.34 } };
const part = (name: string) => zone('well', (p) => p === name);

export class WellYard extends Place {
  readonly wheel = part('wheel'); /** The rusty wheel with what is left of the rope. */ readonly old = part('old'); readonly coil = part('coil'); readonly stone: THREE.Mesh; readonly buckets = {} as Record<BucketId, { obj: THREE.Group; water: THREE.Mesh }>;
  /** How deep the bucket is under the rim (negative = above it). */
  depth = -1.1; private shown = -1.1; private swing = 0;
  /** The bucket on the hook, and how full it is. */
  hook: BucketId | null = null; full = 0; water: Water = 'brown';
  /** A stone that falls: seconds since it was let go (null = in the hand). */
  falling: number | null = null;
  private line: THREE.Mesh; private hand: THREE.Mesh; private bend: THREE.Mesh; private pool: THREE.Mesh; private ring: THREE.Mesh; private ringAt = -1; private sun = new THREE.DirectionalLight(); private deep = new THREE.PointLight('#DCE6E4', 0, 9, 1.1);
  private readonly solid: Rect[] = [{ x: 0, z: WELL.z, w: 1.75, d: 1.75 }, { x: 0, z: WELL.z, w: 2.5, d: 0.35 }, { x: 1.95, z: WELL.z - 0.55, w: 0.7, d: 1.5 }, { x: -2.15, z: WELL.z + 0.62, w: 0.65, d: 0.45 }];

  /** `fetched` = the old wheel has fallen, and the new one lies ready with its rope. */
  constructor(look: Look, private land: Vista, fetched = false) {
    super(look, { half: { w: 2.9, d: 2.3 }, yaw: 0.32, pitch: 0.36, dist: 8.4, y: 1.35, x: [-1.2, 1.2], z: [-1.2, 0.6], fov: [32, 44], eyes: true }); this.camera.far = 420;
    const s = this.scene, L = this.sun, air = between(MORNING, MORNING, 0), body = part('body'); land.isle.hour(MORNING); body.position.z = WELL.z; body.traverse((o) => { o.castShadow = true; });
    L.color.copy(air.sun); L.intensity = air.sunK; L.position.copy(air.from).multiplyScalar(15); L.castShadow = !quality.light; L.shadow.mapSize.set(2048, 2048); L.shadow.normalBias = 0.03; L.shadow.radius = 3; Object.assign(L.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 30 });
    s.add(L, L.target, new THREE.HemisphereLight(air.sky, air.ground, air.hemiK), body);
    // the grass is the one of the island: here it only hides what is under it, and takes the shadows
    const lawn = new THREE.RingGeometry(WELL.r + 0.1, 9, 40, 1); lawn.rotateX(-Math.PI / 2); lawn.userData.own = true; const lid = new THREE.Mesh(lawn, new THREE.MeshBasicMaterial({ colorWrite: false })), shade = new THREE.Mesh(lawn, new THREE.ShadowMaterial({ opacity: 0.4, color: '#141B12' })); lid.renderOrder = -1; shade.receiveShadow = true; lid.position.set(0, -0.06, WELL.z); shade.position.copy(lid.position); s.add(lid, shade);
    // the shaft, and far down the water
    const wall = part('shaft'); wall.position.z = WELL.z; wall.traverse((o) => { o.receiveShadow = false; }); this.deep.position.set(0, WELL.rim - DEEP + 2.6, WELL.z);
    const disc = new THREE.CircleGeometry(WELL.r + 0.04, 28); disc.rotateX(-Math.PI / 2); disc.userData.own = true; this.pool = new THREE.Mesh(disc, new THREE.MeshStandardMaterial({ color: '#2E4B52', roughness: 0.08, metalness: 0.35, emissive: '#36555E', emissiveIntensity: 0.5 })); this.pool.position.set(0, WELL.rim - DEEP, WELL.z);
    const rg = new THREE.RingGeometry(0.8, 1, 28); rg.rotateX(-Math.PI / 2); rg.userData.own = true; this.ring = new THREE.Mesh(rg, new THREE.MeshBasicMaterial({ color: '#D5E8EA', transparent: true, opacity: 0, depthWrite: false })); this.ring.position.set(0, WELL.rim - DEEP + 0.01, WELL.z); s.add(wall, this.deep, this.pool, this.ring);
    // the wheels, the ropes, the buckets
    for (const w of [this.wheel, this.old]) { w.position.set(0, WHEEL, WELL.z); s.add(w); } this.wheel.visible = false; this.old.visible = !fetched; this.coil.position.set(1.05, 0, 0.75); this.coil.visible = fetched; s.add(this.coil);
    const rope = M('#CDB57F'); this.bend = add(new THREE.TorusGeometry(GROOVE, 0.016, 6, 18, Math.PI), rope, 0, WHEEL, WELL.z, s); this.bend.geometry.userData.own = true; this.bend.rotation.y = Math.PI / 2; this.line = add(CYL(0.016, 0.016, 1, 7), rope, 0, 0, 0, s); this.hand = add(CYL(0.016, 0.016, 1, 7), rope, 0, 0, 0, s);
    this.stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), M('#8E887C')); this.stone.geometry.userData.own = true; this.stone.visible = false; s.add(this.stone);
    for (const id of Object.keys(BUCKETS) as BucketId[]) { const obj = part(id), g = new THREE.CircleGeometry(SIZE[id].r, 16); g.rotateX(-Math.PI / 2); g.userData.own = true; const water = add(g, new THREE.MeshStandardMaterial({ roughness: 0.08, metalness: 0.2 }), 0, 0, 0, obj); water.visible = water.castShadow = false; obj.rotation.y = 0.6; this.buckets[id] = { obj, water }; obj.visible = fetched; s.add(obj); } this.hang(null);
    this.hero.put(1.3, 2.0, -2.7); this.dog.put(2.0, 2.1, -2.6); this.cut();
  }
  get behind() { return this.land; }
  protected solidRects() { return this.solid; }
  /** Not in the ground, not in the well, not through its roof. */
  protected clear(p: THREE.Vector3) { const r = Math.hypot(p.x, p.z - WELL.z); return p.y > 0.3 && p.y > this.land.isle.ground.land(p.x - 10, p.z + 44 - WELL.z) - this.land.isle.buildings.wellhead.position.y + 0.3 && (r > 1.7 || (r > 1 && p.y < 2.3)); }
  private stand() { for (const [id, x, z] of [['holed', 1.75, 1.2], ['small', 2.25, 0.95], ['tub', 2.35, 1.65]] as const) { const o = this.buckets[id].obj; o.position.set(x, 0, z); o.rotation.z = 0; } }
  /** Hang a bucket on the hook, or put it down with the others. */
  hang(id: BucketId | null) { this.stand(); for (const b of Object.values(this.buckets)) b.water.visible = false; this.hook = id; this.full = 0; this.depth = this.shown = -1.1; this.line.visible = this.hand.visible = this.bend.visible = !!id; }
  drop() { this.stone.visible = true; this.stone.position.set(0, WELL.rim + 0.5, WELL.z); this.falling = 0; }
  splash(big = 1) { this.ringAt = 0; this.ring.userData.big = big; }
  /** Look down the shaft: the eye gets used to the dark, and the stones become brighter. */
  inShaft = false;
  /** A push for the bucket, so that it swings. */
  nudge(k: number) { this.swing = Math.min(0.2, this.swing + k); }

  protected live(dt: number, t: number) {
    this.deep.intensity = ease(this.deep.intensity, this.inShaft ? 9 : 1.5, 3, dt); (this.pool.material as THREE.MeshStandardMaterial).emissiveIntensity = 0.42 + Math.sin(t * 1.7) * 0.05;
    if (this.falling !== null) { this.falling += dt; const y = WELL.rim + 0.35 - 4.905 * this.falling ** 2; this.stone.position.y = y; this.stone.rotation.set(t * 5, t * 3, 0); if (y < WELL.rim - DEEP) { this.stone.visible = false; this.falling = null; this.splash(1.3); } }
    if (this.ringAt >= 0) { this.ringAt += dt; const k = this.ringAt / 1.3; this.ring.scale.setScalar(0.05 + k * 0.55 * (this.ring.userData.big ?? 1)); (this.ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.8 * (1 - k)); if (k >= 1) this.ringAt = -1; }
    const before = this.shown; this.shown = ease(this.shown, this.depth, 11, dt); this.swing *= Math.exp(-0.7 * dt); this.wheel.rotation.x -= (this.shown - before) / GROOVE;
    if (this.hook) {
      const y = WELL.rim - this.shown, sway = Math.sin(t * 2.1) * this.swing, b = this.buckets[this.hook], q = SIZE[this.hook], z = WELL.z - GROOVE; b.obj.position.set(sway * 0.4, y - q.hook, z); b.obj.rotation.z = sway * 0.5;
      b.water.visible = this.full > 0.02; b.water.position.y = q.low + this.full * (q.high - q.low); b.water.scale.setScalar(0.84 + 0.16 * this.full); (b.water.material as THREE.MeshStandardMaterial).color.set(INK[this.water]);
      const h = this.hero.at; taut(this.line, [0, WHEEL, z], [sway * 0.4, Math.min(y, WHEEL - 0.05), z]); taut(this.hand, [0, WHEEL, WELL.z + GROOVE], [h.x + 0.02, 1.12, h.z - 0.3]);
    }
  }
  dispose() { this.land.dispose(); freeScene(this.scene); this.sun.shadow.map?.dispose(); }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
/** A rope that is pulled tight between two points. */
function taut(rope: THREE.Mesh, a: [number, number, number], b: [number, number, number]) { A.set(...a); B.set(...b).sub(A); rope.position.copy(A).addScaledVector(B, 0.5); rope.scale.set(1, B.length(), 1); rope.quaternion.setFromUnitVectors(UP, B.normalize()); }
export const openYard = async (look: Look, fetched = false) => new WellYard(look, await viewOf('well', look), fetched);
