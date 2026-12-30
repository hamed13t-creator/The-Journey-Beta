import { describe, expect, it } from 'vitest';
import { solids, HOUSE, HATCH, FURNITURE, BOOKS } from '../src/house/plan';
import { free, lay, route } from '../src/stage/walk';
import { PLACE, cleanNight, newNight, type Beat, type Night } from '../src/house/night';
import { cleanMorning, newMorning } from '../src/house/morning';
import { nextPart } from '../src/firstday/day';
import { cleanStory, loadStory, newStory, saveStory, STORY_KEY } from '../src/story/save';

const solid = solids(), half = { w: HOUSE.w / 2, d: HOUSE.d / 2 };
const full = (beat: Beat): Night => ({ ...newNight(), searched: true, window: true, door: true, pots: PLACE, bed: [-3.1, 0.4], fire: true, beat });
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

describe('the rooms of the first night', () => {
  it('hides the way down: the wood box stands on the hatch, and no carpet lies there', () => { const w = FURNITURE.woodbox; expect(Math.abs(HATCH.x - w.x)).toBeLessThan((HATCH.w + w.w) / 2); expect(Math.abs(HATCH.z - w.z)).toBeLessThan((HATCH.d + w.d) / 2); });
  it('finds floor for a mattress, or says that there is none', () => {
    const at = lay(-2.9, 0.4, 0.9, 1.9, solid)!; expect(at).not.toBeNull();
    const w = at.turned ? 1.9 : 0.9, d = at.turned ? 0.9 : 1.9;
    for (const r of solid) expect(Math.abs(r.x - at.x) >= (r.w + w) / 2 || Math.abs(r.z - at.z) >= (r.d + d) / 2).toBe(true);
    expect(lay(0, 0, 0.9, 1.9, [{ x: 0, z: 0, w: 9, d: 9 }])).toBeNull();
  });
});

describe('the morning after', () => {
  it('the hero can walk to the gap in the shelf, and stands near enough to look', () => { const way = route([-3.08, 3.35], BOOKS.stand, solid, half); expect(way).not.toBeNull(); expect(free(...BOOKS.stand, solid)).toBe(true); expect(Math.hypot(BOOKS.stand[0] - BOOKS.x, BOOKS.stand[1] - BOOKS.z)).toBeLessThan(1); });
});

describe('the story on the device', () => {
  it('comes back as it was, at every beat', () => {
    for (const beat of ['needs', 'asleep'] as Beat[]) { const st = memory(), s = { ...newStory(), night: full(beat), morning: { ...newMorning(), looked: true, woke: true } }; saveStory(s, st); expect(loadStory(st)).toEqual(s); }
  });
  it('starts again from good values when a save is damaged', () => {
    for (const bad of ['nope', 'null', '7', '[]', '{"night":4,"morning":"x"}', '{"night":{"beat":"asleep"}}']) { const st = memory(); st.m.set(STORY_KEY, bad); expect(loadStory(st)).toEqual(newStory()); }
    expect(cleanStory({ morning: { called: 1, looked: ['nope'] } }).morning).toEqual(newMorning());
    expect(cleanMorning({ looked: 'all', called: true })).toEqual({ ...newMorning(), looked: true, called: true });
  });
  it('never puts one drip into two pots', () => { expect(Object.values(cleanNight({ pots: { bucket: 'fast', stewpot: 'fast' } }).pots)).toEqual(['fast']); });
  it('plays on without storage', () => {
    const no = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadStory(no)).toEqual(newStory()); expect(() => saveStory(newStory(), no)).not.toThrow();
  });
  it('goes on with a save of the older game at the same part of the story', () => {
    const old = (day: number, riddle = 'understood') => cleanStory({ v: 1, riddle, day, night: { window: 'tied', beat: 'asleep', bed: [-3, 0.6] }, morning: {} });
    expect(nextPart(old(3))).toBe('stairs'); expect(nextPart(old(11))).toBe('mend'); expect(nextPart(old(16))).toBeNull(); expect(old(7).morning).toMatchObject({ woke: true, called: true }); expect(old(0).day).toBe(0); expect(old(5, 'remembered').day).toBe(0); expect(old(3).night).toMatchObject({ window: true, door: true, beat: 'asleep' });
  });
});
