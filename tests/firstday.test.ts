// @ts-expect-error the game has no types for Node; only this test reads files
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EMPTY, ENOUGH, HOUSE_PLACE, NORTH, PLACES as SPOTS, bearing, centred, fits, off, onSheet, wrap } from '../src/firstday/chartrules';
import { COUNT, cleanDay, finished, fromOld, litTheLamp, nextPart, order, percent, storyOver } from '../src/firstday/day';
import { HANDS_KG, PLACES, SLIDE, STONE, TIP, effort, lifted, tries } from '../src/firstday/lever';
import { BENCH, EAVES, GATE, out } from '../src/firstday/places';
import { JOBS, newTale } from '../src/story/tale';
import { closed } from '../src/freedays/places';
import { path } from '../src/terrain/path';
import { Body } from '../src/terrain/body';
import { Ground } from '../src/terrain/ground';
import { gap } from '../src/terrain/heading';
import { buildLighthouse } from '../src/terrain/lighthouse';
import { unpack, type Plan } from '../src/terrain/load';
import { DOORSTEP, HOUSE_WALLS, LIGHTHOUSE_AT, type Spot2 } from '../src/terrain/places';

describe('the lever', () => {
  it('nobody lifts the stone with bare hands, and the beam does it for them', () => { expect(STONE.kg / 2).toBeGreaterThan(HANDS_KG * 2); expect(effort(PLACES.near)).toBeLessThan(HANDS_KG / 1.5); });
  it('near the stone it is light, near the hands it is heavy, and too near nothing moves', () => { expect(tries(PLACES.near)).toBe('good'); expect(tries(PLACES.middle)).toBe('heavy'); expect(tries(PLACES.far)).toBe('heavy'); expect(tries(10)).toBe('low'); expect(effort(120)).toBe(STONE.kg / 2); });
  it('the player starts at a wrong place, and has several right ones', () => { const all: string[] = []; for (let d = SLIDE.min; d <= SLIDE.max; d += SLIDE.step) all.push(tries(d)); expect(tries(SLIDE.start)).toBe('heavy'); expect(all.filter((k) => k === 'good').length).toBeGreaterThan(5); expect(all.join()).toMatch(/^(low,)+(good,)+(heavy,?)+$/); });
  it('what the hands win in force they lose in height', () => { for (const d of [20, 45, 90]) expect(lifted(d) * STONE.kg / 2).toBeCloseTo(70 * effort(d), 5); expect(lifted(PLACES.near)).toBeGreaterThan(TIP); });
});
describe('the map', () => {
  it('has to be turned until what lies ahead is at its upper end', () => { const way = bearing(LIGHTHOUSE_AT, HOUSE_PLACE); expect(way).toBeGreaterThan(25); expect(way).toBeLessThan(45); expect(fits(-way, way, false)).toBe(true); expect(fits(-way + 180, way, true)).toBe(false); expect(fits(-way + 20, way, true)).toBe(true); expect(fits(-way + 20, way, false)).toBe(false); expect(off(-way + 90, way)).toBeCloseTo(90); });
  it('knows its directions', () => { const o = { x: 0, z: 0 }; expect([bearing(o, { x: 0, z: -1 }), bearing(o, { x: 1, z: 0 }), bearing(o, { x: 0, z: 1 }), bearing(o, { x: -1, z: 0 })].map(Math.round)).toEqual([0, 90, 180, 270]); expect(wrap(190)).toBe(-170); expect(wrap(-540)).toBe(-180); });
  it('shows more places than anybody has to touch, all on the sheet and none on top of another', () => { expect(SPOTS.length).toBeGreaterThan(ENOUGH * 2); for (const p of SPOTS) { for (const k of onSheet(p)) { expect(k).toBeGreaterThan(0.05); expect(k).toBeLessThan(0.95); } for (const q of SPOTS) if (q !== p) expect(gap(p, q)).toBeGreaterThan(33); } });
  it('has nothing to say about the north', () => { for (const p of SPOTS) expect(p.z).toBeGreaterThan(0); });
  it('can bring any place to its middle, however it is turned', () => { for (const turn of [0, 37, 158, -90]) { const [x, y] = centred(turn, { x: 0, z: 5 }); expect(Math.abs(x)).toBeLessThan(1e-9); expect(Math.abs(y)).toBeLessThan(1e-9); } expect(centred(0, NORTH)[1]).toBeGreaterThan(0); expect(NORTH.z).toBeLessThan(EMPTY.from); });
  it('moves its signs into the middle', () => { const [x, y] = centred(0), xs = SPOTS.map((p) => onSheet(p)[0]), ys = SPOTS.map((p) => onSheet(p)[1]); expect((Math.min(...xs) + Math.max(...xs)) / 2 + x).toBeCloseTo(0.5); expect((Math.min(...ys) + Math.max(...ys)) / 2 + y).toBeCloseTo(0.5); });
});
describe('the days', () => {
  const at = (day: number, first: (typeof JOBS)[number] = 'both') => ({ day, tale: { ...newTale(), first } });
  it('have the same parts in every order, and the roof comes when the player wants it', () => {
    for (const f of JOBS) { expect([...order(f)].sort()).toEqual([...order('both')].sort()); expect(new Set(order(f)).size).toBe(COUNT); expect(order(f).indexOf('way')).toBeLessThan(order(f).indexOf('top')); expect(order(f).indexOf('below')).toBeLessThan(order(f).indexOf('bulb')); }
    expect(order('roof')[0]).toBe('roof'); expect(order('tower').indexOf('roof')).toBeGreaterThan(order('tower').indexOf('night')); expect(order('both').indexOf('roof')).toBeLessThan(order('both').indexOf('night'));
  });
  it('go from part to part and end', () => { for (const f of JOBS) { const seen = []; for (let d = 0, p = nextPart(at(d, f)); p; p = nextPart(at(++d, f))) { expect(finished(at(d, f), p)).toBe(false); expect(finished(at(d + 1, f), p)).toBe(true); seen.push(p); } expect(seen).toEqual(order(f)); expect(storyOver(at(COUNT, f))).toBe(true); expect(litTheLamp(at(order(f).indexOf('star') + 1, f))).toBe(true); } });
  it('mend a damaged save, and know the parts of the older game', () => { expect([-3, 2.7, 99, 'x', null, NaN].map(cleanDay)).toEqual([0, 2, COUNT, 0, 0, 0]); expect(nextPart(at(fromOld(0)))).toBe('way'); expect(nextPart(at(fromOld(15)))).toBe('home'); expect(fromOld(16)).toBe(COUNT); });
  it('fill the bar from 0 to 100 and never backwards', () => { const all = [...(['profile', 'favour', 'sea', 'shore', 'house'] as const).map((s) => percent(s, at(0))), ...Array.from({ length: COUNT + 1 }, (_, d) => percent('day', at(d)))]; expect(all[0]).toBe(0); expect(all.at(-1)).toBe(100); all.reduce((a, b) => { expect(b).toBeGreaterThanOrEqual(a); return b; }); });
});
describe('the ways of the first day', () => {
  const plan = JSON.parse(readFileSync('public/art/isle-plants.json', 'utf8')) as Plan, raw = readFileSync('public/art/isle-heights.bin'), g = new Ground(plan.w, plan.h, plan.x0, plan.z0, unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer)), y = plan.levels[2];
  for (const [, x, z] of plan.trees) g.addPost({ x, z, r: 0.4 }); for (const [, x, z, s] of plan.rocks) g.addPost({ x, z, r: s * 0.5 }); g.addWall({ ...HOUSE_WALLS, turn: 0, y: plan.levels[0] - 2, y1: plan.levels[0] + 4 });
  { const L = buildLighthouse(), T = Math.PI / 2; for (const o of L.decks) { const p = out(o.x, o.z); g.addDeck({ ...p, y: y + o.y, w: o.w, d: o.d, turn: T, solid: o.solid }); } for (const o of L.walls) { const p = out(o.x, o.z); g.addWall({ ...p, w: o.w, d: o.d, y: y + o.y - (o.y ? 0 : 1), y1: y + o.y1, turn: T + (o.turn ?? 0) }); } }
  const walk = (from: Spot2, way: Spot2[]) => { const b = new Body(g, from.x, from.z, g.land(from.x, from.z) + 1.5); let t = 0; for (const p of way) for (; gap(b, p) > 0.6 && t < 90; t += 1 / 60) { const d = gap(b, p); b.update(1 / 60, ((p.x - b.x) / d) * 0.85, ((p.z - b.z) / d) * 0.85); } return { b, t }; };
  for (const [name, from, to] of [['from the house to the workshop', DOORSTEP, BENCH], ['from the workshop up to the tower', BENCH, GATE], ['from the house to the tower', DOORSTEP, GATE], ['from the tower to the ladder', GATE, EAVES], ['from the house to the ladder', DOORSTEP, EAVES]] as const) it(name, () => { const way = path(g, from, new Body(g, from.x, from.z, g.land(from.x, from.z) + 1.5).y, to, closed(false)); expect(way).not.toBeNull(); const { b, t } = walk(from, way!); expect(gap(b, to)).toBeLessThan(1.8); expect(t).toBeLessThan(75); });
  it('the tower door is above the terrace steps', () => { expect(new Body(g, GATE.x, GATE.z, y + 1.5).y).toBeCloseTo(y + 1.12, 1); expect(g.shut(EAVES.x, EAVES.z, plan.levels[0])).toBe(false); });
});
