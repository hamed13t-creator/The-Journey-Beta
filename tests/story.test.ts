import { describe, expect, it } from 'vitest';
import { solids, HOUSE, HATCH, FURNITURE, PLACES } from '../src/house/plan';
import { blocks, holds } from '../src/house/gale';
import { free, lay, route } from '../src/stage/walk';
import { doings, nudge, isPot, type Bag } from '../src/house/doings';
import { allMet, cleanNight, newNight, nextTask, type Beat, type Night } from '../src/house/night';
import { LIST, allLooked, cleanMorning, lookAt, newMorning, type Morning } from '../src/house/morning';
import { nextPart } from '../src/firstday/day';
import { cleanStory, loadStory, newStory, saveStory, STORY_KEY } from '../src/story/save';

const solid = solids(), half = { w: HOUSE.w / 2, d: HOUSE.d / 2 };
const full = (beat: Beat): Night => ({ ...newNight(), window: 'held', by: 'rope', door: true, block: 'stool', seen: true, jug: 'cool', pots: { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, bed: [-3.1, 0.4], stove: ['grass', 'sticks', 'log'], fire: true, kettle: 'safe', drunk: true, lentils: true, eaten: true, beat });
const BAG: Bag = { has: [], clock: true };
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

/** One step of the night, the way a player who follows the big sign would do it. */
function follow(n: Night): Night {
  const all = doings(n, BAG), d = all.find((x) => x.next); const out: Night = { ...n, pots: { ...n.pots } };
  if (n.hand === 'mattress') return { ...out, hand: null, bed: [-3.1, 0.4] };
  const [what, which] = d!.id.split(':');
  if (what === 'hold') out.hand = which as 'rope';
  else if (what === 'try') { out.hand = null; if (holds(which as 'rope', n.door, false)) { out.window = 'held'; out.by = which as 'rope'; } else out.tried = [...n.tried, which as 'stool']; }
  else if (what === 'door') { if (blocks(which as 'stool')) { out.door = true; out.block = which as 'stool'; } out.hand = null; }
  else if (what === 'shut') out.seen = n.door;
  else if (what === 'pour') out.hand = 'jug';
  else if (what === 'cool') { out.jug = 'cool'; out.hand = null; }
  else if (what === 'pot') out.hand = which as 'bucket';
  else if (what === 'drip') { out.pots[n.hand as 'bucket'] = which as 'fast'; out.hand = null; }
  else if (what === 'stove') out.fire = true;
  else if (what === 'mattress') out.hand = 'mattress';
  else if (what === 'kettle') out.hand = which === 'back' ? null : 'kettle';
  else if (what === 'fill') out.kettle = 'rain';
  else if (what === 'boil') out.kettle = 'safe';
  else if (what === 'drink') out.drunk = true;
  else if (what === 'shelf') out.lentils = true;
  else if (what === 'cook') out.eaten = true;
  else throw new Error(`nobody can do ${d!.id}`);
  return out;
}

describe('the first night always has a next step', () => {
  it('somebody who follows the signs gets dry, warm, water and food', () => {
    let n = newNight(), steps = 0;
    while (!allMet(n)) { expect(++steps, `stuck at ${nextTask(n)} with ${n.hand} in the hand`).toBeLessThan(30); n = follow(n); }
    expect(n.hand).toBeNull();
  });
  it('every sign can be reached on foot, and has something to say to a quiet player', () => {
    const states: Night[] = [newNight(), full('needs')];
    for (let n = newNight(); !allMet(n); n = follow(n)) states.push(n);
    for (const n of states) {
      for (const d of doings(n, { has: ['hammer', 'bread', 'book'], clock: false })) { const way = route([-3.08, 3.35], d.stand ?? [d.x, d.z], solid, half); expect(way, d.id).not.toBeNull(); const [x, z] = way![way!.length - 1]; expect(free(x, z, solid), d.id).toBe(true); expect(Math.hypot(x - d.x, z - d.z), d.id).toBeLessThan(1.6); }
      const say = nudge(n, 'Kai', BAG); expect(say, nextTask(n) ?? n.beat).not.toBeNull(); expect(say!.think.length).toBeGreaterThan(5); expect(say!.radio.length).toBeGreaterThan(5);
    }
  });
  it('shows no signs when the hero sleeps, and the bed is the next thing when all is done', () => { expect(doings(full('asleep'), BAG)).toEqual([]); expect(doings(full('needs'), BAG).filter((d) => d.next).map((d) => d.id)).toEqual(['sleep']); });
  it('knows a pot from other things in the hand', () => { expect(isPot('bucket')).toBe(true); expect(isPot('kettle')).toBe(false); expect(isPot(null)).toBe(false); });
  it('hides the way down: the wood box stands on the hatch, and no carpet lies there', () => { const w = FURNITURE.woodbox; expect(Math.abs(HATCH.x - w.x)).toBeLessThan((HATCH.w + w.w) / 2); expect(Math.abs(HATCH.z - w.z)).toBeLessThan((HATCH.d + w.d) / 2); });
  it('finds floor for a mattress, or says that there is none', () => {
    const at = lay(-2.9, 0.4, 0.9, 1.9, solid)!; expect(at).not.toBeNull();
    const w = at.turned ? 1.9 : 0.9, d = at.turned ? 0.9 : 1.9;
    for (const r of solid) expect(Math.abs(r.x - at.x) >= (r.w + w) / 2 || Math.abs(r.z - at.z) >= (r.d + d) / 2).toBe(true);
    expect(lay(0, 0, 0.9, 1.9, [{ x: 0, z: 0, w: 9, d: 9 }])).toBeNull();
  });
});

describe('the morning after', () => {
  it('ends the search when all five places were seen, in any order, and counts no place twice', () => {
    for (const from of [0, 1, 2, 3, 4]) {
      let m: Morning = newMorning(); const ids = LIST.map((q) => q.id); const order = [...ids.slice(from), ...ids.slice(0, from)];
      for (const id of order) { expect(allLooked(m)).toBe(false); m = lookAt(lookAt(m, id), id); }
      expect(allLooked(m)).toBe(true); expect(m.looked).toEqual(order);
    }
  });
  it('every place on the list has a clean shape in the dust', () => { expect(LIST.map((l) => l.id).sort()).toEqual(Object.keys(PLACES).sort()); });
  it('the hero can walk to every place, and stands near enough to look', () => {
    for (const q of Object.values(PLACES)) { const way = route([-3.08, 3.35], q.stand, solid, half); expect(way).not.toBeNull(); expect(free(q.stand[0], q.stand[1], solid)).toBe(true); expect(Math.hypot(q.stand[0] - q.x, q.stand[1] - q.z)).toBeLessThan(1); }
  });
});

describe('the story on the device', () => {
  it('comes back as it was, at every beat', () => {
    for (const beat of ['needs', 'asleep'] as Beat[]) { const st = memory(), s = { ...newStory(), night: full(beat), morning: { ...lookAt(newMorning(), 'plants'), woke: true } }; saveStory(s, st); expect(loadStory(st)).toEqual(s); }
  });
  it('starts again from good values when a save is damaged', () => {
    for (const bad of ['nope', 'null', '7', '[]', '{"night":4,"morning":"x"}', '{"night":{"beat":"asleep"}}']) { const st = memory(); st.m.set(STORY_KEY, bad); expect(loadStory(st)).toEqual(newStory()); }
    expect(cleanStory({ morning: { called: true, looked: ['nope'] } }).morning).toEqual(newMorning());
    expect(cleanMorning({ looked: ['plants', 'plants', 4], called: true })).toEqual({ ...newMorning(), looked: ['plants'] });
  });
  it('never puts one drip into two pots, or a hand full of something that is gone', () => {
    const n = cleanNight({ pots: { bucket: 'fast', stewpot: 'fast' }, hand: 'bucket' }); expect(Object.values(n.pots)).toEqual(['fast']); expect(n.hand).toBeNull();
  });
  it('plays on without storage', () => {
    const no = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadStory(no)).toEqual(newStory()); expect(() => saveStory(newStory(), no)).not.toThrow();
  });
  it('goes on with a save of the older game at the same part of the story', () => {
    const old = (day: number, riddle = 'understood') => cleanStory({ v: 1, riddle, day, night: { window: 'tied', beat: 'asleep', bed: [-3, 0.6] }, morning: {} });
    expect(nextPart(old(3))).toBe('stairs'); expect(nextPart(old(11))).toBe('mend'); expect(nextPart(old(16))).toBeNull(); expect(old(7).morning).toMatchObject({ woke: true, called: true }); expect(old(0).day).toBe(0); expect(old(5, 'remembered').day).toBe(0); expect(old(3).night).toMatchObject({ window: 'held', by: 'rope', beat: 'asleep' });
  });
});
