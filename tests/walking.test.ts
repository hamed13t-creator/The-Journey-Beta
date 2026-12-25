import { describe, expect, it } from 'vitest';
import { Body, RUN } from '../src/terrain/body';
import { Ground, rockShape } from '../src/terrain/ground';

/** 60 x 60 m; the ground is given by a function. */
const make = (f: (x: number, z: number) => number) => { const h = new Float32Array(3600); for (let j = 0; j < 60; j++) for (let i = 0; i < 60; i++) h[j * 60 + i] = f(i - 29.5, j - 29.5); return new Ground(60, 60, -30, -30, h); };
const cube = (() => { const p = [-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1, -1, 1, -1, 1, 1, -1, 1, 1, 1, -1, 1, 1]; return rockShape(p, [4, 6, 5, 4, 7, 6, 0, 1, 2, 0, 2, 3]); })();
const go = (b: Body, s: number, x: number, z: number, hop = false) => { for (let i = 0; i < s * 60; i++) { if (hop && i % 20 === 0) b.jump(); b.update(1 / 60, x, z); } };
describe('walking on real ground', () => {
  it('runs on flat ground at running speed', () => { const b = new Body(make(() => 2), 0, 0); go(b, 3, 1, 0); expect(b.x).toBeGreaterThan(RUN * 2.7); expect(b.y).toBeCloseTo(2, 3); });
  it('goes up a hill, slower', () => { const b = new Body(make((x) => 2 + Math.max(0, x) * 0.6), 0, 0); go(b, 3, 1, 0); expect(b.x).toBeGreaterThan(5); expect(b.x).toBeLessThan(RUN * 2.4); expect(b.y).toBeCloseTo(2 + b.x * 0.6, 1); });
  it('cannot walk up what is too steep, and slides along it', () => { const g = make((x) => 2 + Math.max(0, x - 5) * 1.5), b = new Body(g, 0, 0); go(b, 4, 1, 0); expect(b.x).toBeLessThan(6); expect(b.stop).toBe('steep'); go(b, 2, 0.75, 0.66); expect(b.z).toBeGreaterThan(2); expect(b.x).toBeLessThan(6.3); });
  it('steps on a small rock, needs a jump for a big one, and cannot jump on a wall of rock', () => {
    const at = (s: number, hop: boolean) => { const g = make(() => 2); g.addRock({ shape: cube, x: 5, y: 2, z: 0, s, turn: 0 }); const b = new Body(g, 5 - s - 1.5, 0); let top = 0; for (let i = 0; i < 90; i++) { if (hop && i % 25 === 0) b.jump(); b.update(1 / 60, 1, 0); if (b.grounded) top = Math.max(top, b.y); } return top; };
    expect(at(0.35, false)).toBeCloseTo(2.35, 1); expect(at(1.1, false)).toBeCloseTo(2, 1); expect(at(1.1, true)).toBeCloseTo(3.1, 1); expect(at(2, true)).toBeCloseTo(2, 1);
  });
  it('does not walk over the edge of a cliff, but a jump goes down', () => { const b = new Body(make((x) => (x < 5 ? 8 : 2)), 0, 0); go(b, 3, 1, 0); expect(b.y).toBeGreaterThan(6); expect(b.x).toBeLessThan(5.6); b.jump(); go(b, 2, 1, 0); expect(b.y).toBeCloseTo(2, 1); });
  it('stops where the sea is deep', () => { const b = new Body(make((x) => 1 - Math.max(0, x) * 0.2), 0, 0); go(b, 8, 1, 0); expect(b.stop).toBe('deep'); expect(b.y).toBeGreaterThan(-0.75); });
  it('a jump does not lead into deep water, and who falls into it is brought back', () => { const b = new Body(make((x) => 1 - Math.max(0, x) * 0.2), 0, 0); go(b, 8, 1, 0, true); expect(b.y).toBeGreaterThan(-0.8); const c = new Body(make((x) => (x < 5 ? 8 : -4)), 0, 0); go(c, 2, 1, 0); c.jump(); for (let i = 0; i < 200 && !c.splash; i++) c.update(1 / 60, 1, 0); expect(c.splash).toBe(true); c.splash = false; go(c, 1, 1, 0); expect(c.splash).toBe(false); expect(c.safe[1]).toBeCloseTo(8, 1); c.put(0, 0); go(c, 1, -1, 0); expect(c.x).toBeLessThan(-2); expect(c.safe[1]).toBeCloseTo(8, 1); });
  it('walls and trunks are solid, floors carry, and nobody is lifted onto a floor over their head', () => {
    const g = make(() => 2); g.addWall({ x: 5, z: 0, w: 1, d: 20, turn: 0, y: 2, y1: 6 }); g.addPost({ x: -5, z: 0, r: 0.4 }); g.addDeck({ x: 0, z: 5, w: 4, d: 4, turn: 0, y: 2.3 }); g.addDeck({ x: 0, z: -5, w: 4, d: 4, turn: 0, y: 8 });
    const a = new Body(g, 0, 0); go(a, 2, 1, 0); expect(a.x).toBeLessThan(4.3); const c = new Body(g, 0, 0); go(c, 1.1, 0, 1); expect(c.y).toBeCloseTo(2.3, 2); const d = new Body(g, 0, 0, 2); go(d, 1.1, 0, -1); expect(d.y).toBeCloseTo(2, 2); expect(new Body(g, 0, -5).y).toBe(8);
  });
  it('climbs a stair from the front, and is stopped by its side: nobody walks under it', () => {
    const stair = () => { const g = make(() => 2); for (let i = 0; i < 6; i++) g.addDeck({ x: 5 + i * 0.4, z: 0, w: 0.5, d: 3, turn: 0, y: 2.18 + i * 0.18, solid: true }); g.addDeck({ x: 10, z: 0, w: 5.8, d: 9, turn: 0, y: 3.1, solid: true }); return g; };
    const front = new Body(stair(), 0, 0); go(front, 2, 1, 0); expect(front.y).toBeCloseTo(3.1, 2);
    const side = new Body(stair(), 6.8, 4); go(side, 3, 0, -1); expect(side.z).toBeGreaterThan(1.5); expect(side.y).toBeCloseTo(2, 2);
  });
});
