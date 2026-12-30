/** What the hero works with in front of the lighthouse: the fallen piece of the railing, the old beam and its small stone, and what is carried up the hill. */
import * as THREE from 'three';
import { HOUSE as LONG } from '../terrain/lighthouse';
import { Mason } from '../stage/mason';
import { zone } from '../stage/zone';
import { BEAM, STONE } from './lever';
import { FRONT } from './places';

const FLOOR = LONG.base + 0.03, HALF = Math.PI / 2, OLD = { grain: 'dark', tint: '#A89478' } as const;
/** Everything lies in the plan of the lighthouse: x to the left and right of the door, z away from it. */
export class Barrier {
  readonly group = new THREE.Group(); private stone: THREE.Group; private beam: THREE.Group; private small: THREE.Group;
  /** The middle of the stone, and how many quarter turns it has made. */ private x = 0.13; private turns = 0; private readonly z = FRONT + 0.36;
  constructor() {
    const { w, h, d } = STONE, m = new Mason(); m.shape(hewn(w, h, d, 0.05, 3), '#D8CBAE', new THREE.Matrix4(), 'plaster'); this.stone = m.build();
    const b = new Mason(); b.box('wood', 0, -0.045, -0.06, BEAM, 0.045, 0.06, OLD); this.beam = b.build(); const s = new Mason(); s.shape(hewn(0.24, 0.17, 0.27, 0.07, 9), '#A79C88', new THREE.Matrix4().makeTranslation(0, 0.075, 0), 'plaster'); this.small = s.build();
    const t = new Mason(), [px, pz] = this.postAt, [qx, qz] = this.spadeAt; t.box('wood', px - 0.09, FLOOR, pz - 0.09, px + 0.09, FLOOR + 1.05, pz + 0.09, OLD); for (let i = 0; i < 3; i++) t.box('wood', px - 0.12, FLOOR + 0.5 + i * 0.05, pz - 0.12, px + 0.12, FLOOR + 0.535 + i * 0.05, pz + 0.12, { tint: '#C9B283' });
    t.box('wood', qx - 0.022, FLOOR + 0.05, qz - 0.6, qx + 0.022, FLOOR + 0.094, qz + 0.4, OLD); t.box('wood', qx - 0.11, FLOOR + 0.04, qz + 0.4, qx + 0.11, FLOOR + 0.075, qz + 0.68, { tint: '#5E6668' }); this.group.add(this.stone, this.beam, this.small, t.build()); this.lie();
  }
  /** Before anybody had an idea: the beam and the small stone lie on the terrace, by the wall. */
  lie() { this.settle(); this.beam.position.set(-4.3, FLOOR + 0.05, LONG.d / 2 + 1.35); this.beam.rotation.set(0, 0.12, 0); this.small.position.set(-1.75, FLOOR, LONG.d / 2 + 2.1); this.small.rotation.y = 0.5; }
  /** A post with an old rope around it, and a spade on the ground. */
  readonly postAt: [number, number] = [-2.3, LONG.d / 2 + 2.6]; readonly spadeAt: [number, number] = [2.1, LONG.d / 2 + 1.5];
  get beamAt(): [number, number] { return [-3.1, LONG.d / 2 + 1.35]; }
  /** Where the hands press, from the stone's left edge. */
  get grip() { return this.edge - BEAM + 0.25; } get edge() { return this.x - this.wide / 2; } get at(): [number, number] { return [this.x, this.z]; }
  private get wide() { return this.turns % 2 ? STONE.h : STONE.w; } private get high() { return this.turns % 2 ? STONE.w : STONE.h; }
  private settle() { this.stone.position.set(this.x, FLOOR + this.high / 2, this.z); this.stone.rotation.z = -this.turns * HALF; }
  /** The beam goes under the stone, with the small stone `d` metres away from it; `press` = how far the hands are down (0..1), `lift` = how far the edge came up (radians). */
  set(d: number, press: number, lift = 0) {
    const tip = this.edge + 0.07, high = 0.15, rest = Math.min(0.5, Math.atan(high / d)), low = -Math.min(0.16, 0.12 / (BEAM - d)), a = rest + (low - rest) * press; this.small.position.set(this.edge - d, FLOOR, this.z + 0.02); this.small.rotation.y = 0.1;
    this.beam.rotation.set(0, Math.PI, 0); this.beam.position.set(tip, FLOOR + high + 0.045 - Math.sin(a) * (d + 0.07), this.z); this.beam.rotation.z = a; this.lean(lift);
  }
  /** How high the hands hold their end. */
  hands(d: number) { return Math.sin(Math.min(0.5, Math.atan(0.15 / d))) * (BEAM - d) + 0.15; }
  /** The stone leans over its right edge; at a quarter turn it lies on its next side. */
  lean(a: number) { const w = this.wide / 2, h = this.high / 2, c = Math.cos(a), s = Math.sin(a); this.stone.position.set(this.x + w + (-w * c + h * s), FLOOR + w * s + h * c, this.z); this.stone.rotation.z = -this.turns * HALF - a; }
  rolled() { const right = this.x + this.wide / 2; this.turns++; this.x = right + this.wide / 2; this.settle(); }
  /** The way is free, for whoever comes back later. */
  away() { while (this.turns < 2) this.rolled(); this.beam.position.set(-4.3, FLOOR + 0.05, LONG.d / 2 + 1.35); this.beam.rotation.set(0, 0.12, 0); this.small.position.set(-1.2, FLOOR, LONG.d / 2 + 1.2); }
}
/** A block of old stone: worn edges, small chips, no two corners alike. */
function hewn(w: number, h: number, d: number, worn: number, seed: number): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(w, h, d, 5, 4, 3), p = g.getAttribute('position'), v = new THREE.Vector3(), half = [w / 2, h / 2, d / 2], chip = (n: number) => { const q = Math.sin(n * 127.1 + seed * 311.7) * 43758.5453; return q - Math.floor(q); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); const a = [v.x, v.y, v.z], key = Math.round(v.x * 90) * 7 + Math.round(v.y * 90) * 131 + Math.round(v.z * 90) * 1709, edges = a.filter((q, k) => Math.abs(q) > half[k] - 1e-4).length;
    const cut = edges > 1 ? worn * (edges - 1) * (0.35 + 0.65 * chip(key)) : worn * 0.12 * chip(key + 5); a.forEach((q, k) => { if (Math.abs(q) > half[k] - 1e-4) a[k] = q - Math.sign(q) * cut * (0.5 + 0.5 * chip(key + k)); }); p.setXYZ(i, a[0], a[1], a[2]);
  }
  const flat = g.toNonIndexed(); flat.computeVertexNormals(); return flat;
}
/** What fills both arms: four new steps, the old one that broke, or the wheel for the well with its rope. */
export type Armful = 'boards' | 'step' | 'wheel';
export function armful(what: Armful): THREE.Group {
  if (what === 'wheel') { const g = new THREE.Group(), w = zone('well', (p) => p === 'wheel'), c = zone('well', (p) => p === 'coil'); w.rotation.z = Math.PI / 2; w.position.set(0, 0.34, 0); c.rotation.y = 2; g.add(c, w); g.position.set(0, 0.93, 0.4); return g; }
  const m = new Mason(), n = what === 'boards' ? 4 : 1; for (let i = 0; i < n; i++) m.box('wood', -0.38 + i * 0.012, i * 0.05, -0.14 - (i % 2) * 0.012, 0.38 + (i % 3) * 0.01, i * 0.05 + 0.045, 0.14, n > 1 ? { tint: ['#F3D9A6', '#EBCB92', '#F7E1B6', '#E8C88E'][i] } : { grain: 'dark' }); const g = m.build(); g.position.set(0, 0.98, 0.42); return g;
}
