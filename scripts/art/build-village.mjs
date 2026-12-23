/**
 * Packs the building parts the game uses from the "Medieval Village MegaKit" by Quaternius (CC0) into
 * public/art/village.bin, and shrinks their painted textures to small tiles (public/art/v-*.webp).
 * Parts keep their texture coordinates and normals; the walls and floors themselves are made in code
 * (src/house/build.ts) with the same textures.
 *
 * Run: npm i --no-save @gltf-transform/core @gltf-transform/extensions sharp
 *   node scripts/art/build-village.mjs <glTF folder of the kit>
 */
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const KIT = process.argv[2];
if (!KIT) { console.error('Give the glTF folder of the Medieval Village MegaKit.'); process.exit(1); }
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS), out = (f) => new URL('../../public/art/' + f, import.meta.url);

const PARTS = {
  door: 'Door_1_Flat', doorframe: 'DoorFrame_Flat_WoodDark', window: 'Window_Wide_Flat1', shutters: 'WindowShutters_Wide_Flat_Open',
  roof: 'Roof_RoundTiles_8x10', gable: 'Roof_Front_Brick8', chimney: 'Prop_Chimney', crate: 'Prop_Crate', wagon: 'Prop_Wagon', fence: 'Prop_WoodenFence_Single',
  vine1: 'Prop_Vine1', vine2: 'Prop_Vine5', vine3: 'Prop_Vine6',
};
/** Kit material -> [our texture, colour multiplier]. */
const MATS = { MI_WoodTrim: 'wood', MI_WoodTrim_Wear: 'wood', MI_RoundTiles: 'tiles', MI_RockTrim: 'rock', MI_Brick: 'rock', MI_Plaster: 'plaster', MI_UnevenBrick: 'stone', MI_WindowGlass: 'glass', MI_Vine: 'vine', MI_MetalOrnaments: 'wood' };
const TEXTURES = { wood: ['T_WoodTrim_BaseColor.png', 512], tiles: ['T_RoundTiles_BaseColor.png', 512], rock: ['T_RockTrim_BaseColor.png', 512], plaster: ['T_Plaster_BaseColor.png', 384], stone: ['T_UnevenBrick_BaseColor.png', 512], vine: ['T_VineLeaf_png.png', 256] };

const chunks = []; let off = 0;
const push = (arr) => { const pad = (4 - (off % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); off += pad; } const at = off, b = Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength); chunks.push(b); off += b.length; return at; };
const head = [];
for (const [n, file] of Object.entries(PARTS)) {
  const doc = await io.read(join(KIT, file + '.gltf')), by = new Map();
  for (const node of doc.getRoot().listNodes()) {
    if (!node.getMesh()) continue;
    const m = node.getWorldMatrix(), at = (v, w) => [0, 1, 2].map((k) => m[k] * v[0] + m[4 + k] * v[1] + m[8 + k] * v[2] + m[12 + k] * w);
    for (const p of node.getMesh().listPrimitives()) {
      const mat = MATS[p.getMaterial().getName()]; if (!mat) throw new Error('unknown material ' + p.getMaterial().getName());
      const g = by.get(mat) ?? { P: [], N: [], U: [], I: [] }; by.set(mat, g);
      const base = g.P.length / 3, [ap, an, au] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((s) => p.getAttribute(s)), v = [];
      for (let i = 0; i < ap.getCount(); i++) {
        ap.getElement(i, v); g.P.push(...at(v, 1));
        an.getElement(i, v); const q = at(v, 0), l = Math.hypot(...q) || 1; g.N.push(...q.map((x) => Math.round((x / l) * 127)));
        if (au) { au.getElement(i, v); g.U.push(v[0], v[1]); } else g.U.push(0, 0);
      }
      const ix = p.getIndices(); for (let i = 0; i < ix.getCount(); i++) g.I.push(base + ix.getScalar(i));
    }
  }
  head.push({ n, m: [...by].map(([mat, g]) => ({ mat, v: g.P.length / 3, i: g.I.length, p: push(Float32Array.from(g.P)), n: push(Int8Array.from(g.N)), u: push(Float32Array.from(g.U)), x: push(Uint16Array.from(g.I)) })) });
  console.log(n, [...by].map(([mat, g]) => `${mat} ${g.I.length / 3}`).join(', '));
}
const json = Buffer.from(JSON.stringify(head)), jl = Buffer.alloc(4); jl.writeUInt32LE(json.length);
const pre = Buffer.concat([jl, json]), all = Buffer.concat([pre, Buffer.alloc((4 - (pre.length % 4)) % 4), ...chunks]);
writeFileSync(out('village.bin'), all); console.log('village.bin', Math.round(all.length / 1024), 'KB');
for (const [n, [file, size]] of Object.entries(TEXTURES)) {
  const img = sharp(join(KIT, file)).resize(size, size, { kernel: 'lanczos3' });
  const buf = await img.webp({ quality: 84, alphaQuality: 80 }).toBuffer(); writeFileSync(out(`v-${n}.webp`), buf); console.log(`v-${n}.webp`, Math.round(buf.length / 1024), 'KB');
}
