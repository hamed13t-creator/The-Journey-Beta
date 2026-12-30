import * as THREE from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';

/**
 * The people: bodies, clothes, hair and hats sewn in Blender (scripts/art/people.py) and movements (scripts/art/build-moves.mjs).
 * Their skeletons rest without rotations, so every clip fits everyone and a bone is just a point.
 */
export type Move = 'idle' | 'talk' | 'walk' | 'use' | 'fix' | 'pick' | 'sit' | 'dance' | 'run' | 'jump' | 'chop' | 'wave' | 'carry' | 'push'
  /* keyed by hand in Blender (scripts/art/moves.py) */ | 'row' | 'steer' | 'brace' | 'grab' | 'haul' | 'puff' | 'shiver' | 'ears' | 'knees' | 'warm' | 'kneel' | 'feel' | 'table' | 'rise' | 'stir' | 'offer' | 'lantern' | 'lift' | 'pushoff' | 'hoist' | 'bar' | 'snuff' | 'sleep' | 'stoop';
interface Head { bones: string[]; par: number[]; clips: Record<Move, { v: number; f: number; d: number; q: number; p: number; /** Plays once and stays at its end. */ o?: 1 }> }
type Sex = 'f' | 'm';
/** One garment, head or hairstyle. `tile` is the cloth in people.webp, `dye` says which colour of the look it takes (0 = its own). */
export interface Piece { who: Sex; n: number; pos: Float32Array; uv: Float32Array; nor: Int8Array; col: Uint8Array; tile: Uint8Array; dye: Uint8Array; joint: Uint8Array; weight: Uint8Array; index: Uint32Array }
let head: Head | null = null, loading: Promise<boolean> | null = null;
const PIECES = new Map<string, Piece>(), REST: Record<string, number[][]> = {}, CLIPS = new Map<Move, { v: number; f: number; d: number; o?: 1; q: Int16Array; p: Float32Array }>();

export const hasPeople = () => !!head;
export const hasPiece = (name: string) => PIECES.has(name);
export const piece = (name: string) => PIECES.get(name)!;
export const boneNames = () => head?.bones ?? [];
/** Where the joints rest: a woman (f), a man (m) or a child (kid). */
export const bonesOf = (who: string) => REST[who];

/** A child next to a grown-up: short legs and arms, narrow shoulders, a head almost as big. [x, y, z] around each joint. */
export const SMALL = (b: string) => (/thigh|calf/.test(b) ? [0.74, 0.62, 0.74] : /foot|ball/.test(b) ? [0.8, 0.72, 0.74] : /upperarm|lowerarm/.test(b) ? [0.66, 0.74, 0.74] : /hand/.test(b) ? [0.74, 0.74, 0.74] : /clavicle/.test(b) ? [0.66, 0.7, 0.72] : b === 'neck_01' ? [0.62, 0.5, 0.62] : b === 'Head' ? [1.06, 1.06, 1.06] : [0.68, 0.7, 0.74]);
function kidBones(h: Head, big: number[][]): number[][] {
  const out: number[][] = []; big.forEach((p, i) => { const q = h.par[i]; out.push(q < 0 ? [0, 0, 0] : p.map((x, m) => out[q][m] + (x - big[q][m]) * SMALL(h.bones[q])[m])); });
  const toe = h.bones.indexOf('ball_l'), up = big[toe][1] * SMALL('ball_l')[1] - out[toe][1]; return out.map((p) => [p[0], p[1] + up, p[2]]);
}
/** Every column of a piece is stored as the differences from one point to the next. */
function unpack(buf: ArrayBuffer): void {
  const view = new DataView(buf), n = view.getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { rest: Record<string, number[][]>; pieces: { n: string; who: Sex; v: number; i: number }[] }; let at = 4 + n;
  const wide = (count: number, cols: number, k: number) => { const o = new Float32Array(count * cols); for (let c = 0; c < cols; c++) for (let i = 0, x = 0; i < count; i++, at += 2) { x = (x + view.getInt16(at, true)) << 16 >> 16; o[i * cols + c] = x * k; } return o; };
  const slim = (count: number, cols: number) => { const o = new Uint8Array(count * cols); for (let c = 0; c < cols; c++) for (let i = 0, x = 0; i < count; i++, at++) { x = (x + view.getUint8(at)) & 255; o[i * cols + c] = x; } return o; };
  for (const o of h.pieces) {
    const pos = wide(o.v, 3, 2.5 / 8191), uv = wide(o.v, 2, 1 / 256), nor = new Int8Array(slim(o.v, 3).buffer), col = slim(o.v, 3), tile = slim(o.v, 1), dye = slim(o.v, 1), joint = slim(o.v, 4), weight = slim(o.v, 4), t = o.i / 3, index = new Uint32Array(o.i);
    for (let i = 0, x = 0; i < t; i++, at += 2) { x = (x + view.getInt16(at, true)) & 65535; index[i * 3] = x; }
    for (const c of [1, 2]) for (let i = 0; i < t; i++, at += 2) index[i * 3 + c] = index[i * 3] + view.getUint16(at, true);
    PIECES.set(o.n, { who: o.who, n: o.v, pos, uv, nor, col, tile, dye, joint, weight, index });
  }
  Object.assign(REST, h.rest);
}
/** Load the people once. Until then (or if it fails) the simple people stand in for them. */
export function loadAdults(): Promise<boolean> {
  const base = import.meta.env.BASE_URL + 'art/', get = (n: string) => fetch(base + n).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no ' + n))));
  return (loading ??= Promise.all([get('moves.bin'), get('people.bin'), clothPictures(base)]).then(([moves, packed]) => {
    const n = new DataView(moves).getUint32(0, true), from = (4 + n + 3) & ~3, h = JSON.parse(new TextDecoder().decode(new Uint8Array(moves, 4, n))) as Head;
    for (const [k, c] of Object.entries(h.clips)) CLIPS.set(k as Move, { v: c.v, f: c.f, d: c.d, o: c.o, q: new Int16Array(moves, from + c.q, c.f * h.bones.length * 4), p: new Float32Array(moves, from + c.p, c.f * 3) });
    const zipped = new Uint8Array(packed); unpack(zipped[0] === 0x1f && zipped[1] === 0x8b ? gunzipSync(zipped).slice().buffer as ArrayBuffer : packed);          // some servers unpack .gz content on their own
    REST.kid = kidBones(h, REST.f); head = h;
    return true;
  }).catch(() => false));
}

/** What everybody is made of: one material, the cloth comes from the tile that each point names. Sixteen small cloths repeat, four faces do not. */
const PICTURE = { value: null as THREE.Texture | null }, RELIEF = { value: null as THREE.Texture | null };
async function clothPictures(base: string): Promise<void> {
  const load = new THREE.TextureLoader(), [a, b] = await Promise.all([load.loadAsync(base + 'people.webp'), load.loadAsync(base + 'people-n.webp')]);
  for (const t of [a, b]) { t.flipY = false; t.anisotropy = 4; } PICTURE.value = a; RELIEF.value = b;
}
/**
 * The face lives in the shader, so everybody has their own without a second drawing. uFace = eyelids (0 open, 1 shut), mouth (0 shut, 1 open), brows (-1 worried, 1 surprised),
 * smile; uMask = height of the eyes, half the height of an eyeball, middle of the mouth in the picture of the face.
 */
export interface Face { look: { value: THREE.Vector4 }; mask: { value: THREE.Vector4 }; lid: { value: THREE.Color } }
const flesh = (face: Face) => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide }); m.onBeforeCompile = (sh) => compile(sh, face); m.customProgramCacheKey = () => 'people'; return m;
};
const compile = (sh: THREE.WebGLProgramParametersWithUniforms, face: Face) => {
  sh.uniforms.uPicture = PICTURE; sh.uniforms.uRelief = RELIEF; sh.uniforms.uFace = face.look; sh.uniforms.uMask = face.mask; sh.uniforms.uLid = face.lid;
  sh.vertexShader = 'attribute vec3 cloth;\nuniform vec4 uFace, uMask;\nvarying vec3 vCloth;\nvarying float vEye, vJaw;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vCloth = cloth; vEye = (position.y - uMask.x) / uMask.y; vJaw = 0.0;
  if (cloth.z > 15.5) {                                                                      // the jaw goes down, the corners of the mouth go up
    vec2 m = cloth.xy - uMask.zw; m.y -= 0.45 * m.x * m.x; vJaw = step(0.004, m.y); float wide = exp(-m.x * m.x / 0.007), jaw = vJaw * wide * (1.0 - smoothstep(0.17, 0.3, m.y));
    transformed.y -= jaw * uFace.y * 0.024; transformed.z -= jaw * uFace.y * 0.006;
    float corner = smoothstep(0.03, 0.1, abs(m.x)) * (1.0 - smoothstep(0.11, 0.17, abs(m.x))) * (1.0 - smoothstep(0.02, 0.1, abs(m.y))); transformed.y += corner * uFace.w * 0.013; transformed.z -= corner * uFace.w * 0.002;
  } else if (abs(cloth.z - 10.0) < 0.5 && position.z > 0.07 && abs(position.x) < 0.12 && vEye > 0.45 && vEye < 2.4) {   // the brows
    float inner = 1.0 - smoothstep(0.02, 0.09, abs(position.x)); transformed.y += uFace.z > 0.0 ? uFace.z * 0.012 : -uFace.z * (inner * 0.014 - 0.005);
  }`);
  sh.fragmentShader = `uniform sampler2D uPicture, uRelief;\nuniform vec4 uFace, uMask;\nuniform vec3 uLid;\nvarying vec3 vCloth;\nvarying float vEye, vJaw;\nvec3 clothRelief;\n` + sh.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      float tile = floor(vCloth.z + 0.5), face = step(15.5, tile);
      vec2 size = mix(vec2(0.125, 0.25), vec2(0.25, 0.5), face), at = face > 0.5 ? vec2(0.5 + 0.25 * mod(tile, 2.0), tile > 17.5 ? 0.5 : 0.0) : vec2(mod(tile, 4.0) * 0.125, floor(tile / 4.0) * 0.25);
      vec2 gx = dFdx(vCloth.xy), gy = dFdy(vCloth.xy); float px = max(length(gx), length(gy)) * 256.0, near = 1.0 - smoothstep(2.5, 9.0, px), limit = min(1.0, 6.0 / max(px, 0.001));
      vec2 inside = at + clamp(face > 0.5 ? vCloth.xy : fract(vCloth.xy), 0.012, 0.988) * size; gx *= size * limit; gy *= size * limit;
      vec3 cloth = textureGrad(uPicture, inside, gx, gy).rgb; clothRelief = textureGrad(uRelief, inside, gx, gy).rgb; clothRelief.xy = (clothRelief.xy * 2.0 - 1.0) * near;
      if (abs(tile - 15.0) < 0.5) { diffuseColor.rgb = pow(cloth, vec3(2.2)); float lid = vEye - mix(1.1, -0.85, uFace.x); if (lid > 0.0) { diffuseColor.rgb = uLid * (lid < 0.16 ? 0.18 : 0.6); clothRelief.z = 0.8; } } else diffuseColor.rgb *= face > 0.5 ? pow(cloth * 2.0, vec3(1.7)) : mix(vec3(1.0), pow(cloth * 2.0, vec3(1.6)), max(near, 0.35));
      if (face > 0.5) { float m = abs(vCloth.x - uMask.z); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.012, 0.012), smoothstep(0.03, 0.2, uFace.y) * smoothstep(0.0, 0.12, vJaw) * (1.0 - smoothstep(0.8, 0.95, vJaw)) * (1.0 - smoothstep(0.05, 0.085, m))); }`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clothRelief.z;')
    .replace('#include <normal_fragment_maps>', `
      { vec3 a = dFdx(-vViewPosition), b = dFdy(-vViewPosition); vec2 s = dFdx(vCloth.xy), t = dFdy(vCloth.xy);
        vec3 u = cross(b, normal), v = cross(normal, a), T = u * s.x + v * t.x, B = u * s.y + v * t.y; float d = max(dot(T, T), dot(B, B)); if (d > 0.0) normal = normalize(normal + (T * clothRelief.x + B * clothRelief.y) * inversesqrt(d) * faceDirection); }`);
};
export class Adult {
  readonly root = new THREE.Group();
  readonly bone: Record<string, THREE.Bone> = {};
  private list: THREE.Bone[]; private rest: number[][]; private arms = new Set<THREE.Bone>();
  private now: Move = 'idle'; private was: Move = 'idle'; private t0 = 0; private last = 0; private speed = 0; private at: Partial<Record<Move, number>> = {}; private a = new THREE.Quaternion(); private b = new THREE.Quaternion();
  /** `who` gives the skeleton (f, m or kid), `geo` the dressed body (wardrobe.ts). */
  constructor(who: string, geo: THREE.BufferGeometry, readonly face: Face = { look: { value: new THREE.Vector4() }, mask: { value: new THREE.Vector4(-9, 1, 9, 9) }, lid: { value: new THREE.Color() } }) {
    const bones = REST[who], h = head!; this.rest = bones;
    this.list = bones.map((p, i) => { const b = new THREE.Bone(), q = h.par[i] < 0 ? [0, 0, 0] : bones[h.par[i]]; b.position.set(p[0] - q[0], p[1] - q[1], p[2] - q[2]); this.bone[h.bones[i]] = b; if (/^(clavicle|upperarm|lowerarm|hand)/.test(h.bones[i])) this.arms.add(b); return b; });
    this.list.forEach((b, i) => { if (h.par[i] >= 0) this.list[h.par[i]].add(b); });
    const m = new THREE.SkinnedMesh(geo, flesh(face)); m.frustumCulled = false;
    m.add(this.list[0]); m.bind(new THREE.Skeleton(this.list, bones.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]))), new THREE.Matrix4());
    this.root.add(m); this.pose(0);
  }
  /** What the eyes look at (a point in the world), or null: then they wander a little. */
  gaze: THREE.Vector3 | null = null; private seen = new THREE.Vector3(0, 0, 1); private turned = 0; private glance = [0, 0, 0];
  /** How loud they speak now (0..1), how much they smile, what the brows say (-1 worried .. 1 surprised), and are the eyes shut? */
  speaks = 0; smile = 0; brows = 0; asleep = false; private blinkAt = Math.random() * 4;
  /** Out of breath: 0 = calm, 1 = after a hard run. */
  puffed = 0; private air = Math.random() * 6;
  private lively(t: number, dt: number) {
    const f = this.face.look.value, soft = (from: number, to: number, rate: number) => from + (to - from) * (1 - Math.exp(-rate * dt)), since = t - this.blinkAt;
    if (since > 0.2 || since < -8) this.blinkAt = t + (Math.random() < 0.15 ? 0.15 : 1.8 + Math.random() * 4); f.x = this.asleep ? soft(f.x, 1, 5) : since > 0 && since < 0.2 ? Math.sin((since / 0.2) * Math.PI) : soft(f.x, 0, 12);
    f.y = soft(f.y, this.speaks, 20); f.z = soft(f.z, this.brows, 5); f.w = soft(f.w, this.smile, 4);
  }
  /** The chest rises and the shoulders go with it. */
  private breathe(dt: number) {
    this.air += dt * (1.7 + this.puffed * 4.2); const k = Math.sin(this.air) * (0.012 + this.puffed * 0.035), b = this.bone;
    b.spine_02.quaternion.multiply(q2.setFromAxisAngle(SIDE, -k)); b.neck_01.quaternion.multiply(q2.setFromAxisAngle(SIDE, k * 0.8)); b.clavicle_l.quaternion.multiply(q2.setFromAxisAngle(AHEAD, k * 0.9)); b.clavicle_r.quaternion.multiply(q2.setFromAxisAngle(AHEAD, -k * 0.9));
  }
  /** Head and neck turn to what they look at, as far as a neck can; the chest follows a little. */
  private regard(t: number, dt: number) {
    const G = this.glance; if (this.gaze) { AIM.copy(this.gaze); this.root.worldToLocal(AIM).sub(this.bone.Head.getWorldPosition(FROM).applyMatrix4(INV.copy(this.root.matrixWorld).invert())); AIM.y -= 0.1; }
    else { if (t > G[2] || G[2] - t > 9) { G[0] = (Math.random() - 0.5) * 0.7; G[1] = (Math.random() - 0.6) * 0.2; G[2] = t + 1.6 + Math.random() * 4; } AIM.set(Math.sin(G[0]), G[1], Math.cos(G[0])); }
    const yaw = THREE.MathUtils.clamp(Math.atan2(AIM.x, AIM.z), -1.15, 1.15), pitch = THREE.MathUtils.clamp(Math.atan2(AIM.y, Math.hypot(AIM.x, AIM.z)), -0.75, 0.6); AIM.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
    this.seen.lerp(AIM, 1 - Math.exp(-(this.gaze ? 4.5 : 2) * dt)).normalize(); const want = this.gaze ? 1 : this.now === 'idle' ? 0.45 : 0; this.turned += (want - this.turned) * (1 - Math.exp(-3.5 * dt)); if (this.turned < 0.01) return;
    const chain = [this.bone.pelvis, this.bone.spine_01, this.bone.spine_02, this.bone.spine_03, this.bone.neck_01, this.bone.Head], world = [new THREE.Quaternion()]; for (const b of chain) world.push(world[world.length - 1].clone().multiply(b.quaternion));
    FROM.set(0, 0, 1).applyQuaternion(world[6]); q2.setFromUnitVectors(FROM, this.seen); for (const [i, share] of [[3, 0.12], [4, 0.33], [5, 0.55]]) { const up = world[i], part = Q1.identity().slerp(q2, share * this.turned); chain[i].quaternion.premultiply(Q3.copy(up).invert().multiply(part).multiply(up)); }
  }
  /** Start a movement at time `t`; it blends in softly. */
  play(m: Move, t: number) { if (m === this.now) return; this.was = this.now; this.now = m; this.t0 = t; this.speed = 0; if (!CLIPS.get(m)!.v) this.at[m] = 0; }
  /** Walk, or run when that is too fast for walking (body units per second), with feet that stay on the ground. */
  go(speed: number, t: number, how: 'walk' | 'carry' | 'push' = 'walk') { const w = CLIPS.get('walk')!.v * this.rest[0][1]; this.play(how === 'walk' && speed > w * (this.now === 'run' ? 1.7 : 2) ? 'run' : how, t); this.speed = speed; }
  private led: Move | null = null;
  /** Somebody else decides how far a movement is (0..1), such as a rower whose oars follow the player; null = it runs by itself. */
  lead(m: Move | null, k = 0) { this.led = m; if (m) this.at[m] = k * CLIPS.get(m)!.d * 0.9999; }
  /** How long a movement takes (seconds). */
  static long(m: Move) { return CLIPS.get(m)?.d ?? 1; }
  /** Both hands hold something in front of the body, whatever the legs do. */
  holding = false; /** Both arms go up with something bright: 0 = where they are, 1 = as high as they reach. */ lift = 0; private grip = 0; /** The movement that the arms borrow while they hold something. */ grasp: Move = 'push'; private grasped: Move = 'push';
  /** Something on the chest that lies on the round back when the body leans forward. */
  hangs: THREE.Object3D | null = null;
  /** Put the body where it is at time `t` (seconds). */
  pose(t: number) {
    const dt = Math.max(0, Math.min(0.1, t - this.last)); this.last = t;
    const k = this.was === this.now ? 1 : Math.min(1, Math.max(0, (t - this.t0) / 0.38)), soft = k * k * (3 - 2 * k);
    const at = (m: Move) => { const c = CLIPS.get(m)!, rate = c.v && this.speed ? Math.min(2.2, Math.max(0.5, this.speed / (c.v * this.rest[0][1]))) : 1, next = (this.at[m] ?? 0) + (this.led === m ? 0 : dt * rate), s = (this.at[m] = c.o ? Math.min(c.d, next) : next % c.d), u = (s / c.d) * (c.f - 1), i = Math.min(c.f - 2, Math.floor(u)); return { c, i, r: u - i }; };
    const A = at(this.now), B = k < 1 ? at(this.was) : null, n = this.list.length;
    const read = (s: typeof A, j: number, out: THREE.Quaternion) => { const q = s.c.q, x = (s.i * n + j) * 4, y = x + n * 4; out.set(q[x], q[x + 1], q[x + 2], q[x + 3]); q2.set(q[y], q[y + 1], q[y + 2], q[y + 3]); return out.normalize().slerp(q2.normalize(), s.r); };
    this.grip = Math.min(1, Math.max(0, this.grip + (this.holding ? dt : -dt) / 0.2)); if (this.grip < 0.02 || this.holding) this.grasped = this.grasp; const held = { c: CLIPS.get(this.grasped)!, i: 0, r: 0 }, high = { c: CLIPS.get('lift')!, i: 0, r: 0 }, ARMS = this.arms;
    this.list.forEach((b, j) => { read(A, j, this.a); if (B) this.a.slerp(read(B, j, this.b), 1 - soft); if (this.grip && ARMS.has(b)) this.a.slerp(read(held, j, this.b), this.grip); if (this.lift && ARMS.has(b)) this.a.slerp(read(high, j, this.b), this.lift); b.quaternion.copy(this.a); });
    const y = this.rest[0], p = (s: typeof A, m: number) => s.c.p[s.i * 3 + m] * (1 - s.r) + s.c.p[s.i * 3 + 3 + m] * s.r;
    this.list[0].position.set(...([0, 1, 2].map((m) => y[m] + (p(A, m) * soft + (B ? p(B, m) * (1 - soft) : 0)) * y[1]) as [number, number, number]));
    this.breathe(dt); this.lively(t, dt); this.regard(t, dt);
    if (this.hangs) { q2.identity(); for (let b = this.hangs.parent; b instanceof THREE.Bone; b = b.parent) q2.premultiply(b.quaternion); const up = UP.set(0, 1, 0).applyQuaternion(q2); this.hangs.rotation.x = -Math.max(0, 0.35 * Math.atan2(up.z, up.y)); }
  }
}
const q2 = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), Q3 = new THREE.Quaternion(), INV = new THREE.Matrix4(), UP = new THREE.Vector3(), AIM = new THREE.Vector3(), FROM = new THREE.Vector3(), SIDE = new THREE.Vector3(1, 0, 0), AHEAD = new THREE.Vector3(0, 0, 1);
