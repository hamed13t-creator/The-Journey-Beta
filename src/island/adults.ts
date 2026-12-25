import * as THREE from 'three';

/**
 * The people: heads, hair, clothes and movements from Quaternius' CC0 packs, packed by scripts/art/build-adults.mjs.
 * Their skeletons rest without rotations, so every clip fits everyone and a bone is just a point.
 */
export type Move = 'idle' | 'talk' | 'walk' | 'use' | 'fix' | 'pick' | 'sit' | 'dance' | 'run' | 'jump' | 'chop' | 'wave' | 'carry' | 'push';
interface Stored { n: string; v: number; i: number; bones: number[][]; p: number; c: number; j: number; w: number; x: number }
interface Head { bones: string[]; par: number[]; clips: Record<Move, { v: number; f: number; d: number; q: number; p: number }>; people: Stored[] }
/** A body or a loose piece (hair, hood): colours and kinds in `col`, joints of the resting body in `bones`. */
export interface Packed { geo: THREE.BufferGeometry; col: Uint8Array; bones: number[][] }
let head: Head | null = null, loading: Promise<boolean> | null = null;
const PEOPLE = new Map<string, Packed>(), CLIPS = new Map<Move, { v: number; f: number; d: number; q: Int16Array; p: Float32Array }>();

export const hasAdult = (name: string | null): name is string => !!name && PEOPLE.has(name);
export const packed = (name: string) => PEOPLE.get(name);
export const boneNames = () => head?.bones ?? [];
/** Load the people once. Until then (or if it fails) the simple people stand in for them. */
export function loadAdults(): Promise<boolean> {
  // the file has a new name whenever its pieces change: an old copy that a phone kept for offline play would not fit this code
  return (loading ??= fetch(import.meta.env.BASE_URL + 'art/people.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no adults')))).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), base = (4 + n + 3) & ~3, h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    for (const [k, c] of Object.entries(h.clips)) CLIPS.set(k as Move, { v: c.v, f: c.f, d: c.d, q: new Int16Array(buf, base + c.q, c.f * h.bones.length * 4), p: new Float32Array(buf, base + c.p, c.f * 3) });
    for (const o of h.people) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf, base + o.p, o.v * 3), (v) => (v / 32767) * 2.5), 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, base + o.j, o.v * 4), 4));
      g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, base + o.w, o.v * 4), 4, true));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + o.x, o.i), 1)); g.computeVertexNormals();
      PEOPLE.set(o.n, { geo: g, col: new Uint8Array(buf, base + o.c, o.v * 4), bones: o.bones });
    }
    head = h;
    return true;
  }).catch(() => false));
}

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
export class Adult {
  readonly root = new THREE.Group();
  readonly bone: Record<string, THREE.Bone> = {};
  private list: THREE.Bone[]; private rest: number[][]; private arms = new Set<THREE.Bone>();
  private now: Move = 'idle'; private was: Move = 'idle'; private t0 = 0; private last = 0; private speed = 0; private at: Partial<Record<Move, number>> = {}; private a = new THREE.Quaternion(); private b = new THREE.Quaternion();
  /** `name` gives the skeleton, `geo` the dressed body (wardrobe.ts). */
  constructor(name: string, geo: THREE.BufferGeometry) {
    const o = PEOPLE.get(name)!, h = head!; this.rest = o.bones;
    this.list = o.bones.map((p, i) => { const b = new THREE.Bone(), q = h.par[i] < 0 ? [0, 0, 0] : o.bones[h.par[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.bone[h.bones[i]] = b; if (/^(clavicle|upperarm|lowerarm|hand)/.test(h.bones[i])) this.arms.add(b); return b; });
    this.list.forEach((b, i) => { if (h.par[i] >= 0) this.list[h.par[i]].add(b); });
    const m = new THREE.SkinnedMesh(geo, MAT); m.frustumCulled = false; 
    m.add(this.list[0]); m.bind(new THREE.Skeleton(this.list, o.bones.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
    this.root.add(m); this.pose(0);
  }
  /** Start a movement at time `t`; it blends in over a quarter of a second. */
  play(m: Move, t: number) { if (m === this.now) return; this.was = this.now; this.now = m; this.t0 = t; this.speed = 0; if (!CLIPS.get(m)!.v) this.at[m] = 0; }
  /** Walk, or run when that is too fast for walking (body units per second), with feet that stay on the ground. */
  go(speed: number, t: number, how: 'walk' | 'carry' | 'push' = 'walk') { const w = CLIPS.get('walk')!.v * this.rest[0][1]; this.play(how === 'walk' && speed > w * (this.now === 'run' ? 1.7 : 2) ? 'run' : how, t); this.speed = speed; }
  /** Both hands hold something in front of the body, whatever the legs do. */
  holding = false; private grip = 0;
  /** Put the body where it is at time `t` (seconds). */
  pose(t: number) {
    const dt = Math.max(0, Math.min(0.1, t - this.last)); this.last = t;
    const k = this.was === this.now ? 1 : Math.min(1, Math.max(0, (t - this.t0) / 0.25));
    const at = (m: Move) => { const c = CLIPS.get(m)!, rate = c.v && this.speed ? Math.min(2.2, Math.max(0.5, this.speed / (c.v * this.rest[0][1]))) : 1, s = (this.at[m] = ((this.at[m] ?? 0) + dt * rate) % c.d), u = (s / c.d) * (c.f - 1), i = Math.min(c.f - 2, Math.floor(u)); return { c, i, r: u - i }; };
    const A = at(this.now), B = k < 1 ? at(this.was) : null, n = this.list.length;
    const read = (s: typeof A, j: number, out: THREE.Quaternion) => { const q = s.c.q, x = (s.i * n + j) * 4, y = x + n * 4; out.set(q[x], q[x + 1], q[x + 2], q[x + 3]); q2.set(q[y], q[y + 1], q[y + 2], q[y + 3]); return out.normalize().slerp(q2.normalize(), s.r); };
    this.grip = Math.min(1, Math.max(0, this.grip + (this.holding ? dt : -dt) / 0.2)); const held = { c: CLIPS.get('push')!, i: 0, r: 0 }, ARMS = this.arms;
    this.list.forEach((b, j) => { read(A, j, this.a); if (B) this.a.slerp(read(B, j, this.b), 1 - k); if (this.grip && ARMS.has(b)) this.a.slerp(read(held, j, this.b), this.grip); b.quaternion.copy(this.a); });
    const y = this.rest[0], p = (s: typeof A, m: number) => s.c.p[s.i * 3 + m] * (1 - s.r) + s.c.p[s.i * 3 + 3 + m] * s.r;
    this.list[0].position.set(...([0, 1, 2].map((m) => y[m] + (p(A, m) * k + (B ? p(B, m) * (1 - k) : 0)) * y[1]) as [number, number, number]));
  }
}
const q2 = new THREE.Quaternion();
