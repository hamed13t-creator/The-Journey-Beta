// @ts-expect-error the game has no types for Node; only this test reads files
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARDS, HOLE, LEAKS, LEVELS, RINGS, START, ashore, covers, drips, falls, lay, moves, pull, type Ring } from '../src/thirdday/mending';
import { DRAUGHT, LANE, MARKS, SEA, TOP, course, deadZone, drive, leeward, offWind, sail, tacked, wrap, zigzag, type Boat, type Mark } from '../src/thirdday/wind';
import { CORNERS, quarters } from '../src/thirdday/inkship';
import { LOOKOUT } from '../src/terrain/columns';
import { TO_LOOKOUT, UPHILL, toLookout } from '../src/thirdday/hill';
import { ENOUGH, Sheet } from '../src/thirdday/rubbing';
import { PIECES, STANDS, WRECK, beam, onShip } from '../src/terrain/wreck';
import { IDS, TURNED, fits } from '../src/thirdday/pieces';
import { unpack, type Plan } from '../src/terrain/load';
import { Ground } from '../src/terrain/ground';

describe('the boat on the beach', () => {
  it('nobody pulls her over sand, but over round logs she comes', () => { expect(moves(false)).toBe(false); expect(moves(true)).toBe(true); });
  it('without a log in front of her a pull changes nothing', () => { let w = pull(START); expect(w.pulled).toBe(0); while (!ashore(w)) { w = pull(w); expect(w.ready).toBe(false); w = lay(w); } expect(w.pulled).toBe(4); });
  it('only one board covers the hole and leaves room for the nails', () => { expect(BOARDS.map(covers)).toEqual(['gap', 'thin', 'good']); expect(BOARDS[1].w).toBeGreaterThan(HOLE.w); });
  it('water runs out only where it stands: a full boat shows more than a half full one', () => {
    const low = drips(LEVELS[0], []), all = drips(LEVELS[1], []); expect(low.length).toBeGreaterThan(1); expect(all.length).toBe(LEAKS.length); expect(all.length).toBeGreaterThan(low.length); expect(drips(LEVELS[1], LEAKS.map((l) => l.id))).toEqual([]);
  });
});
describe('the mast between its ropes', () => {
  it('falls away from one rope, and to a free side of two', () => { expect(falls(['bow'])).toBe(180); expect(falls(['right', 'left'])).toBe(0); expect(falls(['bow', 'stern'])).not.toBeNull(); });
  it('three ropes hold it when they pull to all sides', () => { expect(falls(['bow', 'right', 'left'])).toBeNull(); expect(falls(['bow', 'right', 'stern'])).not.toBeNull(); });
  it('whoever goes on tying ropes always comes to an end', () => { expect(falls(RINGS.map((r) => r.id) as Ring[])).toBeNull(); });
});
describe('the wind from the north', () => {
  it('no sail pulls straight into it; from the side the boat is fastest', () => { expect(drive(0)).toBe(0); expect(drive(20)).toBe(0); expect(drive(350)).toBe(0); expect(drive(90)).toBeGreaterThan(drive(180)); expect(drive(90)).toBeGreaterThan(drive(45)); expect(deadZone(true)).toBeLessThan(deadZone(false)); });
  it('a boat that points into the wind stops, and can still be turned out of it', () => { let b: Boat = { x: 0, z: 0, head: 0, speed: TOP }; for (let i = 0; i < 600; i++) b = sail(b, 0, 1 / 60); expect(b.speed).toBeLessThan(0.3); for (let i = 0; i < 240; i++) b = sail(b, 1, 1 / 60); expect(offWind(b.head)).toBeGreaterThan(60); });
  it('a boat with way on turns through the wind to the other side', () => { let b: Boat = { x: 0, z: 0, head: 50, speed: 7 }, turned = false; for (let i = 0; i < 180; i++) { const was = b.head; b = sail(b, b.head > 180 && b.head < 312 ? 0 : -1, 1 / 60); turned ||= tacked(was, b.head); } expect(turned).toBe(true); expect(wrap(b.head)).toBeLessThan(-40); expect(b.speed).toBeGreaterThan(2); });
  it('the sail hangs on the side away from the wind', () => { expect(leeward(90)).toBe(1); expect(leeward(270)).toBe(-1); });
  it('the best course to a mark in the wind is as near to the wind as it pulls', () => { const b = { x: 0, z: 0, head: 40, speed: 5 }; expect(offWind(course(b, { x: 0, z: -100, r: 5 }))).toBe(48); expect(course(b, { x: 100, z: 0, r: 5 })).toBeCloseTo(90); });
});
describe('around the island', () => {
  const plan = JSON.parse(readFileSync('public/art/isle-plants.json', 'utf8')) as Plan, raw = readFileSync('public/art/isle-heights.bin'), g = new Ground(plan.w, plan.h, plan.x0, plan.z0, unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer));
  const deep = (x: number, z: number) => g.land(x, z) < -DRAUGHT && plan.rocks.every(([, a, b, s]) => g.land(a, b) > 0 || Math.hypot(a - x, b - z) > s * 0.62 + 1);
  const voyage = (easy: boolean) => {
    let b: Boat = { x: -21, z: 118, head: 170, speed: 2 }, t = 0, tacks = 0, way = 0, hits = 0; const times: number[] = [];
    for (const m of MARKS) { for (; Math.hypot(b.x - m.x, b.z - m.z) > m.r && t < 400; t += 1 / 30) { const was = b; b = sail(b, Math.max(-1, Math.min(1, wrap(zigzag(b, m, easy) - b.head) / 12)), 1 / 30, easy); if (tacked(was.head, b.head)) tacks++; way += Math.hypot(b.x - was.x, b.z - was.z); if (!deep(b.x, b.z)) hits++; } times.push(Math.round(t)); } return { t, tacks, way, hits, times, b };
  };
  it('a good sailor comes to the north in two minutes, with a zigzag up the east side, and never touches a rock', () => { for (const easy of [true, false]) { const v = voyage(easy); expect(v.t).toBeLessThan(150); expect(v.tacks).toBeGreaterThan(3); expect(v.hits).toBe(0); } });
  it('the lane and the marks lie in deep water and inside the sea of the game', () => { for (const m of MARKS as Mark[]) { expect(deep(m.x, m.z)).toBe(true); expect(m.x).toBeLessThan(SEA.x1); } for (let z = -190; z < 140; z += 5) for (const x of [LANE.x0, LANE.x1]) expect(deep(x, z), `${x} ${z}`).toBe(true); });
});
describe('on the north side', () => {
  it('a line from post to post takes the short way, and any order closes the ring', () => {
    expect(quarters(null, 'bow')).toEqual([]); expect(quarters('stern', 'left')).toEqual([0]); expect(quarters('stern', 'right')).toEqual([3]); expect(quarters('left', 'right')).toEqual([1, 2]);
    for (const a of CORNERS) for (const b of CORNERS) if (a !== b) expect(quarters(a, b).length).toBe(Math.min(...[1, 3].includes(Math.abs(CORNERS.indexOf(a) - CORNERS.indexOf(b))) ? [1] : [2]));
  });
  it('every piece of the boards fits in one gap and one way only, and ends where the standing half begins', () => {
    for (const id of IDS) { expect(TURNED[id] % 4).not.toBe(0); for (const gap of IDS) for (let t = 0; t < 4; t++) expect(fits(id, t, gap)).toBe(id === gap && t === 0); for (const [row, , end] of PIECES[id]) expect(STANDS.find((q) => q[0] === row)![1]).toBe(end); }
  });
  it('the ship is widest before her middle, narrow at the bow, and lies where the plan says', () => { expect(beam(0.42)).toBeCloseTo(WRECK.wide); expect(beam(1)).toBe(0); expect(beam(0)).toBeLessThan(beam(0.3)); expect(onShip(0, 0)).toEqual({ x: WRECK.x, z: WRECK.z }); const bow = onShip(0, WRECK.long); expect(Math.hypot(bow.x - WRECK.x, bow.z - WRECK.z)).toBeCloseTo(WRECK.long); expect(bow.z).toBeLessThan(WRECK.z); });
  it('rubbing over every line of the paper is enough, one line is not', () => { const one = new Sheet(); for (let x = 0; x <= 1; x += 0.02) one.rub(x, 0.5, 0.085); expect(one.part).toBeGreaterThan(0.08); expect(one.part).toBeLessThan(0.2); const all = new Sheet(); for (let y = 0.05; y < 1; y += 0.14) for (let x = 0; x <= 1; x += 0.02) all.rub(x, y, 0.085); expect(all.part).toBeGreaterThan(ENOUGH); });
  it('whoever stands beside the steps is led around them, and up from the front', () => {
    const inside = (p: { x: number; z: number }) => p.x > 18.8 && p.x < 22.1 && Math.abs(p.z - LOOKOUT.z) < 1.5;
    for (const at of [{ x: 20, z: -162 }, { x: 20, z: -155 }, { x: 24, z: -158.6 }, { x: 24, z: -159.4 }, { x: 16, z: -159 }, { x: 9, z: -166 }]) { const way = [at, ...toLookout(at, true)], foot = way[way.length - 2]; expect(foot.x).toBeLessThan(18.8); expect(foot.z).toBeCloseTo(LOOKOUT.z, 0); for (let i = 1; i < way.length - 1; i++) for (let k = 0; k <= 1; k += 0.05) expect(inside({ x: way[i - 1].x + (way[i].x - way[i - 1].x) * k, z: way[i - 1].z + (way[i].z - way[i - 1].z) * k }), JSON.stringify(at)).toBe(false); }
    expect(toLookout({ x: 19.5, z: -158.6 }, false)).toHaveLength(1);
  });
  it('somebody can walk from the beach to the columns and on to the steps', () => {
    const plan = JSON.parse(readFileSync('public/art/isle-plants.json', 'utf8')) as Plan, raw = readFileSync('public/art/isle-heights.bin'), g = new Ground(plan.w, plan.h, plan.x0, plan.z0, unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer));
    for (const way of [UPHILL, TO_LOOKOUT]) way.slice(1).forEach((b, i) => { const a = way[i], n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.5); for (let k = 0; k <= n; k++) { const x = a.x + ((b.x - a.x) * k) / n, z = a.z + ((b.z - a.z) * k) / n; expect(g.land(x, z), `${x} ${z}`).toBeGreaterThan(0.2); expect(Math.hypot(...g.rise(x, z))).toBeLessThan(0.85); } });
  });
});
