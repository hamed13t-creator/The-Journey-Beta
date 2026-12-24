/**
 * The old house of the grandparents as it stands on the island, and the old pier with the family's sailing boat.
 * The house is made from the same plan as the rooms inside, so every door, window and hole in the roof is in its place.
 */
import * as THREE from 'three';
import { Sailboat } from '../crossing/sailboat';
import { DRIPS, type DripId } from '../house/leaks';
import { FURNITURE, HOUSE, WALLS } from '../house/plan';
import { wall } from '../house/rooms';
import { Mason, type Paint } from '../stage/mason';
import { partOf } from '../stage/village';
import { BOX, CYL, M, RB, TOR, add, bake, drop, grp, hash } from './kit';
import { SEA_Y, TOP } from './land';
import type { RepairId } from '../story/repairs';
import { HOME, N, idx, type Level, type Terrain } from './world';

/** People are about half their size on the island, and so is the house. */
export const SCALE = 0.46;
/** The middle of the house: moved a little to the east, so that the door meets the path from the pier. */
const MID = { x: HOME.x + HOME.w - HOUSE.w * SCALE / 2 - 0.02, z: HOME.z + HOME.d / 2 };
/** The roof of the kit, made to fit: over the walls by half a metre, and lower than it was. */
const ROOF = { y: HOUSE.wall + 0.02, span: 0.9, high: 0.6, long: 0.93 };
/** The three places where the rain comes in, until somebody repairs them. */
export const HOLES: DripId[] = DRIPS.map((d) => d.id);
/** The height of the tiles over a place in the house (metres). */
export const roofAt = (z: number) => ROOF.y + ROOF.high * (6 - (6.78 / 4.98) * (Math.abs(z) / ROOF.span));
const DARK: Paint = { grain: 'dark' };

export class Homestead {
  readonly group = new THREE.Group();
  private door = new THREE.Group(); private want = 0; private opened: (() => void) | null = null;
  private away = 0; private drift = 0;
  private boat = new Sailboat().furl(); private berth: THREE.Vector3;
  /** `done`: the roof is tight and the pier is whole once they were repaired. */
  constructor(t: Terrain, done: RepairId[] = []) {
    const house = new THREE.Group(); house.name = 'home'; house.scale.setScalar(SCALE);
    house.position.set(MID.x - N / 2, TOP[t.h[idx(HOME.x, HOME.z)] as Level] + 0.03, MID.z - N / 2);
    house.add(oldHouse(done.includes('roof') ? [] : HOLES), this.door);
    this.door.add(partOf('door', '#C9A67E')); this.door.position.set(-HOUSE.w / 2 + 1.42, 0, HOUSE.d / 2 + 0.02); this.door.scale.set(0.95, 1, 1);
    const p = pier(done.includes('port')), bx = t.boat % N, bz = (t.boat / N) | 0; p.name = 'pier'; p.position.set(bx + 0.5 - N / 2, 0, bz + 0.1 - N / 2);
    this.berth = new THREE.Vector3(p.position.x + 0.98, SEA_Y + 0.05, p.position.z + 3.05);
    this.boat.obj.name = 'sailboat'; this.boat.obj.scale.setScalar(SCALE); this.boat.blow(0, 0.25);
    this.group.add(house, p, this.boat.obj); this.tick(0, 0);
  }
  /** 0 = the boat drifts away from the pier, 1 = it is tied up. */
  moor(k: number, now = false) { this.away = 1 - k; if (now) this.drift = this.away; }
  /** 1 = wide open; less when it is stuck and only gives a little. */
  open(done: () => void, k = 1) { this.want = -1.45 * k; this.opened = done; }
  /** The boat rocks at its ropes, and a door that was pushed swings. True while one of them still moves. */
  tick(time: number, dt: number): boolean {
    const b = this.boat.obj; this.drift += (this.away - this.drift) * (1 - Math.exp(-2.4 * dt)); b.position.set(this.berth.x + this.drift * 0.55, this.berth.y + Math.sin(time * 1.3) * 0.018, this.berth.z + this.drift * 1.25 + Math.sin(time * 0.7) * 0.02); b.rotation.set(Math.sin(time * 0.9 + 1) * 0.015, 0.05 - this.drift * 0.32, Math.sin(time * 1.1) * 0.035);
    const pulled = Math.abs(this.away - this.drift) > 0.01, left = this.want - this.door.rotation.y; if (Math.abs(left) < 0.01) { this.opened?.(); this.opened = null; return pulled; }
    this.door.rotation.y += Math.sign(left) * Math.min(Math.abs(left), Math.max(0.12, Math.abs(left)) * 1.9 * dt); return true;      // stiff hinges: slower at the end
  }
  dispose() { drop(this.group); }
}

/** A hole in the roof with a ragged edge, over every place where the rain comes in. */
function hole(p: THREE.Vector3, open: DripId[]): boolean {
  return DRIPS.some((d) => { if (!open.includes(d.id)) return false; const a = Math.atan2(p.z - d.z, p.x - d.x), r = (d.id === 'fast' ? 0.85 : d.id === 'steady' ? 0.68 : 0.52) * (1 + 0.28 * Math.sin(a * 3 + d.x) + 0.15 * Math.sin(a * 7)); return Math.hypot(p.x - d.x, p.z - d.z) < r; });
}

/** The house from outside in real metres, with its garden wall plants; the 3D view and the repairs show the same one. */
export function oldHouse(open: DripId[] = HOLES, gap: (p: THREE.Vector3) => boolean = () => false): THREE.Group {
  const m = new Mason(), W = HOUSE.w / 2, D = HOUSE.d / 2, H = HOUSE.wall;
  for (const w of WALLS) if (w.id !== 'split' && w.id !== 'cross') wall(m, { ...w, low: undefined });
  m.box('stone', -W - 0.16, -0.5, -D - 0.16, W + 0.16, 0.03, D + 0.16, { tint: '#B9AE9B', skip: 'd' });
  m.box('plaster', -W + 0.3, 0.03, -D + 0.3, W - 0.3, H - 0.05, D - 0.4, { tint: '#17110D', skip: 'd' });          // it is dark behind the windows
  // the roof, its gables, and the rafters that show where the tiles are gone
  m.part('roof', 0, ROOF.y, 0, Math.PI / 2, [ROOF.span, ROOF.high, ROOF.long], '#A9CDB6', (p) => hole(p, open) || gap(p));
  for (const s of [-1, 1]) m.part('gable', s * (W - 0.1), ROOF.y, 0, (s * Math.PI) / 2, [ROOF.span * 1.03, ROOF.high * 0.99, 1], '#E6D8B6');

  m.shape(prism(2 * W - 0.5, D - 0.15, roofAt(0) - ROOF.y - 0.42), '#1A130E', new THREE.Matrix4().makeTranslation(0, ROOF.y, 0));
  for (const d of DRIPS.filter((q) => open.includes(q.id))) { const s = Math.sign(d.z); for (const x of [-0.55, 0, 0.55]) m.beam(d.x + x, roofAt(d.z - 1) - 0.12, d.z - s, d.x + x, roofAt(d.z + s) - 0.12, d.z + s, 0.09, 0.12, DARK); }
  // timber on the corners, a stone step, the chimney over the stove
  for (const x of [-W, W]) for (const z of [-D, D]) m.block('wood', x, 0, z, 0.3, H + 0.05, 0.3, DARK);
  m.block('stone', -3.08, -0.12, D + 0.52, 1.7, 0.14, 0.75, { tint: '#CDC3B2' });
  m.part('chimney', FURNITURE.stove.x + 0.15, 3.5, FURNITURE.stove.z, 0, [0.95, 1.05, 1.1], '#CFC5B5');
  // shutters: one still closed, one hangs crooked
  m.part('shutters', -1.05, 0.08, D - 0.03, 0, [0.72, 0.8, 0.8], '#8FB0A8');
  m.frame(new THREE.Matrix4().makeRotationZ(-0.1).setPosition(1.85, 0.2, D - 0.03)); m.part('shutters', 0, 0, 0, 0, [0.78, 0.8, 0.8], '#8FB0A8'); m.frame(null);
  // what the garden did in the empty years
  for (const [n, x, y, z, turn, s] of [['vine1', 3.55, 2.35, D + 0.13, 0, 1.15], ['vine1', 4.4, 1.9, D + 0.12, 0, 0.95], ['vine1', -4.5, 2.2, D + 0.13, 0, 0.8], ['vine1', W + 0.14, 2.3, 2.6, Math.PI / 2, 1.2], ['vine1', W + 0.14, 2.0, -1.4, Math.PI / 2, 1.3], ['vine1', W + 0.14, 2.45, -2.7, Math.PI / 2, 1.0]] as const) m.part(n, x, y, z, turn, s, '#C9D3A8');
  m.part('crate', -1.95, 0, D + 0.45, 0.4, 0.6, '#C9B59A'); m.part('crate', -1.25, 0, D + 0.42, -0.2, 0.5, '#BCA88C');
  return m.build();
}
/** The dark room under the roof: a ridge along x, `half` deep on both sides. */
function prism(long: number, half: number, high: number): THREE.BufferGeometry {
  const x = long / 2, P = [[-x, 0, half], [x, 0, half], [x, high, 0], [-x, high, 0], [x, 0, -half], [-x, 0, -half]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2].flatMap((i) => P[i]), 3)); g.computeVertexNormals(); return g;
}

/** Four metres of old boards on posts. It begins on the beach and ends in deep water. Two boards are gone until the pier is repaired; then new ones shine between the old, and a red flag calls the supply boat. */
function pier(whole: boolean): THREE.Group {
  const g = grp(), y = 0.36, long = 4.3, dark = M('#5E4630');
  for (let i = 0, z = 0; z < long; i++, z += 0.17) {
    const fresh = [5, 9, 13, 17].includes(i); if (!whole && (i === 9 || i === 17)) continue;
    const b = add(RB(0.92 + hash(i) * 0.1, 0.04, 0.145, 0.012), M(whole && fresh ? '#D9B77C' : ['#9A7C5A', '#8C6E4E', '#A48866', '#7F664B'][Math.floor(hash(i * 3) * 4)]), (hash(i * 5) - 0.5) * 0.05, y + hash(i * 7) * 0.012, z + 0.08, g); b.rotation.y = (hash(i * 11) - 0.5) * 0.09; if (i === 18) b.rotation.z = 0.14;
  }
  for (const x of [-0.36, 0.36]) add(BOX(0.07, 0.07, long), dark, x, y - 0.055, long / 2, g);
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const tall = i === 4 || (i === 2 && s > 0) ? 0.34 : 0.1, p = add(CYL(0.05, 0.06, 1.1 + tall, 8), dark, s * 0.47, y + tall / 2 - 0.5, 0.35 + i * 0.95, g); p.rotation.z = (hash(i * 7 + s) - 0.5) * 0.09; }
  for (const z of [2.25, 4.15]) for (const k of [0, 1]) add(TOR(0.066, 0.014, 5, 12), M('#C9B283'), 0.47, y + 0.17 + k * 0.03, z, g).rotation.x = Math.PI / 2;        // the ropes of the boat
  for (const [z, to] of [[2.25, 2.1], [4.15, 4.0]]) { const r = add(CYL(0.009, 0.009, 0.36, 5), M('#C9B283'), 0.63, y + 0.13, (z + to) / 2, g); r.rotation.z = 1.35; }
  for (let k = 0; k < 3; k++) add(TOR(0.1 - k * 0.012, 0.018, 5, 14), M('#C9B283'), -0.25, y + 0.045 + k * 0.026, 3.5, g).rotation.x = Math.PI / 2;
  add(CYL(0.025, 0.03, 1.15, 7), dark, -0.45, y + 0.5, 0.3, g); add(BOX(0.24, 0.03, 0.03), dark, -0.35, y + 1.05, 0.3, g); add(BOX(0.09, 0.13, 0.09), M('#6B6A66'), -0.26, y + 0.94, 0.3, g);        // an old lantern, long out
  if (whole) { add(CYL(0.018, 0.026, 1.9, 7), M('#B08A5C'), -0.46, y + 0.9, 4.05, g); add(BOX(0.42, 0.26, 0.012), M('#C4493A'), -0.24, y + 1.68, 4.05, g).rotation.y = 0.12; for (const s of [-1, 1]) add(CYL(0.055, 0.06, 1.15, 8), M('#C99F66'), s * 0.47, y - 0.48, 1.8, g); }
  return bake(g) as THREE.Group;
}
