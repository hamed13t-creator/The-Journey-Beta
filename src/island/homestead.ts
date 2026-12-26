/**
 * The old house of the grandparents as it stands on the island.
 * The house is made from the same plan as the rooms inside, so every door, window and hole in the roof is in its place.
 */
import * as THREE from 'three';
import { DRIPS, type DripId } from '../house/leaks';
import { FURNITURE, HOUSE, WALLS } from '../house/plan';
import { wall } from '../house/rooms';
import { Mason, type Paint } from '../stage/mason';

/** The roof of the kit, made to fit: over the walls by half a metre, and lower than it was. */
const ROOF = { y: HOUSE.wall + 0.02, span: 0.9, high: 0.6, long: 0.93 };
/** The three places where the rain comes in, until somebody repairs them. */
export const HOLES: DripId[] = DRIPS.map((d) => d.id);
/** The height of the tiles over a place in the house (metres). */
export const roofAt = (z: number) => ROOF.y + ROOF.high * (6 - (6.78 / 4.98) * (Math.abs(z) / ROOF.span));
const DARK: Paint = { grain: 'dark' };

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
