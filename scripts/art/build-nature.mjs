/**
 * Turns Quaternius' "Stylized Nature MegaKit" (CC0) into two small files for phones:
 *   public/art/nature.bin   all models: quantised positions, normals, colours and UVs (own tiny format, see src/island/nature.ts)
 *   public/art/leaves.webp  one 1536 x 1024 atlas of leaf shapes, plants and flowers
 * Bark, rocks, grass and mushrooms get their texture baked into vertex colours, so they need no texture at all.
 *
 * Run (the pack is not in the repository): npm i --no-save @gltf-transform/core @gltf-transform/extensions meshoptimizer sharp
 *   node scripts/art/build-nature.mjs <folder with the pack's glTF files>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const SRC = process.argv[2], OUT = new URL('../../public/art/', import.meta.url).pathname;
if (!SRC) { console.error('Give the folder with the pack\'s glTF files.'); process.exit(1); }
mkdirSync(OUT, { recursive: true });
await MeshoptSimplifier.ready;

/** name in the game, file, share of solid triangles kept, share of leaf cards kept, height in tiles (0 = keep the pack's scale x k) */
const MODELS = [
  ['tree1', 'CommonTree_1', 0.16, 0.5, 2.3], ['tree2', 'CommonTree_3', 0.3, 0.5, 2.7], ['tree3', 'CommonTree_5', 0.28, 0.6, 2.1],
  ['pine1', 'Pine_4', 0.25, 0.6, 3.0], ['pine2', 'Pine_5', 0.8, 0.6, 2.5], ['dead', 'DeadTree_3', 0.13, 1, 2.6],
  ['bush', 'Bush_Common', 1, 0.6, 0.62], ['bushf', 'Bush_Common_Flowers', 1, 0.6, 0.6], ['fern', 'Fern_1', 1, 1, 0.34],
  ['plant', 'Plant_1_Big', 1, 1, 0.55], ['flower1', 'Flower_3_Group', 1, 1, 0.36], ['flower2', 'Flower_4_Group', 1, 1, 0.42],
  ['grass1', 'Grass_Common_Short', 1, 1, 0.24], ['grass2', 'Grass_Wispy_Tall', 0.55, 1, 0.36], ['clover', 'Clover_1', 1, 1, 0.16],
  ['mushroom', 'Mushroom_Common', 0.5, 1, 0.16], ['rock1', 'Rock_Medium_1', 1, 1, 0.6], ['rock2', 'Rock_Medium_2', 1, 1, 0.55], ['rock3', 'Rock_Medium_3', 0.8, 1, 0.7],
  ['pebble1', 'Pebble_Round_1', 1, 1, 0.05], ['pebble2', 'Pebble_Round_3', 1, 1, 0.05],
];
/** Atlas cells (512 px each): column, row. Leaf shapes are white (the game colours them); plants and flowers keep their colours. */
const CELL = { Leaves_NormalTree: [0, 0], Leaves_Pine: [1, 0], Leaves_TwistedTree: [2, 0], Leaves: [0, 1], Flowers: [1, 1] };
const CELL_FILE = { Leaves_NormalTree: 'Leaves_NormalTree.png', Leaves_Pine: 'Leaf_Pine.png', Leaves_TwistedTree: 'Leaves_TwistedTree.png', Leaves: 'Leaves.png', Flowers: 'Flowers.png' };
const COLS = 3, ROWS = 2, PX = 512;

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const texCache = new Map();
async function pixels(tex) {
  const k = tex.getURI() || tex.getName();
  if (!texCache.has(k)) texCache.set(k, sharp(Buffer.from(tex.getImage())).resize(256, 256, { fit: 'fill' }).ensureAlpha().raw().toBuffer());
  return texCache.get(k);
}
const wrap = (v) => ((v % 1) + 1) % 1;

/** Split an index list into connected pieces (leaf cards). */
function pieces(index, pos) {
  const parent = new Int32Array(pos.length / 3).map((_, i) => i), find = (a) => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; };
  for (let i = 0; i < index.length; i += 3) { const a = find(index[i]); parent[find(index[i + 1])] = a; parent[find(index[i + 2])] = a; }
  const m = new Map();
  for (let i = 0; i < index.length; i += 3) { const r = find(index[i]); if (!m.has(r)) m.set(r, []); m.get(r).push(index[i], index[i + 1], index[i + 2]); }
  return [...m.values()];
}

const head = [], chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off, b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };

for (const [name, file, keepSolid, keepLeaf, height] of MODELS) {
  const doc = await io.read(join(SRC, file + '.gltf'));
  const parts = { solid: null, leaf: null };
  let top = 0;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) { const mx = p.getAttribute('POSITION').getMax([]); top = Math.max(top, mx[1]); }
  const k = height / top;
  for (const mesh of doc.getRoot().listMeshes()) for (const p of mesh.listPrimitives()) {
    const mat = p.getMaterial().getName(), cell = CELL[mat], isLeaf = !!cell;
    const pos = Float32Array.from(p.getAttribute('POSITION').getArray()), nor = p.getAttribute('NORMAL').getArray(), uv = p.getAttribute('TEXCOORD_0').getArray();
    let index = Uint32Array.from(p.getIndices().getArray());
    if (isLeaf && keepLeaf < 1 && mat !== 'Flowers') {
      // keep some of the cards and make them bigger, so the crown stays as full with fewer triangles
      const all = pieces(index, pos), grow = Math.sqrt(1 / keepLeaf) * 1.04, kept = all.filter((_, i) => ((i * 0.61803) % 1) < keepLeaf);
      const done = new Set();
      for (const pc of kept) {
        const vs = [...new Set(pc)].filter((v) => !done.has(v)), c = [0, 0, 0];
        vs.forEach((v) => { done.add(v); for (let a = 0; a < 3; a++) c[a] += pos[v * 3 + a] / vs.length; });
        vs.forEach((v) => { for (let a = 0; a < 3; a++) pos[v * 3 + a] = c[a] + (pos[v * 3 + a] - c[a]) * grow; });
      }
      index = Uint32Array.from(kept.flat());
    } else if (!isLeaf && keepSolid < 1) {
      // weld corners that share a place (the texture is baked into colours, so its seams do not matter), then simplify
      const at = new Map(), to = new Uint32Array(pos.length / 3);
      for (let v = 0; v < to.length; v++) { const q = [0, 1, 2].map((a) => Math.round(pos[v * 3 + a] * 2000)).join(); if (!at.has(q)) at.set(q, v); to[v] = at.get(q); }
      index = index.map((v) => to[v]);
      index = MeshoptSimplifier.simplify(index, pos, 3, Math.floor((index.length * keepSolid) / 3) * 3, 0.35, ['Prune'])[0];
    }
    const px = isLeaf ? null : await pixels(p.getMaterial().getBaseColorTexture());
    const part = (parts[isLeaf ? 'leaf' : 'solid'] ??= { pos: [], nor: [], uv: [], col: [], idx: [] });
    const map = new Map();
    for (const v of index) {
      if (!map.has(v)) {
        map.set(v, part.pos.length / 3);
        part.pos.push(pos[v * 3] * k, pos[v * 3 + 1] * k, pos[v * 3 + 2] * k);
        part.nor.push(nor[v * 3], nor[v * 3 + 1], nor[v * 3 + 2]);
        const u = uv[v * 2], w = uv[v * 2 + 1];
        if (isLeaf) {
          const e = 2 / PX, cu = Math.min(1 - e, Math.max(e, u)), cw = Math.min(1 - e, Math.max(e, w));
          part.uv.push((cell[0] + cu) / COLS, (cell[1] + cw) / ROWS);
          part.col.push(mat === 'Leaves' || mat === 'Flowers' ? 0 : 255);        // 255: the game paints this leaf; 0: the atlas has the colour
        } else {
          const X = Math.floor(wrap(u) * 255), Y = Math.floor(wrap(w) * 255), o = (Y * 256 + X) * 4;
          part.col.push(px[o], px[o + 1], px[o + 2]);
        }
      }
      part.idx.push(map.get(v));
    }
  }
  const m = { n: name, h: height };
  for (const key of ['solid', 'leaf']) {
    const q = parts[key]; if (!q) continue;
    const R = q.pos.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
    m[key] = {
      r: +R.toFixed(5), v: q.pos.length / 3, i: q.idx.length,
      p: push(Int16Array.from(q.pos, (v) => Math.round((v / R) * 32767))),
      nn: push(Int8Array.from(q.nor, (v) => Math.round(Math.max(-1, Math.min(1, v)) * 127))),
      c: push(Uint8Array.from(q.col)),
      ...(q.uv.length ? { u: push(Uint16Array.from(q.uv, (v) => Math.round(v * 65535))) } : {}),
      x: push(Uint16Array.from(q.idx)),
    };
  }
  head.push(m);
  console.log(name.padEnd(10), 'solid', (parts.solid?.idx.length ?? 0) / 3, 'leaf', (parts.leaf?.idx.length ?? 0) / 3);
}
const json = Buffer.from(JSON.stringify(head)), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), padded = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4)]);
writeFileSync(join(OUT, 'nature.bin'), Buffer.concat([padded, ...chunks]));

const cells = await Promise.all(Object.entries(CELL).map(async ([m, [c, r]]) => {
  let im = sharp(join(SRC, CELL_FILE[m])).resize(PX, PX, { fit: 'fill' }).ensureAlpha();
  const { data } = await im.raw().toBuffer({ resolveWithObject: true });
  // bleed colour under the transparent edge, so mip maps do not show a dark outline
  if (m === 'Leaves' || m === 'Flowers') bleed(data); else for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
  return { input: data, raw: { width: PX, height: PX, channels: 4 }, left: c * PX, top: r * PX };
}));
function bleed(d) {
  for (let pass = 0; pass < 12; pass++) {
    const s = Buffer.from(d);
    for (let y = 1; y < PX - 1; y++) for (let x = 1; x < PX - 1; x++) {
      const o = (y * PX + x) * 4; if (s[o + 3] > 8 || (s[o] + s[o + 1] + s[o + 2] > 0 && pass > 0 && s[o] !== 1)) continue;
      let n = 0, a = [0, 0, 0];
      for (const q of [o - 4, o + 4, o - PX * 4, o + PX * 4]) if (s[q + 3] > 8 || s[q] === 1 || (pass > 0 && s[q] + s[q + 1] + s[q + 2] > 0)) { n++; for (let c = 0; c < 3; c++) a[c] += s[q + c]; }
      if (n) for (let c = 0; c < 3; c++) d[o + c] = Math.max(2, a[c] / n);
    }
  }
}
await sharp({ create: { width: COLS * PX, height: ROWS * PX, channels: 4, background: { r: 60, g: 120, b: 40, alpha: 0 } } }).composite(cells).webp({ quality: 78, alphaQuality: 85, exact: true }).toFile(join(OUT, 'leaves.webp'));
