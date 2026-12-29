/** The island as it comes over the network, loaded once: heights, the painted ground, and where everything grows. */
import * as THREE from 'three';
import { loadEarth } from '../island/earth';
import type { Nature } from '../island/nature';
import { loadNature } from '../stage/outdoors';
import { rocksOf, type Rocks } from './crag';
import type { Row } from './green';

export interface Plan { /** Size of the height map, and the place of its first corner. */ w: number; h: number; x0: number; z0: number; /** Height of the house, the workshop, the lighthouse, the field and the well. */ levels: number[]; trees: Row[]; low: Row[]; rocks: Row[]; stream: [number, number, number][] }
export interface IslandData { plan: Plan; heights: Float32Array; paint: THREE.Texture; /** Which surface lies where (src/terrain/surface.ts). */ covers: THREE.Texture; pixels: ImageData; nature: Nature; rock: Rocks }

/** The heights are saved in steps of a quarter of a centimetre, from ten metres under the sea. */
export const unpack = (b: ArrayBuffer) => Float32Array.from(new Uint16Array(b), (v) => v / 400 - 10);
const PX = 720, PZ = 920;
let once: Promise<IslandData> | null = null;

export function loadIsland(): Promise<IslandData> { return (once ??= load().catch((e: unknown) => { once = null; throw e; })); }
async function load(): Promise<IslandData> {
  const base = import.meta.env.BASE_URL + 'art/isle-', get = async (n: string) => { const r = await fetch(base + n); if (!r.ok) throw new Error(`${n}: ${r.status}`); return r; };
  const [plan, buf, nature, paint, rock, covers] = await Promise.all([get('plants.json').then((r) => r.json() as Promise<Plan>), get('heights.bin').then((r) => r.arrayBuffer()), loadNature(), new THREE.TextureLoader().loadAsync(base + 'ground.webp'), get('rocks.bin').then(async (r) => rocksOf(await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())), new THREE.TextureLoader().loadAsync(base + 'cover.webp'), loadEarth()]);
  if (!nature) throw new Error('The plants of the island did not arrive.');
  paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 8; covers.generateMipmaps = false; covers.minFilter = THREE.LinearFilter;
  const c = document.createElement('canvas'); c.width = PX; c.height = PZ; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(paint.image as CanvasImageSource, 0, 0, PX, PZ);
  return { plan, heights: unpack(buf), paint, covers, nature, rock, pixels: x.getImageData(0, 0, PX, PZ) };
}
