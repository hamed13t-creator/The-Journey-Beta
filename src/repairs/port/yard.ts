/** The old pier in real size: boards on two long beams, posts in the sand, a sea that comes and goes, and the boat that brings what we need. */
import * as THREE from 'three';
import { Sailboat, supplyBoat } from '../../crossing/sailboat';
import { BOX, CYL, M, RB, TOR, add, bake, grp } from '../../island/kit';
import type { Spot } from '../../island/nature';
import { OKI, type Look } from '../../island/people';
import { lighthouse } from '../../island/tower3d';
import { Actor } from '../../stage/actor';
import { AFTERNOON, Outdoors, chance, tufts } from '../../stage/outdoors';
import type { Rect } from '../../stage/walk';
import { GAP, sag, spans, water } from './rules';

/** The pier goes north over the sea: from the sand (z = 0.8) to deep water. Everybody walks on its boards at height 0. */
export const PIER = { south: 0.8, north: -8.6, half: 0.72 }, BOARD_W = 0.2, SLOPE = 0.17;
const COUNT = Math.round((PIER.south - PIER.north) / BOARD_W), LEVEL = { high: -0.24, low: -1.12 };
/** Boards that are gone, and the one that only looks good. */
export const HOLES = [7, 15, 24], ROTTEN = 15, STORE = { x: 1.9, z: 2.0 }, BARREL = { x: -1.75, z: 1.7 }, MAST = { x: -1.15, z: 1.15 };
export const boardZ = (i: number) => PIER.south - (i + 0.5) * BOARD_W;
const sand = (z: number) => (z < 0 ? Math.max(-2.2, z * SLOPE) : 0);
/** The sag is drawn six times as large as it is, so that eyes can see it from the shore. */
const SHOWN = 6;

function plants(): Spot[] {
  const out: Spot[] = [...tufts(150, { w: 10, d: 9 }, (_x, z) => z < 3.4, 1.3)]; for (const [m, x, z, s] of [['rock1', -4.6, -0.6, 1.1], ['rock2', -5.6, 0.7, 1.3], ['rock2', 5.4, -1.6, 0.9], ['bushf', 5.2, 4.8, 1.2], ['bush', -4.4, 4.6, 1.3], ['fern', 3.4, 4.2, 1]] as const) out.push({ m, x, y: 0, z, ry: x, s }); return out;
}
export class PortYard extends Outdoors {
  readonly cart = grp(); readonly crate = grp(); readonly part = lampPart(); readonly skipper = Actor.person(OKI, 1.76); readonly ship = supplyBoat(); readonly barrels: THREE.Group[] = []; readonly post = grp(); readonly stick = grp(); readonly flag: THREE.Mesh;
  /** Where the new post stands (metres from the southern support), and the load in the middle of the longest part. */
  at: number | null = null; load = 0; broken = 0; touching: 'none' | 'post' = 'none'; onSlide: () => void = () => {};
  private bend = 0; private deck: THREE.InstancedMesh; private beams: THREE.InstancedMesh; private gone = new Set(HOLES.filter((i) => i !== ROTTEN)); private fresh = new Set<number>(); private hours = 0; private moor = new Sailboat().furl(); private keys = 0; private wet: Rect[]; private rails: Rect[]; private rowed = 1; private hoist = 0; private free: { o: THREE.Object3D; v: number; spin: number }[] = [];

  constructor(look: Look) {
    super(look, { half: { w: 6, d: 9.2 }, yaw: 0.62, pitch: 0.33, dist: 8.8, y: 0.5, x: [-1.2, 1.2], z: [-6.4, 1.2], fov: [32, 46] }, { hour: { ...AFTERNOON, from: [7, 7, 5] }, sea: 0, height: (_x, z) => (z > 0 ? 0 : sand(z)), plants: plants(), paint: beach });
    const s = this.scene, own = (g: THREE.BufferGeometry) => { g.userData.own = true; return g; }, wood = () => new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.92 });
    this.deck = new THREE.InstancedMesh(own(new THREE.BoxGeometry(1.44, 0.045, BOARD_W - 0.022)), wood(), COUNT); this.beams = new THREE.InstancedMesh(own(new THREE.BoxGeometry(0.09, 0.13, 0.205)), wood(), COUNT * 2); for (const m of [this.deck, this.beams]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; s.add(m); }
    const c = new THREE.Color(); for (let i = 0; i < COUNT; i++) { this.deck.setColorAt(i, c.set(['#9A7C5A', '#8C6E4E', '#A48866', '#7F664B'][Math.floor(chance(i * 3) * 4)])); for (const k of [0, 1]) this.beams.setColorAt(i * 2 + k, c.set('#6A5038')); }
    const posts = grp(); for (const z of [0.5, GAP.from, GAP.to, -8.3]) for (const x of [-0.62, 0.62]) { const deep = sand(z) - 0.3, tall = z === -8.3 || z === GAP.to ? 0.5 : 0.02; add(CYL(0.085, 0.1, tall - deep, 10), M('#5E4630'), x, (tall + deep) / 2, z, posts); if (tall > 0.1) for (const y of [0.28, 0.34]) add(TOR(0.1, 0.018, 5, 14), M('#C9B283'), x, y, z, posts).rotation.x = Math.PI / 2; }
    add(CYL(0.1, 0.06, 0.28, 9), M('#4A3826'), 0.6, sand(-4) + 0.08, -4, posts).rotation.z = 0.12; add(CYL(0.1, 0.07, 0.2, 9), M('#4A3826'), -0.62, sand(-4) + 0.05, -4.05, posts); s.add(bake(posts));
    // the new post: two legs and a beam across, under the deck
    for (const x of [-0.6, 0.6]) add(CYL(0.095, 0.105, 1, 10), M('#B98F5C'), x, -0.5, 0, this.post); add(BOX(1.5, 0.12, 0.13), M('#C79C67'), 0, -0.06, 0, this.post); bake(this.post); this.post.visible = false; s.add(this.post);
    for (let i = 0; i < 6; i++) { const b = barrel(); b.position.set(BARREL.x - (i % 2) * 0.62, 0, BARREL.z + Math.floor(i / 2) * 0.6); this.barrels.push(b); s.add(b); this.solid.push({ x: b.position.x, z: b.position.z, w: 0.45, d: 0.45 }); }
    const pile = grp(STORE.x, 0, STORE.z); for (let i = 0; i < 7; i++) { const b = add(BOX(1.4, 0.045, 0.19), M(i % 2 ? '#DDBE8B' : '#D2AF78'), 0, 0.03 + Math.floor(i / 2) * 0.05, (i % 2) * 0.21 + chance(i) * 0.03, pile); b.rotation.y = (chance(i * 3) - 0.5) * 0.07; } bake(pile); s.add(pile); this.solid.push({ x: STORE.x, z: STORE.z + 0.1, w: 1.5, d: 0.5 });
    // a stick for the tide, a mast for the flag, the cart
    add(CYL(0.018, 0.02, 1.1, 6), M('#C9A66C'), 0, 0.35, 0, this.stick); add(BOX(0.13, 0.09, 0.01), M('#C4553A'), 0.07, 0.83, 0, this.stick); bake(this.stick); this.stick.visible = false; s.add(this.stick);
    const mast = grp(MAST.x, 0, MAST.z); add(CYL(0.03, 0.045, 3.4, 9), M('#8F7450'), 0, 1.7, 0, mast); add(CYL(0.05, 0.05, 0.05, 10), M('#C9B283'), 0, 3.42, 0, mast); s.add(bake(mast)); const f = own(new THREE.PlaneGeometry(0.85, 0.55, 12, 4)); f.translate(0.45, 0, 0); this.flag = new THREE.Mesh(f, new THREE.MeshStandardMaterial({ color: '#C4553A', side: THREE.DoubleSide, roughness: 0.9 })); this.flag.position.set(MAST.x, 0.7, MAST.z); this.flag.castShadow = true; this.flag.visible = false; s.add(this.flag);
    add(BOX(0.72, 0.06, 0.95), M('#A97C4C'), 0, 0.36, 0, this.cart); for (const x of [-0.4, 0.4]) { const w = add(TOR(0.24, 0.03, 7, 20), M('#5B4A36'), x, 0.25, 0, this.cart); w.rotation.y = Math.PI / 2; for (let i = 0; i < 4; i++) add(BOX(0.02, 0.46, 0.03), M('#8A6E4A'), x, 0.25, 0, this.cart).rotation.x = (i * Math.PI) / 4; } for (const x of [-0.22, 0.22]) add(CYL(0.02, 0.02, 0.96, 7), M('#8A6E4A'), x, 0.67, 0.8, this.cart).rotation.x = 1.012; bake(this.cart); this.cart.rotation.y = Math.PI; this.cart.visible = false; s.add(this.cart);
    for (const y of [0.06, 0.24, 0.42]) add(RB(0.6, 0.15, 0.6, 0.01), M('#C79C67'), 0, y + 0.03, 0, this.crate); for (const x of [-0.27, 0.27]) for (const z of [-0.27, 0.27]) add(BOX(0.08, 0.56, 0.08), M('#8F6B42'), x, 0.28, z, this.crate); bake(this.crate); this.crate.visible = false; this.part.visible = false; s.add(this.crate, this.part);
    this.moor.obj.position.set(-2.05, LEVEL.high - 0.1, -6.9); s.add(this.moor.obj, this.ship, this.skipper.obj); this.skipper.obj.visible = false; this.ship.visible = false; const tower = lighthouse(); tower.scale.setScalar(4.3); tower.position.set(-17, -1, -29); s.add(tower);
    this.rails = [-1, 1].map((k) => ({ x: k * (PIER.half + 0.06), z: (PIER.north - 0.5) / 2 - 0.3, w: 0.08, d: -PIER.north - 0.5 })); this.rails.push({ x: 0, z: PIER.north + 0.1, w: 2, d: 0.2 }); this.wet = [-1, 1].map((k) => ({ x: k * 3.5, z: -5, w: 5.3, d: 8 }));
    this.tide(0); this.hero.put(0.9, 3.4, 2.9); this.dog.put(1.7, 3.5, 2.8); this.cut();
  }
  /* ---------- where feet stand ---------- */
  protected solidRects() { return [...this.solid, ...this.rails, ...this.wet]; }
  private underfoot(x: number, z: number) { return Math.abs(x) < PIER.half && z < PIER.south ? this.droop(z) : sand(z); }
  protected light(x: number, z: number) { super.light(x, z - 2.5); }
  get level() { return LEVEL.low + (LEVEL.high - LEVEL.low) * water(this.hours); }
  /** The sea so many hours after high water. */
  tide(hours: number) { this.hours = hours; const y = this.level, edge = y / SLOPE; this.sea?.position.set(0, y + 0.01, edge - 55); for (const w of this.wet) { w.z = (edge - 0.1 - 10) / 2; w.d = 10 + edge - 0.1; } if (this.moor) this.moor.obj.position.y = Math.max(y - 0.1, sand(-6.9) + 0.02); }

  /* ---------- the deck ---------- */
  /** How far the boards hang down at this place. */
  private droop(z: number): number {
    const d = GAP.from - z; if (d <= 0 || d >= GAP.long) return 0; let a = 0; const parts = spans(this.at), max = Math.max(...parts); for (const l of parts) { if (d <= a + l) { const k = (d - a) / l; return -Math.sin(Math.PI * k) * (this.bend * (l === max ? 1 : 0.12) + (this.at === null ? this.broken * 0.5 : 0)); } a += l; } return 0;
  }
  has(i: number) { return !this.gone.has(i); }
  lay(i: number) { this.gone.delete(i); this.fresh.add(i); this.deck.setColorAt(i, new THREE.Color('#D9B982')); this.deck.instanceColor!.needsUpdate = true; }
  snap(i: number) { this.gone.add(i); }
  private paintDeck() {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(0.0001, 0.0001, 0.0001);
    for (let i = 0; i < COUNT; i++) { const z = boardZ(i), y = this.droop(z), slope = (this.droop(z - 0.1) - this.droop(z + 0.1)) / -0.2, wild = this.fresh.has(i) ? 0 : 1; q.setFromEuler(e.set(-slope, (chance(i * 11) - 0.5) * 0.06 * wild, (chance(i * 7) - 0.5) * 0.02 * wild)); this.deck.setMatrixAt(i, m.compose(new THREE.Vector3((chance(i * 5) - 0.5) * 0.06 * wild, y - 0.022, z), q, this.gone.has(i) ? none : one)); for (const k of [0, 1]) this.beams.setMatrixAt(i * 2 + k, m.compose(new THREE.Vector3((k - 0.5) * 1.1, y - 0.115, z), q.setFromEuler(e.set(-slope, 0, 0)), one)); }
    this.deck.instanceMatrix.needsUpdate = this.beams.instanceMatrix.needsUpdate = true;
  }
  /** Where a load presses hardest. */
  get middle() { let a = 0; const parts = spans(this.at), max = Math.max(...parts); for (const l of parts) { if (l === max) return GAP.from - a - l / 2; a += l; } return GAP.from - 2; }
  /** The new post under the deck; null = it is not there yet. `seen` shows it while it is still being placed. */
  stand(at: number, set: boolean) { const z = GAP.from - at, deep = -sand(z) + (set ? 0.1 : -0.05); this.post.visible = true; this.post.position.set(0, -0.18, z); this.post.scale.set(1, deep, 1); this.at = set ? at : null; }
  hands(on: 'none' | 'post') { this.touching = on; this.keys = 0; }
  slide = 0.8;
  private move(by: number) { this.slide = Math.min(3.7, Math.max(0.3, this.slide + by)); this.stand(this.slide, false); this.onSlide(); }
  steer(x: number, y: number) { if (this.touching === 'none') super.steer(x, y); else { super.steer(0, 0); this.keys = x; } }
  drag(dx: number) { if (this.touching === 'post') this.move(dx * -5 * this.side); }
  /** The camera looks at the post from the east: north is on its right. */
  readonly side = -1;

  /* ---------- barrels, boat, flag ---------- */
  onDeck(i: number) { const b = this.barrels[i]; b.position.set([-0.3, 0.3, -0.3, 0.3, 0][i % 5], 0, this.middle + [0.3, 0.3, -0.3, -0.3, 0][i % 5]); if (i === 4) b.position.y = 0.62; b.rotation.set(0, chance(i) * 3, 0); }
  spill() { this.barrels.forEach((b, i) => { if (Math.abs(b.position.x) < 0.5 && b.position.z < 0) this.free.push({ o: b, v: 0, spin: (i % 2 ? 1 : -1) * 2 }); }); }
  barrelsBack() { this.free = []; this.load = 0; this.barrels.forEach((b, i) => { b.position.set(BARREL.x - (i % 2) * 0.62, 0, BARREL.z + Math.floor(i / 2) * 0.6); b.rotation.set(0, 0, 0); }); }
  raise(k: number) { this.hoist = k; this.flag.visible = k > 0; }
  /** 1 = far out at sea, 0 = at the end of the pier. */
  sail(k: number) { this.rowed = k; this.ship.visible = true; }

  protected live(dt: number, t: number) {
    super.live(dt, t); if (this.keys && this.touching === 'post') this.move(-this.keys * dt * 0.9 * this.side); const goal = this.load ? sag(this.load, Math.max(...spans(this.at))) * SHOWN : 0; this.bend += (goal - this.bend) * (1 - Math.exp(-5 * dt)); this.paintDeck();
    for (const a of [this.hero, this.dog]) a.at.y = this.underfoot(a.at.x, a.at.z); for (const b of this.barrels) if (!this.free.some((q) => q.o === b) && Math.abs(b.position.x) < 0.5 && b.position.z < 0) b.position.y = this.droop(b.position.z) + (b === this.barrels[4] ? 0.62 : 0);
    for (const q of this.free) { q.v -= 9.81 * dt; const floor = Math.max(this.level - 0.18, sand(q.o.position.z)); q.o.position.y += q.v * dt; q.o.position.x += Math.sign(q.spin) * dt * (q.o.position.y > floor ? 0.9 : 0.12); if (q.o.position.y < floor) { q.o.position.y = floor + Math.sin(t * 1.7 + q.spin) * 0.03; q.v = 0; } else q.o.rotation.z += q.spin * dt; }
    if (this.cart.visible) { const y = this.droop(this.cart.position.z); this.cart.position.y = y; if (this.crate.parent === this.scene && this.crate.visible && this.riding) { this.crate.position.set(this.cart.position.x, y + 0.39, this.cart.position.z); } }
    const w = this.flag.geometry.attributes.position; if (this.hoist) { for (let i = 0; i < w.count; i++) { const x = w.getX(i); w.setZ(i, Math.sin(x * 7 - t * 6) * 0.07 * x); } w.needsUpdate = true; this.flag.position.y = 0.7 + this.hoist * 2.35; this.flag.rotation.y = 0.35 + Math.sin(t * 0.7) * 0.15; }
    this.moor.obj.rotation.set(Math.sin(t * 0.9) * 0.015, 0.03, Math.sin(t * 1.1) * 0.03); if (this.ship.visible) { const k = this.rowed; this.ship.position.set(2.2 + k * 5, this.level - 0.12 + Math.sin(t * 1.2) * 0.03, -6.6 - k * 26); this.ship.rotation.set(Math.sin(t) * 0.02, k * 0.2, Math.sin(t * 1.3) * 0.02); if (this.aboard) { this.skipper.at.set(this.ship.position.x - 0.1, this.ship.position.y + 0.42, this.ship.position.z - 1.2); } } this.skipper.update(dt, t);
  }
  riding = false; aboard = true;
}
function beach(x: number, z: number): THREE.Color {
  const c = new THREE.Color('#DCC596'), n = 0.5 + 0.5 * Math.sin(x * 1.1 + Math.sin(z * 1.7) * 1.4), green = Math.min(1, Math.max(0, (z - 3.1 + Math.sin(x * 1.3) * 0.5 + chance(Math.round(x * 6) + Math.round(z * 6) * 31) * 0.5) / 1.1)); if (z < 0) c.lerp(new THREE.Color('#A98E63'), Math.min(1, -z / 2.2)); c.multiplyScalar(0.95 + n * 0.06 + chance(Math.round(x * 9) + Math.round(z * 9) * 57) * 0.05); return c.lerp(new THREE.Color('#8D9B52').multiplyScalar(0.92 + n * 0.12), green);
}
function barrel(): THREE.Group { const g = grp(); add(CYL(0.21, 0.25, 0.3, 14), M('#8F6B42'), 0, 0.45, 0, g); add(CYL(0.25, 0.21, 0.3, 14), M('#8F6B42'), 0, 0.15, 0, g); for (const y of [0.1, 0.5]) add(TOR(0.225, 0.014, 5, 22), M('#54524C'), 0, y, 0, g).rotation.x = Math.PI / 2; add(CYL(0.19, 0.19, 0.01, 14), M('#5B8FA0', { roughness: 0.2 }), 0, 0.592, 0, g); return bake(g) as THREE.Group; }
/** The new part for the big lamp: a glass bell with a bright coil on a brass foot. */
function lampPart(): THREE.Group { const g = grp(); add(CYL(0.13, 0.17, 0.1, 18), M('#B98A3C', { roughness: 0.35, metalness: 0.5 }), 0, 0.05, 0, g); add(CYL(0.09, 0.12, 0.08, 18), M('#9A7230', { roughness: 0.35, metalness: 0.5 }), 0, 0.14, 0, g); const b = add(CYL(0.13, 0.1, 0.24, 18), M('#DCEBEA', { transparent: true, opacity: 0.45, roughness: 0.05 }), 0, 0.3, 0, g); b.castShadow = false; for (let i = 0; i < 4; i++) add(TOR(0.045, 0.008, 6, 16), M('#F2C46A', { emissive: '#F2B45A', emissiveIntensity: 0.7 }), 0, 0.23 + i * 0.045, 0, g).rotation.x = Math.PI / 2; return g; }
