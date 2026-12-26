/** The little sailing boat of the family: five metres, one mast, a cream sail, a lantern at the stern. The bow points to +z. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, TOR, add, bake, grp, join, part } from '../island/kit';
import { breach, hull, inner, lid } from './hull';

/** What is drawn from this order on stays outside of the boat. */
export const OUTSIDE = 2;
/** The mast breaks at this height over the keel. */
const BREAK = 1.35;
export class Sailboat {
  readonly obj = new THREE.Group(); readonly mast = part(grp(0, BREAK, 0.8)); /** What is left of the mast when it breaks. */ readonly stump = part(grp()); private holes: THREE.Group | null = null; private hit = 1; readonly tiller = part(grp(0, 0.62, -2.15)); readonly boom = part(grp(0, 1.0, 0.75)); private cloth: THREE.BufferAttribute; private flat: Float32Array; private jib: THREE.BufferAttribute; private jibFlat: Float32Array; private sails: THREE.Object3D[];
  constructor() {
    const g = this.obj, wood = M('#8A6440'), dark = M('#5B3F28'), rope = M('#C9B283');
    const body = new THREE.Mesh(hull(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); body.castShadow = body.receiveShadow = true; g.add(body, lid());
    const model = grp(); g.add(model);
    for (let i = -6; i <= 6; i++) { const w = 2 * Math.min(inner(i * 0.32 - 0.15), inner(i * 0.32 + 0.15)) - 0.06; if (w < 0.2) continue; add(RB(w, 0.03, 0.3, 0.01), M(i % 2 ? '#A07B52' : '#94704A'), 0, 0.1, i * 0.32, model); }
    for (const z of [-1.55, 0.15]) add(RB(1.52, 0.06, 0.36, 0.02), wood, 0, 0.42, z, model);
    const top = this.mast, up = (x: number, y: number, z: number) => [x, y - BREAK, z - 0.8]; add(CYL(0.055, 0.06, BREAK - 0.05, 10), wood, 0, (BREAK + 0.05) / 2, 0.8, this.stump); for (const [x, z, h] of [[-0.03, 0, 0.2], [0.02, 0.025, 0.12], [0.02, -0.03, 0.27]]) add(CYL(0.004, 0.022, h, 5), M('#D9B98A'), x, BREAK - 0.04 + h / 2, 0.8 + z, this.stump); g.add(this.stump); bake(this.stump);
    add(CYL(0.045, 0.057, 4.75 - BREAK, 10), wood, 0, (4.75 - BREAK) / 2, 0, top); add(SPH(0.06), dark, 0, 4.76 - BREAK, 0, top); add(RB(0.3, 0.14, 0.3, 0.03), dark, 0, 0.18, 0.8, model);
    for (const [x, z] of [[-0.82, 0.55], [0.82, 0.55]]) line(top, rope, up(0, 4.5, 0.8), up(x, 0.6, z)); line(top, rope, up(0, 4.6, 0.8), up(0, 0.95, 2.45)); line(top, rope, up(0, 4.6, 0.8), up(0, 0.8, -2.45)); g.add(top); bake(top);
    const pole = add(CYL(0.018, 0.022, 0.85, 8), dark, 0.36, 1.05, -2.3, model); pole.rotation.z = -0.08; add(CYL(0.05, 0.06, 0.13, 10), M('#4B4C50'), 0.4, 1.53, -2.3, model);
    add(TOR(0.16, 0.03, 6, 16), rope, -0.24, 0.17, 0.9, model).rotation.x = Math.PI / 2; add(RB(0.36, 0.26, 0.28, 0.04), M('#A0764A'), 0.3, 0.25, 1.22, model); add(BOX(0.38, 0.02, 0.3), dark, 0.3, 0.38, 1.22, model);
    const rudder = add(BOX(0.05, 0.75, 0.3), dark, 0, 0.12, -2.62, model); rudder.castShadow = true; bake(model);
    const bar = add(CYL(0.024, 0.03, 1.0, 8), wood, 0, 0.06, 0.5, this.tiller); bar.rotation.x = Math.PI / 2 - 0.1; g.add(this.tiller); bake(this.tiller);
    const b = add(CYL(0.03, 0.035, 2.75, 8), wood, 0, 0, -1.35, this.boom); b.rotation.x = Math.PI / 2; bake(this.boom); g.add(this.boom);
    const s = cloth([[0, 0.08, -0.06], [0, 0.08, -2.65], [0, 3.55, -0.05]], '#EFE3C6', true); this.boom.add(s.mesh); this.cloth = s.at; this.flat = s.flat;
    const j = cloth([[0, 0.98, 2.35], [0, 1.05, 0.95], [0, 4.1, 0.92]], '#E2C79A', false); g.add(j.mesh); this.jib = j.at; this.jibFlat = j.flat; this.sails = [s.mesh, j.mesh];
  }
  /** At rest by the pier: the sails are down and rolled up on the boom. */
  furl(): this {
    for (const o of this.sails) o.removeFromParent();
    const roll = add(CYL(0.1, 0.13, 2.5, 9), M('#E4D6B4'), 0, 0.1, -1.35, this.boom); roll.rotation.x = Math.PI / 2; for (const z of [-0.5, -1.2, -1.9]) add(TOR(0.125, 0.014, 5, 12), M('#8A6A3A'), 0, 0.1, z, this.boom);
    bake(this.boom); return this;
  }
  /** 0 = whole; up to 1 = the mast has broken and hangs over the side, and there is a hole in the hull (side: 1 or -1). A rock makes only the hole (mast = 0). */
  hurt(k: number, side = 1, mast = k) {
    this.mast.rotation.set(mast * 0.35, 0, -side * mast * mast * 1.86); this.mast.position.set(side * mast * 0.12, BREAK - mast * 0.25, 0.8);
    if (k > 0 && !this.holes) this.obj.add((this.holes = breach((this.hit = side)))); if (this.holes) this.holes.visible = k > 0;
  }
  /** The broken mast is cut loose, and the splinters around the hole are sawn off. */
  tidy() { this.mast.visible = false; this.holes?.removeFromParent(); this.obj.add((this.holes = breach(this.hit, true))); }
  /** For a boat that only lies there: all its wooden parts become one piece, which is much less to draw. Nothing of it moves alone after this. */
  settle(): this { join(this.obj); return this; }
  /** Wind in the sails: side = which way the sail is blown (-1..1). */
  blow(t: number, side: number) {
    this.boom.rotation.y = -side * 0.5; const puff = (a: THREE.BufferAttribute, f: Float32Array, deep: number) => { for (let i = 0; i < a.count; i++) { const u = f[i * 4 + 3]; a.setX(i, f[i * 4] + side * deep * u + Math.sin(t * 5 + f[i * 4 + 1] * 2.2 + f[i * 4 + 2]) * 0.014); } a.needsUpdate = true; };
    puff(this.cloth, this.flat, 0.42); puff(this.jib, this.jibFlat, 0.34);
  }
}
function line(p: THREE.Object3D, m: THREE.Material, a: number[], b: number[]) { const A = new THREE.Vector3(...(a as [number, number, number])), B = new THREE.Vector3(...(b as [number, number, number])), c = add(CYL(0.008, 0.008, 1, 4), m, 0, 0, 0, p); c.position.copy(A).add(B).multiplyScalar(0.5); c.scale.y = A.distanceTo(B); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.sub(A).normalize()); }
/** A three-cornered cloth in small squares, with sewn seams and (on the big one) a red star. */
function cloth(c: number[][], colour: string, star: boolean) {
  const n = 12, P: number[] = [], f: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const a = i / n, b = j / n, w = 1 - a - b; P.push(...[0, 1, 2].map((k) => c[0][k] * w + c[1][k] * b + c[2][k] * a)); U.push(b, a); f.push(...P.slice(-3), 4 * (w * b + w * a + a * b)); }
  const at = (i: number, j: number) => i * (n + 1) - (i * (i - 1)) / 2 + j; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { I.push(at(i, j), at(i, j + 1), at(i + 1, j)); if (j < n - i - 1) I.push(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
  const g = new THREE.BufferGeometry(), p = new THREE.Float32BufferAttribute(P, 3); g.setAttribute('position', p); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: canvas(colour, star), side: THREE.DoubleSide, roughness: 1 })); m.castShadow = true; m.frustumCulled = false; return { mesh: m, at: p, flat: new Float32Array(f) };
}
function canvas(colour: string, star: boolean): THREE.Texture {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d')!; g.fillStyle = colour; g.fillRect(0, 0, 256, 256); g.strokeStyle = '#8f7a5133'; g.lineWidth = 2; for (let y = 20; y < 256; y += 34) { g.beginPath(); g.moveTo(0, y); g.lineTo(256, y); g.stroke(); }
  if (star) { g.fillStyle = '#C4553A'; g.beginPath(); for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2, r = i % 2 ? 7 : i % 4 ? 15 : 27; g.lineTo(82 + Math.sin(a) * r, 256 - 78 - Math.cos(a) * r); } g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** The boat that brings what an island cannot make: seven metres, a white hull with a brick-red stripe, a small wheelhouse. The bow points to +z. */
export function supplyBoat(): THREE.Group {
  const g = grp(), K = 1.45, h = new THREE.Mesh(hull([[0, 0.3, '#3A4A50'], [0.3, 0.62, '#E9E2D0'], [0.62, 0.8, '#C4553A'], [0.8, 1, '#E9E2D0']]), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7, side: THREE.DoubleSide })); h.scale.setScalar(K); h.castShadow = true; const l = lid(); l.scale.setScalar(K); g.add(h, l);
  const b = grp(); add(BOX(1.9, 0.04, 5.4), M('#B08C5C'), 0, 0.42, -0.4, b); add(RB(1.15, 1.25, 1.2, 0.05), M('#E9E2D0'), 0, 1.05, -2.0, b); add(RB(1.35, 0.09, 1.5, 0.03), M('#2F7480'), 0, 1.72, -1.95, b); add(BOX(0.85, 0.42, 0.02), M('#5E7F88', { roughness: 0.2 }), 0, 1.3, -1.39, b); for (const x of [-0.585, 0.585]) add(BOX(0.02, 0.42, 0.7), M('#5E7F88', { roughness: 0.2 }), x, 1.3, -1.95, b); add(CYL(0.05, 0.05, 0.75, 9), M('#54524C'), 0.4, 2.05, -2.3, b); add(CYL(0.025, 0.03, 1.5, 7), M('#8F7450'), 0, 2.4, -1.7, b); for (const z of [-0.6, 0.9, 2.1]) add(TOR(0.16, 0.055, 7, 16), M('#3A3A38'), z > 2 ? 0.95 : 1.3, 0.62, z, b).rotation.y = Math.PI / 2; for (const z of [-0.6, 0.9]) add(TOR(0.16, 0.055, 7, 16), M('#3A3A38'), -1.3, 0.62, z, b).rotation.y = Math.PI / 2; g.add(bake(b)); return g;
}
