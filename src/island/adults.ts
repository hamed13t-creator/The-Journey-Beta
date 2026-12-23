import * as THREE from 'three';

/**
 * The grown-ups: heads, hair, clothes and movements from Quaternius' CC0 packs, packed by scripts/art/build-adults.mjs.
 * Their skeletons rest without rotations, so every clip fits everyone and a bone is just a point.
 */
export type Move = 'idle' | 'talk' | 'walk' | 'use' | 'fix' | 'pick' | 'sit' | 'dance' | 'run' | 'chop' | 'wave' | 'carry';
interface Packed { n: string; v: number; i: number; bones: number[][]; p: number; c: number; j: number; w: number; x: number }
interface Head { bones: string[]; par: number[]; clips: Record<Move, { f: number; d: number; q: number; p: number }>; people: Packed[] }
interface Person { geo: THREE.BufferGeometry; col: Uint8Array; bones: number[][] }
let head: Head | null = null, loading: Promise<boolean> | null = null;
const PEOPLE = new Map<string, Person>(), CLIPS = new Map<Move, { f: number; d: number; q: Int16Array; p: Float32Array }>();

export const hasAdult = (name: string | null): name is string => !!name && PEOPLE.has(name);
/** Load the grown-ups once. Until then (or if it fails) the simple people stand in for them. */
export function loadAdults(): Promise<boolean> {
  return (loading ??= fetch(import.meta.env.BASE_URL + 'art/adults.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no adults')))).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), base = (4 + n + 3) & ~3, h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    for (const [k, c] of Object.entries(h.clips)) CLIPS.set(k as Move, { f: c.f, d: c.d, q: new Int16Array(buf, base + c.q, c.f * h.bones.length * 4), p: new Float32Array(buf, base + c.p, c.f * 3) });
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

export interface Dye { skin: string; hair: string; cloth: string; hood: string }
/** Skin, hair and cloth take the person's own colours and keep the painted light and shade; leather and eyes stay. */
function dyed(o: Person, d: Dye): THREE.BufferGeometry {
  const n = o.col.length / 4, C = new Float32Array(n * 3), c = new THREE.Color(), to = [null, d.skin, d.cloth, d.hair, null, d.hood].map((x) => (x ? new THREE.Color(x) : null));
  const lum = [0, 0, 0, 0, 0, 0], cnt = [0, 0, 0, 0, 0, 0], L = (i: number) => (o.col[i] * 0.3 + o.col[i + 1] * 0.59 + o.col[i + 2] * 0.11) / 255;
  for (let i = 0; i < n; i++) { const k = o.col[i * 4 + 3]; lum[k] += L(i * 4); cnt[k]++; }
  for (let i = 0; i < n; i++) {
    const k = o.col[i * 4 + 3], t = to[k];
    if (t) { const m = Math.pow(L(i * 4) / (lum[k] / cnt[k] || 1), k === 1 ? 1.1 : 1.3); c.copy(t).multiplyScalar(Math.min(1.45, Math.max(0.3, m))); }
    else { c.setRGB(o.col[i * 4] / 255, o.col[i * 4 + 1] / 255, o.col[i * 4 + 2] / 255, THREE.SRGBColorSpace); if (k === 0) c.multiplyScalar(1.7); }
    c.toArray(C, i * 3);
  }
  const g = new THREE.BufferGeometry();
  for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, o.geo.getAttribute(a));
  g.setIndex(o.geo.getIndex()); g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  return g;
}

const MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });
export class Adult {
  readonly root = new THREE.Group();
  readonly bone: Record<string, THREE.Bone> = {};
  private list: THREE.Bone[]; private rest: number[][];
  private now: Move = 'idle'; private was: Move = 'idle'; private t0 = 0; private wasT0 = 0; private a = new THREE.Quaternion(); private b = new THREE.Quaternion();
  constructor(name: string, dye: Dye) {
    const o = PEOPLE.get(name)!, h = head!; this.rest = o.bones;
    this.list = o.bones.map((p, i) => { const b = new THREE.Bone(), q = h.par[i] < 0 ? [0, 0, 0] : o.bones[h.par[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.bone[h.bones[i]] = b; return b; });
    this.list.forEach((b, i) => { if (h.par[i] >= 0) this.list[h.par[i]].add(b); });
    const m = new THREE.SkinnedMesh(dyed(o, dye), MAT); m.frustumCulled = false; m.castShadow = true;
    m.add(this.list[0]); m.bind(new THREE.Skeleton(this.list, o.bones.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
    this.root.add(m); this.pose(0);
  }
  /** Start a movement; it blends in over a quarter of a second. */
  play(m: Move, t: number) { if (m === this.now) return; this.was = this.now; this.wasT0 = this.t0; this.now = m; this.t0 = t; }
  /** Put the body where it is at time `t` (seconds). `waving` lifts the right arm. */
  pose(t: number, waving = false) {
    const k = this.was === this.now ? 1 : Math.min(1, (t - this.t0) / 0.25), at = (m: Move, s: number) => { const c = CLIPS.get(m)!, u = ((Math.max(0, s) % c.d) / c.d) * (c.f - 1), i = Math.min(c.f - 2, Math.floor(u)); return { c, i, r: u - i }; };
    const A = at(this.now, t - this.t0), B = k < 1 ? at(this.was, t - this.wasT0) : null, n = this.list.length;
    const read = (s: typeof A, j: number, out: THREE.Quaternion) => { const q = s.c.q, x = (s.i * n + j) * 4, y = x + n * 4; out.set(q[x], q[x + 1], q[x + 2], q[x + 3]); q2.set(q[y], q[y + 1], q[y + 2], q[y + 3]); return out.normalize().slerp(q2.normalize(), s.r); };
    this.list.forEach((b, j) => { read(A, j, this.a); if (B) this.a.slerp(read(B, j, this.b), 1 - k); b.quaternion.copy(this.a); });
    const y = this.rest[0], p = (s: typeof A, m: number) => s.c.p[s.i * 3 + m] * (1 - s.r) + s.c.p[s.i * 3 + 3 + m] * s.r;
    this.list[0].position.set(...([0, 1, 2].map((m) => y[m] + (p(A, m) * k + (B ? p(B, m) * (1 - k) : 0)) * y[1]) as [number, number, number]));
    if (waving) { this.bone.upperarm_r.quaternion.setFromEuler(E.set(0, 0, -0.5)); this.bone.lowerarm_r.quaternion.setFromEuler(E.set(0, 0, -1.1 + Math.sin(t * 9) * 0.35)); this.bone.hand_r.quaternion.identity(); }
  }
}
const q2 = new THREE.Quaternion(), E = new THREE.Euler();
