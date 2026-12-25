/**
 * Small 3D kit, ported from MyShop's room3d.js (same author, MIT three.js):
 * shared geometries and materials by key, rounded boxes, and bake() which merges the still parts of a model
 * into one vertex-coloured mesh, so a whole island costs only a few draw calls on a cheap phone.
 */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export const look = { light: false };     // light mode: fewer segments, no shadows (set before building models)

const GC = new Map<string, THREE.BufferGeometry>();
export const geo = <T extends THREE.BufferGeometry>(k: string, make: () => T): T => {
  let g = GC.get(k) as T | undefined;
  if (!g) { g = make(); GC.set(k, g); }
  return g;
};

/** A box with rounded edges (after three.js RoundedBoxGeometry, MIT). */
function rboxGeo(w: number, h: number, d: number, r: number, seg: number): THREE.BufferGeometry {
  seg = seg * 2 + 1; r = Math.min(w / 2, h / 2, d / 2, r);
  const g = new THREE.BoxGeometry(1, 1, 1, seg, seg, seg).toNonIndexed();
  const P = g.attributes.position.array as Float32Array, Nn = g.attributes.normal.array as Float32Array;
  const b = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r), v = new THREE.Vector3(), n = new THREE.Vector3(), hs = 0.5 / seg;
  for (let i = 0; i < P.length; i += 3) {
    v.fromArray(P, i); n.copy(v); n.x -= Math.sign(n.x) * hs; n.y -= Math.sign(n.y) * hs; n.z -= Math.sign(n.z) * hs; n.normalize();
    P[i] = b.x * Math.sign(v.x) + n.x * r; P[i + 1] = b.y * Math.sign(v.y) + n.y * r; P[i + 2] = b.z * Math.sign(v.z) + n.z * r;
    Nn[i] = n.x; Nn[i + 1] = n.y; Nn[i + 2] = n.z;
  }
  return g;
}

const seg = (full: number, lite: number) => (look.light ? lite : full);
export const RB = (w: number, h: number, d: number, r?: number) =>
  geo('rb' + [w, h, d, r, look.light], () => rboxGeo(w, h, d, r ?? Math.min(w, h, d) * 0.3, look.light ? 1 : 2));
export const BOX = (w: number, h: number, d: number) => geo('bx' + [w, h, d], () => new THREE.BoxGeometry(w, h, d));
export const SPH = (r: number, a?: number, b?: number) => geo('sp' + [r, a, b, look.light], () => new THREE.SphereGeometry(r, a ?? seg(14, 8), b ?? seg(10, 6)));
export const CYL = (t: number, b: number, h: number, s?: number, open?: boolean) =>
  geo('cy' + [t, b, h, s, open, look.light], () => new THREE.CylinderGeometry(t, b, h, s ?? seg(16, 8), 1, !!open));
export const CONE = (r: number, h: number, s?: number) => geo('co' + [r, h, s, look.light], () => new THREE.ConeGeometry(r, h, s ?? seg(14, 7)));
export const TOR = (r: number, t: number, a?: number, b?: number) => geo('to' + [r, t, a, b], () => new THREE.TorusGeometry(r, t, a ?? 6, b ?? 16));

const MC = new Map<string, THREE.Material>();
export const M = (c: string, o?: THREE.MeshStandardMaterialParameters): THREE.MeshStandardMaterial => {
  const k = c + (o ? JSON.stringify(o) : '');
  let m = MC.get(k) as THREE.MeshStandardMaterial | undefined;
  if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, metalness: 0, ...o }); MC.set(k, m); }
  return m;
};

export const grp = (x = 0, y = 0, z = 0, parent?: THREE.Object3D) => { const g = new THREE.Group(); g.position.set(x, y, z); parent?.add(g); return g; };
export const add = (g: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, parent: THREE.Object3D) => {
  const m = new THREE.Mesh(g, mat); m.position.set(x, y, z); parent.add(m); return m;
};
/** Marks a group that moves on its own: bake() leaves it as a separate mesh. */
export const part = <T extends THREE.Object3D>(g: T): T => { g.userData.part = true; return g; };

const VSTD = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
const VSTD2 = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0, side: THREE.DoubleSide });

/**
 * Merge the plain-coloured meshes of a group (not its moving parts) into one mesh with vertex colours
 * (two when some parts are two-sided, like hair caps), so a whole model costs one or two draw calls.
 */
export function bake(root: THREE.Object3D, shadow = true): THREE.Object3D {
  root.updateMatrixWorld(true);
  const inv = root.matrixWorld.clone().invert();
  const lists: Record<'f' | 'd', [THREE.BufferGeometry, THREE.Color, THREE.Matrix4][]> = { f: [], d: [] };
  const walk = (o: THREE.Object3D) => o.children.slice().forEach((c) => {
    if (c.userData.part) { bake(c, shadow); return; }
    const mesh = c as THREE.Mesh;
    if (mesh.isMesh) {
      const mat = mesh.material as THREE.MeshStandardMaterial;
      if (mat.isMeshStandardMaterial && !mat.map && !mat.transparent && !mat.vertexColors && !mat.userData.keep && mat.side !== THREE.BackSide) {
        lists[mat.side === THREE.DoubleSide ? 'd' : 'f'].push([mesh.geometry, mat.color, inv.clone().multiply(mesh.matrixWorld)]);
        mesh.parent?.remove(mesh);
      }
    }
    walk(c);
  });
  walk(root);
  for (const k of ['f', 'd'] as const) {
    const list = lists[k];
    if (!list.length) continue;
    let n = 0;
    const parts = list.map(([g, c, m]) => { const q = g.index ? g.toNonIndexed() : g; n += q.attributes.position.count; return { q, c, m, tmp: q !== g }; });
    const P = new Float32Array(n * 3), Nn = new Float32Array(n * 3), C = new Float32Array(n * 3), v = new THREE.Vector3(), nm = new THREE.Matrix3();
    let o = 0;
    for (const { q, c, m, tmp } of parts) {
      const p = q.attributes.position, nn = q.attributes.normal; nm.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++, o++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m); P[o * 3] = v.x; P[o * 3 + 1] = v.y; P[o * 3 + 2] = v.z;
        v.fromBufferAttribute(nn, i).applyMatrix3(nm).normalize(); Nn[o * 3] = v.x; Nn[o * 3 + 1] = v.y; Nn[o * 3 + 2] = v.z;
        C[o * 3] = c.r; C[o * 3 + 1] = c.g; C[o * 3 + 2] = c.b;
      }
      if (tmp) q.dispose();
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(Nn, 3));
    g.setAttribute('color', new THREE.BufferAttribute(C, 3));
    g.computeBoundingSphere(); g.userData.own = true;
    const mesh = new THREE.Mesh(g, k === 'f' ? VSTD : VSTD2); mesh.castShadow = shadow && !look.light; mesh.receiveShadow = !look.light;
    root.add(mesh);
  }
  return root;
}

/** Join what `bake` made of a group and of its parts into one mesh (two with two-sided ones). After this its parts cannot move alone. */
export function join(root: THREE.Object3D): void {
  root.updateMatrixWorld(true); const back = root.matrixWorld.clone().invert();
  for (const mat of [VSTD, VSTD2]) {
    const list: THREE.Mesh[] = []; root.traverse((o) => { if ((o as THREE.Mesh).material === mat) list.push(o as THREE.Mesh); }); if (list.length < 2) continue;
    const g = mergeGeometries(list.map((m) => m.geometry.clone().applyMatrix4(back.clone().multiply(m.matrixWorld)))); g.computeBoundingSphere(); g.userData.own = true;
    const one = new THREE.Mesh(g, mat); one.castShadow = list.some((m) => m.castShadow); one.receiveShadow = list.some((m) => m.receiveShadow);
    for (const m of list) { m.removeFromParent(); m.geometry.dispose(); } root.add(one);
  }
}

/** Free a baked group's own geometries. */
export function drop(o: THREE.Object3D | null | undefined): void {
  if (!o) return;
  o.traverse((c) => { const m = c as THREE.Mesh; if (m.isMesh && m.geometry.userData.own) m.geometry.dispose(); });
  o.parent?.remove(o);
}

/** Small deterministic hash for variety (tree sizes, colours). */
export const hash = (n: number) => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h >>> 0) / 4294967296; };
