/** What the hero sees with closed eyes: from post to post a line, and from the lines a whole ship, as she once was. Drawn in light over the old ribs. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { WRECK, beam, onShip } from '../terrain/wreck';

/** The posts at which the player pulls the line, around the ship. */
export const CORNERS = ['stern', 'left', 'bow', 'right'] as const; export type Corner = (typeof CORNERS)[number];
/** Where it goes on from the last corner to this one: the quarters of the ring, the short way around. Pure. */
export function quarters(last: Corner | null, to: Corner): number[] {
  if (!last || last === to) return []; const a = CORNERS.indexOf(last), n = (CORNERS.indexOf(to) - a + 4) % 4; return n === 3 ? [(a + 3) % 4] : Array.from({ length: n }, (_, i) => (a + i) % 4);
}
const LONG = WRECK.long, own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; }, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Line = { mesh: THREE.Mesh; n: number };
export class InkShip {
  readonly group = new THREE.Group(); private ring: Line[]; private rest: Line[];  private pale = new THREE.MeshBasicMaterial({ color: '#FFF4D2', transparent: true, opacity: 0.95, depthWrite: false, toneMapped: false, fog: false }); private sail = new THREE.MeshBasicMaterial({ color: '#FFF4D2', transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, toneMapped: false, fog: false });
  constructor(plan: THREE.Matrix4, foot: number) {
    this.group.matrixAutoUpdate = false; this.group.matrix.copy(plan); const deck = (u: number) => foot + 1.75 + (2 * u - 1) ** 2 * 1.1, side = (u: number, s: number, up = 0) => V(s * (beam(u) + 0.12 + up * 0.12), deck(u) + up, u * LONG), curve = (s: number, a: number, b: number, up = 0) => Array.from({ length: 13 }, (_, i) => side(Math.min(0.995, a + ((b - a) * i) / 12), s, up)), back = (up: number) => [side(0, -1, up), side(0, 1, up)];
    // the ring runs from the stern over her left side to the bow, and home over the right side
    this.ring = [[V(0, deck(0), 0), ...curve(1, 0, 0.5)], curve(1, 0.5, 1), curve(-1, 1, 0.5), [...curve(-1, 0.5, 0), V(0, deck(0), 0)]].map((p) => this.one(this.tube(p, 0.07))); /** The hull, and each mast with its sails: every one of them is drawn in one go. */ const parts: THREE.BufferGeometry[][] = [[]], cloth: THREE.BufferGeometry[] = [], L = (p: THREE.Vector3[], r = 0.05) => void parts[parts.length - 1].push(this.tube(p, r));
    for (const s of [1, -1]) { L(curve(s, 0, 1, -0.75)); L(curve(s, 0, 0.3, 1.1)); } L(back(1.1)); for (const u of [0, 0.3]) for (const s of [1, -1]) L([side(u, s), side(u, s, 1.1)]); L([V(0, deck(1), LONG), V(0, deck(1) + 1.7, LONG + 4.4)], 0.08); L([V(0, foot - 0.2, 0.2), V(0, foot - 0.4, LONG * 0.8), V(0, deck(1), LONG)]);
    const masts: [number, number, number][] = [[0.2, 9, 2.5], [0.5, 12.5, 3.3], [0.78, 10.5, 2.8]], tops: THREE.Vector3[] = [];
    for (const [u, h, w] of masts) {
      parts.push([]); const z = u * LONG, top = V(0, deck(u) + h, z); tops.push(top); L([V(0, deck(u) - 1.2, z), top], 0.09); for (const s of [1, -1]) L([top, side(u - 0.03, s)], 0.03);
      for (const [a, b, k] of [[0.1, 0.52, 1], [0.57, 0.9, 0.76]]) { const y0 = deck(u) + h * a, y1 = deck(u) + h * b, W = w * k, belly = 0.9 * k, at = (i: number, j: number) => V((i * 2 - 1) * W * (1 - j * 0.12), y0 + (y1 - y0) * j, z + 0.15 + Math.sin(j * Math.PI) * belly * (0.6 + 0.4 * Math.sin(i * Math.PI))); L([at(0, 1), at(1, 1)], 0.075); L(Array.from({ length: 9 }, (_, i) => at(i / 8, 0))); for (const i of [0, 1]) L(Array.from({ length: 9 }, (_, j) => at(i, j / 8))); cloth.push(this.sheet(at)); }
    }
    L([tops[2], V(0, deck(1) + 1.7, LONG + 4.4)], 0.03); L([tops[2], tops[1], tops[0], side(0, 0, 1.1)], 0.03); this.rest = parts.map((g) => this.one(mergeGeometries(g))); const sails = new THREE.Mesh(own(mergeGeometries(cloth)), this.sail); sails.renderOrder = 5; this.group.add(...this.ring.map((q) => q.mesh), ...this.rest.map((q) => q.mesh), sails); this.group.visible = false;
  }
  private tube(p: THREE.Vector3[], r: number): THREE.BufferGeometry { const straight = p.length < 5, path = straight ? new THREE.CurvePath<THREE.Vector3>() : new THREE.CatmullRomCurve3(p); if (straight) for (let i = 1; i < p.length; i++) (path as THREE.CurvePath<THREE.Vector3>).add(new THREE.LineCurve3(p[i - 1], p[i])); return new THREE.TubeGeometry(path as THREE.Curve<THREE.Vector3>, straight ? (p.length - 1) * 8 : 40, r, 5); }
  private one(g: THREE.BufferGeometry): Line { const mesh = new THREE.Mesh(own(g), this.pale); mesh.renderOrder = 6; mesh.visible = false; return { mesh, n: g.index!.count }; }
  private sheet(at: (i: number, j: number) => THREE.Vector3): THREE.BufferGeometry { const g = new THREE.PlaneGeometry(1, 1, 8, 8), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const v = at(p.getX(i) + 0.5, p.getY(i) + 0.5); p.setXYZ(i, v.x, v.y, v.z); } return g; }
  private pull(q: Line, k: number, back = false) { this.group.visible = true; q.mesh.visible = k > 0; const n = Math.round((q.n * k) / 30) * 30; q.mesh.geometry.setDrawRange(back ? q.n - n : 0, n); }
  /** A quarter of the ring, drawn as far as `k` (0..1); `back` = from its other end. */
  quarter(i: number, k: number, back = false) { this.pull(this.ring[i], k, back); }
  /** Everything else rises out of the ring: rails, masts, sails. */
  rise(k: number) { const n = this.rest.length; this.rest.forEach((q, i) => this.pull(q, Math.max(0, Math.min(1, k * (1 + n * 0.25) - i * 0.25)))); this.sail.opacity = Math.max(0, k - 0.6) * 0.75; }
  fade(k: number) { this.pale.opacity = 0.95 * (1 - k); this.sail.opacity = 0.3 * (1 - k); if (k >= 1) this.group.visible = false; }
  /** Where the hand takes the line, on the island. */
  static corner(c: Corner, foot: number): THREE.Vector3 { const u = c === 'stern' ? 0.02 : c === 'bow' ? 1 : 0.5, p = onShip(c === 'left' ? -beam(u) : c === 'right' ? beam(u) : 0, u * LONG); return V(p.x, foot + 1.5, p.z); }
}
