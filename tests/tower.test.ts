import { describe, expect, it } from 'vitest';
import * as T from '../src/repairs/tower/rules';
import { AT, HALF, STAIR, TOP, solids, spot } from '../src/repairs/tower/plan';
import { free, nearFree, route } from '../src/stage/walk';
import { BROKEN, comfortable } from '../src/repairs/workshop/rules';

describe('the stairs of the tower', () => {
  it('has a gap that the four boards of the workshop fill, and only four', () => {
    expect(T.GAP).toEqual({ up: 100, on: 130 }); expect(BROKEN).toBe(4);
    expect(Array.from({ length: 9 }, (_, i) => i + 1).filter((n) => T.feels(n) === 'good')).toEqual([4]);
    expect(T.split(4)).toEqual({ rise: 20, going: 26 }); expect(comfortable(20, 26)).toBe(true); expect(T.feels(3)).toBe('high'); expect(T.feels(5)).toBe('flat');
  });
  it('says what is wrong with steps of a chosen height and depth', () => {
    expect(T.builds(25)).toBe('high'); expect(T.builds(18)).toBe('odd'); expect(T.builds(10)).toBe('flat'); expect(T.builds(20)).toBe('good');
    expect(T.builds(20, 24)).toBe('short'); expect(T.builds(20, 30)).toBe('far'); expect(T.builds(20, 20)).toBe('flat'); expect(T.builds(20, 26)).toBe('good');
  });
  it('lets the youngest set the posts from short to long', () => { expect(T.POSTS).toEqual([20, 40, 60, 80]); expect(T.fitsNext(20, 0)).toBe('good'); expect(T.fitsNext(60, 0)).toBe('high'); expect(T.fitsNext(20, 2)).toBe('low'); });
});
describe('the bottles', () => {
  it('sing higher with less air', () => { expect(T.tone(1)).toBe(1); expect(T.tone(0.25)).toBe(2); });
});
describe('the ring of the electricity', () => {
  const young = T.board('helper'), all = T.board('builder'), ring: T.Wire[] = [['plus', 'switchA'], ['switchB', 'lampA'], ['lampB', 'minus']];
  it('lights the lamp when it is closed, in any direction', () => {
    expect(T.flow(ring, young)).toEqual({ is: 'ring', way: ['plus', 'switchA', 'switchB', 'lampA', 'lampB', 'minus'] });
    expect(T.flow([['minus', 'switchB'], ['switchA', 'fuseB'], ['fuseA', 'lampA'], ['plus', 'lampB']], all).is).toBe('ring');
  });
  it('stops at a dead end and shows how far it came', () => { expect(T.flow([['plus', 'switchA'], ['switchB', 'lampA']], young)).toEqual({ is: 'open', way: ['plus', 'switchA', 'switchB', 'lampA', 'lampB'] }); expect(T.flow([], young)).toEqual({ is: 'open', way: ['plus'] }); });
  it('knows a short way home, a lamp without a switch and a ring without a fuse', () => {
    expect(T.flow([...ring, ['plus', 'minus']], young).is).toBe('short'); expect(T.flow([['plus', 'switchA'], ['switchB', 'minus']], young).is).toBe('short');
    expect(T.flow([['plus', 'lampA'], ['lampB', 'minus']], young).is).toBe('always'); expect(T.flow(ring, all).is).toBe('bare');
  });
  it('does not let a wire lead around a part', () => {
    const full: T.Wire[] = [['plus', 'switchA'], ['switchB', 'fuseA'], ['fuseB', 'lampA'], ['lampB', 'minus']]; expect(T.flow(full, all).is).toBe('ring');
    expect(T.flow([...full, ['lampA', 'lampB']], all).is).toBe('short'); expect(T.flow([...full, ['switchB', 'switchA']], all).is).toBe('always'); expect(T.flow([...full, ['fuseA', 'fuseB']], all).is).toBe('bare');
  });
  it('is dark when somebody has shuffled the wires', () => { for (const q of [young, all]) expect(T.flow(T.shuffled(q), q).is).toBe('open'); });
  it('takes a wire away when it is laid twice', () => { expect(T.wire(ring, 'switchA', 'plus')).toHaveLength(2); expect(T.wire([], 'plus', 'plus')).toEqual([]); });
  it('gives every end of the youngest a colour with exactly one partner', () => { const c = Object.values(T.COLOURS); for (const q of c) expect(c.filter((x) => x === q)).toHaveLength(2); });
});
describe('the battery', () => {
  it('lasts two long winter nights without going below its half', () => { expect(T.FULL).toBe(720); expect(T.PER_NIGHT).toBe(174); expect(T.SAFE_NIGHTS).toBe(2); expect(T.left(2)).toBeGreaterThan(0.5); expect(T.left(3)).toBeLessThan(0.5); });
  it('says what happens when somebody hopes for more', () => { expect([1, 2, 3, 4, 5].map(T.lasts)).toEqual(['few', 'good', 'tired', 'tired', 'dark']); });
});
it('goes on at the chapter that was saved', () => { expect([undefined, 'x', -3, 1.7, 9, NaN].map(T.cleanChapter)).toEqual([0, 0, 0, 1, 3, 0]); });
describe('the inside of the tower', () => {
  it('has room for a hero wherever the play puts them down', () => {
    const none = { boards: true }; for (const [floor, x, z] of [[0, ...spot(340, 1.35)], [0, 0, 1.75], [1, ...spot(TOP + 8, STAIR.r)], [1, ...spot(300, 1.45)], [1, ...spot(...AT.gate)], [1, ...spot(STAIR.from - 8, STAIR.r)], [2, ...spot(TOP + 8, STAIR.r)], [2, ...spot(350, 1.4)]] as const) {
      const wall = solids(floor, none), at = nearFree(x, z, wall); expect(free(...at, wall), `floor ${floor}`).toBe(true); expect(Math.hypot(at[0] - x, at[1] - z), `floor ${floor}`).toBeLessThan(0.75);
      for (const way of [[-1.2, 1], [0.3, 1.3]] as const) expect(route(at, [...way], wall, { w: 3.2, d: 3.2 }), `floor ${floor}, from ${at}`).not.toBeNull();
    }
  });
  it('lets nobody out on the roof before the door is whole, and everybody after it', () => {
    const inside = spot(...AT.gate), roof = [-6.2, 1.45] as [number, number], half = HALF[1]; expect(route(inside, roof, solids(1, { boards: true, gate: true }), half)).not.toBeNull(); expect(route(inside, [8, -3], solids(1, { boards: true, gate: true }), half)).not.toBeNull();
    const end = route(inside, roof, solids(1, { boards: true }), half)?.at(-1); expect(!end || Math.hypot(end[0] - roof[0], end[1] - roof[1]) > 1).toBe(true);
  });
  it('has the boards out of the way when the steps are whole', () => { expect(solids(0, { boards: false }).length).toBe(solids(0, { boards: true }).length + 1); });
});
