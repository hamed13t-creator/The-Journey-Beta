import * as THREE from 'three';
import { packed, type Packed } from './adults';

/**
 * Dressing people: the packed bodies, hair pieces and code-built hats become one coloured mesh per person, so every
 * choice of the avatar maker costs one draw call. The areas of a child's clothes are listed in scripts/art/build-adults.mjs.
 */
type Colours = (kind: number) => string | null;
interface Piece { from: Packed; colour: Colours; keep?: (y: number) => boolean; fit?: Fit; /** How far a point goes inwards: trousers under the hem of a shirt. */ tuck?: (kind: number, y: number) => number }
/** Moves a loose piece from the head it was packed for (`from`, `k` times its size) onto another head. */
export interface Fit { from: number[]; to: number[]; k: number }
/** Something built in code (a hat, curls, a skirt), already in the space of the body, with the bones that carry it. */
export interface Extra { obj: THREE.Object3D; bones: (p: THREE.Vector3) => [string, number][] }

/** What a kind is painted with; areas that share a colour also share their light and shade. */
const FAMILY = [0, 1, 2, 3, 4, 5, 6, 7, 2, 0, 6, 2, 2, 2, 0, 0];

export function assemble(pieces: Piece[], extras: Extra[], bones: string[]): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], C: number[] = [], J: number[] = [], W: number[] = [], I: number[] = [], c = new THREE.Color();
  for (const { from: o, colour, keep, fit, tuck } of pieces) {
    const at = P.length / 3, n = o.col.length / 4, lum: number[] = [], cnt: number[] = [], L = (i: number) => (o.col[i] * 0.3 + o.col[i + 1] * 0.59 + o.col[i + 2] * 0.11) / 255, paint = new Map<number, THREE.Color | null>();
    for (let i = 0; i < n; i++) { const f = FAMILY[o.col[i * 4 + 3]]; lum[f] = (lum[f] ?? 0) + L(i * 4); cnt[f] = (cnt[f] ?? 0) + 1; }
    const a = o.geo.attributes, idx = o.geo.getIndex()!;
    for (let i = 0; i < n; i++) {
      const k = o.col[i * 4 + 3], f = FAMILY[k]; if (!paint.has(k)) { const x = colour(k); paint.set(k, x ? new THREE.Color(x) : null); }
      const t = paint.get(k);
      if (t) { const m = Math.pow(L(i * 4) / (lum[f] / cnt[f] || 1), k === 1 ? 1.1 : f === 6 || f === 7 || f === 0 ? 0.7 : 1.3); c.copy(t).multiplyScalar(Math.min(1.45, Math.max(0.3, m))); }
      else { c.setRGB(o.col[i * 4] / 255, o.col[i * 4 + 1] / 255, o.col[i * 4 + 2] / 255, THREE.SRGBColorSpace); if (f === 0 || f === 6 || f === 7) c.multiplyScalar(2.2); }
      C.push(c.r, c.g, c.b); for (let m = 0; m < 3; m++) { const x = a.position.getComponent(i, m) - a.normal.getComponent(i, m) * (tuck?.(k, a.position.getY(i)) ?? 0); P.push(fit ? fit.to[m] + (x - fit.from[m]) * fit.k : x); } N.push(a.normal.getX(i), a.normal.getY(i), a.normal.getZ(i));
      for (let m = 0; m < 4; m++) { J.push(a.skinIndex.getComponent(i, m)); W.push(a.skinWeight.getComponent(i, m)); }
    }
    for (let t = 0; t < idx.count; t += 3) { const v = [idx.getX(t), idx.getX(t + 1), idx.getX(t + 2)]; if (!keep || v.every((x) => keep(P[(at + x) * 3 + 1]))) I.push(at + v[0], at + v[1], at + v[2]); }
  }
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (const { obj, bones: carry } of extras) {
    obj.updateMatrixWorld(true);
    obj.traverse((x) => {
      const m = x as THREE.Mesh; if (!m.isMesh) return;
      const g = m.geometry, at = P.length / 3, p = g.attributes.position, q = g.attributes.normal, col = (m.material as THREE.MeshStandardMaterial).color; nm.getNormalMatrix(m.matrixWorld);
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z); const w = carry(v).filter((b) => b[1] > 0);
        for (let k = 0; k < 4; k++) { J.push(w[k] ? bones.indexOf(w[k][0]) : 0); W.push(w[k]?.[1] ?? 0); }
        v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b);
      }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(at + i);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(W, 4)); g.setIndex(I); g.userData.own = true;
  return g;
}

/** The size and place of a packed head and its eyes, so that hats and glasses made for one head fit all. */
export interface HeadFit { centre: THREE.Vector3; size: THREE.Vector3; eye: THREE.Vector3 }
const FITS = new Map<string, HeadFit>();
export function headFit(who: string): HeadFit {
  const name = who.replace('hero_', 'head_');                   // a hero's clothes and head are packed apart
  let f = FITS.get(name); if (f) return f;
  const o = packed(name)!, box = new THREE.Box3(), eye = new THREE.Vector3(), v = new THREE.Vector3(), a = o.geo.attributes; let n = 0;
  for (let i = 0; i < a.position.count; i++) {
    const k = o.col[i * 4 + 3]; v.fromBufferAttribute(a.position, i);
    if (k === 4 && v.x > 0) { eye.add(v); n++; }
    if (k === 1 && v.y > o.bones[5][1] - 0.02 && Math.abs(v.x) < 0.4) box.expandByPoint(v);
  }
  f = { centre: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()), eye: eye.divideScalar(n || 1) };
  FITS.set(name, f); return f;
}
