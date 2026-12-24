import { describe, it, expect } from 'vitest';
import { SeededRandom } from '../src/core/rng';
import { makeTerrain, idx, N, type Placed } from '../src/island/world';
import { channelNet } from '../src/island/channel';
import { tideQuestion, raftQuestion, fmtTime, TIDE_GAP_MIN, LOG_LIFT_KG } from '../src/island/sea';
import { distances } from '../src/island/farm';

const t = makeTerrain();
const r = () => new SeededRandom(11);

describe('the channel', () => {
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
});

describe('the sea', () => {
  it('tides are 12 h 25 min apart; logs hold about 30 kg each', () => {
    expect(TIDE_GAP_MIN).toBe(745);
    expect(fmtTime(6 * 60 + 10 + TIDE_GAP_MIN)).toBe('18:35');
    const q = tideQuestion('engineer', 3, r())!; expect(q.choices![q.answer]).toMatch(/^\d\d:\d\d$/);
    expect(Math.round(Math.PI * 0.01 * 2 * 500)).toBe(31);
    expect(raftQuestion('builder', 2)!.answer).toBe(Math.ceil(110 / LOG_LIFT_KG));
    expect(raftQuestion('engineer', 3)!.answer).toBe(500);
  });
});
