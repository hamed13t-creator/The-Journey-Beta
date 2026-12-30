/**
 * The movements of everybody, into public/art/moves.bin: from "Universal Animation Library" by Quaternius (CC0), and a few
 * that the pack does not have. All bodies share one skeleton of 22 bones whose rest pose has no rotations, so the same clips fit all.
 *
 * Run: npm i --no-save @gltf-transform/core @gltf-transform/extensions
 *   node scripts/art/build-moves.mjs <animation library .glb>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { writeFileSync } from 'node:fs';

const [ANIM] = process.argv.slice(2);
if (!ANIM) { console.error('Give the animation .glb.'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

const SIDE = ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball'];
const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', ...SIDE.map((b) => b + '_l'), ...SIDE.map((b) => b + '_r')];
const FPS = 15;

const CLIPS = { idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop', use: 'Interact', fix: 'Fixing_Kneeling', pick: 'PickUp_Table', sit: 'Sitting_Idle_Loop', dance: 'Dance_Loop', run: 'Jog_Fwd_Loop',
  jump: [['Jump_Start', 0.55], ['Jump_Land', 0.5]] };      // the pack's jump comes in parts: [part, seconds of it]

/* ---- small maths: quaternions [x,y,z,w] and column matrices ---- */
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
const rot = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3);
const nlerp = (a, b, k) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = a.map((x, i) => x * (1 - k) + s * b[i] * k), l = Math.hypot(...q); return q.map((x) => x / l); };

const chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off, b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };

/* ---- movements: how far each bone turned from the T-pose, in the space of its parent bone ---- */
const anim = await io.read(ANIM), aNodes = new Map(anim.getRoot().listNodes().map((n) => [n.getName(), n]));
const parentOf = (n) => { let p = aNodes.get(n).getParentNode(); while (p && !BONES.includes(p.getName())) p = p.getParentNode(); return p?.getName() ?? null; };
const PAR = BONES.map((b) => { const p = parentOf(b); return p ? BONES.indexOf(p) : -1; });
const chain = (n) => { const l = []; for (let x = aNodes.get(n); x; x = x.getParentNode?.()) { if (!aNodes.has(x.getName())) break; l.unshift(x); } return l; };
const worldQ = (n, local) => chain(n).reduce((q, x) => mul(q, local(x)), [0, 0, 0, 1]);
const worldP = (n, lr, lt) => { let q = [0, 0, 0, 1], p = [0, 0, 0]; for (const x of chain(n)) { const t = rot(q, lt(x)); p = p.map((v, i) => v + t[i]); q = mul(q, lr(x)); } return p; };
const restQ = (x) => x.getRotation(), restT = (x) => x.getTranslation();
const clips = {}, POSES = {};
for (const [name, src] of Object.entries(CLIPS)) {
  const parts = [src].flat().map((part) => {
    const [title, secs] = [part].flat(), a = anim.getRoot().listAnimations().find((x) => x.getName() === title), ch = new Map();
    for (const c of a.listChannels()) ch.set(c.getTargetNode().getName() + c.getTargetPath(), { t: c.getSampler().getInput().getArray(), v: c.getSampler().getOutput().getArray() });
    return { ch, end: secs ?? Math.max(...[...ch.values()].map((c) => c.t.at(-1))) };
  });
  const end = parts.reduce((n, c) => n + c.end, 0);
  let ch = parts[0].ch;
  /** Go to a moment of the whole movement: picks its part and returns the time inside that part. */
  const seek = (time) => { let k = 0; while (k < parts.length - 1 && time >= parts[k].end) time -= parts[k++].end; ch = parts[k].ch; return time; };
  const sample = (node, path, time, size, rest) => {
    const c = ch.get(node.getName() + path); if (!c) return rest;
    let i = 0; while (i < c.t.length - 2 && c.t[i + 1] < time) i++;
    const k = c.t.length < 2 ? 0 : Math.min(1, Math.max(0, (time - c.t[i]) / (c.t[i + 1] - c.t[i]))), j = Math.min(i + 1, c.t.length - 1), A = [...c.v.slice(i * size, i * size + size)], B = [...c.v.slice(j * size, j * size + size)];
    return size === 4 ? nlerp(A, B, k) : A.map((x, m) => x * (1 - k) + B[m] * k);
  };
  const frames = Math.max(2, Math.round(end * FPS) + 1), Q = [], P = [];
  for (let f = 0; f < frames; f++) {
    const time = seek((f / (frames - 1)) * end), lr = (x) => sample(x, 'rotation', time, 4, x.getRotation()), lt = (x) => sample(x, 'translation', time, 3, x.getTranslation());
    const D = BONES.map((b) => mul(worldQ(b, lr), inv(worldQ(b, restQ))));
    // calmer than the pack's game hero: feet closer together when standing, eyes up when walking
    if (name === 'idle' || name === 'talk') for (const [s, z] of [['l', -0.05], ['r', 0.05]]) for (const b of ['thigh_', 'calf_']) { const i = BONES.indexOf(b + s); D[i] = mul([0, 0, Math.sin(z), Math.cos(z)], D[i]); }
    if (name === 'idle' || name === 'talk') { const i = BONES.indexOf('Head'); D[i] = mul(D[i], [-0.05, 0, 0, 0.99875]); }
    if (name === 'walk') for (const [b, x] of [['neck_01', -0.07], ['Head', -0.16]]) { const i = BONES.indexOf(b); D[i] = mul(D[i], [Math.sin(x), 0, 0, Math.cos(x)]); }
    (POSES[name] ??= []).push({ D, p: worldP('pelvis', lr, lt) });
    D.forEach((d, i) => Q.push(...(PAR[i] < 0 ? d : mul(inv(D[PAR[i]]), d)).map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))));
    const p = worldP('pelvis', lr, lt), r = worldP('pelvis', restQ, restT); P.push(...p.map((x, i) => (x - r[i]) / r[1]));
  }
  const toe = (f) => { const l = (x) => sample(x, 'rotation', (f / (frames - 1)) * end, 4, x.getRotation()), t = (x) => sample(x, 'translation', (f / (frames - 1)) * end, 3, x.getTranslation()); return worldP('ball_l', l, t); };
  // how fast the ground passes under a planted foot, so that feet do not slide
  let v = 0, n = 0; if (name === 'walk' || name === 'run') { const T = Array.from({ length: frames }, (_, f) => toe(f)), lowest = Math.min(...T.map((p) => p[1])); for (let f = 1; f < frames; f++) if (T[f][1] < lowest + 0.015 && T[f][2] < T[f - 1][2]) { v += (T[f - 1][2] - T[f][2]) / (end / (frames - 1)); n++; } }
  if (n) console.log(name, 'speed', v / n);
  clips[name] = { v: n ? +(v / n / worldP('pelvis', restQ, restT)[1]).toFixed(3) : 0, f: frames, d: +end.toFixed(3), q: push(Int16Array.from(Q)), p: push(Float32Array.from(P)) };
}

/* ---- movements the pack does not have, made by placing hands and feet and solving elbows and knees ---- */
const REST = BONES.map((b) => worldP(b, restQ, restT)), IX = (b) => BONES.indexOf(b), HALF = Math.PI / 180;
const sub = (a, b) => a.map((x, i) => x - b[i]), plus = (a, b, k = 1) => a.map((x, i) => x + b[i] * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const between = (a, b) => { const q = [...cross(a, b), 1 + dot(a, b)], l = Math.hypot(...q) || 1; return q.map((x) => x / l); };
const pitch = (deg) => [Math.sin((deg * HALF) / 2), 0, 0, Math.cos((deg * HALF) / 2)];
/** Where every joint is, for turns D and a pelvis position. */
const joints = (D, p) => { const P = []; BONES.forEach((_, i) => P.push(PAR[i] < 0 ? [...p] : plus(P[PAR[i]], rot(D[PAR[i]], sub(REST[i], REST[PAR[i]]))))); return P; };
/** Bend a limb (upper, lower) so that its end reaches `to`; the elbow or knee points toward `hint`. */
function reach(D, p, upper, lower, end, to, hint) {
  const P = joints(D, p), a = P[IX(upper)], A = len(sub(REST[IX(lower)], REST[IX(upper)])), B = len(sub(REST[IX(end)], REST[IX(lower)])), d = Math.min((A + B) * 0.995, len(sub(to, a))), dir = unit(sub(to, a));
  const c = (A * A + d * d - B * B) / (2 * A * d), side = unit(plus(hint, dir, -dot(hint, dir))), mid = plus(plus(a, dir, A * c), side, A * Math.sqrt(Math.max(0, 1 - c * c))), tip = plus(a, dir, d);
  D[IX(upper)] = mul(between(unit(rot(D[IX(upper)], sub(REST[IX(lower)], REST[IX(upper)]))), unit(sub(mid, a))), D[IX(upper)]);
  D[IX(lower)] = mul(between(unit(rot(D[IX(upper)], sub(REST[IX(end)], REST[IX(lower)]))), unit(sub(tip, mid))), D[IX(upper)]);
}
/** A hand on a handle that points along `dir`. */
const grip = (D, s, dir) => { const fore = unit(rot(D[IX('lowerarm_' + s)], [s === 'l' ? 1 : -1, 0, 0])), x = unit(plus(fore, dir, -dot(fore, dir))), X = s === 'l' ? x : x.map((v) => -v), Y = cross(dir, X), m = [X, Y, dir];
  const t = m[0][0] + m[1][1] + m[2][2], q = t > 0 ? [m[1][2] - m[2][1], m[2][0] - m[0][2], m[0][1] - m[1][0], 1 + t] : m[0][0] > m[1][1] && m[0][0] > m[2][2] ? [1 + m[0][0] - m[1][1] - m[2][2], m[1][0] + m[0][1], m[2][0] + m[0][2], m[1][2] - m[2][1]] : m[1][1] > m[2][2] ? [m[1][0] + m[0][1], 1 - m[0][0] + m[1][1] - m[2][2], m[2][1] + m[1][2], m[2][0] - m[0][2]] : [m[2][0] + m[0][2], m[2][1] + m[1][2], 1 - m[0][0] - m[1][1] + m[2][2], m[0][1] - m[1][0]];
  const l = Math.hypot(...q); D[IX('hand_' + s)] = q.map((v) => v / l); };
const key = (t, k) => { let i = 0; while (i < k.length - 2 && k[i + 1][0] < t) i++; const [a, x] = k[i], [b, y, e = 2] = k[i + 1], u = Math.max(0, Math.min(1, (t - a) / (b - a))), w = e === 1 ? u * u : u * u * (3 - 2 * u); return x + (y - x) * w; };
function make(name, seconds, base, pose) {
  const frames = Math.round(seconds * FPS) + 1, Q = [], P = [], from = POSES[base];
  for (let f = 0; f < frames; f++) {
    const u = f / (frames - 1), b = from[base === 'idle' ? 0 : Math.round(u * (from.length - 1))], D = b.D.map((q) => [...q]), p = [...b.p]; pose(u * seconds, D, p);
    D.forEach((d, i) => Q.push(...(PAR[i] < 0 ? d : mul(inv(D[PAR[i]]), d)).map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)))); P.push(...p.map((x, i) => (x - REST[0][i]) / REST[0][1]));
  }
  clips[name] = { v: clips[base].v, f: frames, d: seconds, q: push(Int16Array.from(Q)), p: push(Float32Array.from(P)) };
}
const LEGS = [['l', 1], ['r', -1]], feet = joints(POSES.idle[0].D, POSES.idle[0].p), yaw = (deg) => [0, Math.sin((deg * HALF) / 2), 0, Math.cos((deg * HALF) / 2)];
// the pack stands like a fighter: here people stand upright on both feet and let their arms hang
for (const name of ['idle', 'talk']) {
  const L = POSES[name], n = L.length, mean = L.reduce((t, x) => t + x.p[1], 0) / n, Q = [], P = [];
  for (const { D, p } of L) {
    const sway = [p[0] * 0.4, REST[0][1] - 0.012 + (p[1] - mean) * 0.5, REST[0][2] + 0.01]; for (const [i, k] of [[0, 0.8], [1, 0.55], [2, 0.5], [3, 0.4]]) D[i] = nlerp(D[i], [0, 0, 0, 1], k); p.splice(0, 3, ...sway);
    for (const [s, sg] of LEGS) {
      reach(D, p, 'thigh_' + s, 'calf_' + s, 'foot_' + s, [sg * 0.105, REST[IX('foot_' + s)][1], REST[IX('foot_' + s)][2] + (sg > 0 ? 0.035 : -0.02)], [sg * 0.2, 0, 1]); D[IX('foot_' + s)] = D[IX('ball_' + s)] = yaw(sg * 9);
      if (name === 'talk' && s === 'r') continue;
      D[IX('clavicle_' + s)] = nlerp(D[IX('clavicle_' + s)], [0, 0, 0, 1], 0.6);
      const a = joints(D, p)[IX('upperarm_' + s)], b = Math.sin((L.findIndex((x) => x.D === D) / (n - 1)) * Math.PI * 2) * 0.006;
      reach(D, p, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, plus(a, [sg * (0.07 + b), -0.472, 0.045 + b]), [sg * 0.12, 0, -1]); D[IX('hand_' + s)] = mul(yaw(sg * 22), D[IX('lowerarm_' + s)]);
    }
    D.forEach((d, i) => Q.push(...(PAR[i] < 0 ? d : mul(inv(D[PAR[i]]), d)).map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767)))); P.push(...p.map((x, i) => (x - REST[0][i]) / REST[0][1]));
  }
  clips[name] = { ...clips[name], q: push(Int16Array.from(Q)), p: push(Float32Array.from(P)) };
}
const lean = (D, deg) => { ['spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', 'clavicle_l', 'clavicle_r'].forEach((b, i) => { D[IX(b)] = mul(pitch(deg * [0.35, 0.7, 1, 0.8, 0.6, 1, 1][i]), D[IX(b)]); }); };
// a real axe swing: up slowly, down fast, a short stop in the wood, then pull it out
make('chop', 1.4, 'idle', (t, D, p) => {
  const angle = key(t, [[0, 105], [0.6, -8], [0.68, -12], [0.84, 112, 1], [1.02, 112], [1.4, 105]]), far = key(t, [[0, 0.4], [0.6, 0.4], [0.84, 0.52, 1], [1.02, 0.52], [1.4, 0.4]]), lag = key(t, [[0, -20], [0.6, -75], [0.72, -80], [0.84, 0, 1], [1.02, 0], [1.4, -20]]);
  p[1] -= key(t, [[0, 0.02], [0.6, 0], [0.84, 0.075, 1], [1.02, 0.08], [1.4, 0.02]]); p[2] -= key(t, [[0, 0], [0.84, 0.03, 1], [1.4, 0]]);
  lean(D, key(t, [[0, 8], [0.6, -9], [0.84, 26, 1], [1.02, 28], [1.4, 8]]));
  for (const [s, sg] of LEGS) reach(D, p, 'thigh_' + s, 'calf_' + s, 'foot_' + s, feet[IX('foot_' + s)], [sg * 0.25, 0, 1]);
  const J = joints(D, p), mid = plus(J[IX('upperarm_l')], J[IX('upperarm_r')]).map((x) => x / 2), way = (a) => [0, Math.cos(a * HALF), Math.sin(a * HALF)], h = plus(mid, way(angle), far), axe = way(angle + lag);
  for (const [s, sg] of LEGS) { reach(D, p, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, plus(h, axe, s === 'r' ? 0.08 : -0.06), [sg, -0.5, 0]); grip(D, s, axe); }
});
// a friendly wave from the elbow
make('wave', 1.6, 'idle', (t, D, p) => {
  const J = joints(D, p), a = Math.sin((t / 1.6) * Math.PI * 4), h = plus(J[IX('upperarm_r')], [-0.2 - a * 0.09, 0.36 - Math.abs(a) * 0.02, 0.14]);
  reach(D, p, 'upperarm_r', 'lowerarm_r', 'hand_r', h, [-1, -0.8, 0.2]); D[IX('hand_r')] = mul([0, 0, Math.sin(a * 0.12), Math.cos(a * 0.12)], D[IX('lowerarm_r')]);
  for (const b of ['neck_01', 'Head']) D[IX(b)] = mul([0, 0, 0.04, 0.9992], D[IX(b)]);
});
// walking with a log on the right shoulder, one hand holding it
make('carry', clips.walk.d, 'walk', (t, D, p) => {
  lean(D, 4); const J = joints(D, p), s = J[IX('upperarm_r')]; reach(D, p, 'upperarm_r', 'lowerarm_r', 'hand_r', plus(s, [0.02, 0.13, 0.27]), [-0.6, -1, 0.3]); grip(D, 'r', unit([0, 0.25, 1]));
});
// walking with both hands on the handles of a cart
make('push', clips.walk.d, 'walk', (t, D, p) => {
  lean(D, 9); const J = joints(D, p), mid = plus(J[IX('upperarm_l')], J[IX('upperarm_r')]).map((x) => x / 2);
  for (const [s, sg] of LEGS) { reach(D, p, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, plus(mid, [sg * 0.2, -0.36, 0.36]), [sg * 0.5, -1, -0.6]); grip(D, s, unit([0, 0.1, 1])); }
});

const json = Buffer.from(JSON.stringify({ bones: BONES, par: PAR, clips })), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), all = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4), ...chunks]);
writeFileSync(new URL('../../public/art/moves.bin', import.meta.url), all);
console.log('moves.bin', Math.round(all.length / 1024), 'KB');
