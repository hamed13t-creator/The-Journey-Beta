/**
 * Building parts from Quaternius' "Medieval Village MegaKit" (CC0), packed for phones by scripts/art/build-village.mjs, with
 * the worn surfaces of scripts/art/surfaces.py. Everything made of the same material shares it, so a whole house costs a few draw calls.
 */
import * as THREE from 'three';
import { look } from '../island/kit';
import { loadZone } from './zone';

export type Stuff = 'wood' | 'tiles' | 'rock' | 'plaster' | 'stone' | 'lime' | 'brick' | 'glass' | 'vine' | 'boat' | 'sail';
export type PartName = 'door' | 'doorframe' | 'window' | 'shutters' | 'roof' | 'gable' | 'chimney' | 'crate' | 'wagon' | 'fence' | 'vine1' | 'vine2' | 'vine3';
interface Prim { mat: Stuff; v: number; i: number; p: number; n: number; u: number; x: number }

const PARTS = new Map<PartName, { mat: Stuff; geo: THREE.BufferGeometry }[]>();
/** Plain colours close to the textures: what is drawn until they are here, and what tints them after. */
const PLAIN: Record<Stuff, string> = { wood: '#8A5A34', tiles: '#A85A3C', rock: '#8C857A', plaster: '#CDBE9C', stone: '#8E867A', lime: '#D8D0BE', brick: '#94584A', glass: '#9FC4CC', vine: '#5E7F3A', boat: '#A8957A', sail: '#E6DABC' };
const TINT: Record<Stuff, string> = { wood: '#F0E6D6', tiles: '#EBD5C6', rock: '#EDE6DA', plaster: '#F6EFDF', stone: '#F2EADC', lime: '#FFFBF2', brick: '#F6E6DC', glass: '#9FC4CC', vine: '#86A85A', boat: '#FFFFFF', sail: '#FFFFFF' };
const MATS = {} as Record<Stuff, THREE.MeshStandardMaterial>;
for (const k of Object.keys(PLAIN) as Stuff[]) {
  MATS[k] = new THREE.MeshStandardMaterial({ color: PLAIN[k], roughness: k === 'glass' ? 0.25 : 0.92, metalness: 0, vertexColors: true, side: k === 'vine' || k === 'sail' ? THREE.DoubleSide : THREE.FrontSide });
  // buildings from Blender say with the fourth number of a colour how wet or how worn a point is
  MATS[k].onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n#ifdef USE_COLOR_ALPHA\nroughnessFactor *= vColor.a;\n#endif'); };
  if (k === 'glass') Object.assign(MATS[k], { transparent: true, opacity: 0.45, depthWrite: false });
}
export const stuff = (s: Stuff) => MATS[s];

/** The pictures of a surface. */
async function paint(k: Stuff) {
  const tex = new THREE.TextureLoader(), pic = async (n: string) => { const t = await tex.loadAsync(`${import.meta.env.BASE_URL}art/v-${k}${n}.webp`); t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; };
  const [t, relief, rough] = await Promise.all(['', ...(k === 'vine' || look.light ? [] : ['-n', '-r'])].map(pic)); t.colorSpace = THREE.SRGBColorSpace;
  const m = MATS[k]; if (relief) { m.normalMap = relief; m.roughnessMap = rough; m.roughness = 1; } if (k === 'vine') { m.alphaMap = null; m.alphaTest = 0.4; } m.map = t; m.color.set(TINT[k]); m.needsUpdate = true;
}
let boat: Promise<unknown> | null = null;
/** The family's boat is needed before the island: the story begins at sea. */
export const loadBoat = () => (boat ??= Promise.all([paint('boat'), paint('sail'), loadZone('boat')]).catch((e) => { console.error('The boat could not be loaded.', e); boat = null; }));

let loading: Promise<boolean> | null = null;
export function loadVillage(): Promise<boolean> {
  return (loading ??= (async () => {
    const base = import.meta.env.BASE_URL + 'art/';
    const painted = (['wood', 'tiles', 'rock', 'plaster', 'stone', 'lime', 'brick', 'vine'] as Stuff[]).map(paint);
    const r = await fetch(base + 'village.bin'); if (!r.ok) throw new Error('village.bin: ' + r.status);
    const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), at = (4 + n + 3) & ~3;
    for (const o of JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { n: PartName; m: Prim[] }[]) PARTS.set(o.n, o.m.map((m) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, at + m.p, m.v * 3), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, at + m.n, m.v * 3), 3, true));
      g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, at + m.u, m.v * 2), 2));
      g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(m.v * 3).fill(1), 3));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, at + m.x, m.i), 1));
      return { mat: m.mat, geo: g };
    }));
    await Promise.all([loadBoat(), ...painted, ...(['workshop', 'lighthouse', 'homestead', 'cellar', 'well', 'bridge', 'gate'] as const).map(loadZone)]);
    return true;
  })().catch((e) => { console.error('The building parts could not be loaded; the plain ones stay.', e); loading = null; return false; }));
}
/** The pieces of a part, to be placed by the mason (build.ts), or an empty list when the kit is not here. */
export const pieces = (n: PartName) => PARTS.get(n) ?? [];
/** A part that moves on its own (a door, a shutter). */
export function partOf(n: PartName, tint = '#FFFFFF'): THREE.Group {
  const g = new THREE.Group();
  for (const { mat, geo } of pieces(n)) { const m = new THREE.Mesh(geo, tint === '#FFFFFF' ? MATS[mat] : tinted(mat, tint)); m.castShadow = m.receiveShadow = true; g.add(m); }
  return g;
}
const TINTED = new Map<string, THREE.Material>();
function tinted(s: Stuff, c: string) { const k = s + c; let m = TINTED.get(k); if (!m) { const n = MATS[s].clone(); n.color.multiply(new THREE.Color(c)); m = n; TINTED.set(k, m); } return m; }
