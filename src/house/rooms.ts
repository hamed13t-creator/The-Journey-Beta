/**
 * The three rooms of the old house (scripts/art/homestead.py): floor, walls (those near the camera are cut low; the one with the front door is whole, see inside.ts), windows,
 * and the furniture of a family that left long ago. Everything here stands still; what can be used is in things.ts.
 * The rooms as they were long ago, for the memory, are built here from the same plan.
 */
import * as THREE from 'three';
import { Mason, type Paint } from '../stage/mason';
import type { Rect } from '../stage/walk';
import { clutter } from './clutter';
import { zone } from '../stage/zone';
import { FURNITURE, HOUSE, ROOMS, WALLS } from './plan';

const DARK: Paint = { grain: 'dark' }, FLOOR = '#E6DCC4';
/** Small numbers that look random but are the same in every house. */
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function buildRooms(): THREE.Group { const g = zone('homestead', (p) => p === 'body' || p === 'in'); g.add(...clutter()); return g; }
const at = (r: Rect) => new THREE.Matrix4().makeTranslation(r.x, 0, r.z);
const spot = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(sx, sy, sz));
const BALL = new THREE.SphereGeometry(1, 12, 8), TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), SOFT = softBox();

/** A rounded block for cushions and blankets. */
function softBox(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 3, 6), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 - 0.16 * (Math.abs(v.x * 2) ** 4 * Math.abs(v.z * 2) ** 4), e = 1 - 0.28 * Math.max(Math.abs(v.x * 2) ** 8, Math.abs(v.z * 2) ** 8); p.setXYZ(i, v.x * k, v.y * e, v.z * k); }
  g.computeVertexNormals(); return g;
}
function kitchen(m: Mason) {
  // the stove: a stone hearth with an iron plate; the fire door looks into the room (east)
  const s = FURNITURE.stove; m.frame(at(s));
  const STONE: Paint = { tint: '#D2C6B2', shade: 0.3 }, x0 = -s.w / 2, x1 = s.w / 2, z0 = -s.d / 2, z1 = s.d / 2;
  m.box('stone', x0, 0, z0, -0.15, 0.78, z1, STONE); m.box('stone', -0.15, 0, z0, x1, 0.78, -0.32, STONE); m.box('stone', -0.15, 0, 0.32, x1, 0.78, z1, STONE);
  m.box('stone', -0.15, 0, -0.32, x1, 0.2, 0.32, STONE); m.box('stone', -0.15, 0.66, -0.32, x1, 0.78, 0.32, STONE);
  m.box('plaster', -0.15, 0.2, -0.32, -0.14, 0.66, 0.32, { tint: '#1B1512' }); m.box('plaster', -0.14, 0.2, -0.32, x1, 0.21, 0.32, { tint: '#241C18' });
  for (const [a, b, c, d] of [[-0.36, 0.17, 0.36, 0.21], [-0.36, 0.65, 0.36, 0.69], [-0.36, 0.17, -0.32, 0.69], [0.32, 0.17, 0.36, 0.69]]) m.box('plaster', x1 - 0.01, b, a, x1 + 0.03, d, c, { tint: '#3A3B3E' });
  m.block('rock', 0, 0.78, 0, s.w + 0.1, 0.07, s.d + 0.12, { tint: '#A39C90' });
  m.block('plaster', 0.02, 0.85, -0.1, 0.62, 0.02, 0.9, { tint: '#3A3B3E' });
  m.box('stone', -s.w / 2, 0.85, 0.36, -s.w / 2 + 0.55, 2.7, s.d / 2, { tint: '#C9BDAA', shade: 0.1 });
  // the tall shelf; what stands on it, and in all the other places, comes from clutter.ts
  const f = FURNITURE.shelf; m.frame(at(f));
  for (const x of [-f.w / 2, f.w / 2]) m.block('wood', x, 0, 0, 0.05, 1.95, f.d, DARK);
  for (const y of [0.12, 0.62, 1.12, 1.62, 1.95]) m.block('wood', 0, y, 0, f.w, 0.04, f.d, DARK);
  m.block('wood', 0, 0.1, -f.d / 2 + 0.02, f.w, 1.85, 0.02, { grain: 'light', tint: '#8A755C' });
  // the bench
  const e = FURNITURE.bench; m.frame(at(e)); m.block('wood', 0, 0.4, 0, e.w, 0.05, e.d); for (const x of [-1, 1]) m.block('wood', x * (e.w / 2 - 0.12), 0, 0, 0.07, 0.4, e.d - 0.06, DARK);
  m.frame(null);
  // pans, herbs and garlic on the beam
  for (const [i, z] of [[0, -2.6], [1, -2.25]]) { m.shape(TUBE, i ? '#4A4643' : '#8A5A3A', spot(-4.8, 1.75, z, 0.13, 0.05, 0.13).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); m.block('wood', -4.8, 1.88, z, 0.03, 0.2, 0.03, DARK); }
  for (let i = 0; i < 5; i++) { const x = -0.15 - i * 0.24; m.shape(BALL, ['#7C7A45', '#8D8552', '#6F6E3E'][i % 3], spot(x, 2.12, -3.78, 0.07, 0.2, 0.06)); m.block('wood', x, 2.28, -3.78, 0.012, 0.2, 0.012, DARK); }
  m.block('wood', -4.82, 1.84, 1.6, 0.08, 0.05, 0.6, DARK);
}

/** The pieces that move stand far away in the file, each at its own place. */
function piece(part: string, x: number): THREE.Group { const g = new THREE.Group(), o = zone('homestead', (p) => p === part); o.position.x = -x; g.add(o); return g; }
/** The kitchen table: heavy, but it can be pushed. */
export function tableModel(): THREE.Group { const g = piece('table', 20), flame = new THREE.Object3D(); flame.name = 'candle'; flame.position.set(0.6, 0.92, -0.25); g.add(flame); return g; }
/** The front door: it turns around zero and opens into the room (-z). */
export const doorModel = () => piece('door', 28);
/** The broom, standing on its bristles. */
export const broomModel = () => piece('broom', 32);
/** The big wood box beside the stove, with logs in it. */
export const woodboxModel = () => piece('woodbox', 24);
function bed(m: Mason, r: Rect, blanket: string, pillow = 1) {
  m.frame(at(r));
  m.block('wood', 0, 0.16, 0, r.w, 0.14, r.d, DARK); for (const x of [-1, 1]) for (const z of [-1, 1]) m.block('wood', x * (r.w / 2 - 0.05), 0, z * (r.d / 2 - 0.05), 0.09, z < 0 ? 0.95 : 0.55, 0.09, DARK);
  m.block('wood', 0, 0.42, -r.d / 2 + 0.05, r.w - 0.1, 0.42, 0.05); m.block('wood', 0, 0.3, r.d / 2 - 0.05, r.w - 0.1, 0.2, 0.05);
  if (blanket) { m.shape(SOFT, '#D9CDB4', spot(0, 0.37, 0, r.w - 0.08, 0.2, r.d - 0.16)); m.shape(SOFT, blanket, spot(0, 0.44, r.d * 0.14, r.w + 0.02, 0.13, r.d * 0.64)); }
  if (blanket) for (let i = 0; i < pillow; i++) m.shape(SOFT, '#E9E0CC', spot((i - (pillow - 1) / 2) * 0.85, 0.52, -r.d / 2 + 0.32, 0.6, 0.16, 0.36));
  m.frame(null);
}

/** The kitchen as one sees it through the open door of the children's room: walls and a ceiling for who looks from there, the shutters closed for the night. */
export function kitchenView(): THREE.Group {
  const m = new Mason(), r = ROOMS.kitchen, x0 = r.x - r.w / 2, x1 = r.x + r.w / 2 - 0.1, z0 = r.z - r.d / 2, z1 = r.z + r.d / 2, top = HOUSE.wall, PLAIN: Paint = { tint: '#E6D8B6', shade: 0.14 }, win = WALLS[0].openings.find((o) => o.id === 'kitchen-window')!, wx = WALLS[0].ax + win.at;
  for (let z = z0, k = 0; z < z1 - 0.01; z += 0.27, k++) m.box('wood', x0, -0.03, z, x1 + 0.1, 0, Math.min(z1, z + 0.262), { tint: '#' + new THREE.Color(FLOOR).multiplyScalar(0.84 + chance(k + 80) * 0.24).getHexString() });
  m.box('plaster', x0 - 0.1, 0, z0, x0, top, z1, { ...PLAIN, skip: 'nswud' }).box('plaster', x0, 0, z0 - 0.1, x1, top, z0, { ...PLAIN, skip: 'newud' }).box('plaster', x0, 0, z1, x1, top, z1 + 0.1, { ...PLAIN, skip: 'sewud' }).box('wood', x0, top, z0, x1, top + 0.03, z1, { grain: 'dark', tint: '#A8967B', skip: 'nsewu' });
  for (const x of [x0 + 1.2, x0 + 3.4]) m.box('wood', x - 0.07, top - 0.16, z0, x + 0.07, top, z1, { ...DARK, skip: 'uns' });
  for (const x of [wx, wx + win.w / 2]) m.box('wood', x + 0.01, win.sill, z0, x + win.w / 2 - 0.01, win.top, z0 + 0.05, { grain: 'dark', tint: '#A98B60' });
  kitchen(m); const g = new THREE.Group(), table = tableModel(), box = woodboxModel(); table.position.set(FURNITURE.table.x, 0, FURNITURE.table.z); box.position.set(FURNITURE.woodbox.x, 0, FURNITURE.woodbox.z); g.add(m.build(), table, box); return g;
}

/** The children's room as it was when children slept in it: whole, tidy, and seen from inside (the walls towards us have no backs). */
export function childrensRoom(): THREE.Group {
  const m = new Mason(), r = ROOMS.children, x0 = r.x - r.w / 2, x1 = r.x + r.w / 2, z0 = r.z - r.d / 2, z1 = r.z + r.d / 2, top = HOUSE.wall, PLAIN: Paint = { tint: '#E9DCBB', shade: 0.14 };
  for (let z = z0, k = 0; z < z1 - 0.01; z += 0.27, k++) { const cut = x0 + 1.2 + chance(k) * 2.4, tone = (n: number) => '#' + new THREE.Color(FLOOR).multiplyScalar(0.86 + chance(n) * 0.24).getHexString(); m.box('wood', x0, -0.03, z, cut - 0.005, 0, Math.min(z1, z + 0.262), { tint: tone(k) }).box('wood', cut, -0.03, z, x1, 0, Math.min(z1, z + 0.262), { tint: tone(k + 40) }); }
  const [win] = WALLS[0].openings.filter((o) => o.id === 'children-window'), wx = WALLS[0].ax + win.at, door = WALLS.find((w) => w.id === 'split')!.openings[0], dz = WALLS.find((w) => w.id === 'split')!.az + door.at;
  for (const [a, b, c, d] of [[x0, wx, 0, top], [wx + win.w, x1, 0, top], [wx, wx + win.w, 0, win.sill], [wx, wx + win.w, win.top, top]]) m.box('plaster', a, c, z0 - 0.1, b, d, z0, { ...PLAIN, skip: 'nud' });
  for (const [a, b, c, d] of [[z0, dz, 0, top], [dz + door.w, z1, 0, top], [dz, dz + door.w, door.top, top]]) m.box('plaster', x0 - 0.1, c, a, x0, d, b, { ...PLAIN, skip: 'wud' });
  m.box('plaster', x1, 0, z0, x1 + 0.1, top, z1, { ...PLAIN, skip: 'nseud' }).box('plaster', x0, 0, z1, x1, top, z1 + 0.1, { ...PLAIN, skip: 'sewud' });
  for (let z = z0, k = 0; z < z1; z += 0.34, k++) m.box('wood', x0, top, z, x1, top + 0.03, z + 0.33, { grain: 'dark', tint: k % 2 ? '#B9A689' : '#A8967B', skip: 'nsewu' });      // the ceiling is there for who looks up
  for (const x of [x0 + 1, x1 - 0.9]) m.box('wood', x - 0.07, top - 0.16, z0, x + 0.07, top, z1, { ...DARK, skip: 'uns' });
  m.box('wood', wx - 0.09, win.sill - 0.07, z0 - 0.02, wx + win.w + 0.09, win.sill, z0 + 0.12, DARK).box('wood', wx - 0.1, win.top, z0 - 0.02, wx + win.w + 0.1, win.top + 0.12, z0 + 0.05, DARK);
  for (const x of [wx, wx + win.w / 2, wx + win.w]) m.box('wood', x - 0.03, win.sill, z0 - 0.02, x + 0.03, win.top, z0 + 0.04, DARK);
  for (const z of [dz, dz + door.w]) m.box('wood', x0 - 0.02, 0, z - 0.06, x0 + 0.05, door.top + 0.06, z + 0.06, DARK); m.box('wood', x0 - 0.02, door.top, dz, x0 + 0.05, door.top + 0.1, dz + door.w, DARK);
  children(m, true); const g = new THREE.Group(); g.add(m.build()); return g;
}
function children(m: Mason, young = false) {
  bed(m, FURNITURE.bedA, young ? '#A9694F' : ''); bed(m, FURNITURE.bedB, '#7F9A92');
  const c = FURNITURE.chest; m.frame(at(c)); m.block('wood', 0, 0, 0, c.w, 0.42, c.d); m.block('wood', 0, 0.42, 0, c.w + 0.04, 0.09, c.d + 0.04, DARK); for (const x of [-0.32, 0.32]) m.block('plaster', x, 0, 0.005, 0.05, 0.52, c.d + 0.05, { tint: '#5B5148' }); m.frame(null);
  // the beam over the middle of the room; the nail in it is in things.ts
  m.box('wood', 2.62, 2.42, -3.9, 2.78, 2.6, 0.2, DARK);
  // toys that nobody packed: blocks, a wooden boat, a ball of wool; drawings on the wall
  for (const [x, z, y, t] of [[2.15, -0.55, 0, '#B5523E'], [2.32, -0.42, 0, '#C99A4A'], [2.22, -0.5, 0.13, '#4E7F86']] as const) m.box('plaster', x, y, z, x + 0.13, y + 0.13, z + 0.13, { tint: t });
  m.frame(new THREE.Matrix4().makeRotationY(0.5).setPosition(1.2, 0, -1.6)); m.block('wood', 0, 0.02, 0, 0.34, 0.08, 0.13); m.block('wood', 0, 0.1, 0, 0.015, 0.3, 0.015, DARK); m.box('plaster', 0.01, 0.16, -0.004, 0.15, 0.36, 0.004, { tint: '#E9E0CC' }); m.frame(null);
  for (const [x, y, w, hgt, t] of [[1.35, 1.55, 0.34, 0.26, '#EADFC2'], [1.78, 1.72, 0.26, 0.34, '#E3D7BC'], [4.35, 1.6, 0.36, 0.28, '#EADFC2']] as const) { m.box('plaster', x, y, -3.88, x + w, y + hgt, -3.865, { tint: t }); m.box('plaster', x + 0.06, y + 0.05, -3.864, x + w * 0.6, y + hgt * 0.45, -3.86, { tint: '#5E86A0' }); m.box('plaster', x + w * 0.5, y + hgt * 0.5, -3.864, x + w * 0.62, y + hgt * 0.85, -3.86, { tint: '#B5523E' }); }
  for (const x of [2.13, 3.35]) m.shape(SOFT, '#B98E5A', spot(x, 1.5, -3.8, 0.2, 1.25, 0.1));
}

