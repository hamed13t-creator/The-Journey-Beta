import { describe, expect, it } from 'vitest';
import { cleanRepairs, finish, nextRepair, REPAIRS } from '../src/story/repairs';
import * as field from '../src/repairs/field/rules';
import * as shop from '../src/repairs/workshop/rules';
import * as port from '../src/repairs/port/rules';
import * as roof from '../src/repairs/roof/rules';
import { cleanStory } from '../src/story/save';
import { ARMS, bucketsFor, DEEP, fallen, gap, litresFor, reaches, ROPE_MAX, splashAfter, waterAt, weight } from '../src/repairs/well/rules';

describe('the order of the repairs', () => {
  it('gives one after the other and ends', () => { let done = cleanRepairs([]); for (const r of REPAIRS) { expect(nextRepair(done)!.id).toBe(r.id); done = finish(done, r.id); } expect(nextRepair(done)).toBeNull(); });
  it('does not jump over one', () => { expect(finish([], 'port')).toEqual([]); expect(finish(['well'], 'well')).toEqual(['well']); expect(cleanRepairs(['field', 'nope', 'well', 'well'])).toEqual(['well', 'field']); expect(cleanRepairs('no')).toEqual([]); });
  it('goes on around what the first day has already repaired', () => { let done = cleanRepairs(['workshop', 'roof']); const order: string[] = []; for (let r = nextRepair(done); r; r = nextRepair(done)) { order.push(r.id); done = finish(done, r.id); } expect(order).toEqual(['well', 'field', 'port', 'tower']); expect(done).toEqual(REPAIRS.map((r) => r.id)); });
  it('keeps the riddle and the repairs of a save, and mends a damaged one', () => {
    const morning = { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true };
    expect(cleanStory({ morning, riddle: 'understood', done: ['well', 'roof'] })).toMatchObject({ riddle: 'understood', done: ['well', 'roof'] });
    expect(cleanStory({ riddle: 'understood', done: ['well'] })).toMatchObject({ riddle: 'open', done: [] }); expect(cleanStory({ morning, riddle: 'remembered', day: 2, done: ['well'] })).toMatchObject({ riddle: 'remembered', day: 0, done: [] });
    expect(cleanStory({ morning, riddle: 'huh', day: -3 })).toMatchObject({ riddle: 'open', day: 0 });
  });
});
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
describe('the field', () => {
  it('wants a bean one finger deep, with room for itself', () => { expect([3, 6, 7.5, 9].map(field.sown)).toEqual(['shallow', 'good', 'good', 'deep']); expect(field.apart(10)).toBe(20); expect([20, 10, 5].map(field.room)).toEqual(['crowded', 'good', 'empty']); });
  it('wants water that reaches the bean and does not drown it', () => expect([3, 7, 13.5].map((w) => field.soaked(w, 6))).toEqual(['dry', 'good', 'flood']));
  it('counts a week of water', () => { expect(field.weekLitres()).toBe(45); expect(field.weekBuckets()).toBe(5); });
  it('lets a goat run when somebody moves while she looks, and trust when nobody does', () => {
    const play = (moves: (mood: string) => boolean, dist = 3) => { let a = field.newShy('builder'), fled = 0; for (let t = 0; t < 40; t += 0.05) { const was = a.mood; a = field.shy(a, 'builder', { dist, moving: moves(a.mood) }, 0.05); if (a.mood === 'flee' && was !== 'flee') fled++; } return { ...a, fled }; };
    expect(play(() => true).fled).toBeGreaterThan(3); expect(play((m) => m === 'eat')).toMatchObject({ fled: 0, trust: 1 }); expect(play(() => true, 9)).toMatchObject({ fled: 0, trust: 0 });
  });
  it('lets hens go from grain to grain, and no further than they see', () => { const g = [{ x: 1, z: 0 }, { x: 2.4, z: 0.2 }, { x: 6, z: 0 }]; expect(field.trail({ x: 0, z: 0 }, g)).toEqual([0, 1]); expect(field.trail({ x: -3, z: 0 }, g)).toEqual([]); });
});
describe('the workshop', () => {
  it('knows the tape that lost its first piece', () => { expect(shop.reads(58, false)).toBe(60); expect(shop.reads(60, true)).toBe(60); expect(shop.fits(58, 'builder')).toBe('short'); expect(shop.fits(60.4, 'planner')).toBe('good'); expect(shop.fits(63, 'helper')).toBe('long'); });
  it('gets four steps out of a board, and dust', () => { expect(shop.stepsFrom()).toBe(4); expect(shop.rest(4)).toBeCloseTo(9.52, 2); expect(shop.rest(5)).toBeLessThan(0); });
  it('has stairs that feet like', () => { expect(shop.comfortable(shop.RISE, shop.GOING)).toBe(true); expect(shop.comfortable(26, 20)).toBe(false); expect(shop.STEEP).toBeCloseTo(37.6, 1); });
  it('lets a marble roll down, and lie still when the step is level', () => { expect([-9, 0.5, 9].map((t) => shop.rolls(t, 'builder'))).toEqual([-1, 0, 1]); expect(shop.rolled(9, 0.65)).toBeGreaterThan(0.22); });
});
describe('the port', () => {
  it('has a pier that carries two people, but not the lamp', () => { expect(port.carries(null)).toBeGreaterThan(140); expect(port.carries(null)).toBeLessThan(port.NEED); expect([2, 3, 4].map((n) => port.bears(n * port.BARREL, null))).toEqual(['fine', 'fine', 'breaks']); });
  it('carries the most with a post in the middle, and bends an eighth', () => { expect(port.carries(2)).toBeCloseTo(2 * port.carries(null), 5); expect(port.carries(1)).toBeLessThan(port.carries(2)); expect(port.sag(100, 2) * 8).toBeCloseTo(port.sag(100, 4), 9); expect(port.bears(port.BARRELS * port.BARREL, 2)).toBe('fine'); expect(port.bears(port.BARRELS * port.BARREL, 0.8)).not.toBe('fine'); expect(port.BARRELS * port.BARREL).toBeGreaterThanOrEqual(port.NEED); });
  it('waits for the sea', () => { expect([0, 3, 5, 6, 7, 9, 12].map(port.shore)).toEqual(['deep', 'deep', 'dry', 'dry', 'dry', 'deep', 'deep']); expect(port.water(port.TIDE_H)).toBeCloseTo(1, 6); });
});
