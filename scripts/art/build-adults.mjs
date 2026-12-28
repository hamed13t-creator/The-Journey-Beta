/**
 * Builds the grown-ups of the island from three CC0 packs by Quaternius, into public/art/people.bin:
 * heads and hair from "Universal Base Characters", clothes from "Modular Character Outfits - Fantasy", movements from
 * "Universal Animation Library". Only the head and neck of a base character are kept: the clothes are the body.
 *
 * Each person gets bigger head and hands (to stand next to our toy-like child), colours baked into the vertices and a
 * simplified mesh. All people share one 23-bone skeleton whose rest pose has no rotations, so the same clips fit all.
 *
 * Run: npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
 *   node scripts/art/build-adults.mjs <base characters folder> <outfits folder> <animation library .glb>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [BASE, OUTFITS, ANIM] = process.argv.slice(2);
if (!ANIM) { console.error('Give the base characters folder, the outfits folder and the animation .glb.'); process.exit(1); }
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

const SIDE = ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball'];
const BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', ...SIDE.map((b) => b + '_l'), ...SIDE.map((b) => b + '_r')];
const keep = (n) => (BONES.includes(n) ? n : n === 'root' ? 'pelvis' : n.startsWith('ball_leaf') ? 'ball_' + n.at(-1) : /^(thumb|index|middle|ring|pinky)/.test(n) ? 'hand_' + n.at(-1) : null);
const FPS = 15, HEIGHT = 2.2, HEAD = 1.32, HAND = 1.15;

const PEOPLE = [
  { n: 'tamo', sex: 'Male', outfit: 'Male_Peasant', hair: 'Hair_SimpleParted', beard: true, body: 7000 },
  { n: 'mira', sex: 'Female', outfit: 'Female_Ranger', hair: 'Hair_Long', skip: /Hood|Pauldron/, body: 9400 },
  // the hero, eighteen to twenty years old: a woman or a man, in a travelling coat or in light clothes; hair is added in the game
  { n: 'hero_f', outfit: 'Female_Ranger', skip: /Hood|Pauldron/, body: 9000, cut: true },
  { n: 'hero_m', outfit: 'Male_Ranger', skip: /Hood|Pauldron/, body: 9000, cut: true },
  { n: 'shirt_f', outfit: 'Female_Peasant', body: 6600, cut: true },
  { n: 'shirt_m', outfit: 'Male_Peasant', skip: /Legs|Feet/, body: 5600, legs: 'Male_Ranger', cut: true },           // the straight trousers of the coat: they can be cut to shorts
  { n: 'head_f', sex: 'Female' },
  { n: 'head_m', sex: 'Male' },
  { n: 'oki', sex: 'Male', outfit: 'Male_Peasant', hair: 'Hair_Buzzed', beard: true, body: 4200 },
  // children: one body for every child, rebuilt to a child's proportions, in two kinds of clothes, plus loose hair pieces
  { n: 'kid', sex: 'Female', outfit: 'Male_Peasant', body: 3600, child: true },
  { n: 'kid_head', sex: 'Female', child: true },
  { n: 'kid_ranger', outfit: 'Female_Ranger', skip: /Hood|Pauldron/, body: 3800, child: true },
  { n: 'hair_parted', hair: 'Hair_SimpleParted', child: true, wide: true },
  { n: 'hair_buzz', hair: 'Hair_BuzzedFemale', child: true },
  { n: 'hair_long', hair: 'Hair_Long', child: true },
  { n: 'hair_swept', hair: 'Hair_Buns', piece: (lo, hi) => !(hi[0] - lo[0] < 0.11 && hi[2] < 0), child: true },
  { n: 'hair_buns', hair: 'Hair_Buns', piece: (lo, hi) => hi[0] - lo[0] < 0.11 && hi[2] < 0, child: true, tris: 360 },
  { n: 'hood', hood: 'Female_Ranger', child: true },
];
/** A child next to a grown-up: short legs and arms, narrow shoulders, a head almost as big. [x, y, z] around each joint. */
const SMALL = (b) => (/thigh|calf/.test(b) ? [0.74, 0.62, 0.74] : /foot|ball/.test(b) ? [0.8, 0.72, 0.74] : /upperarm|lowerarm/.test(b) ? [0.66, 0.74, 0.74] : /hand/.test(b) ? [0.74, 0.74, 0.74] : /clavicle/.test(b) ? [0.66, 0.7, 0.72] : b === 'neck_01' ? [0.62, 0.5, 0.62] : b === 'Head' ? [1.06, 1.06, 1.06] : [0.68, 0.7, 0.74]);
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
const clips = {}, FINGERS = {}, POSES = {};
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
    if (name === 'idle' && f === 0) for (const n of aNodes.keys()) if (/^(thumb|index|middle|ring|pinky)/.test(n)) FINGERS[n] = mul(inv(D[BONES.indexOf('hand_' + n.at(-1))]), mul(worldQ(n, lr), inv(worldQ(n, restQ))));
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
const LEGS = [['l', 1], ['r', -1]], feet = joints(POSES.idle[0].D, POSES.idle[0].p);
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

/* ---- people ---- */
/** The middle of the left eye (the right one mirrors it). */
function eyesOf(doc) {
  const s = [0, 0, 0], a = []; let n = 0;
  for (const m of doc.getRoot().listMeshes()) for (const p of m.listPrimitives()) if (/Eye/.test(p.getMaterial().getName())) { const v = p.getAttribute('POSITION'); for (let i = 0; i < v.getCount(); i++) { v.getElement(i, a); if (a[0] > 0) { s[0] += a[0]; s[1] += a[1]; s[2] += a[2]; n++; } } }
  return s.map((x) => x / n);
}
/** The pack's faces are stern heroes: open the eyes, lift the inner brows and the corners of the mouth. More for children. */
function friendly(v, e, brow, child) {
  const s = Math.sign(v[0]) || 1, c = [e[0] * s, e[1], e[2]], near = (o, r) => Math.exp(-((v[0] - o[0]) ** 2 + (v[1] - o[1]) ** 2 + (v[2] - o[2]) ** 2) / (r * r)), out = [...v];
  const k = near(c, 0.03) * (child ? 0.42 : 0.2); for (let m = 0; m < 3; m++) out[m] += (v[m] - c[m]) * k * (m === 2 ? 0.3 : 1);
  if (brow) out[1] += (child ? 0.007 : 0.003) + Math.max(0, 1 - Math.abs(v[0]) / 0.05) * (child ? 0.006 : 0.006);
  const m = near([s * 0.024, e[1] - 0.068, e[2] + 0.012], 0.014); out[1] += m * (child ? 0.012 : 0.008); out[0] += s * m * 0.003;
  if (child) { const low = Math.max(0, Math.min(1, (e[1] - 0.03 - v[1]) / 0.07)); if (v[2] > e[2] - 0.09) { out[0] *= 1 - low * 0.1; out[1] += low * 0.014; } const cheek = near([s * 0.045, e[1] - 0.045, e[2] - 0.01], 0.028); out[0] += s * cheek * 0.006; out[2] += cheek * 0.005; }
  return out;
}
/** Keep only the loose parts of a hairstyle that pass `want(low corner, high corner)`, measured in head space. */
function loose(idx, P, want, head, scale) {
  const up = new Map(), key = (v) => [0, 1, 2].map((m) => Math.round(P[v * 3 + m] * 3000)).join(), id = new Map(), of = (v) => { const k = key(v); if (!id.has(k)) { id.set(k, v); up.set(v, v); } return id.get(k); };
  const find = (v) => { while (up.get(v) !== v) v = up.get(v); return v; };
  for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [0, 1, 2].map((m) => find(of(idx[t + m]))); up.set(a, b); up.set(find(c), find(b)); }
  const box = new Map(); for (const v of idx) { const r = find(of(v)), b = box.get(r) ?? [[9, 9, 9], [-9, -9, -9]]; for (let m = 0; m < 3; m++) { const x = (P[v * 3 + m] / scale - head[m]) / HEAD; b[0][m] = Math.min(b[0][m], x); b[1][m] = Math.max(b[1][m], x); } box.set(r, b); }
  const out = []; for (let t = 0; t < idx.length; t += 3) if (want(...box.get(find(of(idx[t]))))) out.push(idx[t], idx[t + 1], idx[t + 2]);
  return Uint32Array.from(out);
}
/**
 * The clothes of children and heroes are cut along clean lines into areas the avatar maker can dye on their own. Added to the kinds above:
 * 6 trousers, 7 shoes, 8 stripes, 9 lower sleeve (leather), 10 trousers below the knee, 11 the open front of a jacket,
 * 12 where stripes cross the front, 13 lower sleeve (cloth), 14 leather on the body,
 * 15 where stripes cross that leather.
 */
function zones(idx, names, src, rest, out) {
  const at = (b) => rest[IX(b)], sleeve = at('upperarm_l')[0] + (at('lowerarm_l')[0] - at('upperarm_l')[0]) * 0.62, knee = at('calf_l')[1] + (at('thigh_l')[1] - at('calf_l')[1]) * 0.22, hem = at('pelvis')[1] + 0.03, top = at('clavicle_l')[1] - 0.04, band = (top - hem) / 6, front = 0.055;
  const corner = (v) => ({ p: src.P.slice(v * 3, v * 3 + 3), c: src.C.slice(v * 3, v * 3 + 3), k: src.K[v], j: src.J[v] }), lerp = (a, b, k) => a.map((x, i) => x + (b[i] - x) * k);
  const cut = (list, axis, value) => list.flatMap((t) => {
    const s = t.map((v) => v.p[axis] - value); if (s.every((x) => x > -1e-4) || s.every((x) => x < 1e-4)) return [t];
    const i = s.findIndex((x, m) => (x > 0) !== (s[(m + 1) % 3] > 0) && (x > 0) !== (s[(m + 2) % 3] > 0)), [a, b, c] = [t[i], t[(i + 1) % 3], t[(i + 2) % 3]], [x, y, z] = [s[i], s[(i + 1) % 3], s[(i + 2) % 3]];
    const mix = (u, v, k) => ({ p: lerp(u.p, v.p, k), c: lerp(u.c, v.c, k), k: k < 0.5 ? u.k : v.k, j: lerp(u.j, v.j, k) }), ab = mix(a, b, x / (x - y)), ac = mix(a, c, x / (x - z));
    return [[a, ab, ac], [ab, b, c], [ab, c, ac]];
  });
  const map = new Map();
  for (const part of ['Arms', 'Legs', 'Feet', 'Body']) {
    let list = []; for (let t = 0; t < idx.length; t += 3) if (names[t].includes('_' + part)) list.push([corner(idx[t]), corner(idx[t + 1]), corner(idx[t + 2])]);
    if (part === 'Arms') list = cut(cut(list, 0, sleeve), 0, -sleeve);
    if (part === 'Legs') list = cut(list, 1, knee);
    if (part === 'Body') { for (let i = 1; i < 6; i++) list = cut(list, 1, hem + band * i); list = cut(cut(list, 0, front), 0, -front); }
    for (const t of list) {
      const m = [0, 1, 2].map((i) => (t[0].p[i] + t[1].p[i] + t[2].p[i]) / 3), stripe = Math.floor((m[1] - hem) / band) % 2 === 1 && m[1] > hem, open = Math.abs(m[0]) < front && m[2] > 0;
      for (const v of t) {
        const k = part === 'Legs' ? (m[1] < knee ? 10 : 6) : part === 'Feet' ? 7 : part === 'Arms' ? (v.k !== 1 && Math.abs(m[0]) > sleeve ? (v.k === 2 ? 13 : 9) : v.k) : v.k !== 2 ? (v.k === 0 ? (stripe ? 15 : 14) : v.k) : open ? (stripe ? 12 : 11) : stripe ? 8 : 2;
        const id = k + ',' + v.p.map((x) => Math.round(x * 4000)).join() + ',' + v.c.map((x) => x >> 3).join();
        if (!map.has(id)) {
          map.set(id, out.pos.length / 3); out.pos.push(...v.p); out.col.push(...v.c.map(Math.round), k);
          const o = v.j.map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = o.reduce((q, x) => q + x[0], 0), u = o.map((x) => Math.round((x[0] / s) * 255)); u[0] += 255 - u.reduce((q, x) => q + x, 0);
          out.jnt.push(...o.map((x) => x[1])); out.wgt.push(...u);
        }
        out.index.push(map.get(id));
      }
    }
  }
}
/** Where the joint of a relaxed finger is: every bone hangs on the one before it. */
const joint = (n, W) => { const b = n.replace(/_0(\d)/, (_, d) => '_0' + (d - 1)).replace('_leaf', ''); return FINGERS[b] && b !== n ? plus(joint(b, W), rot(FINGERS[b], sub(W[n], W[b]))) : W[n]; };
const pixels = new Map();
const image = async (tex) => { const k = tex.getURI() || tex.getName(); if (!pixels.has(k)) pixels.set(k, await sharp(Buffer.from(tex.getImage())).resize(1024, 1024).ensureAlpha().raw().toBuffer()); return pixels.get(k); };
const B = join(BASE, 'Base Characters/Godot - UE'), H = join(BASE, 'Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)');
const people = [];
for (const who of PEOPLE) {
  const parts = [
    ...(who.outfit ? [[join(OUTFITS, who.outfit + '.gltf'), (n) => !(who.skip?.test(n)), who.body, 'cloth']] : []),
    ...(who.legs ? [[join(OUTFITS, who.legs + '.gltf'), (n) => /Legs|Feet/.test(n), 2400, 'cloth']] : []),
    ...(who.sex ? [[join(B, `Superhero_${who.sex}_FullBody.gltf`), () => true, 2600, 'head']] : []),
    ...(who.hair ? [[join(H, who.hair + '.gltf'), () => true, who.tris ?? 1000, 'hair']] : []),
    ...(who.beard ? [[join(H, 'Hair_Beard.gltf'), () => true, 500, 'hair']] : []),
    ...(who.hood ? [[join(OUTFITS, who.hood + '.gltf'), (n) => /Hood/.test(n), 900, 'hood']] : []),
  ];
  const size = (b) => (who.child ? SMALL(b) : [1, 1, 1]);
  const pos = [], col = [], jnt = [], wgt = [], index = []; let rest = null, scale = 1, tris = 0;
  // everyone of one size shares one skeleton: a child's is the plain tunic's
  const frame = await io.read(join(OUTFITS, (who.child ? 'Male_Peasant' : who.outfit ?? who.sex + '_Ranger') + '.gltf')), F0 = {}; frame.getRoot().listNodes().forEach((n) => { F0[n.getName()] = n.getWorldMatrix().slice(12, 15); });
  {
    // each joint keeps its place on the (possibly smaller) bone above it
    const W = F0; rest = []; BONES.forEach((b, i) => { const p = PAR[i]; if (p < 0) { rest.push([...W[b]]); return; } const k = size(BONES[p]), o = W[BONES[p]]; rest.push(W[b].map((x, m) => rest[p][m] + (x - o[m]) * k[m])); });
    const low = (W.foot_l[1]) * size('foot_l')[1] - rest[BONES.indexOf('foot_l')][1]; rest.forEach((p) => { p[1] += low; });
    scale = HEIGHT / (W.Head[1] + 0.25 * HEAD);
  }
  for (const [file, want, target, kind] of parts) {
    const doc = await io.read(file), W = {}; doc.getRoot().listNodes().forEach((n) => { W[n.getName()] = n.getWorldMatrix().slice(12, 15); });
    const eyes = kind === 'head' ? eyesOf(doc) : null;
    const P = [], C = [], K = [], J = [], I = [], pieces = [], lined = new Set(), Y = [], X = [], head = W.Head;
    for (const n of doc.getRoot().listNodes().filter((x) => x.getMesh() && want(x.getName()))) {
      const names = n.getSkin().listJoints().map((j) => j.getName());
      for (const p of n.getMesh().listPrimitives()) {
        const at = P.length / 3, A = (s) => p.getAttribute(s), [vp, vt, vj, vw] = [A('POSITION'), A('TEXCOORD_0'), A('JOINTS_0'), A('WEIGHTS_0')], px = await image(p.getMaterial().getBaseColorTexture()), mat = p.getMaterial().getName();
        const a = [], b = [], c = [], d = [];
        for (let i = 0; i < vp.getCount(); i++) {
          vp.getElement(i, a); vt.getElement(i, b); vj.getElement(i, c); vw.getElement(i, d);
          const w = new Array(BONES.length).fill(0); let v = [0, 0, 0], sum = 0;
          for (let k = 0; k < 4; k++) if (d[k] > 0) {
            const name = names[c[k]], bone = BONES.indexOf(keep(name)); w[bone] += d[k]; sum += d[k];
            // fingers relax the way they do when standing still
            const q = FINGERS[name] ? plus(joint(name, W), rot(FINGERS[name], sub([...a], W[name]))) : [...a];
            v = v.map((x, m) => x + q[m] * d[k]);
          }
          v = v.map((x) => x / sum); w.forEach((x, k) => { w[k] = x / sum; });
          // bigger head and hands
          const grow = (o, k, by) => { v = v.map((x, m) => x + (x - o[m]) * (k - 1) * by); };
          if (kind === 'head' || kind === 'hair' || kind === 'hood') grow([head[0], head[1] - 0.03, head[2]], HEAD, kind === 'hood' ? Math.min(1, w[5] + w[4]) : w[5]);
          for (const s of ['l', 'r']) grow(W['hand_' + s], HAND, w[BONES.indexOf('hand_' + s)]);
          if (eyes) v = friendly(v, eyes, /Hair/.test(mat), who.child);
          const full = v; v = [0, 0, 0]; w.forEach((x, k) => { if (x) { const o = W[BONES[k]], z = size(BONES[k]); for (let m = 0; m < 3; m++) v[m] += x * (rest[k][m] + (full[m] - o[m]) * z[m]); } });
          Y.push(full[1]); X.push(full[0]);
          P.push(...v.map((x) => x * scale)); J.push(w);
          const o = (Math.floor((((b[1] % 1) + 1) % 1) * 1023) * 1024 + Math.floor((((b[0] % 1) + 1) % 1) * 1023)) * 4, [r, g, bl] = [px[o], px[o + 1], px[o + 2]], mx = Math.max(r, g, bl), sat = mx ? (mx - Math.min(r, g, bl)) / mx : 0;
          // one bright buckle would shine over the whole triangle around it: metal on clothes becomes old brass
          const metal = kind === 'cloth' && sat < 0.22 && mx > 120 && !/Peasant/.test(mat);
          C.push(...(metal ? [74, 52, 30] : [r, g, bl]));
          // what it is, so the game can dye it: 0 leather and metal, 1 skin, 2 cloth, 3 hair, 4 eyes, 5 hood
          K.push(/Eye/.test(mat) ? 4 : /Hair/.test(mat) ? 3 : /Regular|Superhero/.test(mat) ? 1 : kind === 'hood' ? 5 : (/Peasant/.test(mat) ? sat < 0.36 && mx > 95 : g > r * 1.08 && g > bl) ? 2 : 0);
        }
        const ix = p.getIndices().getArray(), from = I.length;
        for (let t = 0; t < ix.length; t += 3) {
          const v = [at + ix[t], at + ix[t + 1], at + ix[t + 2]];
          // only the head and the neck of a base character, down to just inside the collar
          if (kind === 'head' && !v.every((x) => Y[x] > W.neck_01[1] - 0.05 && Math.abs(X[x]) < 0.16)) continue;
          // nor its shoulders, which would poke through the shirt
          if (kind === 'head' && v.some((x) => Y[x] < W.neck_01[1] + 0.03 && Math.abs(X[x]) > 0.07)) continue;
          // the pack hides a whole arm inside the sleeves: where the simplified cloth has a gap, that shows as lining
          if (kind === 'cloth' && K[v[0]] === 1 && /Male_Peasant_Arms/.test(n.getName()) && v.every((x) => Math.abs(X[x]) < 0.47)) for (const x of v) lined.add(x);
          I.push(...v);
        }
        pieces.push([from, I.length - from, n.getName()]);
      }
    }
    for (const x of lined) { K[x] = 2; C.splice(x * 3, 3, 120, 112, 100); }
    const seen = new Map(), to = Uint32Array.from({ length: P.length / 3 }, (_, v) => { const q = K[v] + ',' + [0, 1, 2].map((m) => Math.round(P[v * 3 + m] * 2000)).join(); if (!seen.has(q)) seen.set(q, v); return seen.get(q); });
    let idx = Uint32Array.from(I, (v) => to[v]);
    if (who.piece) idx = loose(idx, P, who.piece, rest[IX('Head')], scale);
    if (kind === 'hair' && who.wide) { const o = plus(rest[IX('Head')].map((x) => x * scale), [0, 0.12, 0]); for (let i = 0; i < P.length; i++) P[i] = o[i % 3] + (P[i] - o[i % 3]) * [1.05, 1.05, 1.12][i % 3] - (i % 3 === 2 ? 0.012 : 0); }
    const F = Float32Array.from(C, (x) => x / 255), cw = kind === 'head' ? 0.8 : kind === 'cloth' ? 0.9 : 0.35;
    const total = idx.length, PF = Float32Array.from(P), done = [];
    // each piece on its own, so that small ones (shoes, belts) keep their share
    const names = [];
    if (who.piece) pieces.splice(0, pieces.length, [0, idx.length, 'hair']);
    // fingers and toes are small and seen from near: they keep more of their triangles than the rest, and nothing tears along the seam
    const FINE = [[['hand_l', 'hand_r'], 0.45], [['foot_l', 'foot_r', 'ball_l', 'ball_r'], 0.5]].map(([b, k]) => [b.map(IX), k]), fine = (v) => FINE.findIndex(([b]) => b.some((x) => J[v][x] > 0.5));
    const less = (ix, n, name, flags) => { done.push(...MeshoptSimplifier.simplifyWithAttributes(ix, PF, 3, F, 3, [cw, cw, cw], null, Math.min(ix.length, Math.floor(n) * 3), 0.06, flags)[0]); while (names.length < done.length) names.push(name); };
    for (const [from, count, name] of pieces) if (count) {
      const all = idx.slice(from, from + count), lots = [[], [], []]; if (kind === 'cloth') for (let t = 0; t < count; t += 3) lots[fine(all[t]) + 1].push(all[t], all[t + 1], all[t + 2]);
      const rough = kind === 'cloth' ? Uint32Array.from(lots[0]) : all, part = rough.length < count; less(rough, (target * rough.length) / total, name, part ? ['Prune', 'LockBorder'] : ['Prune']);
      FINE.forEach(([, k], i) => { const l = Uint32Array.from(lots[i + 1]); if (l.length) less(l, (l.length / 3) * k, name, ['LockBorder']); });
    }
    idx = Uint32Array.from(done);
    if ((who.child || who.cut) && kind === 'cloth') { const had = index.length; zones(idx, names, { P, C, K, J }, rest.map((p) => p.map((x) => x * scale)), { pos, col, jnt, wgt, index }); const now = (index.length - had) / 3; tris += now; console.log(' ', who.n, kind, I.length / 3, '->', now); continue; }
    const map = new Map();
    for (const v of idx) {
      if (!map.has(v)) {
        map.set(v, pos.length / 3); pos.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); col.push(C[v * 3], C[v * 3 + 1], C[v * 3 + 2], K[v]);
        const o = J[v].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 4), s = o.reduce((t, x) => t + x[0], 0), u = o.map((x) => Math.round((x[0] / s) * 255)); u[0] += 255 - u.reduce((t, x) => t + x, 0);
        jnt.push(...o.map((x) => x[1])); wgt.push(...u);
      }
      index.push(map.get(v));
    }
    tris += idx.length / 3; console.log(' ', who.n, kind, I.length / 3, '->', idx.length / 3);
  }
  people.push({ n: who.n, v: pos.length / 3, i: index.length, bones: rest.map((p) => p.map((x) => +(x * scale).toFixed(4))), p: push(Int16Array.from(pos, (v) => Math.round((v / 2.5) * 32767))), c: push(Uint8Array.from(col)), j: push(Uint8Array.from(jnt)), w: push(Uint8Array.from(wgt)), x: push(Uint16Array.from(index)) });
  console.log(who.n, tris, 'triangles');
}
const json = Buffer.from(JSON.stringify({ bones: BONES, par: PAR, clips, people })), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), padded = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4)]), all = Buffer.concat([padded, ...chunks]);
writeFileSync(new URL('../../public/art/people.bin', import.meta.url), all);
console.log('people.bin', Math.round(all.length / 1024), 'KB');
