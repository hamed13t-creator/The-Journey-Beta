/** What the tower is built of: a round wall that is open to the player, floors of boards, two stairs, and the glass room at the top. */
import * as THREE from 'three';
import { BOX, CYL, M, SPH, TOR, add, bake, grp } from '../../island/kit';
import { Mason } from '../../stage/mason';
import { chance } from '../../stage/outdoors';
import { partOf } from '../../stage/village';
import { FLOORS, GALLERY, HOLE, R, STAIR, STOREY, TOP, inHole, onStairs, spot } from './plan';
import { CRACK, GOOD, RISES } from './rules';

const RAD = Math.PI / 180, THICK = 0.36, FROM = 68, TO = 292, SEGS = 28, H = FLOORS[2], OPEN = -0.7;
const tone = (k: number, c: string, low = 0.8) => '#' + new THREE.Color(c).multiplyScalar(low + chance(k) * (1 - low + 0.08)).getHexString();
/** A place at the wall: x runs along it, z goes out. */
export const wallAt = (deg: number, r = R, y = 0) => new THREE.Matrix4().makeRotationY(deg * RAD).setPosition(...((p) => [p[0], y, p[1]] as const)(spot(deg, r)));
/** The two windows, and how high they sit above their floor. */
export const WINDOWS = [{ deg: 140, storey: 0 }, { deg: 140, storey: 1 }].map((w) => ({ ...w, y0: FLOORS[w.storey] + 1.75, y1: FLOORS[w.storey] + 2.6 }));

/** `front` is the near half of the landing: it can be opened, so that the player sees the stairs under it. */
export function buildTower(): { house: THREE.Group; front: THREE.Group } {
  const m = new Mason(), step = (TO - FROM) / SEGS, w = 2 * (R + THICK) * Math.tan((step * RAD) / 2) + 0.01;
  // the wall, in upright strips, with holes for its windows and the crack
  for (let i = 0; i < SEGS; i++) {
    const deg = FROM + (i + 0.5) * step, gaps = WINDOWS.filter((q) => Math.abs(q.deg - deg) < step).map((q) => [q.y0, q.y1]); let y = 0; m.frame(wallAt(deg)); const skip = (i ? 'w' : '') + (i < SEGS - 1 ? 'e' : '');
    // bare stone at the foot of every floor, old whitewash above it
    for (const [a, b] of [...gaps, [H, H]]) { for (let y0 = y; y0 < a - 0.01; ) { const base = Math.floor(y0 / STOREY + 0.001) * STOREY, foot = y0 < base + 0.5, top = Math.min(a, foot ? base + 0.5 : base + STOREY); m.box(foot ? 'stone' : 'plaster', -w / 2, y0, 0, w / 2, top, THICK, { tint: foot ? tone(i * 7 + y0 * 3, '#FFF4DE', 0.92) : tone(i * 11 + y0 * 5, '#F4ECDA', 0.94), skip, shade: foot ? 0 : 0.1 }); y0 = top; } y = b; }
  }
  for (const q of WINDOWS) { const f = wallAt(q.deg, R - 0.03); m.frame(f); const h = w + 0.04; for (const y of [q.y0 - 0.07, q.y1]) m.box('wood', -h, y, -0.05, h, y + 0.08, THICK + 0.05, { grain: 'dark' }); for (const x of [-h, h - 0.08]) m.box('wood', x, q.y0, -0.03, x + 0.08, q.y1, THICK, { grain: 'dark' }); m.box('wood', -0.02, q.y0, 0.1, 0.02, q.y1, 0.14, { grain: 'dark' }); m.box('wood', -h, (q.y0 + q.y1) / 2 - 0.02, 0.1, h, (q.y0 + q.y1) / 2 + 0.02, 0.14, { grain: 'dark' }); }
  m.frame(null);
  // floors: stone below, boards above, with an opening where the stairs come up
  floor(m, 'rock', 0, R + 0.02, () => true, 0.42); floor(m, 'wood', FLOORS[1], R + 0.02, (x, z) => z < OPEN && !inHole(x, z), 0.2); floor(m, 'wood', FLOORS[2], R - 0.02, (x, z) => !inHole(x, z), 0.2); floor(m, 'rock', FLOORS[2] - 0.02, GALLERY, (x, z) => Math.hypot(x, z) > R - 0.05, 0.4);
  const near = new Mason(); floor(near, 'wood', FLOORS[1], R + 0.02, (x, z) => z >= OPEN && !inHole(x, z), 0.2);
  for (const f of [1, 2]) for (const x of [-1.05, 0, 1.05]) { const d = Math.sqrt(R * R - x * x) - 0.02, y = FLOORS[f] - 0.17, back = x < -0.4 || x === 0 ? -HOLE.in + 0.02 : -d, o = { grain: 'dark', tint: '#F2DDBB' } as const; if (f === 1) { near.beam(x, y, d - 0.05, x, y, OPEN, 0.13, 0.18, o); m.beam(x, y, OPEN, x, y, back, 0.13, 0.18, o); } else m.beam(x, y, d - 0.05, x, y, back, 0.13, 0.18, o); }
  // the stairs: boards that sit in the wall and on a beam at their inner end; the upper ones of the first stair are gone
  for (const s of [0, 1]) for (let k = 1; k < RISES; k++) { if (s === 0 && k > GOOD) { stump(m, k); continue; } board(m, s, k); }
  for (const s of [0, 1]) for (let k = 0; k < RISES; k++) { if (s === 0 && k > GOOD) continue; const a = onStairs(k, s), b = onStairs(k + 1, s), [ax, az] = inner(k), [bx, bz] = inner(k + 1); m.beam(ax, a.y - 0.11, az, bx, b.y - 0.11, bz, 0.06, 0.18, { grain: 'dark', tint: '#F2DDBB' }); }
  return { house: m.build(), front: near.build() };
}
const inner = (k: number) => spot(STAIR.from + k * STAIR.turn, STAIR.r - STAIR.wide / 2 + 0.05);
/** One step, `k` rises above the floor of its storey. */
export function board(m: Mason, storey: number, k: number, o: { y?: number; deg?: number; deep?: number; tint?: string } = {}) {
  const at = onStairs(k, storey), deg = o.deg ?? STAIR.from + k * STAIR.turn, y = o.y ?? at.y, d = (o.deep ?? 0.3) / 2; m.frame(wallAt(deg, STAIR.r)); m.box('wood', -d, y - 0.045, -STAIR.wide / 2, d, y, STAIR.wide / 2 + 0.16, { tint: o.tint ?? tone(k * 5 + storey * 40, '#F0D9B0'), grain: 'light' }); m.frame(null);
}
/** What is left of a step: a splinter in the wall. */
function stump(m: Mason, k: number) { m.frame(wallAt(STAIR.from + k * STAIR.turn, R).multiply(new THREE.Matrix4().makeRotationX(0.25))); const l = 0.1 + chance(k) * 0.16; m.box('wood', -0.13, onStairs(k, 0).y - 0.05, -l, 0.05 + chance(k * 3) * 0.08, onStairs(k, 0).y, 0.05, { grain: 'dark' }); m.frame(null); }

/** A round floor in rows, cut where `keep` says no. */
function floor(m: Mason, s: 'wood' | 'rock', y: number, r: number, keep: (x: number, z: number) => boolean, row: number) {
  for (let i = 0, z = -r; z < r; i++, z += row) {
    const mid = z + row / 2; let from: number | null = null; const put = (a: number, b: number) => { if (b - a < 0.06) return; const cut = s === 'rock' ? 0.7 : 9; for (let x = a, k = 0; x < b - 0.01; k++) { const e = Math.min(b, x + cut * (0.8 + chance(i * 5 + k) * 0.4)); m.box(s, x + 0.004, y - (s === 'rock' ? 0.06 : 0.05), z + 0.004, e - 0.004, y, z + row - 0.004, { tint: s === 'rock' ? tone(i * 3 + k, '#D8CDB8', 0.8) : tone(i * 3 + y, '#E2C79C', 0.76) }); x = e; } };
    for (let x = -r; x <= r + 0.03; x += 0.03) { const on = Math.hypot(x, mid) < r && keep(x, mid); if (on && from === null) from = x; if (!on && from !== null) { put(from, x); from = null; } }
  }
}

/** The glass room: posts, a low wall, the green dome with its ball, and the railing of the gallery. */
export function glassRoom(): THREE.Group {
  const g = grp(0, FLOORS[2], 0), dome = M('#76B49C'), trim = M('#C2E2D6'), iron = M('#3D4A46'), brass = M('#C9A24C'), white = M('#EEE7D8');
  for (let i = 0; i < 8; i++) { const [x, z] = spot(22.5 + i * 45, R - 0.08); add(CYL(0.035, 0.035, 2.3, 8), trim, x, 1.15, z, g); }
  for (let i = 1; i < 8; i++) { const q = grp(0, 0, 0, g); q.rotation.y = i * 45 * RAD; const d = (R - 0.08) * Math.cos(22.5 * RAD), w = 2 * (R - 0.08) * Math.sin(22.5 * RAD); add(BOX(w, 0.5, 0.1), white, 0, 0.25, d, q); add(BOX(w, 0.05, 0.14), trim, 0, 0.52, d, q); add(BOX(w, 0.03, 0.03), trim, 0, 1.4, d, q); }
  for (let i = 0; i < 8; i++) { const q = grp(0, 0, 0, g); q.rotation.y = i * 45 * RAD; const d = (R - 0.08) * Math.cos(22.5 * RAD); add(BOX(2 * (R - 0.08) * Math.sin(22.5 * RAD) + 0.06, 0.1, 0.12), trim, 0, 2.3, d, q); }
  add(CYL(R + 0.24, R + 0.16, 0.18, 28), M('#7FB09C'), 0, 2.42, 0, g); const cap = new THREE.SphereGeometry(R + 0.14, 28, 10, 0, Math.PI * 2, 0, Math.PI / 2); cap.scale(1, 0.62, 1); cap.userData.own = true; add(cap, dome, 0, 2.5, 0, g); const under = add(CYL(R + 0.1, R + 0.1, 0.02, 28), white, 0, 2.33, 0, g); under.castShadow = false; const tip = 2.5 + (R + 0.14) * 0.62; add(SPH(0.2, 12, 8), brass, 0, tip + 0.1, 0, g); add(CYL(0.014, 0.014, 0.9, 5), iron, 0, tip + 0.7, 0, g);
  for (let i = 0; i < 18; i++) { const [x, z] = spot(i * 20 + 10, GALLERY - 0.07); add(CYL(0.014, 0.014, 0.95, 6), iron, x, 0.47, z, g); } for (const [y, t] of [[0.95, 0.024], [0.5, 0.012]]) add(TOR(GALLERY - 0.07, t, 6, 48), iron, 0, y, 0, g).rotation.x = Math.PI / 2;
  add(CYL(0.34, 0.46, 0.95, 14), M('#5E8F80'), 0, 0.475, 0, g); add(CYL(0.5, 0.5, 0.06, 16), brass, 0, 0.97, 0, g);          // the pillar of the lamp
  bake(g); return g;
}
/** The tower from outside, plaster with brick at its foot and under the gallery: only for pictures from far away. */
export function shell(): THREE.Mesh {
  const g = new THREE.CylinderGeometry(R + THICK + 0.05, R + THICK + 0.3, H, 32, 24, true), c = new Float32Array(g.attributes.position.count * 3), k = new THREE.Color(); g.translate(0, H / 2, 0); g.userData.own = true;
  for (let i = 0; i < g.attributes.position.count; i++) { const y = g.attributes.position.getY(i) / H; k.set(y < 0.1 || y > 0.93 ? '#C98E70' : '#EEE7D8').multiplyScalar(0.92 + chance(i) * 0.1).toArray(c, i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }));
}

/** Things that stand around (those of the landing by themselves): the door, the bundle of boards, an old trunk with bottles, a bucket, a chair that nobody took away. */
export function furniture(): { below: THREE.Group; landing: THREE.Group } {
  const g = grp(), landing = grp(), m = new Mason(), up = new Mason(), door = partOf('door', '#C9A67E'), [dx, dz] = spot(276, R - 0.02); door.position.set(dx, 0, dz); door.rotation.y = Math.PI / 2 + 0.12; g.add(door);
  { const [x, z] = spot(92, 1.62); up.block('wood', x, FLOORS[1], z, 0.55, 0.42, 0.42, { grain: 'dark', tint: '#C9A67E' }); up.block('wood', x, FLOORS[1] + 0.42, z, 0.6, 0.06, 0.47, { grain: 'dark' }); }
  { const [x, z] = spot(84, 1.75); m.part('crate', x, 0, z, 0.4, 0.55); } g.add(m.build()); 
  const t = grp(), [bx, bz] = spot(285, 1.55), lay = (g: THREE.BufferGeometry, tint: string, y: number, turn = 0) => up.shape(g, tint, new THREE.Matrix4().makeRotationX(turn).setPosition(bx, FLOORS[1] + y, bz)); lay(CYL(0.15, 0.11, 0.24, 14), '#A9BDB6', 0.12); lay(CYL(0.13, 0.13, 0.02, 14), '#FFFFFF', 0.235); lay(TOR(0.14, 0.008, 5, 16), '#6E7577', 0.26, 1.2); landing.add(up.build());
  const coil = grp(...((p) => [p[0], 0, p[1]] as [number, number, number])(spot(352, 1.75)), t); for (let i = 0; i < 4; i++) add(TOR(0.17, 0.02, 6, 18), M('#D2B983'), 0, 0.03 + i * 0.035, 0, coil).rotation.x = Math.PI / 2;
  bake(t); g.add(t); return { below: g, landing };
}
const CRACK_LONG = 1.2;
/** The crack in the wall of the landing: a jagged dark line, and behind it the sky. */
export function crack(): THREE.Mesh {
  const s = new THREE.Shape(), n = 9, y0 = 0, y1 = CRACK_LONG; const side = (i: number, k: number) => Math.sin(i * 2.3) * 0.085 + k * (0.012 + 0.032 * Math.sin((i / n) * Math.PI)); s.moveTo(side(0, 0), y0); for (let i = 1; i <= n; i++) s.lineTo(side(i, 1), y0 + ((y1 - y0) * i) / n); for (let i = n; i > 0; i--) s.lineTo(side(i, -1), y0 + ((y1 - y0) * i) / n);
  const g = new THREE.ShapeGeometry(s); g.userData.own = true; const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#D9E6EA', side: THREE.DoubleSide })); o.applyMatrix4(wallAt(CRACK, R - 0.06, FLOORS[1] + 0.85)); return o;
}
export { TOP };
