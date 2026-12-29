import * as THREE from 'three';
import { boneNames, bonesOf, piece, SMALL } from './adults';

/** Dressing people: the pieces sewn in Blender become one mesh per person, so every choice of the avatar maker costs one draw call. */
export interface Worn {
  name: string; /** Which colour a dye of the piece becomes. */ dye: (kind: number) => string;
  /** Leave out triangles: a shirt under the bib, hair under a hat. */ keep?: (y: number, z: number) => boolean;
  /** An old face: its picture lies two further. */ old?: boolean; /** Hair and hats sit on the head and move to a head of another size. */ onHead?: boolean;
}
/** Something built in code (glasses), already in the space of the body, carried by the head. */
const HEAD = 5, METAL = 13;

/** `who` is a woman (f), a man (m) or a child (kid: a woman's pieces, made small). */
export function assemble(who: string, worn: Worn[], extra?: THREE.Object3D): THREE.BufferGeometry {
  const P: number[] = [], N: number[] = [], C: number[] = [], J: number[] = [], W: number[] = [], T: number[] = [], I: number[] = [], sex = who === 'm' ? 'm' : 'f';
  for (const { name, dye, keep, old, onHead } of worn) {
    const o = piece(name), at = P.length / 3, paint = new Map<number, THREE.Color>(), away = onHead && o.who !== sex, a = bonesOf(o.who)[HEAD], b = bonesOf(sex)[HEAD], k = away ? headFit(sex).size.x / headFit(o.who).size.x : 1;
    for (let i = 0; i < o.n; i++) {
      const d = o.dye[i]; if (d && !paint.has(d)) paint.set(d, new THREE.Color(dye(d))); const c = paint.get(d), f = d ? 2 : 1;
      for (let m = 0; m < 3; m++) { const x = o.pos[i * 3 + m], q = o.col[i * 3 + m] / 127; P.push(away ? b[m] + (x - a[m]) * k : x); N.push(o.nor[i * 3 + m] / 127); C.push(q * q * f * (c ? (m === 0 ? c.r : m === 1 ? c.g : c.b) : 1)); }
      T.push(o.uv[i * 2], o.uv[i * 2 + 1], o.tile[i] + (old && o.tile[i] > 15 ? 2 : 0)); for (let m = 0; m < 4; m++) { J.push(o.joint[i * 4 + m]); W.push(o.weight[i * 4 + m]); }
    }
    for (let t = 0; t < o.index.length; t += 3) { const v = [o.index[t], o.index[t + 1], o.index[t + 2]]; if (!keep || v.every((x) => keep(o.pos[x * 3 + 1], o.pos[x * 3 + 2]))) I.push(at + v[0], at + v[1], at + v[2]); }
  }
  const v = new THREE.Vector3(), nm = new THREE.Matrix3();
  extra?.updateMatrixWorld(true);
  extra?.traverse((x) => {
    const m = x as THREE.Mesh; if (!m.isMesh) return;
    const g = m.geometry, at = P.length / 3, p = g.attributes.position, q = g.attributes.normal, col = (m.material as THREE.MeshStandardMaterial).color; nm.getNormalMatrix(m.matrixWorld);
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld); P.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); T.push(0.5, 0.5, METAL); J.push(HEAD, 0, 0, 0); W.push(255, 0, 0, 0); }
    if (g.index) for (let i = 0; i < g.index.count; i++) I.push(at + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(at + i);
  });
  flesh(sex, P, J, W); if (who === 'kid') shrink(P, J, W);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('cloth', new THREE.Float32BufferAttribute(T, 3));
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(J, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(W), 4, true)); g.setIndex(I); g.userData.own = true;
  return g;
}
/** The bodies of the pack are thin: every limb gets rounder about its own bone. [x, y, z]; arms rest along x, legs and back along y. */
const FULL = (b: string, m: boolean) => (/upperarm|lowerarm/.test(b) ? [1, 1.2, 1.2] : /thigh/.test(b) ? [1.17, 1, 1.17] : /calf/.test(b) ? [1.2, 1, 1.18] : b === 'neck_01' ? [1.16, 1, 1.12] : b === 'pelvis' || /spine/.test(b) ? [m ? 1.1 : 1.08, 1, m ? 1.17 : 1.14] : /clavicle/.test(b) ? [1.03, 1.08, 1.14] : /hand/.test(b) ? [1, 1.1, 1.08] : [1, 1, 1]);
function flesh(sex: string, P: number[], J: number[], W: number[]) {
  const at = bonesOf(sex), k = boneNames().map((b) => FULL(b, sex === 'm'));
  for (let i = 0; i < P.length / 3; i++) for (let m = 0; m < 3; m++) { let s = 0; for (let q = 0; q < 4; q++) s += (W[i * 4 + q] / 255) * k[J[i * 4 + q]][m]; const o = [0, 1, 2, 3].reduce((n, q) => n + (W[i * 4 + q] / 255) * at[J[i * 4 + q]][m] * k[J[i * 4 + q]][m], 0); P[i * 3 + m] = P[i * 3 + m] * s + [0, 1, 2, 3].reduce((n, q) => n + (W[i * 4 + q] / 255) * at[J[i * 4 + q]][m], 0) - o; }
}
/** Every point shrinks towards the bones that carry it. */
function shrink(P: number[], J: number[], W: number[]) {
  const big = bonesOf('f'), kid = bonesOf('kid'), k = boneNames().map(SMALL);
  for (let i = 0; i < P.length / 3; i++) for (let m = 0; m < 3; m++) { const x = P[i * 3 + m]; let s = 0; for (let q = 0; q < 4; q++) { const j = J[i * 4 + q]; s += (W[i * 4 + q] / 255) * (kid[j][m] + (x - big[j][m]) * k[j][m]); } P[i * 3 + m] = s; }
}

/** The size and place of a head and its eyes, so that glasses and hats sit well and the camera finds the face. */
export interface HeadFit { centre: THREE.Vector3; size: THREE.Vector3; eye: THREE.Vector3 }
const FITS = new Map<string, HeadFit>();
export function headFit(who: string): HeadFit {
  let f = FITS.get(who); if (f) return f;
  if (who === 'kid') { const b = headFit('f'), a = bonesOf('f')[HEAD], c = bonesOf('kid')[HEAD], k = SMALL('Head')[0], move = (p: THREE.Vector3) => new THREE.Vector3(...[p.x, p.y, p.z].map((x, m) => c[m] + (x - a[m]) * k)); f = { centre: move(b.centre), size: b.size.clone().multiplyScalar(k), eye: move(b.eye) }; }
  else {
    const o = piece('head_' + who), box = new THREE.Box3(), eye = new THREE.Vector3(), v = new THREE.Vector3(), low = bonesOf(who)[HEAD][1] - 0.02; let n = 0;
    for (let i = 0; i < o.n; i++) { v.fromArray(o.pos, i * 3); if (o.tile[i] === 15) { if (v.x > 0) { eye.add(v); n++; } } else if (v.y > low) box.expandByPoint(v); }
    f = { centre: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()), eye: eye.divideScalar(n || 1) };
  }
  FITS.set(who, f); return f;
}
