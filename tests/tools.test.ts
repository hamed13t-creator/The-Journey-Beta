import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../src/core/rng';
import { tripRates, nextTool, toolQuestion, donkeyQuestion, needOf, PET_JOB, DONKEY_MAX_KG, BUNDLE_KG } from '../src/island/tools';
import { newHouse, daysLeft, haul, fairLoad, BASE_RATES } from '../src/island/shelter';
import { CARD } from '../src/island/journal';

describe('S3 tools, donkey and needs', () => {
  it('the tool ladder: rope, then the stone axe', () => {
    expect(nextTool(0)).toBe('rope'); expect(nextTool(1)).toBe('axe'); expect(nextTool(2)).toBeNull();
  });
  it('better tools and the donkey make each trip bring more, so huts go up faster', () => {
    expect(tripRates(0, false)).toEqual(BASE_RATES);
    expect(tripRates(1, false).reedM2).toBeGreaterThan(BASE_RATES.reedM2);
    expect(tripRates(2, true).logM).toBeGreaterThan(tripRates(2, false).logM);
    const big = newHouse({ w: 4, d: 4, pitch: 60, layers: 3 });
    expect(daysLeft(big, tripRates(2, true))).toBeLessThan(daysLeft(big));
    const best = tripRates(2, true);
    expect(haul(big, fairLoad('logs', best), 4, best).got).toBeGreaterThan(haul(big, fairLoad('logs', BASE_RATES), 4).got);
  });
  it('tool questions by stage; none for helpers', () => {
    const r = () => new SeededRandom(3);
    expect(toolQuestion('rope', 'helper', 1, r())).toBeNull();
    const b = toolQuestion('rope', 'builder', 2, r())!; expect(b.choices![b.answer]).toBe('60');
    expect(toolQuestion('rope', 'engineer', 3, r())!.answer).toBe(6);
    const p = toolQuestion('rope', 'planner', 4, r())!; expect(p.choices![p.answer]).toBe('6.6');
    expect(toolQuestion('axe', 'planner', 4, r())!.answer).toBe(4);
    const e = toolQuestion('axe', 'engineer', 3, r())!; expect(e.choices![e.answer]).toMatch(/thin/);
  });
  it('the donkey carries a fair load: 50 kg at most (Donkey Sanctuary guidance)', () => {
    const r = () => new SeededRandom(5);
    expect(DONKEY_MAX_KG).toBe(50);
    const b = donkeyQuestion('builder', 2, r())!; expect(Number(b.choices![b.answer])).toBe(DONKEY_MAX_KG / BUNDLE_KG);
    expect(donkeyQuestion('engineer', 3, r())!.answer).toBe(25);
    expect(donkeyQuestion('helper', 1, r())).toBeNull();
  });
  it('gentle needs only explain: hungry before breakfast, ready after, tired after work', () => {
    expect(needOf(0, 0, 3)).toBe('hungry');
    expect(needOf(3, 2, 3)).toBe('ready');
    expect(needOf(3, 3, 3)).toBe('tired');
  });
  it('every animal friend has a farm job, and the new journal cards exist', () => {
    for (const k of ['dog', 'cat', 'goat'] as const) expect(PET_JOB[k].say('Pip')).toContain('Pip');
    for (const id of ['rope', 'axe', 'donkey', 'workers', 'sunhat', 'thatch', 'area']) expect(CARD[id]).toBeTruthy();
  });
});
