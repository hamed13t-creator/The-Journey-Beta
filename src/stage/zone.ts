/** Whole buildings made in Blender (scripts/art/zone.py): one mesh per surface, with worn edges, dirt and shade in the colours of their points. */
import * as THREE from 'three';
import { gunzipSync } from 'three/addons/libs/fflate.module.js';
import { stuff, type Stuff } from './village';

export type ZoneName = 'workshop' | 'lighthouse' | 'homestead' | 'cellar' | 'well' | 'bridge' | 'boat' | 'gate';
interface Head { step: number; meshes: { mat: Stuff; v: number; at: number; i: number; x: number; wide: boolean; cuts: Record<string, number> }[] }
interface Shell { mat: Stuff; geo: THREE.BufferGeometry; cuts: Record<string, number>; size: number }
const ZONES = new Map<ZoneName, Shell[]>(), LOADING = new Map<ZoneName, Promise<void>>();
/** The colours are saved the way the eye sees them; the light counts differently. */
const LINEAR = Uint16Array.from({ length: 256 }, (_, i) => Math.round((i / 255) ** 2.2 * 65535));

export function loadZone(name: ZoneName): Promise<void> {
  let p = LOADING.get(name); if (p) return p;
  p = (async () => {
    const r = await fetch(`${import.meta.env.BASE_URL}art/${name}.bin`); if (!r.ok) throw new Error(`${name}.bin: ${r.status}`);
    const buf = gunzipSync(new Uint8Array(await r.arrayBuffer())).slice().buffer, n = new DataView(buf).getUint32(0, true), from = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
    ZONES.set(name, head.meshes.map((m) => {
      const g = new THREE.BufferGeometry(), at = from + m.at, S = 24, i16 = new THREE.InterleavedBuffer(new Int16Array(buf, at, (m.v * S) / 2), S / 2), f32 = new THREE.InterleavedBuffer(new Float32Array(buf, at, (m.v * S) / 4), S / 4), i8 = new THREE.InterleavedBuffer(new Int8Array(buf, at, m.v * S), S), u8 = new Uint8Array(buf, at, m.v * S), c = new Uint16Array(m.v * 4);
      for (let i = 0; i < m.v; i++) { for (let k = 0; k < 3; k++) c[i * 4 + k] = LINEAR[u8[i * S + 20 + k]]; c[i * 4 + 3] = u8[i * S + 23] * 257; }
      g.setAttribute('position', new THREE.InterleavedBufferAttribute(i16, 3, 0)); g.setAttribute('uv', new THREE.InterleavedBufferAttribute(f32, 2, 2)); g.setAttribute('normal', new THREE.InterleavedBufferAttribute(i8, 3, 16, true)); g.setAttribute('color', new THREE.BufferAttribute(c, 4, true));
      g.setIndex(new THREE.BufferAttribute(m.wide ? new Uint32Array(buf, from + m.x, m.i) : new Uint16Array(buf, from + m.x, m.i), 1)); return { mat: m.mat, geo: g, cuts: m.cuts, size: 1 / head.step };
    }));
  })().catch((e) => { console.error(`The building "${name}" could not be loaded.`, e); LOADING.delete(name); });
  LOADING.set(name, p); return p;
}
/** The building; `keep` = which of its parts are wanted (a front through which the player looks in is left away); `cut` = where a wanted part has a hole. */
export function zone(name: ZoneName, keep: (part: string) => boolean = () => true, cut?: (p: THREE.Vector3, part: string) => boolean): THREE.Group {
  const g = new THREE.Group(), v = new THREE.Vector3(), mid = new THREE.Vector3();
  for (const { mat, geo, cuts, size } of ZONES.get(name) ?? []) {
    const all = geo.index!.array as Uint16Array | Uint32Array, some = new (all.constructor as Uint32ArrayConstructor)(all.length); let from = 0, n = 0; for (const [part, long] of Object.entries(cuts)) { if (keep(part)) { if (!cut) { some.set(all.subarray(from, from + long) as Uint32Array, n); n += long; } else for (let i = from; i < from + long; i += 3) {
      mid.set(0, 0, 0); for (let k = 0; k < 3; k++) mid.add(v.fromBufferAttribute(geo.attributes.position as THREE.BufferAttribute, all[i + k])); if (cut(mid.multiplyScalar(size / 3), part)) continue; for (let k = 0; k < 3; k++) some[n++] = all[i + k];
    } } from += long; } if (!n) continue;
    const q = new THREE.BufferGeometry(); q.index = new THREE.BufferAttribute(some.slice(0, n), 1); q.attributes = geo.attributes; q.userData.own = true;
    const box = new THREE.Box3(), at = geo.attributes.position as THREE.BufferAttribute; for (let i = 0; i < n; i += 3) box.expandByPoint(v.fromBufferAttribute(at, some[i])); q.boundingSphere = box.getBoundingSphere(new THREE.Sphere()); q.boundingSphere.radius += 0.5 / size;          // only of the parts that are here, so that nothing is drawn for nothing
    const m = new THREE.Mesh(q, stuff(mat)); m.scale.setScalar(size); m.receiveShadow = true; m.castShadow = mat !== 'glass' && mat !== 'rock'; g.add(m);
  }
  return g;
}
