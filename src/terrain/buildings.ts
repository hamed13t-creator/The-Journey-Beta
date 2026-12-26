/** What people once built on the island: the old house, the workshop, the well, the pier, the field, the bridge and the lighthouse. Each one also tells the ground where it carries and where it stops. */
import * as THREE from 'three';
import { HOUSE } from '../house/plan';
import { oldHouse } from '../island/homestead';
import { BOX, M, add } from '../island/kit';
import { ease } from '../stage/stage';
import { Mason } from '../stage/mason';
import { partOf, type Stuff } from '../stage/village';
import { buildLighthouse, type Lighthouse } from './lighthouse';
import type { Ground } from './ground';
import { HOUSE_AT, LIGHTHOUSE_AT, PIER } from './places';

const DARK = { grain: 'dark' } as const, at = (x: number, y: number, z: number, turn = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn));
/** In open daylight the painted kit is too red: roofs, boards and walls that the sun has bleached. */
const BLEACH: Record<string, [number, number, number]> = { tiles: [0.92, 1.25, 1.25], wood: [1, 1.14, 1.2], plaster: [1.1, 1.18, 1.32], stone: [1.15, 1.18, 1.25] } satisfies Partial<Record<Stuff, [number, number, number]>>;

/** The lock of the house door: it hangs on one screw, and the wood behind it is pale where it broke. */
function brokenLock(): THREE.Group {
  const g = new THREE.Group(), pale = M('#A9845A'); g.position.set(0.84, 1.02, 0.07); for (const [x, y, w, t] of [[0.03, 0.04, 0.05, 0.3], [0, -0.03, 0.035, -0.25], [0.06, -0.1, 0.03, 0.12]]) add(BOX(w, 0.16, 0.02), pale, x, y, 0, g).rotation.z = t;
  const iron = add(BOX(0.12, 0.17, 0.045), M('#3B3F42', { metalness: 0.6, roughness: 0.5 }), -0.02, -0.13, 0.04, g); iron.rotation.z = 0.75; return g;
}

export class Buildings {
  readonly group = new THREE.Group(); readonly light: Lighthouse = buildLighthouse(); /** From the plan of the lighthouse to the island. */ readonly lightAt = new THREE.Matrix4();
  private door = partOf('door', '#C9A67E'); private ajar = 0; private flag: THREE.Mesh; private spin = 0; private bleached = new Map<THREE.Material, THREE.Material>();

  /** `levels` = height of the ground at the house, the workshop, the lighthouse, the field and the well. */
  constructor(private g: Ground, levels: number[], o: { dry: boolean; lit: boolean }) {
    const m = new Mason(); this.house(levels[0], o.dry); this.workshop(m, levels[1]); this.lighthouse(levels[2]); this.field(m, levels[3]); this.well(m, levels[4]); this.pier(m);
    m.frame(null); this.group.add(m.build()); this.flag = this.summit(); this.light.shine(o.lit); this.lit = o.lit;
    this.group.traverse((q) => { const k = q as THREE.Mesh; if (k.isMesh) k.material = this.bleach(k.name, k.material as THREE.Material); });
  }
  private lit: boolean;
  /** The kit is shared with the rooms, so the island paints its own copy of each material. */
  private bleach(name: string, m: THREE.Material): THREE.Material { const c = BLEACH[name]; if (!c) return m; let n = this.bleached.get(m); if (!n) { n = m.clone(); (n as THREE.MeshStandardMaterial).color.multiply(new THREE.Color(...c)); this.bleached.set(m, n); } return n; }
  private solid(x: number, z: number, w: number, d: number, y: number, y1: number, turn = 0) { this.g.addWall({ x, z, w, d, turn, y, y1 }); }

  /** 0 = the door of the house is shut, 1 = wide open; it moves on stiff hinges. */
  push(k: number) { this.want = -1.45 * k; } private want = 0;
  /** The same for the door of the lighthouse. */
  open(k: number, now = false) { this.gate = -1.75 * k; if (now) this.light.leaf.rotation.y = this.gate; } private gate = 0;
  tick(dt: number, time: number) {
    const leaf = this.light.leaf.rotation; leaf.y = ease(leaf.y, this.gate, 4, dt);
    if (this.lit) { this.spin += dt; this.light.lamp.rotation.y = this.spin; } this.ajar = ease(this.ajar, this.want, 5, dt); this.door.rotation.y = this.ajar;
    const p = this.flag.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(time * 5 + p.getX(i) * 4) * 0.12 * p.getX(i)); p.needsUpdate = true;
  }

  private house(y: number, dry: boolean) {
    const { x, z } = HOUSE_AT, h = new THREE.Group(); h.position.set(x, y + 0.03, z); this.door.position.set(-HOUSE.w / 2 + 1.42, 0, HOUSE.d / 2 + 0.02); this.door.scale.set(0.95, 1, 1); this.door.add(brokenLock()); h.add(dry ? oldHouse([]) : oldHouse(), this.door); this.group.add(h);
    this.solid(x, z, 10.3, 8.3, y - 2, y + 4); this.solid(x - 1.6, z + 4.45, 1.3, 0.7, y - 1, y + 0.5);
  }
  private workshop(m: Mason, y: number) {
    const x = -62, z = 42; m.frame(at(x, y, z)); for (const a of [-3.4, 0, 3.4]) for (const b of [-2.4, 2.4]) m.block('wood', a, -0.3, b, 0.22, 3, 0.22, DARK);
    for (let i = 0; i < 24; i++) { m.box('wood', -3.4 + i * 0.283, 0, -2.45, -3.4 + i * 0.283 + 0.27, 2.55, -2.38); if (i < 17) for (const a of [-3.45, 3.38]) m.box('wood', a, 0, -2.4 + i * 0.283, a + 0.07, 2.55, -2.4 + i * 0.283 + 0.27); }
    m.part('roof', 0, 2.55, 0, 0, [0.66, 0.42, 0.6]); m.box('wood', -1.4, 0.75, -2, 1.6, 0.84, -1.2, DARK); for (const a of [-1.3, 1.5]) for (const b of [-1.95, -1.25]) m.block('wood', a, 0, b, 0.1, 0.75, 0.1, DARK); m.part('crate', 2.5, 0, -1.4, 0.3, 0.8); m.part('crate', -2.6, 0, 1, 1.1, 0.7);
    this.solid(x, z - 2.4, 7, 0.3, y - 1, y + 3); for (const s of [-1, 1]) this.solid(x + s * 3.4, z, 0.3, 5, y - 1, y + 3); this.solid(x, z - 1.6, 3, 0.9, y - 1, y + 1);
  }
  /** A ring of stones under a little roof. */
  private well(m: Mason, y: number) {
    const x = -10, z = 44; for (let r = 0; r < 4; r++) for (let i = 0; i < 12; i++) { m.frame(at(x, y, z, -((i + (r % 2) * 0.5) / 12) * Math.PI * 2)); m.block('stone', 0.92, r * 0.22 - 0.05, 0, 0.3, 0.21, 0.5, { tint: ['#D8CDB8', '#C9BDA6', '#E0D6C2'][(i + r) % 3] }); }
    m.frame(at(x, y, z)); for (const s of [-1, 1]) { m.block('wood', s * 1.05, 0, 0, 0.14, 2.3, 0.14, DARK); for (let i = 0; i < 9; i++) m.beam(-1.45 + i * 0.36, 2.85, 0, -1.45 + i * 0.36, 2.15, s * 0.95, 0.34, 0.05); } m.beam(-1.1, 1.75, 0, 1.1, 1.75, 0, 0.16, 0.16); this.g.addPost({ x, z, r: 1.05 });
  }
  private pier(m: Mason) {
    const { x, z, y, wide } = PIER, w = wide / 2; m.frame(at(x, y, z)); for (let i = 0; i < 52; i++) m.box('wood', -w, -0.08, i * 0.27 - 3, w, 0, i * 0.27 - 2.75);
    for (let i = 0; i < 6; i++) for (const s of [-0.95, 0.95]) m.block('wood', s, -4, i * 2.1 - 0.4, 0.2, 4.6 + (i % 2) * 0.3, 0.2, DARK); this.g.addDeck({ x, z: z + 4, w: wide, d: 14.1, turn: 0, y }); this.solid(x, z + 5, wide - 0.1, 12, -4, y - 0.02);        // nobody wades under it with the head through the boards
  }
  /** The bridge stands from now on. */
  /** New wood is lighter than what has stood in the rain for years. */
  addBridge() { const m = new Mason(); this.bridge(m); m.frame(null); const b = m.build(); b.traverse((q) => { const k = q as THREE.Mesh; if (k.isMesh) { const n = (k.material as THREE.MeshStandardMaterial).clone(); n.color.multiply(new THREE.Color(2.3, 2.1, 1.75)); k.material = n; } }); this.group.add(b); return b; }
  /** Over the stream, on the way to the forest. */
  private bridge(m: Mason) {
    const g = this.g, a = [46.7, 43.3], b = [56.5, 33.9], dx = b[0] - a[0], dz = b[1] - a[1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = Math.max(g.land(a[0], a[1]), g.land(b[0], b[1])) + 0.1, turn = Math.atan2(-dz, dx), long = Math.hypot(dx, dz) + 1.4; m.frame(at(x, y, z, turn));
    for (let i = 0; i < long / 0.3; i++) m.box('wood', -long / 2 + i * 0.3, -0.08, -1.25, -long / 2 + i * 0.3 + 0.28, 0, 1.25);
    for (const s of [-1.15, 1.15]) { m.beam(-long / 2, -0.2, s, long / 2, -0.2, s, 0.2, 0.24); m.beam(-long / 2 + 0.3, 0.95, s, long / 2 - 0.3, 0.95, s, 0.1, 0.1); for (let i = 0; i <= 5; i++) m.block('wood', -long / 2 + 0.3 + (i * (long - 0.6)) / 5, -1.6, s, 0.13, 2.6, 0.13, DARK); }
    g.addDeck({ x, z, w: long, d: 2.5, turn, y }); for (const s of [-1, 1]) this.solid(x + Math.sin(turn) * s * 1.2, z + Math.cos(turn) * s * 1.2, long - 0.6, 0.12, y - 0.4, y + 1, turn);
  }
  /** The field lies fallow behind its old fence, with a gate to the west. */
  private field(m: Mason, y: number) {
    const x = 20, z = 62; m.frame(at(x, y, z));
    for (const [x0, z0, x1, z1] of [[-9, -7.4, 9, -7.4], [-9, 7.4, 9, 7.4], [9, -7.4, 9, 7.4], [-9, -7.4, -9, -4.6], [-9, 1.6, -9, 7.4]]) {
      const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2); for (let i = 0; i <= n; i++) m.block('wood', x0 + ((x1 - x0) * i) / n, -0.3, z0 + ((z1 - z0) * i) / n, 0.13, 1.35, 0.13, DARK);
      for (const h of [0.4, 0.82]) m.beam(x0, h, z0, x1, h, z1, 0.06, 0.13); this.solid(x + (x0 + x1) / 2, z + (z0 + z1) / 2, Math.abs(x1 - x0) + 0.1, Math.abs(z1 - z0) + 0.1, y - 0.5, y + 0.9);
    }
  }
  /** It looks over the bay to the east. */
  private lighthouse(y: number) {
    const T = Math.PI / 2, L = this.light, v = new THREE.Vector3(); L.group.rotation.y = T; L.group.position.set(LIGHTHOUSE_AT.x, y, LIGHTHOUSE_AT.z); L.group.updateMatrixWorld(true); this.lightAt.copy(L.group.matrixWorld); this.group.add(L.group);
    for (const o of L.decks) { v.set(o.x, o.y, o.z).applyMatrix4(this.lightAt); this.g.addDeck({ x: v.x, z: v.z, y: v.y, w: o.w, d: o.d, turn: T, solid: o.solid }); }
    for (const o of L.walls) { v.set(o.x, o.y, o.z).applyMatrix4(this.lightAt); this.g.addWall({ x: v.x, z: v.z, y: v.y - (o.y ? 0 : 1), y1: y + o.y1, w: o.w, d: o.d, turn: T + (o.turn ?? 0) }); }
  }
  /** A pole with a little flag on the highest point. */
  private summit(): THREE.Mesh {
    const x = 33, z = -74, y = this.g.land(x, z), pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 3, 6), new THREE.MeshStandardMaterial({ color: '#7a5c3d' })); pole.position.set(x, y + 1.4, z); pole.castShadow = true;
    const c = new THREE.PlaneGeometry(1.1, 0.6, 8, 2); c.translate(0.55, 0, 0); const f = new THREE.Mesh(c, new THREE.MeshStandardMaterial({ color: '#c4553a', side: THREE.DoubleSide, roughness: 1 })); f.position.set(x, y + 2.5, z); this.group.add(pole, f); return f;
  }
}
