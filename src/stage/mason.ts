/**
 * The mason: puts boxes, planks and kit parts together and gives back one mesh per material, with the painted textures
 * lying the right way on every side (metres, so stones and boards have the same size everywhere).
 */
import * as THREE from 'three';
import { pieces, stuff, type PartName, type Stuff } from './village';

interface Heap { P: number[]; N: number[]; U: number[]; C: number[]; I: number[] }
/** Metres that one picture covers on a wall. */
const SPAN: Record<Stuff, number> = { stone: 2, plaster: 3, rock: 2, tiles: 2, lime: 3, brick: 1.2, wood: 2.2, glass: 1, vine: 1, boat: 2.6, sail: 1 };
/** The strips of the wood picture (top to bottom): light boards, dark boards. */
const STRIP = { light: [0.015, 0.29], dark: [0.325, 0.6] };
export interface Paint { tint?: string; /** Darker at the foot, like a corner that gets little light. */ shade?: number; grain?: 'light' | 'dark'; /** Leave out sides that nobody sees: any of n s e w u d. */ skip?: string }

const FACES: { k: string; n: [number, number, number]; c: [number, number, number][] }[] = [
  { k: 'e', n: [1, 0, 0], c: [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]] }, { k: 'w', n: [-1, 0, 0], c: [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]] },
  { k: 'u', n: [0, 1, 0], c: [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]] }, { k: 'd', n: [0, -1, 0], c: [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]] },
  { k: 's', n: [0, 0, 1], c: [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]] }, { k: 'n', n: [0, 0, -1], c: [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]] },
];

/** Bleached by the sun: the painted pictures of the kit are darker and warmer than walls by the sea. */
const PALE: Partial<Record<Stuff, [number, number, number]>> = { plaster: [1.32, 1.3, 1.36], stone: [1.36, 1.24, 1.12] };
export class Mason {
  private heaps = new Map<Stuff, Heap>();
  private m = new THREE.Matrix4(); private nm = new THREE.Matrix3(); private seed = 1;
  private heap(s: Stuff): Heap { let h = this.heaps.get(s); if (!h) { h = { P: [], N: [], U: [], C: [], I: [] }; this.heaps.set(s, h); } return h; }
  /** Everything after this is placed by `at` (null = the plain floor plan). */
  frame(at: THREE.Matrix4 | null): this { this.m.copy(at ?? new THREE.Matrix4()); this.nm.getNormalMatrix(this.m); return this; }
  private rnd() { this.seed = (this.seed * 16807) % 2147483647; return this.seed / 2147483647; }

  /** A box between two corners. */
  box(s: Stuff, x0: number, y0: number, z0: number, x1: number, y1: number, z1: number, o: Paint = {}): this {
    const h = this.heap(s), c = new THREE.Color(o.tint ?? '#FFFFFF'), size = [x1 - x0, y1 - y0, z1 - z0], v = new THREE.Vector3(), off = this.rnd(), vary = s === 'wood' ? 0.88 + this.rnd() * 0.2 : 1;
    const long = size.indexOf(Math.max(...size)), strip = STRIP[o.grain ?? 'light'];
    for (const f of FACES) {
      if (o.skip?.includes(f.k)) continue;
      const base = h.P.length / 3, ax = f.n[0] ? 2 : 0, ay = f.n[1] ? 2 : 1;                       // the two directions of this side
      for (const k of f.c) {
        const p = [x0 + k[0] * size[0], y0 + k[1] * size[1], z0 + k[2] * size[2]];
        v.set(p[0], p[1], p[2]).applyMatrix4(this.m); h.P.push(v.x, v.y, v.z);
        v.set(...f.n).applyMatrix3(this.nm).normalize(); h.N.push(v.x, v.y, v.z);
        if (s === 'wood') {                                                                          // boards: the grain runs along the longest side
          const along = long === ax || long === ay ? long : ax, over = along === ax ? ay : ax, w = Math.min(1, size[over] / 0.7), a = strip[0] + (strip[1] - strip[0]) * (1 - w) * off;
          h.U.push(p[along] / SPAN.wood + off * 7, a + (strip[1] - strip[0]) * w * k[over]);
        } else if (s === 'rock') h.U.push(p[ax] / SPAN.rock + off, 1 - 0.4 * Math.min(1, (p[ay] - [x0, y0, z0][ay]) / 1.05));   // the squared stones at the bottom of the picture
        else h.U.push(p[ax] / SPAN[s], -p[ay] / SPAN[s]);
        const dark = vary * (o.shade ? 1 - o.shade * (1 - k[1]) : 1); h.C.push(c.r * dark, c.g * dark, c.b * dark);
      }
      h.I.push(base, base + 1, base + 2, base, base + 2, base + 3);
    }
    return this;
  }
  /** A box by its middle on the ground and its size. */
  block(s: Stuff, x: number, y: number, z: number, w: number, hgt: number, d: number, o?: Paint): this { return this.box(s, x - w / 2, y, z - d / 2, x + w / 2, y + hgt, z + d / 2, o); }
  /** A plank or beam between two points. */
  beam(ax: number, ay: number, az: number, bx: number, by: number, bz: number, w: number, hgt: number, o?: Paint): this {
    const a = new THREE.Vector3(ax, ay, az), b = new THREE.Vector3(bx, by, bz), keep = this.m.clone(), q = new THREE.Quaternion(), dir = b.clone().sub(a), len = dir.length();
    dir.normalize(); const up = Math.abs(dir.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    q.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dir, up.clone().sub(dir.clone().multiplyScalar(up.dot(dir))).normalize(), dir.clone().cross(up).normalize()));
    this.frame(keep.clone().multiply(new THREE.Matrix4().compose(a, q, new THREE.Vector3(1, 1, 1))));
    this.box('wood', 0, -hgt / 2, -w / 2, len, hgt / 2, w / 2, { grain: 'dark', ...o }); this.frame(keep); return this;
  }
  /** A part of the building kit. `gone` leaves pieces out, by the middle of each triangle: that is how a roof gets its holes. */
  part(n: PartName, x: number, y: number, z: number, turn = 0, scale: number | [number, number, number] = 1, tint = '#FFFFFF', gone?: (middle: THREE.Vector3) => boolean): this {
    const s = Array.isArray(scale) ? scale : [scale, scale, scale], at = this.m.clone().multiply(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), turn), new THREE.Vector3(s[0], s[1], s[2]))), nm = new THREE.Matrix3().getNormalMatrix(at), v = new THREE.Vector3(), c = new THREE.Color(tint);
    for (const { mat, geo } of pieces(n)) {
      const h = this.heap(mat), base = h.P.length / 3, p = geo.attributes.position, q = geo.attributes.normal, u = geo.attributes.uv, ix = geo.getIndex()!;
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(at); h.P.push(v.x, v.y, v.z); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); h.N.push(v.x, v.y, v.z); h.U.push(u.getX(i), u.getY(i)); h.C.push(c.r, c.g, c.b); }
      const flip = s[0] * s[1] * s[2] < 0; for (let i = 0; i < ix.count; i += 3) { const [a, b, d] = [ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)]; if (gone) { v.set(0, 0, 0); for (const q of [a, b, d]) for (const k of [0, 1, 2]) v.setComponent(k, v.getComponent(k) + h.P[(base + q) * 3 + k] / 3); if (gone(v)) continue; } h.I.push(base + a, base + (flip ? d : b), base + (flip ? b : d)); }
    }
    return this;
  }
  /** Any smooth shape in a plain colour, drawn with the plaster picture so that it needs no material of its own. */
  shape(g: THREE.BufferGeometry, tint: string, at: THREE.Matrix4, s: Stuff = 'plaster'): this {
    const h = this.heap(s), base = h.P.length / 3, m = this.m.clone().multiply(at), nm = new THREE.Matrix3().getNormalMatrix(m), v = new THREE.Vector3(), c = new THREE.Color(tint), p = g.attributes.position, q = g.attributes.normal;
    for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); h.P.push(v.x, v.y, v.z); h.U.push(v.x / 3 + v.y / 5, v.z / 3 - v.y / 3); v.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); h.N.push(v.x, v.y, v.z); h.C.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) h.I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) h.I.push(base + i);
    return this;
  }
  /** One mesh per material; `pale` = for how long it has stood in the sun (1 = many years, 2 = for ever). */
  build(shadow = true, pale = 0): THREE.Group {
    const g = new THREE.Group();
    for (const [s, h] of this.heaps) {
      const k = pale && PALE[s]; if (k) for (let i = 0; i < h.C.length; i++) h.C[i] *= k[i % 3] ** pale;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(h.P, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(h.N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(h.U, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(h.C, 3));
      geo.setIndex(h.I); geo.computeBoundingSphere(); geo.userData.own = true;
      const m = new THREE.Mesh(geo, stuff(s)); m.name = s; m.castShadow = shadow && s !== 'glass'; m.receiveShadow = true; g.add(m);
    }
    return g;
  }
}
