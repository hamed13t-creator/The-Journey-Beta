/** The cabinet of the big light: the battery at its foot, and over it the board with the fuses, the dials, the red switch, and more wires than anybody can count. */
import * as THREE from 'three';
import { BOX, CYL, M, TOR, add, bake, grp } from '../../island/kit';
import { chance } from '../../stage/outdoors';

const W = 0.96, H = 1.62, D = 0.34, LOW = 0.5;
const COLOURS = ['#C4553A', '#3E7FA0', '#E0A53A', '#2F2A26', '#5F8F5A', '#D9CFB8'];
type P3 = [number, number, number];
/** Two rows of screws, one over and one under the fuses. */
const N = 12, screw = (i: number): P3 => [-0.36 + (i % N) * (0.72 / (N - 1)), i < N ? 1.36 : 0.74, -0.1];
export class Cupboard {
  readonly obj = grp(); private doors = [-1, 1].map((s) => grp((s * W) / 2, 0, D / 2)); private loose = grp(); private laid = grp(); private lever = grp(W / 2 + 0.05, 1.16, 0);
  /** With its back to the wall; `turn` = where it looks. */
  constructor(x: number, z: number, y: number, turn: number) {
    const g = this.obj, coat = M('#6E8C80', { roughness: 0.55, metalness: 0.2 }), dark = M('#5F776D', { roughness: 0.7 }), brass = M('#B08A45', { roughness: 0.35, metalness: 0.6 }), white = M('#E9E4D6', { roughness: 0.3 }), iron = M('#3E3B38', { roughness: 0.6, metalness: 0.3 }), box = grp(); g.position.set(x, y, z); g.rotation.y = turn;
    // the box of iron, on four feet, with a cable that goes down to the lamp and one that comes in from the wind wheel
    add(BOX(W, H, 0.03), dark, 0, 0.08 + H / 2, -D / 2, box); for (const s of [-1, 1]) { add(BOX(0.03, H, D), coat, (s * W) / 2, 0.08 + H / 2, 0, box); add(BOX(W + 0.06, 0.035, D + 0.04), coat, 0, 0.08 + (s > 0 ? H : 0), 0, box); for (const k of [-1, 1]) add(BOX(0.06, 0.08, 0.06), iron, s * (W / 2 - 0.05), 0.04, k * (D / 2 - 0.05), box); } add(BOX(W, 0.025, D - 0.04), coat, 0, LOW, 0, box);
    add(BOX(0.84, 0.98, 0.02), M('#9A7448'), 0, 1.13, -D / 2 + 0.03, box); for (const s of [-1, 1]) { add(CYL(0.028, 0.028, 0.5, 8), iron, s * 0.3, 0.08 + H + 0.25, -0.08, box); add(TOR(0.036, 0.01, 5, 12), brass, s * 0.3, 0.12 + H, -0.08, box).rotation.x = Math.PI / 2; }
    // two batteries in wooden trays
    for (const s of [-1, 1]) { add(BOX(0.38, 0.27, 0.22), M('#2C3438', { roughness: 0.5 }), s * 0.22, 0.24, 0, box); add(BOX(0.42, 0.06, 0.26), M('#8F6B42'), s * 0.22, 0.13, 0, box); for (const k of [-1, 1]) { add(CYL(0.02, 0.022, 0.04, 8), brass, s * 0.22 + k * 0.13, 0.395, 0.03, box); add(BOX(0.06, 0.008, 0.05), M(k < 0 ? '#C4553A' : '#3E7FA0'), s * 0.22 + k * 0.13, 0.379, 0.03, box); } }
    // on the board: screws in two rows, six fuses, two dials, name plates
    const strip = (yy: number) => add(BOX(0.8, 0.07, 0.03), white, 0, yy, -0.125, box); strip(1.36); strip(0.74); for (let i = 0; i < N * 2; i++) { const [a, b, c] = screw(i); add(CYL(0.013, 0.015, 0.022, 8), brass, a, b, c, box).rotation.x = Math.PI / 2; }
    for (let i = 0; i < 6; i++) { add(CYL(0.026, 0.03, 0.06, 12), white, -0.34 + i * 0.085, 1.03, -0.11, box).rotation.x = Math.PI / 2; add(CYL(0.016, 0.016, 0.02, 10), brass, -0.34 + i * 0.085, 1.03, -0.075, box).rotation.x = Math.PI / 2; add(BOX(0.05, 0.02, 0.004), M('#F4EAD0'), -0.34 + i * 0.085, 0.975, -0.135, box); }
    for (const s of [-1, 1]) { add(CYL(0.085, 0.085, 0.05, 20), iron, s * 0.13, 1.55, -0.11, box).rotation.x = Math.PI / 2; add(CYL(0.07, 0.07, 0.006, 20), M('#F4EFE0', { roughness: 0.2 }), s * 0.13, 1.55, -0.083, box).rotation.x = Math.PI / 2; add(TOR(0.078, 0.008, 6, 24), brass, s * 0.13, 1.55, -0.084, box); add(BOX(0.006, 0.06, 0.004), M('#C4553A'), s * 0.13 - 0.015, 1.565, -0.078, box).rotation.z = 0.6; }
    add(BOX(0.03, 0.26, 0.18), white, W / 2 + 0.02, 1.16, 0, box); for (const k of [-1, 1]) add(CYL(0.012, 0.012, 0.012, 6), brass, W / 2 + 0.036, 1.16 + k * 0.1, 0, box).rotation.z = Math.PI / 2; bake(box); add(CYL(0.03, 0.03, 0.03, 12), iron, 0, 0, 0, this.lever).rotation.z = Math.PI / 2; add(CYL(0.009, 0.009, 0.1, 6), iron, 0.02, 0.05, 0, this.lever); add(CYL(0.02, 0.016, 0.07, 10), M('#C4553A', { roughness: 0.4 }), 0.02, 0.12, 0, this.lever); bake(this.lever); this.flip(true);
    this.doors.forEach((d, i) => { const s = i ? -1 : 1, w = W / 2; add(BOX(w - 0.008, H - 0.03, 0.022), coat, (s * w) / 2, 0.08 + H / 2, 0.012, d); add(BOX(w - 0.1, H - 0.18, 0.01), M('#7C9A8D', { roughness: 0.55, metalness: 0.2 }), (s * w) / 2, 0.08 + H / 2, 0.026, d); for (const yy of [0.35, 1.4]) add(CYL(0.014, 0.014, 0.1, 8), iron, 0, yy, 0.02, d); add(BOX(0.025, 0.14, 0.035), brass, s * (w - 0.05), 0.95, 0.045, d); bake(d); });
    // the wires: as somebody has shuffled them, and as they belong
    for (let i = 0; i < 26; i++) this.loose.add(this.tangled(i)); for (let i = 0; i < N; i++) { const [a, b, c] = screw(i), [e, f] = screw(i + N), side = i < N / 2 ? -1 : 1, lane = side * (0.41 - (side < 0 ? i : N - 1 - i) * 0.007), k = c + 0.02; this.laid.add(this.wire(i, [[a, b, c], [a, b - 0.07, k], [lane, 1.27, k], [lane, 1.0, k], [lane, 0.84, k], [e, f + 0.07, k], [e, f, c]])); }
    for (const [i, s] of [-1, 1].entries()) for (const q of [this.loose, this.laid]) q.add(this.wire(i, [[s * 0.22 - 0.13, 0.41, 0.03], [s * 0.2 - 0.1, 0.47, 0.1], [s * 0.3, 0.56, 0.02], [s * 0.36, 0.74, -0.1]], 0.012));
    bake(this.loose); bake(this.laid); this.laid.visible = false; g.add(box, this.lever, ...this.doors, this.loose, this.laid); g.traverse((o) => { o.receiveShadow = true; });
  }
  private wire(c: number, p: P3[], thick = 0.0075) { const t = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map((q) => new THREE.Vector3(...q))), 18, thick, 5); t.userData.own = true; return new THREE.Mesh(t, M(COLOURS[c % COLOURS.length], { roughness: 0.6 })); }
  /** From a screw across everything else to a wrong one, with a loop that hangs out of the box. */
  private tangled(i: number) {
    const a = screw(i % (N * 2)), b = screw((i * 7 + 5) % (N * 2)), r = (k: number) => chance(i * 5 + k) - 0.5, out = 0.02 + chance(i * 3) * 0.17, mid = (k: number): P3 => [a[0] + (b[0] - a[0]) * k + r(k * 10) * 0.34, a[1] + (b[1] - a[1]) * k - 0.12 - chance(i + k * 9) * 0.2, out * (1 - Math.abs(k - 0.5)) + r(k * 7) * 0.05];
    return this.wire(i, [a, [a[0], a[1] - 0.05, a[2] + 0.05], mid(0.3), mid(0.55), mid(0.8), [b[0], b[1] - 0.05, b[2] + 0.05], b]);
  }
  /** 0 = shut, 1 = wide open. */
  open(k: number) { this.doors[0].rotation.y = -2.1 * k; this.doors[1].rotation.y = 2.1 * k; }
  /** The red switch on its side. */
  flip(on: boolean) { this.lever.rotation.x = on ? 0.45 : 2.6; }
  /** Every wire is where it belongs. */
  tidy() { this.loose.visible = false; this.laid.visible = true; }
}
