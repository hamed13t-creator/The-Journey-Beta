import { describe, expect, it } from 'vitest';
import * as shop from '../src/repairs/workshop/rules';
import * as roof from '../src/repairs/roof/rules';
import { ARMS, bucketsFor, DEEP, fallen, gap, litresFor, reaches, ROPE_MAX, splashAfter, waterAt, weight } from '../src/repairs/well/rules';

describe('the well', () => {
  it('answers a stone after about one second', () => { const t = splashAfter(DEEP); expect(t).toBeGreaterThan(1.05); expect(t).toBeLessThan(1.2); expect(fallen(1)).toBeCloseTo(4.9, 1); });
  it('needs a rope that also goes over the wheel', () => { expect(gap(DEEP)).toBeGreaterThan(2); expect(reaches(DEEP)).toBe(false); expect(reaches(9)).toBe(true); expect(gap(9)).toBe(0); expect(reaches(ROPE_MAX)).toBe(true); });
  it('has one bucket that arms can lift', () => { expect(weight('small')).toBeLessThan(ARMS); expect(weight('tub')).toBeGreaterThan(ARMS); });
  it('gets clear when the old water is out', () => expect([0, 1, 2, 7].map(waterAt)).toEqual(['brown', 'cloudy', 'clear', 'clear']));
  it('counts the buckets for a day', () => { expect(bucketsFor(litresFor('helper'))).toBe(2); expect(bucketsFor(litresFor('builder'))).toBe(3); expect(bucketsFor(litresFor('engineer'))).toBe(4); expect(bucketsFor(litresFor('planner'))).toBe(6); });
});
describe('the roof', () => {
  it('knows when a ladder stands well', () => { expect(roof.angle(roof.BEST)).toBeCloseTo(76, 0); expect(roof.stands(roof.BEST)).toBe('good'); expect(roof.stands(0.3)).toBe('steep'); expect(roof.stands(1.8)).toBe('flat'); });
  it('is only tight when the tiles were laid from the bottom up', () => {
    const h = { rows: 3, cols: 2 }, up: roof.Laid = [2, 1, 0].flatMap((row) => [0, 1].map((col) => ({ row, col }))); expect(roof.tight(up, h)).toBe(true); expect(roof.tight(up.slice(1), h)).toBe(false);
    const down = [...up].reverse(); expect(roof.leaks(down, h).map((l) => l.why)).toEqual(['under', 'under', 'under', 'under']);
    const again = roof.lay(roof.lift(up, 1, 0), 1, 0); expect(roof.leaks(again, h)).toEqual([{ row: 0, col: 0, why: 'under' }]); expect(roof.tight(roof.lay(roof.lift(again, 0, 0), 0, 0), h)).toBe(true);
  });
});
describe('the workshop', () => {
  it('knows the tape that lost its first piece', () => { expect(shop.reads(58, false)).toBe(60); expect(shop.reads(60, true)).toBe(60); expect(shop.fits(58, 'builder')).toBe('short'); expect(shop.fits(60.4, 'planner')).toBe('good'); expect(shop.fits(63, 'helper')).toBe('long'); });
  it('gets four steps out of a board, and dust', () => { expect(shop.stepsFrom()).toBe(4); expect(shop.rest(4)).toBeCloseTo(9.52, 2); expect(shop.rest(5)).toBeLessThan(0); });
  it('has stairs that feet like', () => { expect(shop.comfortable(shop.RISE, shop.GOING)).toBe(true); expect(shop.comfortable(26, 20)).toBe(false); expect(shop.STEEP).toBeCloseTo(37.6, 1); });
  it('lets a marble roll down, and lie still when the step is level', () => { expect([-9, 0.5, 9].map((t) => shop.rolls(t, 'builder'))).toEqual([-1, 0, 1]); expect(shop.rolled(9, 0.65)).toBeGreaterThan(0.22); });
});
