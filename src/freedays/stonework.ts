/** What lies in the stream while the bridge is built: a heap of stones, boards that hold or break, and drops that fly. */
import * as THREE from 'three';
import { M } from '../island/kit';
import type { Nature } from '../island/nature';
import { chance } from '../stage/outdoors';
import type { Ground } from '../terrain/ground';
import { GAP_FROM, GAP_TO } from './places';
import { BOARD, GAP, THIN, WIDE, type Lie } from './span';

const FAR = Math.hypot(GAP_TO.x - GAP_FROM.x, GAP_TO.z - GAP_FROM.z), WAY = new THREE.Vector3((GAP_TO.x - GAP_FROM.x) / FAR, 0, (GAP_TO.z - GAP_FROM.z) / FAR), SIDE = new THREE.Vector3(-WAY.z, 0, WAY.x);
const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };
export class Stonework {
  readonly group = new THREE.Group(); /** Height of a board that lies on the bank. */ readonly top: number; private heap: THREE.InstancedMesh; private boards: THREE.Mesh[] = [];
  constructor(g: Ground, nature: Nature, stone: THREE.Material) {
    this.top = Math.max(g.land(GAP_FROM.x, GAP_FROM.z), g.land(GAP_TO.x, GAP_TO.z)) + 0.12; this.heap = new THREE.InstancedMesh(nature.solid('rock2')!, stone, 26); this.heap.castShadow = this.heap.receiveShadow = true; this.heap.count = 0; this.heap.frustumCulled = false; this.group.add(this.heap);
  }
  /** `along` metres from our bank, `side` metres to the south-east of the middle line. */
  at(along: number, side = 0, up = 0) { const k = along * (FAR / GAP); return new THREE.Vector3(GAP_FROM.x + WAY.x * k + SIDE.x * side, this.top + up, GAP_FROM.z + WAY.z * k + SIDE.z * side); }
  get turn() { return Math.atan2(-WAY.z, WAY.x); }
  /** Stones up to `k` (0..1) of the full height; `gone` = the water has carried them away. */
  stones(along: number, k: number) {
    const n = Math.round(26 * k), bed = 1.75, tall = this.top - 0.14 - bed, m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(); for (let i = 0; i < n; i++) { const h = i / 25, r = (1 - h * 0.62) * 0.95 * Math.sqrt(chance(i * 3)), a = i * 2.4, p = this.at(along + Math.cos(a) * r * 0.8, Math.sin(a) * r * 1.2); p.y = bed + h * tall - 0.22; const s = (0.62 - h * 0.18) * (0.8 + chance(i) * 0.45); this.heap.setMatrixAt(i, m.compose(p, q.setFromEuler(e.set(chance(i) * 0.5, i * 1.7, chance(i * 2) * 0.5)), new THREE.Vector3(s, s * 0.62, s))); }
    this.heap.count = n; this.heap.instanceMatrix.needsUpdate = true;
  }
  /** One board from `a` to `b` (metres from our bank); `sag` = how far its middle hangs down. */
  board(a: number, lie: Lie, side = 0, colour = '#CFAF78'): THREE.Mesh {
    const [w, h] = lie === 'flat' ? [WIDE * 1.5, THIN * 1.4] : [THIN * 1.6, WIDE], g = own(new THREE.BoxGeometry(BOARD - 0.12, h, w, 20, 1, 1)), b = new THREE.Mesh(g, M(colour)); b.castShadow = b.receiveShadow = true; b.position.copy(this.at(a + BOARD / 2 - 0.22, side, h / 2)); b.rotation.y = this.turn; b.userData.y = b.position.y; this.boards.push(b); this.group.add(b); return b;
  }
  sag(b: THREE.Mesh, metres: number) { const p = b.geometry.attributes.position, l = BOARD - 0.12, r = (b.userData.rest ??= Float32Array.from(p.array)) as Float32Array; for (let i = 0; i < p.count; i++) { const x = r[i * 3] / l, k = 1 - 4 * x * x; p.setY(i, r[i * 3 + 1] - metres * k * (1.35 - 0.35 * k)); } p.needsUpdate = true; b.geometry.computeVertexNormals(); }
  /** It breaks in the middle: two halves hang into the water. */
  snap(b: THREE.Mesh) { this.take(b); const l = BOARD / 2 - 0.1; for (const s of [-1, 1]) { const h = new THREE.Mesh(own(new THREE.BoxGeometry(l, THIN * 1.4, WIDE * 1.5)), b.material); h.castShadow = true; const p = b.position.clone().addScaledVector(WAY, s * l * 0.42); p.y = this.top - 0.95; h.position.copy(p); h.rotation.set(0, this.turn, s * 0.75, 'YXZ'); this.boards.push(h); this.group.add(h); } }
  take(b: THREE.Mesh) { b.removeFromParent(); this.boards = this.boards.filter((q) => q !== b); b.geometry.dispose(); }
  clear() { for (const b of this.boards.slice()) this.take(b); }
  /** Seen from the side, from our bank. */
  view(narrow: boolean, zoom = 1): { eye: [number, number, number]; look: [number, number, number]; zoom: number } { const e = this.at(narrow ? -1.2 : 0.2, narrow ? 8.6 : 8.8, narrow ? 3.6 : 2.7), l = this.at(narrow ? 2.3 : GAP / 2 - 0.4, 0, narrow ? -0.7 : -0.5); return { eye: [e.x, e.y, e.z], look: [l.x, l.y, l.z], zoom }; }
}
