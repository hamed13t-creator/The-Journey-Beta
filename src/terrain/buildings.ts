/** What people once built on the island: the old house, the workshop, the well, the pier, the field, the bridge and the lighthouse. Each one also tells the ground where it carries and where it stops. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { HOUSE } from '../house/plan';
import { doorModel } from '../house/rooms';
import { oldHouse } from '../island/homestead';
import { ease } from '../stage/stage';
import { Mason } from '../stage/mason';
import { zone } from '../stage/zone';
import { windowShutters } from '../repairs/workshop/shed';
import { type Stuff } from '../stage/village';
import { buildLighthouse, type Lighthouse } from './lighthouse';
import { WHEEL } from '../repairs/well/rules';
import { rockShape, type Ground } from './ground';
import { GATE_AT, HOUSE_AT, LIGHTHOUSE_AT, PIER } from './places';

const DARK = { grain: 'dark' } as const, at = (x: number, y: number, z: number, turn = 0) => new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationY(turn));
/** Boards and walls that the sun has bleached. */
const BLEACH: Record<string, [number, number, number]> = { wood: [1.12, 1.12, 1.12], plaster: [1.1, 1.14, 1.22], stone: [1.12, 1.12, 1.14] } satisfies Partial<Record<Stuff, [number, number, number]>>;


export class Buildings {
  readonly group = new THREE.Group(); shop!: THREE.Group; readonly wellhead = new THREE.Group(); private hung = { old: zone('well', (p) => p === 'old'), ready: zone('well', (p) => p === 'ready') }; readonly light: Lighthouse = buildLighthouse(); /** From the plan of the lighthouse to the island. */ readonly lightAt = new THREE.Matrix4();
  /** Its wood is torn and pale where the lock was. */ private door = doorModel(); private ajar = 0; private spin = 0; private bleached = new Map<THREE.Material, THREE.Material>();

  /** `levels` = height of the ground at the house, the workshop, the lighthouse, the field and the well. */
  constructor(private g: Ground, levels: number[], o: { dry: boolean; lit: boolean; wet: boolean }) {
    const m = new Mason(); this.house(levels[0], o.dry); this.workshop(levels[1]); this.lighthouse(levels[2]); this.field(m, levels[3]); this.well(levels[4]); this.hang(o.wet ? 'ready' : 'old'); this.pier(m); this.gateOfTheBay();
    m.frame(null); this.group.add(m.build()); this.light.shine(o.lit); this.lit = o.lit;
    this.group.traverse((q) => { const k = q as THREE.Mesh; if (k.isMesh) k.material = this.bleach(k.name, k.material as THREE.Material); });
  }
  private lit: boolean;
  /** The kit is shared with the rooms, so the island paints its own copy of each material. */
  private bleach(name: string, m: THREE.Material): THREE.Material { const c = BLEACH[name]; if (!c) return m; let n = this.bleached.get(m); if (!n) { n = m.clone(); (n as THREE.MeshStandardMaterial).color.multiply(new THREE.Color(...c)); this.bleached.set(m, n); } return n; }
  private solid(x: number, z: number, w: number, d: number, y: number, y1: number, turn = 0) { this.g.addWall({ x, z, w, d, turn, y, y1 }); }

  /** 0 = the door of the house is shut, 1 = wide open; it moves on stiff hinges, into the house. */
  push(k: number) { this.want = 1.45 * k; } private want = 0;
  /** The same for the door of the lighthouse. */
  open(k: number, now = false) { this.gate = -1.75 * k; if (now) this.light.leaf.rotation.y = this.gate; } private gate = 0;
  tick(dt: number) {
    this.surf += dt; this.foam.position.y = 0.13 + 0.05 * Math.sin(this.surf * 1.5); this.foam.material.opacity = 0.6 + 0.25 * Math.sin(this.surf * 1.9 + 1);
    const leaf = this.light.leaf.rotation; leaf.y = ease(leaf.y, this.gate, 4, dt);
    if (this.lit) { this.spin += dt; this.light.lamp.rotation.y = this.spin; this.light.mill.rotation.z = -this.spin * 7; } this.ajar = ease(this.ajar, this.want, 5, dt); this.door.rotation.y = this.ajar;
  }

  private house(y: number, dry: boolean) {
    const { x, z } = HOUSE_AT, h = new THREE.Group(); h.position.set(x, y + 0.03, z); this.door.position.set(-HOUSE.w / 2 + 1.42, 0, HOUSE.d / 2 + 0.02);  h.add(dry ? oldHouse([]) : oldHouse(), this.door); this.group.add(h);
    this.solid(x, z, 10.3, 8.3, y - 2, y + 4); this.solid(x - 1.6, z + 4.45, 1.3, 0.7, y - 1, y + 0.5);
  }
  /** The same building as the room in which the player works (repairs/workshop/shed.ts), with its floor a step above the grass. */
  private workshop(y: number) {
    const x = -62, z = 42, w = (this.shop = zone('workshop')), f = y + 0.07; w.position.set(x, f, z); w.add(...windowShutters()); this.group.add(w); this.g.addDeck({ x, z: z + 0.25, w: 6.9, d: 5.4, y: f, turn: 0 });
    for (const [a, b, c, d, h] of [[0, -2.6, 7.2, 0.4, 3], [-3.45, 0, 0.4, 5.2, 3], [3.45, 0, 0.4, 5.2, 3], [-2.85, 2.55, 1.2, 0.3, 3], [2.85, 2.55, 1.2, 0.3, 3], [0, 0.35, 3.2, 0.75, 1], [2.65, -1.5, 0.9, 0.7, 0.6], [2.85, 0.62, 0.55, 0.55, 2.4], [-2.95, 0.4, 0.6, 0.9, 2], [-3.45, 2.95, 2.1, 0.25, 2.4], [3.4, 2.8, 2.1, 0.25, 2.4], [3.9, -0.5, 0.7, 3.2, 1.1], [-3.78, 2.45, 0.6, 0.6, 1], [4.62, 3.55, 0.7, 1.3, 0.8]]) this.solid(x + a, z + b, c, d, y - 1, f + h);
  }
  /** A ring of stones under a little roof (scripts/art/well.py). */
  private well(y: number) {
    const x = -10, z = 44, w = this.wellhead; w.position.set(x, y, z); this.hung.old.position.y = WHEEL; w.add(zone('well', (p) => p === 'body' || p === 'shade'), this.hung.old, this.hung.ready); this.group.add(w); this.g.addPost({ x, z, r: 0.95 }); this.g.addDeck({ x, z: z + 0.4, w: 5, d: 4.6, turn: 0, y });
    for (const [a, b, c, d, h] of [[0, 0, 2.5, 0.3, 2.4], [1.95, -0.55, 0.65, 1.5, 0.45], [-2.15, 0.62, 0.62, 0.38, 0.42]]) this.solid(x + a, z + b, c, d, y - 1, y + h);
  }
  /** What hangs over the well: the rusty wheel, the new one with its bucket, or nothing. */
  hang(what: 'old' | 'ready' | null) { for (const k of ['old', 'ready'] as const) this.hung[k].visible = k === what; }
  /** Two tall rocks and the Tooth between them, with white water around their feet. Boats stop at them. */
  private gateOfTheBay() {
    const g = zone('gate'), v = new THREE.Vector3(); g.position.set(GATE_AT.x, 0, GATE_AT.z); this.group.add(g);
    for (const part of [(p: THREE.Vector3) => p.x > -3, (p: THREE.Vector3) => p.x < 3, (p: THREE.Vector3) => Math.abs(p.x) > 3]) {
      const P: number[] = [], one = zone('gate', () => true, part); one.traverse((o) => { const q = o as THREE.Mesh; if (!q.isMesh) return; const at = q.geometry.attributes.position as THREE.BufferAttribute, ix = q.geometry.index!; for (let i = 0; i < ix.count; i++) P.push(...v.fromBufferAttribute(at, ix.getX(i)).multiplyScalar(q.scale.x).toArray()); q.geometry.dispose(); });
      const box = new THREE.Box3().setFromArray(P), c = box.getCenter(new THREE.Vector3()); for (let i = 0; i < P.length; i += 3) { P[i] -= c.x; P[i + 2] -= c.z; } this.g.addRock({ shape: rockShape(P, P.map((_, i) => i).slice(0, P.length / 3)), x: GATE_AT.x + c.x, z: GATE_AT.z + c.z, y: 0, s: 1, turn: 0 });
    }
    const ring = (x: number, z: number, r: number) => { const q = new THREE.RingGeometry(r * 0.8, r * 1.28, 40, 3).rotateX(-Math.PI / 2), p = q.attributes.position, a = new Float32Array(p.count * 4); for (let i = 0; i < p.count; i++) { const row = Math.floor(i / 41), w = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + 0.1 * Math.sin(w * 3 + x) + 0.06 * Math.sin(w * 7 + z); p.setXYZ(i, x + p.getX(i) * k, 0, z + p.getZ(i) * k); a.set([1, 1, 1, [0.9, 0.7, 0.3, 0][row]], i * 4); } q.setAttribute('color', new THREE.BufferAttribute(a, 4)); return q; };
    this.foam.geometry = mergeGeometries([ring(-9.4, 0.4, 5), ring(9.6, -0.7, 4.7), ring(0.2, -1.4, 1.5)]); this.foam.geometry.userData.own = true; this.foam.position.set(GATE_AT.x, 0.14, GATE_AT.z); this.group.add(this.foam);
  }
  private foam = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ color: '#E8F0F0', emissive: '#7D8C8E', emissiveIntensity: 0.35, roughness: 1, vertexColors: true, transparent: true, depthWrite: false })); private surf = 0;
  private pier(m: Mason) {
    const { x, z, y, wide } = PIER, w = wide / 2; m.frame(at(x, y, z)); for (let i = 0; i < 52; i++) m.box('wood', -w, -0.08, i * 0.27 - 3, w, 0, i * 0.27 - 2.75);
    for (let i = 0; i < 6; i++) for (const s of [-0.95, 0.95]) m.block('wood', s, -4, i * 2.1 - 0.4, 0.2, 4.6 + (i % 2) * 0.3, 0.2, DARK); this.g.addDeck({ x, z: z + 4, w: wide, d: 14.1, turn: 0, y }); this.solid(x, z + 5, wide - 0.1, 12, -4, y - 0.02);        // nobody wades under it with the head through the boards
  }
  /** Over the stream, on the way to the forest: timber on three feet of stone (art/bridge.bin). */
  addBridge() {
    const g = this.g, a = [46.7, 43.3], b = [56.5, 33.9], dx = b[0] - a[0], dz = b[1] - a[1], x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, y = Math.max(g.land(a[0], a[1]), g.land(b[0], b[1])) + 0.1, turn = Math.atan2(-dz, dx), long = Math.hypot(dx, dz) + 1.4, o = zone('bridge'); o.position.set(x, y, z); o.rotation.y = turn; this.group.add(o);
    g.addDeck({ x, z, w: long, d: 2.5, turn, y }); for (const s of [-1, 1]) this.solid(x + Math.sin(turn) * s * 1.2, z + Math.cos(turn) * s * 1.2, long - 0.6, 0.12, y - 0.4, y + 1, turn);
    return o;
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
}
