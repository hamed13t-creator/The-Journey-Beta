import { describe, expect, it } from 'vitest';
import { cleanRepairs, finish, nextRepair, REPAIRS } from '../src/story/repairs';
import * as roof from '../src/repairs/roof/rules';
import { cleanStory } from '../src/story/save';
import { ARMS, bucketsFor, DEEP, fallen, gap, litresFor, reaches, ROPE_MAX, splashAfter, waterAt, weight } from '../src/repairs/well/rules';

describe('the order of the repairs', () => {
  it('gives one after the other and ends', () => { let done = cleanRepairs([]); for (const r of REPAIRS) { expect(nextRepair(done)!.id).toBe(r.id); done = finish(done, r.id); } expect(nextRepair(done)).toBeNull(); });
  it('does not jump over one', () => { expect(finish([], 'port')).toEqual([]); expect(finish(['well'], 'well')).toEqual(['well']); expect(cleanRepairs(['well', 'field'])).toEqual(['well']); expect(cleanRepairs('no')).toEqual([]); });
  it('keeps the riddle and the repairs of a save, and mends a damaged one', () => {
    const morning = { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true };
    expect(cleanStory({ morning, riddle: 'understood', done: ['well', 'roof'] })).toMatchObject({ riddle: 'understood', done: ['well', 'roof'] });
    expect(cleanStory({ riddle: 'understood', done: ['well'] })).toMatchObject({ riddle: 'open', done: [] }); expect(cleanStory({ morning, riddle: 'remembered', hints: 2, done: ['well'] })).toMatchObject({ riddle: 'remembered', hints: 2, done: [] });
    expect(cleanStory({ morning, riddle: 'huh', hints: -3 })).toMatchObject({ riddle: 'open', hints: 0 });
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
