/**
 * Turns two outfits of Quaternius' "Modular Character Outfits - Fantasy" (CC0) into public/art/outfits.bin.
 * The outfits have no head and no animations, so the game puts its own heads on them and moves them itself:
 * this script lowers the arms from the T-pose, scales the body to our people's proportions, bakes the texture into
 * vertex colours, simplifies the mesh and keeps 9 bones (body, 2 arms, 2 forearms, 2 legs, 2 shins).
 *
 * Run: npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
 *   node scripts/art/build-people.mjs <the pack's "Outfits" glTF folder>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.argv[2], OUT = new URL('../../public/art/', import.meta.url).pathname;
if (!SRC) { console.error('Give the pack\'s Outfits folder.'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
await MeshoptSimplifier.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);

const BONES = ['body', 'armL', 'armR', 'foreL', 'foreR', 'legL', 'legR', 'shinL', 'shinR'];
const boneOf = (n) => {
  const s = /_l$/.test(n) ? 'L' : 'R';
  if (/^(upperarm)/.test(n)) return 'arm' + s;
  if (/^(lowerarm|hand|thumb|index|middle|ring|pinky)/.test(n)) return 'fore' + s;
  if (/^thigh/.test(n)) return 'leg' + s;
  if (/^(calf|foot|ball)/.test(n)) return 'shin' + s;
  return 'body';
};
const NECK = 1.27, WIDE = 1.2;      // our people: neck height and a sturdier, toy-like build

const head = [], chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off, b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };

for (const [name, file, tris, skip] of [['tunic', 'Male_Peasant', 3000, /$^/], ['ranger', 'Male_Ranger', 4200, /Hood|Pauldron/], ['hood', 'Male_Ranger', 700, /^(?!.*Hood)/]]) {
  const doc = await io.read(join(SRC, file + '.gltf')), root = doc.getRoot();
  const nodes = root.listNodes().filter((n) => n.getMesh() && !skip.test(n.getName()));
  const world = {}; root.listNodes().forEach((n) => { const m = n.getWorldMatrix(); world[n.getName()] = [m[12], m[13], m[14]]; });
  const P = [], C = [], K = [], W = [], I = [];
  for (const n of nodes) {
    const joints = n.getSkin().listJoints().map((j) => boneOf(j.getName()));
    for (const p of n.getMesh().listPrimitives()) {
      const pos = p.getAttribute('POSITION'), uv = p.getAttribute('TEXCOORD_0'), J = p.getAttribute('JOINTS_0'), w = p.getAttribute('WEIGHTS_0'), base = P.length / 3;
      const px = await sharp(Buffer.from(p.getMaterial().getBaseColorTexture().getImage())).resize(512, 512).ensureAlpha().raw().toBuffer();
      const a = [], b = [], c = [], d = [];
      for (let i = 0; i < pos.getCount(); i++) {
        pos.getElement(i, a); uv.getElement(i, b); J.getElement(i, c); w.getElement(i, d);
        P.push(a[0], a[1], a[2]);
        const u = Math.floor((((b[0] % 1) + 1) % 1) * 511), v = Math.floor((((b[1] % 1) + 1) % 1) * 511), o = (v * 512 + u) * 4;
        C.push(px[o] / 255, px[o + 1] / 255, px[o + 2] / 255);
        // what it is, so the game can dye it: 1 skin, 2 cloth, 0 leather and metal
        const [r, g, bl] = [px[o], px[o + 1], px[o + 2]], mx = Math.max(r, g, bl), mn = Math.min(r, g, bl), sat = mx ? (mx - mn) / mx : 0;
        K.push(/Regular/.test(p.getMaterial().getName() + p.getMaterial().getBaseColorTexture().getURI()) ? 1 : (name === 'tunic' ? sat < 0.36 && mx > 95 : g > r * 1.08 && g > bl) ? 2 : 0);
        const bw = new Array(9).fill(0); for (let k = 0; k < 4; k++) bw[BONES.indexOf(joints[c[k]])] += d[k];
        W.push(bw);
      }
      for (const i of p.getIndices().getArray()) I.push(base + i);
    }
  }
  // arms from the T-pose to the sides
  const down = (77 * Math.PI) / 180;
  for (let i = 0; i < W.length; i++) for (const [s, sg] of [['L', 1], ['R', -1]]) {
    const w = W[i][BONES.indexOf('arm' + s)] + W[i][BONES.indexOf('fore' + s)]; if (w <= 0) continue;
    const j = world['upperarm_' + s.toLowerCase()], sd = Math.sign(j[0]) || sg, x = P[i * 3] - j[0], y = P[i * 3 + 1] - j[1], t = -sd * down, nx = x * Math.cos(t) - y * Math.sin(t), ny = x * Math.sin(t) + y * Math.cos(t);
    P[i * 3] = j[0] + x * (1 - w) + nx * w; P[i * 3 + 1] = j[1] + y * (1 - w) + ny * w;
  }
  const k = NECK / world.neck_01[1];
  const fit = (v) => [v[0] * k * WIDE, v[1] * k, v[2] * k * WIDE];
  for (let i = 0; i < W.length; i++) { const v = fit([P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]); P[i * 3] = v[0]; P[i * 3 + 1] = Math.max(0, v[1]); P[i * 3 + 2] = v[2]; }
  // weld, then simplify
  const at = new Map(), to = new Uint32Array(W.length);
  for (let v = 0; v < to.length; v++) { const q = [0, 1, 2].map((a) => Math.round(P[v * 3 + a] * 1500)).join(); if (!at.has(q)) at.set(q, v); to[v] = at.get(q); }
  let idx = Uint32Array.from(I, (v) => to[v]);
  idx = MeshoptSimplifier.simplifyWithAttributes(idx, Float32Array.from(P), 3, Float32Array.from(C), 3, [0.35, 0.35, 0.35], null, tris * 3, 0.2, ['Prune'])[0];
  const map = new Map(), p2 = [], c2 = [], j2 = [], w2 = [], i2 = [];
  for (const v of idx) {
    if (!map.has(v)) {
      map.set(v, p2.length / 3); p2.push(P[v * 3], P[v * 3 + 1], P[v * 3 + 2]); c2.push(...[0, 1, 2].map((a) => Math.round(C[v * 3 + a] * 255)), K[v]);
      const o = W[v].map((w, b) => [w, b]).sort((a, b) => b[0] - a[0]).slice(0, 2), s = o[0][0] + o[1][0] || 1;
      j2.push(o[0][1], o[1][1]); w2.push(Math.round((o[0][0] / s) * 255), 255 - Math.round((o[0][0] / s) * 255));
    }
    i2.push(map.get(v));
  }
  const j = (n, s) => fit(world[n + '_' + s]), arm = (s) => { const u = world['upperarm_' + s], l = world['lowerarm_' + s], len = Math.hypot(l[0] - u[0], l[1] - u[1], l[2] - u[2]), sd = Math.sign(u[0]); return [fit(u), fit([u[0] + sd * Math.cos(down) * len, u[1] - Math.sin(down) * len, u[2]])]; };
  const [aL, fL] = arm('l'), [aR, fR] = arm('r');
  head.push({
    n: name, v: p2.length / 3, i: i2.length,
    bones: [[0, 0, 0], aL, aR, fL, fR, j('thigh', 'l'), j('thigh', 'r'), j('calf', 'l'), j('calf', 'r')].map((v) => v.map((x) => +x.toFixed(4))),
    p: push(Int16Array.from(p2, (v) => Math.round((v / 2) * 32767))), c: push(Uint8Array.from(c2)), j: push(Uint8Array.from(j2)), w: push(Uint8Array.from(w2)), x: push(Uint16Array.from(i2)),
  });
  console.log(name, i2.length / 3, 'triangles', p2.length / 3, 'vertices', JSON.stringify(head.at(-1).bones));
}
const json = Buffer.from(JSON.stringify(head)), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), padded = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4)]);
writeFileSync(join(OUT, 'outfits.bin'), Buffer.concat([padded, ...chunks]));
