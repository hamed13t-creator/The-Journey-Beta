// @ts-expect-error the game has no types for Node; only this test reads files
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { COUNT, cleanDay, finished, fromOld, litTheLamp, nextPart, PARTS, percent, storyOver } from '../src/firstday/day';
import { HANDS_KG, PLACES, SLIDE, STONE, TIP, effort, lifted, tries } from '../src/firstday/lever';
import { BENCH, EAVES, GATE, out } from '../src/firstday/places';
import { closed } from '../src/freedays/places';
import { path } from '../src/terrain/path';
import { Body } from '../src/terrain/body';
import { Ground } from '../src/terrain/ground';
import { gap } from '../src/terrain/heading';
import { buildLighthouse } from '../src/terrain/lighthouse';
import { unpack, type Plan } from '../src/terrain/load';
import { DOORSTEP, HOUSE_WALLS, type Spot2 } from '../src/terrain/places';

describe('the lever', () => {
  it('nobody lifts the stone with bare hands, and the beam does it for them', () => { expect(STONE.kg / 2).toBeGreaterThan(HANDS_KG * 2); expect(effort(PLACES.near)).toBeLessThan(HANDS_KG / 1.5); });
  it('near the stone it is light, near the hands it is heavy, and too near nothing moves', () => { expect(tries(PLACES.near)).toBe('good'); expect(tries(PLACES.middle)).toBe('heavy'); expect(tries(PLACES.far)).toBe('heavy'); expect(tries(10)).toBe('low'); expect(effort(120)).toBe(STONE.kg / 2); });
  it('the player starts at a wrong place, and has several right ones', () => { const all: string[] = []; for (let d = SLIDE.min; d <= SLIDE.max; d += SLIDE.step) all.push(tries(d)); expect(tries(SLIDE.start)).toBe('heavy'); expect(all.filter((k) => k === 'good').length).toBeGreaterThan(5); expect(all.join()).toMatch(/^(low,)+(good,)+(heavy,?)+$/); });
  it('what the hands win in force they lose in height', () => { for (const d of [20, 45, 90]) expect(lifted(d) * STONE.kg / 2).toBeCloseTo(70 * effort(d), 5); expect(lifted(PLACES.near)).toBeGreaterThan(TIP); });
});
describe('the days', () => {
  const at = (day: number) => ({ day });
  it('go from part to part in one order, and end', () => { const seen = []; for (let d = 0, p = nextPart(at(d)); p; p = nextPart(at(++d))) { expect(finished(at(d), p)).toBe(false); expect(finished(at(d + 1), p)).toBe(true); seen.push(p); } expect(seen).toEqual(PARTS); expect(new Set(seen).size).toBe(COUNT); expect(storyOver(at(COUNT))).toBe(true); expect(litTheLamp(at(PARTS.indexOf('star') + 1))).toBe(true); });
  it('mend a damaged save', () => { expect([-3, 2.7, 99, 'x', null, NaN].map(cleanDay)).toEqual([0, 2, COUNT, 0, 0, 0]); });
  it('go on with the same part in every older game', () => {
    const part = (day: number, first?: string) => PARTS[fromOld(day, first)];
    expect(part(0)).toBe('way'); expect(part(0, 'roof')).toBe('roof'); expect(part(1, 'roof')).toBe('way'); expect(part(9, 'tower')).toBe('roof'); expect(part(15, 'first')).toBe('home'); expect(fromOld(16, 'first')).toBe(COUNT); expect(fromOld(99, 'both')).toBe(COUNT);
    expect(part(9, 'both'), 'nobody meets the riddle before there is water').toBe('water'); expect(part(14, 'both')).toBe('mend'); expect(part(15, 'both')).toBe('voyage');
  });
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
