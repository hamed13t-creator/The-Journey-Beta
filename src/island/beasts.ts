import * as THREE from 'three';

/**
 * The animals: dog, donkey and ox from Quaternius' CC0 pack, hen, goat and cat made with Higgsfield, all packed by
 * scripts/art/build-animals.mjs. A clip says where every bone is in the space of the animal, so bones have no parents.
 */
export type BeastKind = 'dog' | 'donkey' | 'ox' | 'hen' | 'goat' | 'cat';
export type BeastMove = 'idle' | 'walk' | 'run' | 'eat';
interface Clip { f: number; d: number; v: number; q: Int16Array; p: Int16Array }
interface Packed { n: BeastKind; v: number; i: number; bones: number[][]; clips: Record<string, { f: number; d: number; v: number; q: number; p: number }>; p: number; c: number; j: number; w: number; x: number }
interface Kind { geo: THREE.BufferGeometry; bones: number[][]; clips: Partial<Record<BeastMove, Clip>> }
const KINDS = new Map<BeastKind, Kind>();
let loading: Promise<boolean> | null = null;
const RANGE = 4 / 32767;                      // places are stored as whole numbers between -4 and 4 animal heights

export const hasBeast = (k: BeastKind) => KINDS.has(k);
/** Load the animals once. Until then (or if it fails) the simple code-built ones stand in for them. */
export function loadBeasts(): Promise<boolean> {
  return (loading ??= fetch(import.meta.env.BASE_URL + 'art/animals.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no animals')))).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), base = (4 + n + 3) & ~3;
    for (const o of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Packed[]) {
      const g = new THREE.BufferGeometry(), C = new Uint8Array(buf, base + o.c, o.v * 4), col = new Float32Array(o.v * 3), c = new THREE.Color();
      for (let i = 0; i < o.v; i++) c.setRGB(C[i * 4] / 255, C[i * 4 + 1] / 255, C[i * 4 + 2] / 255, THREE.SRGBColorSpace).toArray(col, i * 3);
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf, base + o.p, o.v * 3), (v) => v * RANGE), 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + o.j, o.v * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + o.w, o.v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + o.x, o.i), 1)); g.computeVertexNormals();
      const clips: Kind['clips'] = {}, b = o.bones.length;
      for (const [k, m] of Object.entries(o.clips)) clips[k as BeastMove] = { f: m.f, d: m.d, v: m.v, q: new Int16Array(buf, base + m.q, m.f * b * 4), p: new Int16Array(buf, base + m.p, m.f * b * 3) };
      KINDS.set(o.n, { geo: g, bones: o.bones, clips });
    }
    return true;
  }).catch(() => false));
}

const MAT = new THREE.MeshStandardMaterial({ color: '#E4DFD6', vertexColors: true, roughness: 0.9, metalness: 0 });
/**
 * How the dog lies down, on top of whatever it does: it sinks to its belly, front paws ahead, hind legs folded, chin on the paws.
 * [bone it turns around, degrees when it lies, degrees when it lies and listens, bones that go with it]
 */
const LIE: [number, number, number, number[]][] = [
  [18, -78, -78, [18, 19, 36, 37]], [21, -78, -78, [21, 22, 40, 41]],
  ...[[24, 25, 26, 34, 35], [28, 29, 30, 38, 39]].flatMap(([a, b, c, d, e]): [number, number, number, number[]][] => [[a, -44, -44, [a]], [b, 13, 13, [b]], [c, -58, -58, [c, d, e]]]),
  [31, -80, -60, [31, 32, 33]], [5, 72, 6, [5, 6, 7]], [8, 10, -4, [8, 9, 10, 11, 12, 13, 14, 15, 16]],
], SINK = 0.31, X = new THREE.Vector3(1, 0, 0);
const qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), pa = new THREE.Vector3(), pb = new THREE.Vector3();

export class Beast {
  readonly root = new THREE.Group();
  private k: Kind;
  private list: THREE.Bone[];
  private now: BeastMove = 'idle';
  private was: BeastMove = 'idle';
  private t0 = 0;
  /** Where each move is in its clip (seconds); it runs on at the speed the animal really moves. */
  private at: Record<BeastMove, number> = { idle: Math.random() * 3, walk: 0, run: 0, eat: Math.random() * 3 };
  private last = 0;

  constructor(kind: BeastKind, private height: number) {
    const k = (this.k = KINDS.get(kind)!);
    this.list = k.bones.map((p) => { const b = new THREE.Bone(); b.position.fromArray(p); return b; });
    const m = new THREE.SkinnedMesh(k.geo, MAT); m.frustumCulled = false; m.add(...this.list);
    m.bind(new THREE.Skeleton(this.list, k.bones.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
    this.root.add(m); this.root.scale.setScalar(height);
    this.pose(0);
  }
  /** Something it wears (a collar): `at` = its place on the resting animal (animal heights). It goes with the nearest bone. */
  wear(o: THREE.Object3D, at: [number, number, number]) { const p = new THREE.Vector3(...at), far = (i: number) => p.distanceTo(new THREE.Vector3(...(this.k.bones[i] as [number, number, number]))); let j = 0; for (let i = 1; i < this.list.length; i++) if (far(i) < far(j)) j = i; o.position.copy(p).sub(new THREE.Vector3(...(this.k.bones[j] as [number, number, number]))); this.list[j].add(o); }
  /** How fast it walks without hurry (units per second). */
  get pace() { return (this.k.clips.walk?.v ?? 1) * this.height; }
  /** Nose to tail (units). */
  get length() { const b = this.k.geo.boundingBox ?? (this.k.geo.computeBoundingBox(), this.k.geo.boundingBox!); return (b.max.z - b.min.z) * this.height; }
  has(m: BeastMove) { return !!this.k.clips[m]; }
  /** Start a movement at time `t`; it blends in over a fifth of a second. */
  play(m: BeastMove, t: number) { if (!this.has(m)) m = m === 'run' ? 'walk' : 'idle'; if (m === this.now) return; this.was = this.now; this.now = m; this.t0 = t; }
  /** Walk, or run when that fits the speed better (units per second), with feet that stay on the ground. */
  go(speed: number, t: number) { this.speed = speed; this.play(this.has('run') && speed > this.pace * 2.4 ? 'run' : 'walk', t); }
  private speed = 0;
  /** Only the dog: lie down (`ears` = the head is up and it listens), or stand again. */
  rest(down: boolean, ears = false) { this.lying = down; this.ears = ears; }
  private lying = false; private ears = false; private low = 0; private up = 0;
  private lie(dt: number) {
    this.low += ((this.lying ? 1 : 0) - this.low) * Math.min(1, dt * 4); this.up += ((this.ears ? 1 : 0) - this.up) * Math.min(1, dt * 6); if (this.low < 0.002) return;
    const was = this.list.map((b) => b.position.clone()); for (const b of this.list) b.position.y -= SINK * this.low;
    // a bone hangs on the one before it: hip, knee, heel; neck, head
    const under: Record<number, number> = { 25: 24, 26: 25, 29: 28, 30: 29, 8: 5 }, turned = new Map<number, THREE.Quaternion>();
    for (const [pivot, deg, ears, bones] of LIE) {
      const q = new THREE.Quaternion().setFromAxisAngle(X, (THREE.MathUtils.lerp(deg, ears, this.up) * this.low * Math.PI) / 180), mum = under[pivot], at = mum === undefined ? this.list[pivot].position.clone() : was[pivot].clone().sub(was[mum]).applyQuaternion(turned.get(mum)!).add(this.list[mum].position); turned.set(pivot, q);
      for (const j of bones) { const b = this.list[j]; b.position.copy(was[j]).sub(was[pivot]).applyQuaternion(q).add(at); b.quaternion.premultiply(q); }
    }
  }
  pose(t: number) {
    const dt = Math.max(0, Math.min(0.1, t - this.last)); this.last = t;
    const n = this.list.length, k = this.was === this.now ? 1 : Math.min(1, (t - this.t0) / 0.2);
    const step = (m: BeastMove) => { const c = this.k.clips[m]!, rate = c.v && this.speed ? Math.min(2.6, Math.max(0.5, this.speed / (c.v * this.height))) : 1; this.at[m] = (this.at[m] + dt * rate) % c.d; const u = (this.at[m] / c.d) * (c.f - 1), i = Math.min(c.f - 2, Math.floor(u)); return { c, i, r: u - i }; };
    const A = step(this.now), B = k < 1 ? step(this.was) : null;
    const read = (s: typeof A, j: number, q: THREE.Quaternion, p: THREE.Vector3) => {
      const { q: Q, p: P } = s.c, x = (s.i * n + j) * 4, y = x + n * 4, a = (s.i * n + j) * 3, b = a + n * 3, r = s.r, d = Q[x] * Q[y] + Q[x + 1] * Q[y + 1] + Q[x + 2] * Q[y + 2] + Q[x + 3] * Q[y + 3] < 0 ? -r : r;
      q.set(Q[x] * (1 - r) + Q[y] * d, Q[x + 1] * (1 - r) + Q[y + 1] * d, Q[x + 2] * (1 - r) + Q[y + 2] * d, Q[x + 3] * (1 - r) + Q[y + 3] * d).normalize();
      p.set(P[a] * (1 - r) + P[b] * r, P[a + 1] * (1 - r) + P[b + 1] * r, P[a + 2] * (1 - r) + P[b + 2] * r).multiplyScalar(RANGE);
    };
    this.list.forEach((bone, j) => { read(A, j, qa, pa); if (B) { read(B, j, qb, pb); qa.slerp(qb, 1 - k); pa.lerp(pb, 1 - k); } bone.quaternion.copy(qa); bone.position.copy(pa); }); if (n === 42) this.lie(dt);
  }
}
