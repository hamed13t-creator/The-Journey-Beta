/**
 * Builds the animals of the island into public/art/animals.bin:
 * dog, donkey and ox from "Ultimate Animated Animals" by Quaternius (CC0), and hen, goat and cat from still models made
 * with Higgsfield, which get a small skeleton and movements here. Attack, hit and death clips are never used.
 *
 * Every animal becomes one mesh of flat colours, 1 unit tall, looking at +z. A clip stores where each bone is (turn and
 * place) in the space of the animal, so all animals play the same way in the game.
 *
 * Run: npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
 *   node scripts/art/build-animals.mjs <pack glTF folder> <folder with hen.glb, goat.glb, cat.glb>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [PACK, OWN] = process.argv.slice(2);
if (!OWN) { console.error('Give the pack folder and the folder with hen, goat and cat.'); process.exit(1); }
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), FPS = 12;

/* ---- small maths: quaternions [x,y,z,w] ---- */
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const inv = (q) => [-q[0], -q[1], -q[2], q[3]];
const rot = (q, v) => mul(mul(q, [...v, 0]), inv(q)).slice(0, 3);
const unit = (q) => { const l = Math.hypot(...q); return q.map((x) => x / l); };
const nlerp = (a, b, k) => { const s = a.reduce((t, x, i) => t + x * b[i], 0) < 0 ? -1 : 1; return unit(a.map((x, i) => x * (1 - k) + s * b[i] * k)); };
const euler = (x, y, z) => mul(mul([Math.sin(x / 2), 0, 0, Math.cos(x / 2)], [0, Math.sin(y / 2), 0, Math.cos(y / 2)]), [0, 0, Math.sin(z / 2), Math.cos(z / 2)]);
const smooth = (a, b, x) => { const u = Math.max(0, Math.min(1, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
const srgb = (x) => Math.round(255 * (x <= 0.0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - 0.055));

const chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off, b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };
const animals = [];

/**
 * Write one animal. `tri` holds corners { p, w: [[bone, weight]...] } in threes with one colour per triangle;
 * `rest` is where the bones rest; `clips[name]` = { d: seconds, v: speed, frames: [[{ q, p } per bone]] }.
 */
function save(n, tri, colours, rest, clips) {
  let lo = Infinity, hi = -Infinity; for (const c of tri) { lo = Math.min(lo, c.p[1]); hi = Math.max(hi, c.p[1]); }
  const k = 1 / (hi - lo), used = [...new Set(tri.flatMap((c) => c.w.map((x) => x[0])))].sort((a, b) => a - b), to = new Map(used.map((b, i) => [b, i]));
  const place = (p) => [p[0] * k, (p[1] - lo) * k, p[2] * k];
  const map = new Map(), P = [], C = [], J = [], W = [], I = [];
  tri.forEach((c, i) => {
    const col = colours[(i / 3) | 0], w = c.w.filter((x) => x[1] > 0.02).sort((a, b) => b[1] - a[1]).slice(0, 4), s = w.reduce((t, x) => t + x[1], 0), u = w.map((x) => Math.round((x[1] / s) * 255)); u[0] += 255 - u.reduce((t, x) => t + x, 0);
    const key = [...c.p.map((x) => Math.round(x * k * 4000)), ...col, ...w.map((x) => x[0]), ...u].join();
    if (!map.has(key)) { map.set(key, P.length / 3); P.push(...place(c.p)); C.push(...col, 255); for (let m = 0; m < 4; m++) { J.push(w[m] ? to.get(w[m][0]) : 0); W.push(u[m] ?? 0); } }
    I.push(map.get(key));
  });
  const out = {};
  for (const [name, c] of Object.entries(clips)) {
    const Q = [], T = [];
    for (const f of c.frames) for (const b of used) { Q.push(...f[b].q.map((x) => Math.round(x * 32767))); T.push(...place(f[b].p).map((x) => Math.round((x / 4) * 32767))); }
    out[name] = { f: c.frames.length, d: +c.d.toFixed(3), v: +((c.v ?? 0) * k).toFixed(3), q: push(Int16Array.from(Q)), p: push(Int16Array.from(T)) };
  }
  animals.push({ n, v: P.length / 3, i: I.length, bones: used.map((b) => place(rest[b]).map((x) => +x.toFixed(4))), clips: out,
    p: push(Int16Array.from(P, (x) => Math.round((x / 4) * 32767))), c: push(Uint8Array.from(C)), j: push(Uint8Array.from(J)), w: push(Uint8Array.from(W)), x: push(Uint16Array.from(I)) });
  console.log(n, I.length / 3, 'triangles', P.length / 3, 'points', used.length, 'bones', Object.entries(out).map(([m, c]) => `${m} ${c.d}s ${c.v || ''}`).join(', '));
}

/* ---- animals of the pack ---- */
/** The pack's bull is black; the oxen of the island are brown. */
const PAINT = { ox: { Main: [128, 84, 54], Main_Light: [186, 146, 108] } };
const CLIPS = { idle: 'Idle_2', eat: 'Eating', walk: 'Walk', run: 'Gallop' };
for (const [n, file, moves] of [['dog', 'ShibaInu', ['idle', 'walk', 'run']], ['donkey', 'Donkey', ['idle', 'walk', 'eat']], ['ox', 'Bull', ['idle', 'walk']]]) {
  const doc = await io.read(join(PACK, file + '.gltf')), root = doc.getRoot(), nodes = root.listNodes(), skin = root.listSkins()[0], joints = skin.listJoints(), tri = [], colours = [];
  const chain = (x) => { const l = []; for (let q = x; q && nodes.includes(q); q = q.getParentNode()) l.unshift(q); return l; };
  const world = (x, get) => { let q = [0, 0, 0, 1], p = [0, 0, 0], s = 1; for (const y of chain(x)) { const g = get(y); p = rot(q, g.t.map((v) => v * s)).map((v, i) => v + p[i]); q = mul(q, g.r); s *= g.s; } return { q, p, s }; };
  const still = (x) => ({ t: x.getTranslation(), r: x.getRotation(), s: x.getScale()[0] });
  // where the bones were when the skin was fitted: the inverse of the bind matrices
  const ibm = skin.getInverseBindMatrices(), bind = joints.map((_, i) => { const m = ibm.getElement(i, []), s = Math.hypot(m[0], m[1], m[2]), r = [[m[0], m[4], m[8]], [m[1], m[5], m[9]], [m[2], m[6], m[10]]].map((a) => a.map((v) => v / s)), t = [m[12], m[13], m[14]].map((v) => v / s);
    const q = fromRows(r); return { q: inv(q), p: rot(inv(q), t).map((v) => -v), s: 1 / s }; });
  for (const node of nodes.filter((x) => x.getMesh())) for (const p of node.getMesh().listPrimitives()) {
    const [vp, vj, vw] = ['POSITION', 'JOINTS_0', 'WEIGHTS_0'].map((s) => p.getAttribute(s)), col = PAINT[n]?.[p.getMaterial().getName()] ?? p.getMaterial().getBaseColorFactor().slice(0, 3).map(srgb), ix = p.getIndices().getArray();
    for (let i = 0; i < ix.length; i++) { const j = vj.getElement(ix[i], []), w = vw.getElement(ix[i], []); tri.push({ p: vp.getElement(ix[i], []), w: j.map((b, m) => [b, w[m]]) }); if (i % 3 === 0) colours.push(col); }
  }
  const clips = {};
  for (const name of moves) {
    const a = root.listAnimations().find((x) => x.getName().split('|').at(-1) === CLIPS[name]), ch = new Map();
    for (const c of a.listChannels()) { const m = ch.get(c.getTargetNode()) ?? {}; m[c.getTargetPath()] = { t: c.getSampler().getInput().getArray(), v: c.getSampler().getOutput().getArray() }; ch.set(c.getTargetNode(), m); }
    const d = Math.max(...a.listSamplers().map((s) => s.getInput().getMax([])[0])), frames = [], feet = [];
    const read = (c, time, size, rest) => { if (!c) return rest; let i = 0; while (i < c.t.length - 2 && c.t[i + 1] < time) i++; const j = Math.min(i + 1, c.t.length - 1), k = j === i ? 0 : Math.max(0, Math.min(1, (time - c.t[i]) / (c.t[j] - c.t[i]))), A = [...c.v.slice(i * size, i * size + size)], B = [...c.v.slice(j * size, j * size + size)]; return size === 4 ? nlerp(A, B, k) : A.map((x, m) => x * (1 - k) + B[m] * k); };
    const count = Math.max(2, Math.round(d * FPS) + 1), pose = (time) => { const memo = new Map(), get = (x) => { if (!memo.has(x)) { const c = ch.get(x) ?? {}, s = still(x); memo.set(x, { t: read(c.translation, time, 3, s.t), r: read(c.rotation, time, 4, s.r), s: read(c.scale, time, 3, [s.s, s.s, s.s])[0] }); } return memo.get(x); }; return get; };
    for (let f = 0; f < count; f++) { const get = pose((f / (count - 1)) * d); frames.push(joints.map((x, i) => { const w = world(x, get); return { q: unit(mul(w.q, inv(bind[i].q))), p: w.p }; })); }
    // the speed of the ground under a planted front foot, measured finely, so that feet do not slide
    let v = 0;
    if (name === 'walk' || name === 'run') {
      const F = nodes.filter((x) => /^FF\.?[LR]$/.test(x.getName())), S = 48, T = Array.from({ length: S + 1 }, (_, i) => { const get = pose((i / S) * d * 0.9999); return F.map((x) => world(x, get).p); }); let c = 0;
      F.forEach((_, j) => { const low = Math.min(...T.map((t) => t[j][1])), high = Math.max(...T.map((t) => t[j][1])); for (let i = 1; i <= S; i++) if (T[i][j][1] < low + (high - low) * 0.15 && T[i][j][2] < T[i - 1][j][2]) { v += (T[i - 1][j][2] - T[i][j][2]) / (d / S); c++; } });
      v /= c || 1;
    }
    clips[name] = { d, v, frames };
  }
  // the skin was fitted in its own space: move it to the space the bones live in
  const rest = bind.map((b) => b.p), s0 = world(joints[0], still).s / bind[0].s;
  if (Math.abs(s0 - 1) > 0.01) for (const c of tri) c.p = c.p.map((x) => x * s0);
  if (Math.abs(s0 - 1) > 0.01) rest.forEach((p, i) => { rest[i] = p.map((x) => x * s0); });
  save(n, tri, colours, rest, clips);
}
function fromRows(m) {
  const t = m[0][0] + m[1][1] + m[2][2];
  return unit(t > 0 ? [m[2][1] - m[1][2], m[0][2] - m[2][0], m[1][0] - m[0][1], 1 + t] : m[0][0] > m[1][1] && m[0][0] > m[2][2] ? [1 + m[0][0] - m[1][1] - m[2][2], m[0][1] + m[1][0], m[0][2] + m[2][0], m[2][1] - m[1][2]] : m[1][1] > m[2][2] ? [m[0][1] + m[1][0], 1 - m[0][0] + m[1][1] - m[2][2], m[1][2] + m[2][1], m[0][2] - m[2][0]] : [m[0][2] + m[2][0], m[1][2] + m[2][1], 1 - m[0][0] - m[1][1] + m[2][2], m[1][0] - m[0][1]]);
}

/* ---- hen, goat and cat: a small skeleton made from where the body parts are, and movements made by hand ---- */
const RIG = {
  goat: { hip: -0.16, knee: -0.44, front: 0.1, back: -0.62, x: 0.17, neck: [0, 0.2, 0.26], head: [0, 0.42, 0.5], tail: [0, 0.3, -0.78], step: 1.0, swing: 0.42, tris: 2000 },
  cat: { hip: -0.36, knee: -0.64, front: 0.38, back: -0.33, x: 0.15, neck: [0, 0.02, 0.36], head: [0, 0.2, 0.48], tail: [0, 0.04, -0.42], step: 0.8, swing: 0.45, tris: 2000 },
  hen: { hip: -0.5, knee: -0.72, front: 0, back: 0, x: 0.2, neck: [0, 0.12, 0.2], head: [0, 0.5, 0.32], tail: [0, 0.1, -0.4], step: 0.55, swing: 0.5, tris: 1300 },
};
for (const [n, r] of Object.entries(RIG)) {
  const hen = n === 'hen', doc = await io.read(join(OWN, n + '.glb')), node = doc.getRoot().listNodes().find((x) => x.getMesh()), prim = node.getMesh().listPrimitives()[0], M = node.getWorldMatrix();
  const vp = prim.getAttribute('POSITION'), vt = prim.getAttribute('TEXCOORD_0'), count = vp.getCount(), P = new Float32Array(count * 3), px = await sharp(Buffer.from(doc.getRoot().listTextures()[0].getImage())).resize(1024, 1024).ensureAlpha().raw().toBuffer();
  for (let i = 0; i < count; i++) { const [x, y, z] = vp.getElement(i, []); for (let m = 0; m < 3; m++) P[i * 3 + m] = M[m] * x + M[4 + m] * y + M[8 + m] * z + M[12 + m]; }
  const ix = Uint32Array.from(prim.getIndices().getArray()), at = (u, v) => { const o = (Math.min(1023, Math.floor((((v % 1) + 1) % 1) * 1024)) * 1024 + Math.min(1023, Math.floor((((u % 1) + 1) % 1) * 1024))) * 4; return [px[o], px[o + 1], px[o + 2]]; };
  // one colour per triangle, then a handful of flat colours, like the animals of the pack
  const flat = []; for (let t = 0; t < ix.length; t += 3) { const s = [0, 0, 0]; for (const [a, b, c] of [[1, 1, 1], [4, 1, 1], [1, 4, 1], [1, 1, 4]]) { const uv = [0, 1].map((m) => (a * vt.getElement(ix[t], [])[m] + b * vt.getElement(ix[t + 1], [])[m] + c * vt.getElement(ix[t + 2], [])[m]) / (a + b + c)); at(...uv).forEach((x, m) => { s[m] += x / 4; }); } flat.push(s); }
  let mid = [flat[0]]; while (mid.length < 9) { let best = 0, far = -1; flat.forEach((c, i) => { const d = Math.min(...mid.map((m) => Math.hypot(...m.map((x, k) => x - c[k])))); if (d > far) { far = d; best = i; } }); mid.push(flat[best]); }
  const near = (c) => { let b = 0, d = Infinity; mid.forEach((m, i) => { const e = Math.hypot(...m.map((x, k) => x - c[k])); if (e < d) { d = e; b = i; } }); return b; };
  for (let k = 0; k < 12; k++) { const s = mid.map(() => [0, 0, 0, 0]); flat.forEach((c) => { const g = s[near(c)]; c.forEach((x, m) => { g[m] += x; }); g[3]++; }); mid = mid.map((m, i) => (s[i][3] ? s[i].slice(0, 3).map((x) => x / s[i][3]) : m)); }
  // fewer triangles, colour by colour, so eyes, beak and comb stay
  const groups = mid.map(() => []); flat.forEach((c, t) => groups[near(c)].push(ix[t * 3], ix[t * 3 + 1], ix[t * 3 + 2]));
  const seen = new Map(), weld = Uint32Array.from({ length: count }, (_, i) => { const k = [0, 1, 2].map((m) => Math.round(P[i * 3 + m] * 5000)).join(); if (!seen.has(k)) seen.set(k, i); return seen.get(k); });
  const keep = Math.min(1, r.tris / (ix.length / 3)), tri = [], colours = [];
  const boneAt = [[0, 0, 0], r.neck, r.head, r.tail], legs = hen ? [[1, 0], [-1, 0]] : [[1, r.front], [-1, r.front], [1, r.back], [-1, r.back]], parent = [-1, 0, 1, 0];
  for (const [s, z] of legs) { parent.push(0, boneAt.length); boneAt.push([s * r.x, r.hip, z], [s * r.x, r.knee, z]); }
  if (hen) { parent.push(0, 0); boneAt.push([0.3, 0.12, 0.1], [-0.3, 0.12, 0.1]); }
  const middle = (r.front + r.back) / 2;
  const weights = ([x, y, z]) => {
    const leg = 1 - smooth(r.hip - 0.06, r.hip + 0.1, y);
    if (leg > 0 && (hen || Math.abs(z - (z > middle ? r.front : r.back)) < 0.34)) { const b = 4 + 2 * ((hen || z > middle ? 0 : 2) + (x > 0 ? 0 : 1)), low = 1 - smooth(r.knee - 0.05, r.knee + 0.05, y); return [[b, leg * (1 - low)], [b + 1, leg * low], [0, 1 - leg]]; }
    if (hen && Math.abs(x) > 0.38) return [[x > 0 ? 8 : 9, 1]];
    if (!hen && z < r.tail[2] && !(n === 'cat' && y < -0.1)) { const t = Math.min(1, (r.tail[2] - z) / 0.08); return [[3, t], [0, 1 - t]]; }
    const neck = hen ? smooth(0, 0.4, y) * smooth(-0.15, 0.12, z) : smooth(r.neck[2] - 0.08, r.neck[2] + 0.2, z + (y - r.neck[1]) * 0.5) * smooth(r.hip + 0.05, r.hip + 0.25, y), head = Math.min(neck, hen ? smooth(0.42, 0.58, y) : smooth(0.42, n === 'goat' ? 0.55 : 0.52, z));
    return [[2, head], [1, neck - head], [0, 1 - neck]];
  };
  groups.forEach((g, i) => {
    if (!g.length) return;
    const from = Uint32Array.from(g, (v) => weld[v]), idx = from.length < 180 ? from : MeshoptSimplifier.simplify(from, P, 3, Math.floor((from.length / 3) * keep) * 3, 0.03, ['LockBorder'])[0];
    for (let t = 0; t < idx.length; t++) { const p = [...P.slice(idx[t] * 3, idx[t] * 3 + 3)]; tri.push({ p, w: weights(p) }); if (t % 3 === 0) colours.push(mid[i].map(Math.round)); }
  });
  let low = Infinity; for (const c of tri) low = Math.min(low, c.p[1]);
  const down = 0.6, speed = (2 * Math.sin(r.swing) * (r.hip - low)) / (down * r.step), when = hen ? [0, 0.5] : [0.75, 0.25, 0, 0.5], S = Math.sin, TAU = Math.PI * 2;
  /** Turns of the bones at time t of a move; every wave fits a whole number of times in its clip, so clips loop. */
  const pose = (move, t) => {
    const R = boneAt.map(() => [0, 0, 0]), O = boneAt.map(() => [0, 0, 0]), walk = move === 'walk', eat = move === 'eat', c = t / r.step, slow = (k, o = 0) => S((TAU * k * t) / 4 + o);
    if (walk) when.forEach((f, i) => { const u = (c + f) % 1, a = u < down ? -r.swing + (2 * r.swing * u) / down : r.swing - 2 * r.swing * smooth(0, 1, (u - down) / (1 - down)), b = u < down ? 0 : S((Math.PI * (u - down)) / (1 - down)); R[4 + i * 2][0] = a - b * 0.25; R[5 + i * 2][0] = b * 0.95; });
    O[0][1] = walk ? Math.cos(c * 2 * TAU) * 0.018 : slow(2) * 0.006; R[0][2] = walk ? S(c * TAU) * (hen ? 0.07 : 0.025) : 0;
    const nod = walk ? S(c * 2 * TAU) : 0;
    if (hen) {
      const peck = eat ? Math.max(0, slow(1) + 0.35) / 1.35 : 0; R[0][0] = peck * 0.8; R[1][0] = peck * 1.35 + (peck > 0.75 ? slow(11) * 0.12 : 0) + nod * 0.1; O[1][2] = nod * 0.05; R[2][0] = -peck * 0.15; if (!walk) R[2][1] = slow(1, 2) * 0.35 * (1 - peck);
      const flap = Math.max(0, slow(1, 4) - 0.93) * 4; R[8][2] = -flap; R[9][2] = flap; R[4][0] -= peck * 0.8; R[6][0] -= peck * 0.8;
    } else {
      R[1][0] = (eat ? 1.15 : 0) + nod * 0.05 + slow(1) * 0.03 * (walk ? 0 : 1); R[2][0] = eat ? -0.1 + slow(5) * 0.05 : 0; if (move === 'idle') R[2][1] = slow(1) * 0.3;
      R[3][2] = walk ? S(c * TAU) * 0.15 : n === 'cat' ? slow(1) * 0.22 : slow(10) * 0.3 * Math.max(0, slow(1)); if (n === 'cat') R[3][0] = walk ? 0 : slow(1, 1) * 0.12;
    }
    const Q = [], A = []; boneAt.forEach((p, i) => { const g = parent[i], q = euler(...R[i]); if (g < 0) { Q.push(q); A.push(p.map((x, m) => x + O[i][m])); } else { Q.push(mul(Q[g], q)); A.push(rot(Q[g], p.map((x, m) => x - boneAt[g][m] + O[i][m])).map((x, m) => x + A[g][m])); } });
    return Q.map((q, i) => ({ q: unit(q), p: A[i] }));
  };
  const clips = {}; for (const [move, d] of [['idle', 4], ['walk', r.step], ...(n === 'cat' ? [] : [['eat', 4]])]) { const f = Math.round(d * (move === 'walk' ? 16 : FPS)) + 1; clips[move] = { d, v: move === 'walk' ? speed : 0, frames: Array.from({ length: f }, (_, i) => pose(move, (i / (f - 1)) * d)) }; }
  save(n, tri, colours, boneAt, clips);
}

const json = Buffer.from(JSON.stringify(animals)), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), all = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4), ...chunks]);
writeFileSync(new URL('../../public/art/animals.bin', import.meta.url), all);
console.log('animals.bin', Math.round(all.length / 1024), 'KB');
