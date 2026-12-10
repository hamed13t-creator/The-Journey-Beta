import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../src/core/rng';
import { makeTerrain, idx, N, type Placed } from '../src/island/world';
import { plansFor, wellDepth, pumpWorks, wellQuestion, channelNet, damQuestions, suggestPath, cropFits, rowQuestion, tideQuestion, raftQuestion, fmtTime, TIDE_GAP_MIN, LOG_LIFT_KG } from '../src/island/paths';
import { distances } from '../src/island/farm';

const t = makeTerrain();
const r = () => new SeededRandom(11);

describe('S4 water choice', () => {
  it('the dam is only offered from 11', () => {
    expect(plansFor(8).map((p) => p.id)).toEqual(['channel', 'well', 'tank']);
    expect(plansFor(12).map((p) => p.id)).toContain('dam');
  });
  it('wells: shore shallow but salty, plain 4 m (pump works), hill 9 m (too deep for a suction pump, about 7 m)', () => {
    const tile = (l: number) => { for (let i = 0; i < N * N; i++) if (t.h[i] === l && !t.river[i]) return { x: i % N, z: (i / N) | 0 }; throw new Error('none'); };
    const s = tile(1), p = tile(2), hh = tile(3);
    expect(wellDepth(t, s.x, s.z).salty).toBe(true);
    expect(pumpWorks(wellDepth(t, p.x, p.z).m)).toBe(true);
    expect(pumpWorks(wellDepth(t, hh.x, hh.z).m)).toBe(false);
    const q = wellQuestion('engineer', 3, 9, r())!; expect(q.choices![q.answer]).toBe('No');
    expect(wellQuestion('builder', 3, 4, r())!.answer).toBe(4);
  });
  it('a channel next to the stream fills and runs on, never uphill; it brings water closer to the pen', () => {
    // the stream bends at (7,14); dig east along z = 14 toward a pen near (13,13)
    expect(t.river[idx(7, 14)]).toBe(true);
    const ch: Placed[] = [8, 9, 10, 11, 12].map((x) => ({ id: 'c' + x, kind: 'channel', x, z: 14, r: 0 }));
    expect(channelNet(t, ch).wet.size).toBe(5);
    const pen: Placed = { id: 'p', kind: 'pen', x: 14, z: 15, r: 0 };
    expect(distances(t, [pen, ...ch]).river).toBeLessThan(distances(t, [pen]).river);
    // a gap breaks it: the far part stays dry
    expect(channelNet(t, ch.filter((c) => c.x !== 9)).wet.size).toBe(1);
  });
  it('a channel tile up on the hill next to the plain stays dry (uphill)', () => {
    const hill = t.h.findIndex((l, i) => l === 3 && !t.river[i] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => t.river[i + a + b * N] && t.h[i + a + b * N] < 3));
    if (hill < 0) return;
    expect(channelNet(t, [{ id: 'h', kind: 'channel', x: hill % N, z: (hill / N) | 0, r: 0 }]).wet.size).toBe(0);
  });
  it('dam questions: pressure grows with depth (1 bar per 10 m)', () => {
    const p = damQuestions('planner', 4, r());
    expect(p[0].choices![p[0].answer]).toBe('At the bottom');
    expect(p[1].choices![p[1].answer]).toBe('0.2');
  });
});

describe('S4 Land or Sea', () => {
  it('the director suggests a path from the interests', () => {
    expect(suggestPath(['plants', 'animals'])).toBe('land');
    expect(suggestPath(['machines', 'building'])).toBe('sea');
  });
  it('seeds have seasons; rows use RHS spacing', () => {
    expect(cropFits('beans', 'rainy')).toBe(true);
    expect(cropFits('tomato', 'rainy')).toBe(false);
    expect(rowQuestion('builder', 2)!.answer).toBe(10);
    expect(rowQuestion('engineer', 3)!.answer).toBe(4);
    expect(rowQuestion('planner', 4)!.answer).toBe(60);
    expect(rowQuestion('helper', 1)).toBeNull();
  });
  it('tides are 12 h 25 min apart; logs hold about 30 kg each', () => {
    expect(TIDE_GAP_MIN).toBe(745);
    expect(fmtTime(6 * 60 + 10 + TIDE_GAP_MIN)).toBe('18:35');
    const q = tideQuestion('engineer', 3, r())!; expect(q.choices![q.answer]).toMatch(/^\d\d:\d\d$/);
    expect(Math.round(Math.PI * 0.01 * 2 * 500)).toBe(31);
    expect(raftQuestion('builder', 2)!.answer).toBe(Math.ceil(110 / LOG_LIFT_KG));
    expect(raftQuestion('engineer', 3)!.answer).toBe(500);
  });
});
