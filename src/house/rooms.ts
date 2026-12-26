/**
 * The three rooms of the old house, built from the plan: floor, walls (those near the camera are cut low), windows,
 * and the furniture of a family that left long ago. Everything here stands still; what can be used is in things.ts.
 */
import * as THREE from 'three';
import { Mason, type Paint } from '../stage/mason';
import type { Rect } from '../stage/walk';
import { FURNITURE, HATCH, HOUSE, PLACES, ROOMS, SEEN, WALLS, solids, type Wall } from './plan';

const DARK: Paint = { grain: 'dark' }, FLOOR = '#E6DCC4';
/** Small numbers that look random but are the same in every house. */
const chance = (n: number) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

export function buildRooms(): THREE.Group {
  const m = new Mason(), g = new THREE.Group();
  floor(m);
  for (const w of WALLS) wall(m, w);
  kitchen(m); children(m); grandparents(m); aged(m);
  g.add(m.build());
  return g;
}

/** Old boards of different lengths, with a dark gap between them; the hatch has its own. */
function floor(m: Mason) {
  const W = HOUSE.w / 2, D = HOUSE.d / 2, wide = 0.27, hx0 = HATCH.x - HATCH.w / 2, hx1 = HATCH.x + HATCH.w / 2;
  m.box('wood', -W, -0.06, -D, W, -0.02, D, { grain: 'dark', tint: '#4A3A2C', skip: 'nsewd' });
  for (let k = 0, z = -D; z < D - 0.01; z += wide, k++) {
    const under = z + wide > HATCH.z - HATCH.d / 2 + 0.02 && z < HATCH.z + HATCH.d / 2 - 0.02;
    let x = -W, i = 0;
    while (x < W - 0.01) {
      const len = 1.5 + chance(k * 13 + i) * 1.9, to = Math.min(W, x + len), c = new THREE.Color(FLOOR).multiplyScalar(0.8 + chance(k * 7 + i * 3) * 0.3), o: Paint = { grain: chance(k + i * 5) > 0.3 ? 'light' : 'dark', tint: '#' + c.getHexString(), skip: 'nsewd' };
      const y = chance(k * 3 + i * 11) * 0.008, put = (a: number, b: number) => { if (b - a > 0.03) m.box('wood', a + 0.006, y - 0.03, z + 0.007, b - 0.006, y, z + wide - 0.007, o); };
      if (under && x < hx1 && to > hx0) { put(x, Math.min(to, hx0)); put(Math.max(x, hx1), to); } else put(x, to);
      x = to; i++;
    }
  }
}

/** One wall with its doors and windows (also used for the house from outside). Low walls end in a board, so that the cut looks made. */
export function wall(m: Mason, w: Wall) {
  const len = Math.hypot(w.bx - w.ax, w.bz - w.az), turn = Math.atan2(-(w.bz - w.az), w.bx - w.ax), h = w.low ?? HOUSE.wall, t = HOUSE.thick / 2, inner = w.id === 'split' || w.id === 'cross';
  m.frame(new THREE.Matrix4().makeRotationY(turn).setPosition(w.ax, 0, w.az));
  const body = (a: number, b: number, y0: number, y1: number) => {
    if (b - a < 0.02 || y1 - y0 < 0.02) return;
    if (inner) { m.box('plaster', a, y0, -t * 0.8, b, y1, t * 0.8, { tint: '#D9C9A6', shade: 0.25, skip: 'd' }); return; }
    const foot = Math.min(y1, 0.62);
    if (y0 < foot) m.box('stone', a, y0, -t - 0.03, b, foot, t + 0.03, { tint: '#CFC3AE', shade: 0.3, skip: 'd' });
    if (y1 > foot) m.box('plaster', a, Math.max(y0, foot), -t, b, y1, t, { tint: '#E6D8B6', shade: 0.12, skip: 'd' });
  };
  let from = 0;
  for (const o of w.openings) {
    body(from, o.at, 0, h); body(o.at, o.at + o.w, 0, Math.min(h, o.sill)); if (h > o.top) body(o.at, o.at + o.w, o.top, h);
    from = o.at + o.w;
    if (o.kind === 'door') for (const x of [o.at, o.at + o.w]) m.box('wood', x - 0.06, 0, -t - 0.04, x + 0.06, Math.min(h + 0.06, o.top + 0.08), t + 0.04, DARK);
    else if (h > o.sill) {
      const mid = o.at + o.w / 2, y0 = o.sill, y1 = Math.min(h, o.top);
      m.box('wood', o.at - 0.09, y0 - 0.07, -t - 0.09, o.at + o.w + 0.09, y0, t + 0.12, DARK);
      if (h > o.top) { m.box('wood', o.at - 0.1, y1, -t - 0.05, o.at + o.w + 0.1, y1 + 0.13, t + 0.05, DARK); for (const x of [o.at, o.at + o.w]) m.box('wood', x - 0.05, y0, -t - 0.04, x + 0.05, y1, t + 0.04, DARK); if (o.id !== 'kitchen-window') { m.box('wood', mid - 0.025, y0, -0.03, mid + 0.025, y1, 0.03, DARK); m.box('wood', o.at, (y0 + y1) / 2 - 0.02, -0.03, o.at + o.w, (y0 + y1) / 2 + 0.02, 0.03, DARK); m.box('glass', o.at + 0.05, y0, -0.01, o.at + o.w - 0.05, y1, 0.01, { skip: 'ewud' }); } }
    }
  }
  body(from, len, 0, h);
  if (w.low) { let a = -0.1; for (const o of w.openings.filter((q) => q.kind === 'door')) { m.box('wood', a, h, -t - 0.05, o.at, h + 0.055, t + 0.05, DARK); a = o.at + o.w; } m.box('wood', a, h, -t - 0.05, len + 0.1, h + 0.055, t + 0.05, DARK); }
  else {                                                         // tall walls: posts, a rail and the beam that carries the roof
    m.box('wood', -0.1, h - 0.2, -t - 0.07, len + 0.1, h + 0.02, t + 0.09, DARK);
    for (let x = 0.05; x <= len; x += 2.45) if (!w.openings.some((o) => x > o.at - 0.15 && x < o.at + o.w + 0.15)) m.box('wood', x - 0.08, 0, t - 0.04, x + 0.08, h, t + 0.05, DARK);
  }
  m.frame(null);
}
const at = (r: Rect) => new THREE.Matrix4().makeTranslation(r.x, 0, r.z);
const spot = (x: number, y: number, z: number, sx = 1, sy = sx, sz = sx, ry = 0, rx = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, 0)), new THREE.Vector3(sx, sy, sz));
const BALL = new THREE.SphereGeometry(1, 12, 8), TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), POT = new THREE.CylinderGeometry(1, 0.82, 1, 14), SOFT = softBox();

/** A rounded block for cushions and blankets. */
function softBox(): THREE.BufferGeometry {
  const g = new THREE.BoxGeometry(1, 1, 1, 6, 3, 6), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 - 0.16 * (Math.abs(v.x * 2) ** 4 * Math.abs(v.z * 2) ** 4), e = 1 - 0.28 * Math.max(Math.abs(v.x * 2) ** 8, Math.abs(v.z * 2) ** 8); p.setXYZ(i, v.x * k, v.y * e, v.z * k); }
  g.computeVertexNormals(); return g;
}
/** Books standing on a board, from x to x + room. */
function books(m: Mason, x: number, y: number, z: number, room: number, seed: number, high = 0.24) {
  const INKS = ['#7A3B2E', '#2F5D62', '#8A6A34', '#4B5B3A', '#5A4560', '#A08A5C', '#39465C'];
  let a = x, i = 0;
  while (a < x + room - 0.05) {
    const w = 0.03 + chance(seed + i) * 0.035, hgt = high * (0.7 + chance(seed * 3 + i) * 0.35); if (chance(seed * 5 + i) > 0.9) { a += 0.08; i++; continue; }
    m.box('plaster', a, y, z - 0.09, a + w - 0.004, y + hgt, z + 0.08, { tint: INKS[Math.floor(chance(seed * 7 + i) * INKS.length)] }); a += w; i++;
  }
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
  // the tall shelf with jars, tins and the family's plates
  const f = FURNITURE.shelf; m.frame(at(f));
  for (const x of [-f.w / 2, f.w / 2]) m.block('wood', x, 0, 0, 0.05, 1.95, f.d, DARK);
  for (const y of [0.12, 0.62, 1.12, 1.62, 1.95]) m.block('wood', 0, y, 0, f.w, 0.04, f.d, DARK);
  m.block('wood', 0, 0.1, -f.d / 2 + 0.02, f.w, 1.85, 0.02, { grain: 'light', tint: '#8A755C' });
  for (let i = 0; i < 4; i++) m.shape(TUBE, ['#9FB3A2', '#B59A6A', '#A8B7B4', '#8F7F5F'][i], spot(-0.52 + i * 0.17, 0.75, 0.05, 0.06, 0.18, 0.06));
  for (let i = 0; i < 3; i++) m.shape(TUBE, ['#8E8F8C', '#A07048', '#7D8C86'][i], spot(0.28 + i * 0.15, 0.72, 0, 0.06, 0.12, 0.06));
  for (let i = 0; i < 5; i++) m.shape(TUBE, '#E5DDC8', spot(-0.5 + i * 0.09, 1.75, -0.1, 0.015, 0.22, 0.12, 0, 0).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2)));
  books(m, 0.1, 1.66, 0.02, 0.45, 5);
  // the bench
  const e = FURNITURE.bench; m.frame(at(e)); m.block('wood', 0, 0.4, 0, e.w, 0.05, e.d); for (const x of [-1, 1]) m.block('wood', x * (e.w / 2 - 0.12), 0, 0, 0.07, 0.4, e.d - 0.06, DARK);
  m.frame(null);
  // pans, herbs and garlic on the beam, a coat by the door
  for (const [i, z] of [[0, -2.6], [1, -2.25]]) { m.shape(TUBE, i ? '#4A4643' : '#8A5A3A', spot(-4.8, 1.75, z, 0.13, 0.05, 0.13).multiply(new THREE.Matrix4().makeRotationZ(Math.PI / 2))); m.block('wood', -4.8, 1.88, z, 0.03, 0.2, 0.03, DARK); }
  for (let i = 0; i < 5; i++) { const x = -0.15 - i * 0.24; m.shape(BALL, ['#7C7A45', '#8D8552', '#6F6E3E'][i % 3], spot(x, 2.12, -3.78, 0.07, 0.2, 0.06)); m.block('wood', x, 2.28, -3.78, 0.012, 0.2, 0.012, DARK); }
  m.shape(SOFT, '#6B5A48', spot(-4.8, 1.35, 1.6, 0.14, 0.95, 0.42)); m.block('wood', -4.82, 1.84, 1.6, 0.08, 0.05, 0.6, DARK);
}

/** The kitchen table: heavy, but it can be pushed. */
export function tableModel(): THREE.Group {
  const m = new Mason(), t = FURNITURE.table; m.block('wood', 0, 0.7, 0, t.w, 0.06, t.d); for (const x of [-1, 1]) for (const z of [-1, 1]) m.block('wood', x * (t.w / 2 - 0.1), 0, z * (t.d / 2 - 0.1), 0.09, 0.7, 0.09, DARK);
  m.shape(POT, '#C9BFA8', spot(0.45, 0.8, 0.12, 0.05, 0.09, 0.05)); m.shape(TUBE, '#D8CFB9', spot(0.18, 0.77, -0.18, 0.11, 0.015, 0.11)); m.shape(TUBE, '#EFE4C4', spot(0.6, 0.82, -0.25, 0.022, 0.12, 0.022)); return m.build();
}
/** The big wood box beside the stove, with logs in it. */
export function woodboxModel(): THREE.Group {
  const m = new Mason(), b = FURNITURE.woodbox; m.block('wood', 0, 0.05, 0, b.w, 0.05, b.d, DARK);
  for (const [x, z, w, d] of [[0, -b.d / 2, b.w, 0.05], [0, b.d / 2, b.w, 0.05], [-b.w / 2, 0, 0.05, b.d], [b.w / 2, 0, 0.05, b.d]]) m.block('wood', x, 0.04, z, w, 0.44, d);
  for (let i = 0; i < 9; i++) m.shape(TUBE, i % 2 ? '#80603F' : '#6B4F35', new THREE.Matrix4().makeTranslation((i % 5 - 2) * 0.2, 0.3 + (i > 4 ? 0.13 : 0), (i % 3 - 1) * 0.06).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2)).multiply(new THREE.Matrix4().makeScale(0.09, 0.85, 0.09))); return m.build();
}
function bed(m: Mason, r: Rect, blanket: string, pillow = 1) {
  m.frame(at(r));
  m.block('wood', 0, 0.16, 0, r.w, 0.14, r.d, DARK); for (const x of [-1, 1]) for (const z of [-1, 1]) m.block('wood', x * (r.w / 2 - 0.05), 0, z * (r.d / 2 - 0.05), 0.09, z < 0 ? 0.95 : 0.55, 0.09, DARK);
  m.block('wood', 0, 0.42, -r.d / 2 + 0.05, r.w - 0.1, 0.42, 0.05); m.block('wood', 0, 0.3, r.d / 2 - 0.05, r.w - 0.1, 0.2, 0.05);
  if (blanket) { m.shape(SOFT, '#D9CDB4', spot(0, 0.37, 0, r.w - 0.08, 0.2, r.d - 0.16)); m.shape(SOFT, blanket, spot(0, 0.44, r.d * 0.14, r.w + 0.02, 0.13, r.d * 0.64)); }
  if (blanket) for (let i = 0; i < pillow; i++) m.shape(SOFT, '#E9E0CC', spot((i - (pillow - 1) / 2) * 0.85, 0.52, -r.d / 2 + 0.32, 0.6, 0.16, 0.36));
  m.frame(null);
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

function grandparents(m: Mason) {
  bed(m, FURNITURE.bigbed, '#8C5F4A', 2);
  const w = FURNITURE.wardrobe; m.frame(at(w)); m.block('wood', 0, 0.08, 0, w.w, 1.0, w.d, DARK); m.block('wood', 0, 1.08, 0, w.w + 0.08, 0.06, w.d + 0.06); for (const x of [-0.27, 0.27]) { m.block('wood', x, 0.16, w.d / 2, 0.48, 0.84, 0.03); m.shape(BALL, '#A98A4A', spot(x * 0.22, 0.58, w.d / 2 + 0.03, 0.022)); }
  const d = FURNITURE.desk; m.frame(at(d)); m.block('wood', 0, 0.68, 0, d.w, 0.06, d.d); for (const x of [-1, 1]) m.block('wood', x * (d.w / 2 - 0.2), 0, 0, 0.36, 0.68, d.d - 0.08, DARK);
  m.shape(TUBE, '#5A4A3A', spot(0.6, 0.8, 0.12, 0.04, 0.11, 0.04)); m.shape(TUBE, '#A98A4A', spot(0.08, 0.77, 0.12, 0.07, 0.03, 0.07)); books(m, 0.2, 0.74, 0.2, 0.32, 21, 0.2);
  m.frame(null);
}
/** What the empty years left: cobwebs of light wood dust, fallen tiles, leaves, broken plaster. */
function aged(m: Mason) {
  // five things are gone from their places: a clean shape in the grey dust, and what lay beside it
  for (const q of Object.values(PLACES)) {
    m.frame(new THREE.Matrix4().makeRotationY(q.turn).setPosition(q.x, q.y, q.z));
    m.block('plaster', 0, 0, 0, q.w + 0.17, 0.003, q.d + 0.13, { tint: '#B9AE9A' }); m.block('wood', 0, 0.003, 0, q.w, 0.002, q.d, { tint: '#8A6340' });
  }
  const [r, pl, e, ph] = [PLACES.recipes, PLACES.plants, PLACES.engine, PLACES.photos]; m.frame(null);
  m.shape(TUBE, '#8A4B2A', spot(r.x + 0.16, r.y + 0.012, r.z + 0.05, 0.012, 0.11, 0.012, 0.5, 1.57)); m.shape(BALL, '#8E9A5A', spot(pl.x - 0.15, pl.y + 0.008, pl.z + 0.06, 0.05, 0.004, 0.022, 0.8));
  m.shape(TUBE, '#C9A03A', spot(e.x + 0.18, e.y + 0.01, e.z - 0.04, 0.009, 0.17, 0.009, 0.3, 1.57)); m.shape(BALL, '#3F7FA6', spot(SEEN.marble.x, 0.02, SEEN.marble.z, 0.02)); m.shape(BALL, '#B5523E', spot(ph.x + 0.15, ph.y + 0.006, ph.z - 0.02, 0.018, 0.005, 0.018));
  // somebody took every book from its shelf, opened it, and let it fall
  for (let i = 0; i < 24; i++) {
    const x = (chance(i * 7 + 3) - 0.5) * 9, z = (chance(i * 11 + 5) - 0.5) * 7; if (solids().some((q) => Math.abs(q.x - x) < q.w / 2 + 0.2 && Math.abs(q.z - z) < q.d / 2 + 0.2)) continue;
    const c = ['#7A3B2E', '#2F5D62', '#8A6A34', '#4B5B3A', '#39465C'][i % 5], put = new THREE.Matrix4().makeRotationY(chance(i) * 6).setPosition(x, 0.006, z);
    for (const k of [-1, 1]) { m.frame(put.clone().multiply(new THREE.Matrix4().makeRotationZ(k * 0.14)).multiply(new THREE.Matrix4().makeTranslation(k * 0.075, 0, 0))); m.block('plaster', 0, 0, 0, 0.155, 0.008, 0.23, { tint: c }); m.block('plaster', 0, 0.008, 0, 0.14, 0.018, 0.215, { tint: '#EADFC2' }); }
  }
  m.frame(null); const ck = SEEN.clock; m.shape(TUBE, '#C9CED2', spot(ck.x, ck.y, ck.z, 0.1, 0.06, 0.1).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); m.shape(TUBE, '#F6F2E6', spot(ck.x, ck.y, ck.z + 0.032, 0.082, 0.004, 0.082).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2))); m.box('plaster', ck.x - 0.004, ck.y, ck.z + 0.036, ck.x + 0.004, ck.y + 0.06, ck.z + 0.04, { tint: '#22252A' });
  for (let i = 0; i < 46; i++) { const x = (chance(i * 3) - 0.5) * 9.2, z = (chance(i * 5 + 1) - 0.5) * 7.4; m.shape(BALL, ['#7A5A34', '#5F5A33', '#8A6A3E'][i % 3], spot(x, 0.012, z, 0.035 + chance(i) * 0.03, 0.005, 0.02, chance(i * 9) * 6)); }
  for (const [x, z] of [[-2.35, -2.8], [3.45, -1.6], [1.5, 2.45]]) for (let i = 0; i < 3; i++) m.box('tiles', x + chance(x * i + 1) * 0.5, 0.005, z + chance(z * i + 2) * 0.4, x + chance(x * i + 1) * 0.5 + 0.13, 0.04, z + chance(z * i + 2) * 0.4 + 0.1);
}
