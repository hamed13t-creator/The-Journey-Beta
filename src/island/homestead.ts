/**
 * The old house of the grandparents as it stands on the island.
 * The house and the rooms inside are one building (scripts/art/homestead.py), so every door, window and hole in the roof is in its place.
 */
import * as THREE from 'three';
import { DRIPS, type DripId } from '../house/leaks';
import { HOUSE } from '../house/plan';
import { Mason } from '../stage/mason';
import { zone } from '../stage/zone';

/** The slope of the roof; scripts/art/homestead.py lays the tiles on it. */
const ROOF = { y: HOUSE.wall + 0.02, span: 0.9, high: 0.6 };
/** The three places where the rain comes in, until somebody repairs them. */
export const HOLES: DripId[] = DRIPS.map((d) => d.id);
/** The height of the tiles over a place in the house (metres). */
export const roofAt = (z: number) => ROOF.y + ROOF.high * (6 - (6.78 / 4.98) * (Math.abs(z) / ROOF.span));

/** The house from outside in real metres, with its garden wall plants; the 3D view and the repairs show the same one. `open` = where the rain comes in, `gap` = where the roof is being mended. */
export function oldHouse(open: DripId[] = HOLES, gap?: (p: THREE.Vector3) => boolean): THREE.Group {
  const m = new Mason(), W = HOUSE.w / 2, D = HOUSE.d / 2, H = HOUSE.wall, roof = (p: string) => p === 'tiles' || HOLES.includes(p as DripId);
  m.box('plaster', -W + 0.3, 0.03, -D + 0.3, W - 0.3, H - 0.25, D - 0.4, { tint: '#17110D', skip: 'd' });          // it is dark behind the windows and under the roof
  m.shape(prism(2 * W - 0.5, D - 0.4, roofAt(0) - ROOF.y - 0.42), '#1A130E', new THREE.Matrix4().makeTranslation(0, ROOF.y - 0.1, 0));
  // what the garden did in the empty years
  for (const [n, x, y, z, turn, s] of [['vine1', 3.55, 2.15, D + 0.13, 0, 1.05], ['vine1', 4.4, 1.9, D + 0.12, 0, 0.95], ['vine1', -4.5, 2.2, D + 0.13, 0, 0.8], ['vine1', W + 0.14, 2.3, 2.6, Math.PI / 2, 1.2], ['vine1', W + 0.14, 2.0, -1.4, Math.PI / 2, 1.3], ['vine1', W + 0.14, 2.45, -2.7, Math.PI / 2, 1.0]] as const) m.part(n, x, y, z, turn, s, '#C9D3A8');
  const g = m.build(); g.add(zone('homestead', (p) => p === 'body' || p === 'out' || (roof(p) && !open.includes(p as DripId)), gap && ((p, part) => roof(part) && gap(p)))); return g;
}
/** The dark room under the roof: a ridge along x, `half` deep on both sides. */
function prism(long: number, half: number, high: number): THREE.BufferGeometry {
  const x = long / 2, P = [[-x, 0, half], [x, 0, half], [x, high, 0], [-x, high, 0], [x, 0, -half], [-x, 0, -half]], g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3, 4, 5, 3, 4, 3, 2].flatMap((i) => P[i]), 3)); g.computeVertexNormals(); return g;
}
