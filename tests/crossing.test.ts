import { describe, expect, it } from 'vitest';
import { aimFor, arrived, bearing, BOAT, CHART, clock, compass, CURRENT, hitsReef, HOME, hoursFor, legs, miles, plan, PORT, REEFS, sail, STREAM_Y, track, turnTo, type P } from '../src/crossing/course';

describe('the chart', () => {
  it('has rocks on the straight way, and a way around them', () => {
    expect(hitsReef(HOME, PORT)).toBe(true);
    const round: P[] = [HOME, [2.2, 4.8], PORT]; expect(round.slice(1).some((p, i) => hitsReef(round[i], p))).toBe(false);
    for (const r of REEFS) { expect(r.x).toBeLessThan(CHART.w); expect(r.y).toBeLessThan(CHART.h); }
  });
  it('turns a finger line into a few straight legs that miss the rocks', () => {
    const finger: P[] = []; for (let i = 0; i <= 20; i++) finger.push([2 + Math.sin(i) * 0.03, 0.6 + i * 0.2]); for (let i = 1; i <= 20; i++) finger.push([2 + i * 0.15, 4.6 + i * 0.17]);
    const l = plan(finger); expect(l.length).toBeLessThanOrEqual(4); expect(l[0]).toEqual(finger[0]); expect(l.at(-1)).toEqual(finger.at(-1)); expect(l.slice(1).some((p, i) => hitsReef(l[i], p))).toBe(false); expect(arrived(l.at(-1)!)).toBe(true);
    expect(legs([[0, 0], [1, 0.01], [2, 0]])).toEqual([[0, 0], [2, 0]]);
  });
  it('measures miles and compass courses', () => { expect(miles([[0, 0], [3, 4], [3, 6]])).toBe(7); expect(bearing([0, 0], [1, 0])).toBe(90); expect(bearing([0, 0], [-1, 1])).toBe(315); expect(compass(350)).toBe('north'); expect(clock(1.25)).toBe('1 hour and 15 minutes'); });
});
describe('the sea', () => {
  it('pushes one square for every two that the boat sails', () => {
    const s = sail({ x: 3, y: STREAM_Y, head: 0, hours: 0 }, 0.5); expect(s.y - STREAM_Y).toBeCloseTo(2); expect(s.x - 3).toBeCloseTo(1); expect(sail({ x: 3, y: 1, head: 0, hours: 0 }, 0.5).x).toBe(3);
  });
  it('needs 30 degrees of aim against the current, which really brings the boat there', () => {
    expect(turnTo(0, aimFor([5, 5], [5, 8]))).toBeCloseTo(-30); expect(turnTo(0, track(330))).toBeCloseTo(0);
    const from: P = [3.4, 5], head = aimFor(from, PORT); let s = { x: from[0], y: from[1], head, hours: 0 }; const h = hoursFor(from, PORT); for (let i = 0; i < 100; i++) s = sail(s, h / 100);
    expect(s.x).toBeCloseTo(PORT[0]); expect(s.y).toBeCloseTo(PORT[1]); expect(CURRENT / BOAT).toBe(0.5);
  });
});
