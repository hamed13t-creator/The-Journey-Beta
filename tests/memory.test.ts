import { describe, expect, it } from 'vitest';
import { aimAt, along, apart, FASTEST, lands, lit, mirrors, push, reflect, slow, swing, turned, unit, type Box, type V3 } from '../src/memory/light';

const ROOM: Box = { x0: 0, x1: 4, y0: 0, y1: 3, z0: 0, z1: 4 };
const len = (a: V3) => Math.hypot(...a);

describe('light and mirrors', () => {
  it('has small mirrors that look everywhere', () => {
    const m = mirrors(16); expect(m.length).toBeGreaterThan(250); for (const n of m) expect(len(n)).toBeCloseTo(1);
    const sum = m.reduce<V3>((a, n) => [a[0] + n[0], a[1] + n[1], a[2] + n[2]], [0, 0, 0]); expect(len(sum) / m.length).toBeLessThan(0.02);
  });
  it('sends light on at the same angle, and nothing from the back of a mirror', () => {
    const d = unit([1, -1, 0]), r = reflect(d, [0, 1, 0])!; expect(r[0]).toBeCloseTo(d[0]); expect(r[1]).toBeCloseTo(-d[1]); expect(len(r)).toBeCloseTo(1);
    expect(reflect([0, 1, 0], [0, 1, 0])).toBeNull();
  });
  it('turns the light twice as far as the mirror', () => {
    const d: V3 = [0, 0, -1], n: V3 = [0, 0, 1], a = reflect(d, n)!, b = reflect(d, turned(n, 0.2))!; expect(Math.acos(a[0] * b[0] + a[1] * b[1] + a[2] * b[2])).toBeCloseTo(0.4);
  });
  it('lands on the wall that is in the way', () => {
    const hit = lands([2, 1, 2], [1, 0, 0], ROOM); expect(hit).toEqual({ at: [4, 1, 2], wall: [-1, 0, 0], far: 2 });
    for (const n of mirrors(8)) { const h = lands([2, 2.5, 2], n, ROOM); expect(h.at[0]).toBeGreaterThan(-1e-6); expect(h.at[0]).toBeLessThan(4 + 1e-6); expect(h.at[1]).toBeLessThan(3 + 1e-6); expect(h.at[2]).toBeLessThan(4 + 1e-6); }
  });
  it('fills the room with stars: about half of the mirrors see the lamp', () => {
    const d = unit([1, 1, 0]), n = mirrors(16), stars = n.filter((m) => reflect(d, m)); expect(stars.length / n.length).toBeGreaterThan(0.45); expect(stars.length / n.length).toBeLessThan(0.55);
  });
});
describe('the lamp', () => {
  const from: V3 = [1, 0.5, 1], ball: V3 = [3, 2, 1.5], want = aimAt(from, ball);
  it('points at what we aim at', () => { const d = along(want), t = (ball[0] - from[0]) / d[0]; expect(from[1] + d[1] * t).toBeCloseTo(ball[1]); expect(from[2] + d[2] * t).toBeCloseTo(ball[2]); });
  it('lights the ball only when it is near the middle of the beam', () => {
    expect(lit(want, want, 0.15)).toBe(1); expect(lit(swing(want, 0, 0.14), want, 0.15)).toBeLessThan(0.3); expect(lit(swing(want, 0.5, 0), want, 0.15)).toBe(0); expect(apart(want, want)).toBeCloseTo(0);
  });
  it('never points into the floor or over the top', () => { expect(swing(want, 0, -9).tip).toBeGreaterThan(-0.1); expect(swing(want, 0, 9).tip).toBeLessThan(1.45); });
});
describe('the ball on its string', () => {
  it('gets faster with every push, up to a limit, and comes to rest', () => {
    let v = 0; for (let i = 0; i < 20; i++) v = push(v, 0.1); expect(v).toBe(FASTEST); for (let i = 0; i < 60 * 40; i++) v = slow(v, 1 / 60); expect(v).toBe(0); expect(push(0, -9)).toBe(-FASTEST);
  });
});
