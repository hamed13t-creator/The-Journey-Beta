/** The surfaces of the ground (grass, soil, gravel, rock ...), one above the other in one picture: every ground and every stone takes them from here. */
import * as THREE from 'three';
import { look } from './kit';

/** Meadow, dry grass, forest floor, soil, gravel, sand, rock, mossy rock. */
const N = 8, PX = 512, plain = (r: number, g: number, b: number) => { const t = new THREE.DataArrayTexture(new Uint8Array(N * 4).map((_, i) => [r, g, b, 255][i % 4]), 1, 1, N); t.needsUpdate = true; return t; };
/** `tiles` = how much lighter or darker than its mean a point is (the root of 0.42 times it); `relief` = where it looks (red east, green north) and how high it stands (blue). Until the pictures are here: all the same. */
export const earth = { tiles: { value: plain(165, 165, 165) }, relief: { value: plain(128, 128, 128) } };
let once: Promise<void> | null = null;
export const loadEarth = () => (once ??= Promise.all((look.light ? (['tiles'] as const) : (['tiles', 'relief'] as const)).map(async (k) => {
  const r = await fetch(`${import.meta.env.BASE_URL}art/isle-${k}.webp`); if (!r.ok) throw new Error(`isle-${k}.webp: ${r.status}`); const img = await createImageBitmap(await r.blob()), s = look.light ? PX / 2 : PX;
  const c = document.createElement('canvas'); c.width = s; c.height = s * N; const x = c.getContext('2d', { willReadFrequently: true })!; x.drawImage(img, 0, 0, s, s * N); img.close();
  const t = new THREE.DataArrayTexture(new Uint8Array(x.getImageData(0, 0, s, s * N).data.buffer), s, s, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = look.light ? 2 : 6; t.needsUpdate = true; earth[k].value = t;
})).then(() => undefined, (e: unknown) => { once = null; console.warn('The ground stays plain.', e); }));
