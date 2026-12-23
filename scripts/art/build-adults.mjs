/**
 * Builds the grown-ups of the island from three CC0 packs by Quaternius, into public/art/adults.bin:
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
  { n: 'tamo', sex: 'Male', outfit: 'Male_Peasant', hair: 'Hair_SimpleParted', body: 4200 },
  { n: 'mira', sex: 'Female', outfit: 'Female_Ranger', hair: 'Hair_Long', skip: /Hood|Pauldron/, body: 4200 },
  { n: 'noor', sex: 'Female', outfit: 'Female_Peasant', hood: 'Female_Ranger', body: 4200 },
];
const CLIPS = { idle: 'Idle_Loop', talk: 'Idle_Talking_Loop', walk: 'Walk_Loop', use: 'Interact', fix: 'Fixing_Kneeling', pick: 'PickUp_Table', sit: 'Sitting_Idle_Loop', dance: 'Dance_Loop' };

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
const clips = {}, FINGERS = {};
for (const [name, src] of Object.entries(CLIPS)) {
  const a = anim.getRoot().listAnimations().find((x) => x.getName() === src), ch = new Map();
  for (const c of a.listChannels()) ch.set(c.getTargetNode().getName() + c.getTargetPath(), { t: c.getSampler().getInput().getArray(), v: c.getSampler().getOutput().getArray() });
  const end = Math.max(...[...ch.values()].map((c) => c.t.at(-1)));
  const sample = (node, path, time, size, rest) => {
    const c = ch.get(node.getName() + path); if (!c) return rest;
    let i = 0; while (i < c.t.length - 2 && c.t[i + 1] < time) i++;
    const k = c.t.length < 2 ? 0 : Math.min(1, Math.max(0, (time - c.t[i]) / (c.t[i + 1] - c.t[i]))), j = Math.min(i + 1, c.t.length - 1), A = [...c.v.slice(i * size, i * size + size)], B = [...c.v.slice(j * size, j * size + size)];
    return size === 4 ? nlerp(A, B, k) : A.map((x, m) => x * (1 - k) + B[m] * k);
  };
  const frames = Math.max(2, Math.round(end * FPS) + 1), Q = [], P = [];
  for (let f = 0; f < frames; f++) {
    const time = (f / (frames - 1)) * end, lr = (x) => sample(x, 'rotation', time, 4, x.getRotation()), lt = (x) => sample(x, 'translation', time, 3, x.getTranslation());
    const D = BONES.map((b) => mul(worldQ(b, lr), inv(worldQ(b, restQ))));
    // calmer than the pack's game hero: feet closer together when standing, eyes up when walking
    if (name === 'idle' || name === 'talk') for (const [s, z] of [['l', -0.05], ['r', 0.05]]) for (const b of ['thigh_', 'calf_']) { const i = BONES.indexOf(b + s); D[i] = mul([0, 0, Math.sin(z), Math.cos(z)], D[i]); }
    if (name === 'walk') for (const [b, x] of [['neck_01', -0.07], ['Head', -0.16]]) { const i = BONES.indexOf(b); D[i] = mul(D[i], [Math.sin(x), 0, 0, Math.cos(x)]); }
    D.forEach((d, i) => Q.push(...(PAR[i] < 0 ? d : mul(inv(D[PAR[i]]), d)).map((x) => Math.round(Math.max(-1, Math.min(1, x)) * 32767))));
    const p = worldP('pelvis', lr, lt), r = worldP('pelvis', restQ, restT); P.push(...p.map((x, i) => (x - r[i]) / r[1]));
    if (name === 'idle' && f === 0) for (const n of aNodes.keys()) if (/^(thumb|index|middle|ring|pinky)/.test(n)) FINGERS[n] = mul(inv(D[BONES.indexOf('hand_' + n.at(-1))]), mul(worldQ(n, lr), inv(worldQ(n, restQ))));
  }
  clips[name] = { f: frames, d: +end.toFixed(3), q: push(Int16Array.from(Q)), p: push(Float32Array.from(P)) };
}

/* ---- people ---- */
const pixels = new Map();
const image = async (tex) => { const k = tex.getURI() || tex.getName(); if (!pixels.has(k)) pixels.set(k, await sharp(Buffer.from(tex.getImage())).resize(1024, 1024).ensureAlpha().raw().toBuffer()); return pixels.get(k); };
const B = join(BASE, 'Base Characters/Godot - UE'), H = join(BASE, 'Hairstyles/Rigged to Head Bone/glTF (Godot -Unreal)');
const people = [];
for (const who of PEOPLE) {
  const parts = [
    [join(OUTFITS, who.outfit + '.gltf'), (n) => !(who.skip?.test(n)), who.body, 'cloth'],
    [join(B, `Superhero_${who.sex}_FullBody.gltf`), () => true, 2600, 'head'],
    ...(who.hair ? [[join(H, who.hair + '.gltf'), () => true, 1000, 'hair']] : []),
    ...(who.hood ? [[join(OUTFITS, who.hood + '.gltf'), (n) => /Hood/.test(n), 900, 'hood']] : []),
  ];
  const pos = [], col = [], jnt = [], wgt = [], index = []; let rest = null, scale = 1, tris = 0;
  for (const [file, want, target, kind] of parts) {
    const doc = await io.read(file), W = {}; doc.getRoot().listNodes().forEach((n) => { W[n.getName()] = n.getWorldMatrix().slice(12, 15); });
    if (!rest) { rest = BONES.map((b) => W[b]); scale = HEIGHT / (W.Head[1] + 0.25 * HEAD); }
    const P = [], C = [], K = [], J = [], I = [], pieces = [], head = W.Head;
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
            let q = [...a]; for (let f = name; FINGERS[f]; f = null) { const o = W[f]; q = rot(FINGERS[f], q.map((x, m) => x - o[m])).map((x, m) => x + o[m]); }
            v = v.map((x, m) => x + q[m] * d[k]);
          }
          v = v.map((x) => x / sum); w.forEach((x, k) => { w[k] = x / sum; });
          // bigger head and hands
          const grow = (o, k, by) => { v = v.map((x, m) => x + (x - o[m]) * (k - 1) * by); };
          if (kind === 'head' || kind === 'hair' || kind === 'hood') grow([head[0], head[1] - 0.03, head[2]], HEAD, kind === 'hood' ? Math.min(1, w[5] + w[4]) : w[5]);
          for (const s of ['l', 'r']) grow(W['hand_' + s], HAND, w[BONES.indexOf('hand_' + s)]);
          P.push(...v.map((x) => x * scale)); J.push(w);
          const o = (Math.floor((((b[1] % 1) + 1) % 1) * 1023) * 1024 + Math.floor((((b[0] % 1) + 1) % 1) * 1023)) * 4, [r, g, bl] = [px[o], px[o + 1], px[o + 2]], mx = Math.max(r, g, bl), sat = mx ? (mx - Math.min(r, g, bl)) / mx : 0;
          C.push(r, g, bl);
          // what it is, so the game can dye it: 0 leather and metal, 1 skin, 2 cloth, 3 hair, 4 eyes, 5 hood
          K.push(/Eye/.test(mat) ? 4 : /Hair/.test(mat) ? 3 : /Regular|Superhero/.test(mat) ? 1 : kind === 'hood' ? 5 : (/Peasant/.test(mat) ? sat < 0.36 && mx > 95 : g > r * 1.08 && g > bl) ? 2 : 0);
        }
        const ix = p.getIndices().getArray(), from = I.length;
        for (let t = 0; t < ix.length; t += 3) {
          const v = [at + ix[t], at + ix[t + 1], at + ix[t + 2]];
          // only the head and the neck of a base character, down to just inside the collar
          if (kind === 'head' && !v.every((x) => P[x * 3 + 1] > (W.neck_01[1] - 0.05) * scale && Math.abs(P[x * 3]) < 0.16 * scale)) continue;
          I.push(...v);
        }
        pieces.push([from, I.length - from]);
      }
    }
    const key = new Map(), to = Uint32Array.from({ length: P.length / 3 }, (_, v) => { const q = K[v] + ',' + [0, 1, 2].map((m) => Math.round(P[v * 3 + m] * 2000)).join(); if (!key.has(q)) key.set(q, v); return key.get(q); });
    let idx = Uint32Array.from(I, (v) => to[v]);
    const F = Float32Array.from(C, (x) => x / 255), cw = kind === 'head' ? 0.8 : kind === 'cloth' ? 0.9 : 0.35;
const total = idx.length, PF = Float32Array.from(P), done = [];
    // each piece on its own, so that small ones (shoes, belts) keep their share
    for (const [from, count] of pieces) if (count) done.push(...MeshoptSimplifier.simplifyWithAttributes(idx.slice(from, from + count), PF, 3, F, 3, [cw, cw, cw], null, Math.floor((target * count) / total) * 3, 0.06, ['Prune'])[0]);
    idx = Uint32Array.from(done);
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
writeFileSync(new URL('../../public/art/adults.bin', import.meta.url), all);
console.log('adults.bin', Math.round(all.length / 1024), 'KB');
