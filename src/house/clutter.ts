/** Books, papers, crockery and all the small things of the old house, made in Blender with the light in their corners baked in (art/house.bin): two draw calls. */
import * as THREE from 'three';

let parts: THREE.Mesh[] = [], loading: Promise<void> | null = null;
export function loadClutter(): Promise<void> {
  return (loading ??= (async () => {
    const base = import.meta.env.BASE_URL + 'art/', pic = async (n: string) => { const t = await new THREE.TextureLoader().loadAsync(base + n); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const [r, map, dust] = await Promise.all([fetch(base + 'house.bin'), pic('house.webp'), pic('house-dust.webp')]); if (!r.ok) throw new Error(`house.bin: ${r.status}`);
    const buf = await r.arrayBuffer(), n = new DataView(buf).getUint32(0, true), from = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as { v: number; at: number; i: number; x: number }[];
    const looks = [new THREE.MeshStandardMaterial({ map, vertexColors: true, roughness: 0.88, side: THREE.DoubleSide }), new THREE.MeshStandardMaterial({ map: dust, vertexColors: true, roughness: 1, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })];
    parts = head.map((p, k) => {
      const g = new THREE.BufferGeometry(), all = <T>(T: new (b: ArrayBuffer, o: number, n: number) => T, size: number) => new T(buf, from + p.at, (p.v * 20) / size), put = (name: string, a: THREE.InterleavedBuffer, n2: number, off: number, norm: boolean) => g.setAttribute(name, new THREE.InterleavedBufferAttribute(a, n2, off, norm));
      put('position', new THREE.InterleavedBuffer(all(Int16Array, 2), 10), 3, 0, false); put('normal', new THREE.InterleavedBuffer(all(Int8Array, 1), 20), 3, 8, true); put('uv', new THREE.InterleavedBuffer(all(Uint16Array, 2), 10), 2, 6, true); put('color', new THREE.InterleavedBuffer(all(Uint8Array, 1), 20), 3, 16, true);
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, from + p.x, p.i), 1)); const m = new THREE.Mesh(g, looks[k]); m.scale.setScalar(1 / 6000); m.receiveShadow = true; m.castShadow = !k; m.renderOrder = k; return m;
    });
  })().catch((e) => { console.error('The small things of the house could not be loaded.', e); loading = null; }));
}
/** Every house gets its own copy of the meshes; the points and the pictures are shared. */
export const clutter = (): THREE.Object3D[] => parts.map((m) => m.clone());
