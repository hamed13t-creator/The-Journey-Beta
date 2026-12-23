import { describe, expect, it } from 'vitest';
import { Pace } from '../src/island/quality';

const feed = (p: Pace, ms: number[]) => ms.map((m) => p.add(m)).lastIndexOf(true);
describe('is the phone fast enough for the full look?', () => {
  it('says so once when the pictures come slowly', () => {
    const p = new Pace(); expect(feed(p, Array(30).fill(60))).toBe(29); expect(feed(p, Array(60).fill(60))).toBe(-1);
  });
  it('does not mind the slow pictures while a scene is loading, or a few hiccups', () => {
    expect(feed(new Pace(), [...Array(5).fill(400), ...Array(20).fill(17), ...Array(5).fill(90)])).toBe(-1);
  });
});
