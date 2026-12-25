// @ts-expect-error the game has no types for Node; only this test reads files
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CREST, HIT, OVER, ROPE, WAVE, WHOLE, WRECKED, blow, pull, slack, swell } from '../src/landing/rules';
import { Body } from '../src/terrain/body';
import { Ground } from '../src/terrain/ground';
import { aim, around, gap, onward, through } from '../src/terrain/heading';
import { unpack, type Plan } from '../src/terrain/load';
import { between, DAY, STORM } from '../src/terrain/mood';
import { DOORSTEP, HOME_WAY, HOUSE_AT, HOUSE_WALLS, PIER } from '../src/terrain/places';

describe('the rope', () => {
  it('three pulls are enough for whoever waits for the wave', () => { const t = WAVE / 4; expect(slack(swell(t))).toBe(true); expect([0, 1, 2].reduce((s, k) => s + pull(swell(t + k * WAVE)), 0)).toBeGreaterThanOrEqual(ROPE); });
  it('nobody can fail: against every wave it takes twelve pulls', () => { let least = 9; for (let t = 0; t < WAVE; t += 0.05) least = Math.min(least, pull(swell(t))); expect(Math.ceil(ROPE / least)).toBe(12); });
});
describe('the great wave', () => {
  it('begins with a whole boat and ends with a broken one, without a jump', () => {
    expect(blow(0)).toEqual(WHOLE); expect(blow(OVER + 1)).toEqual(WRECKED); let was = blow(0); for (let t = 0; t <= OVER + 0.1; t += 1 / 60) { const b = blow(t); for (const k of ['in', 'up', 'list', 'hurt'] as const) expect(Math.abs(b[k] - was[k])).toBeLessThan(0.14); was = b; }
  });
  it('lifts the boat first, and breaks it only at the pier', () => { expect(blow(CREST).up).toBeGreaterThan(1); expect(blow(HIT).hurt).toBe(0); expect(blow(HIT + 1).hurt).toBe(1); });
});
describe('the way', () => {
  it('the arrow points where the place is, however the camera stands', () => { const o = { x: 0, z: 0 }; expect(aim(o, { x: 0, z: -5 }, 0)).toBeCloseTo(0); expect(aim(o, { x: 5, z: 0 }, 0)).toBeCloseTo(90); expect(aim(o, { x: 5, z: 0 }, -Math.PI / 2)).toBeCloseTo(0); expect(Math.abs(aim(o, { x: 0, z: 5 }, 0))).toBeCloseTo(180); });
  it('leaves out what lies behind', () => { expect(onward(HOME_WAY, HOME_WAY[0]).length).toBe(HOME_WAY.length - 1); expect(onward(HOME_WAY, { x: -33, z: 68 })).toEqual([DOORSTEP]); expect(onward(HOME_WAY, { x: -10, z: 40 }).at(-1)).toEqual(DOORSTEP); });
  it('leads around the house from everywhere behind it', () => {
    expect(around({ x: -30, z: 80 }, DOORSTEP, HOUSE_WALLS)).toEqual([]);
    for (let x = -48; x <= -16; x += 2) for (const z of [42, 50, 55.5]) { const a = { x, z }, w = [a, ...around(a, DOORSTEP, HOUSE_WALLS), DOORSTEP]; for (let i = 1; i < w.length; i++) expect(through(w[i - 1], w[i], HOUSE_WALLS, 0)).toBe(false); }
  });
});
describe('the light', () => { it('goes from one hour to the other, and lightning makes it brighter', () => { expect(between(DAY, STORM, 0).sunK).toBe(DAY.sunK); expect(between(DAY, STORM, 1).dark).toBe(STORM.dark); expect(between(STORM, STORM, 0, 1).sunK).toBeGreaterThan(STORM.sunK + 1); expect(between(STORM, STORM, 0, 1).dark).toBeLessThan(STORM.dark); }); });

describe('the real island', () => {
  const plan = JSON.parse(readFileSync('public/art/island-plants.json', 'utf8')) as Plan, raw = readFileSync('public/art/island-heights.bin'), g = new Ground(plan.w, plan.h, plan.x0, plan.z0, unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer)); g.addDeck({ x: PIER.x, z: PIER.z + 4, w: PIER.wide, d: 14.1, turn: 0, y: PIER.y });
  it('fits its plan', () => { expect(raw.byteLength).toBe(plan.w * plan.h * 2); expect(g.land(HOUSE_AT.x, HOUSE_AT.z)).toBeCloseTo(plan.levels[0], 0); expect(g.land(PIER.x, PIER.end + 4)).toBeLessThan(-1); });
  it('one can walk from the end of the pier to the door of the house', () => {
    const b = new Body(g, PIER.x, PIER.end - 1, PIER.y + 0.2); expect(b.y).toBeCloseTo(PIER.y, 1); let t = 0;
    for (const p of HOME_WAY) for (; gap(b, p) > 0.6 && t < 60; t += 1 / 60) { const d = gap(b, p); b.update(1 / 60, ((p.x - b.x) / d) * 0.85, ((p.z - b.z) / d) * 0.85); }
    expect(gap(b, DOORSTEP)).toBeLessThan(0.7); expect(t).toBeLessThan(25);
  });
});
