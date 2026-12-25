import { describe, expect, it } from 'vitest';
import { solids, HOUSE, HATCH, CARPET, FURNITURE, LETTER_AT, PLACES } from '../src/house/plan';
import { free, lay, route } from '../src/stage/walk';
import { doings, nudge, isPot } from '../src/house/doings';
import { allMet, cleanNight, newNight, nextTask, type Beat, type Night } from '../src/house/night';
import { LETTER, LIST, allLooked, cleanMorning, lookAt, newMorning, type Morning } from '../src/house/morning';
import { cleanStory, loadStory, newStory, saveStory, STORY_KEY } from '../src/story/save';

const solid = solids(), half = { w: HOUSE.w / 2, d: HOUSE.d / 2 };
const full = (beat: Beat): Night => ({ ...newNight(), window: 'tied', below: 'open', door: true, pots: { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, bed: [-3.1, 0.4], stove: ['grass', 'sticks', 'log'], fire: true, kettle: 'safe', drunk: true, lentils: true, eaten: true, beat });
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

/** One step of the night, the way a player who follows the big sign would do it. */
function follow(n: Night): Night {
  const d = doings(n).find((x) => x.next); const out: Night = { ...n, pots: { ...n.pots } };
  if (n.hand === 'mattress') return { ...out, hand: null, bed: [-3.1, 0.4] };
  const [what, which] = d!.id.split(':');
  if (what === 'window') out.window = 'stuck';
  else if (what === 'hold') out.hand = which as 'rope';
  else if (what === 'try') { out.hand = null; if (which === 'rope') out.window = 'tied'; else out.tried = [...n.tried, which as 'stool']; }
  else if (what === 'pot') out.hand = which as 'bucket';
  else if (what === 'drip') { out.pots[n.hand as 'bucket'] = which as 'fast'; out.hand = null; }
  else if (what === 'stove') out.fire = true;
  else if (what === 'mattress') out.hand = 'mattress';
  else if (what === 'kettle') out.hand = which === 'back' ? null : 'kettle';
  else if (what === 'fill') out.kettle = 'rain';
  else if (what === 'boil') out.kettle = 'safe';
  else if (what === 'drink') out.drunk = true;
  else if (what === 'carpet') out.below = 'hatch';
  else if (what === 'hatch') { out.below = 'open'; out.door = out.lentils = true; }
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
      for (const d of doings(n)) { const way = route([-3.08, 3.35], d.stand ?? [d.x, d.z], solid, half); expect(way, d.id).not.toBeNull(); const [x, z] = way![way!.length - 1]; expect(free(x, z, solid), d.id).toBe(true); expect(Math.hypot(x - d.x, z - d.z), d.id).toBeLessThan(1.6); }
      const say = nudge(n, 'Kai'); expect(say, nextTask(n) ?? n.beat).not.toBeNull(); expect(say!.think.length).toBeGreaterThan(5); expect(say!.radio.length).toBeGreaterThan(5);
    }
  });
  it('shows no signs when the hero sleeps, and only the bed when all is done', () => { expect(doings(full('asleep'))).toEqual([]); expect(doings(full('needs')).map((d) => d.id)).toEqual(['sleep']); });
  it('knows a pot from other things in the hand', () => { expect(isPot('bucket')).toBe(true); expect(isPot('kettle')).toBe(false); expect(isPot(null)).toBe(false); });
  it('has the hatch under the carpet, not beside it', () => {
    expect(Math.abs(HATCH.x - CARPET.x) + HATCH.w / 2).toBeLessThan(CARPET.w / 2); expect(Math.abs(HATCH.z - CARPET.z) + HATCH.d / 2).toBeLessThan(CARPET.d / 2);
  });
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
  it('every place on the list has a clean shape in the dust, except the star ball', () => { expect(LIST.map((l) => l.id).sort()).toEqual([...Object.keys(PLACES), 'ball'].sort()); });
  it('the hero can walk to every place, and stands near enough to look', () => {
    for (const q of [...Object.values(PLACES), LETTER_AT]) { const way = route([-3.08, 3.35], q.stand, solid, half); expect(way).not.toBeNull(); expect(free(q.stand[0], q.stand[1], solid)).toBe(true); expect(Math.hypot(q.stand[0] - q.x, q.stand[1] - q.z)).toBeLessThan(1); }
  });
  it('the letter lies under the bed, where only a dog looks', () => { const b = FURNITURE.bedA; expect(Math.abs(LETTER_AT.x - b.x)).toBeLessThan(b.w / 2 - 0.1); expect(Math.abs(LETTER_AT.z - b.z)).toBeLessThan(b.d / 2 - 0.1); expect(LETTER_AT.y).toBeLessThan(0.1); });
  it('the letter is from Grandma alone, and asks its question', () => { expect(LETTER.ask).toMatch(/\?$/); expect(LETTER.names).toBe('Grandma Mira'); });
  it('an older save goes on: what was found then was looked for now', () => {
    const old = { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true };
    expect(cleanMorning(old)).toEqual({ woke: true, looked: ['recipes', 'plants', 'engine', 'photos', 'ball'], read: true, called: true });
    expect(cleanMorning({ ...old, looked: false, called: false })).toEqual({ woke: true, looked: ['recipes', 'plants', 'engine', 'photos'], read: false, called: false });
  });
});

describe('the story on the device', () => {
  it('comes back as it was, at every beat', () => {
    for (const beat of ['needs', 'asleep'] as Beat[]) { const st = memory(), s = { ...newStory(), night: full(beat), morning: { ...lookAt(newMorning(), 'plants'), woke: true } }; saveStory(s, st); expect(loadStory(st)).toEqual(s); }
  });
  it('starts again from good values when a save is damaged', () => {
    for (const bad of ['nope', 'null', '7', '[]', '{"night":4,"morning":"x"}', '{"night":{"beat":"asleep"}}']) { const st = memory(); st.m.set(STORY_KEY, bad); expect(loadStory(st)).toEqual(newStory()); }
    expect(cleanStory({ morning: { read: true, called: true, taken: ['nope'] } }).morning).toEqual(newMorning());
    expect(cleanMorning({ looked: ['plants', 'plants', 4], read: true })).toEqual({ ...newMorning(), looked: ['plants'] });
  });
  it('never puts one drip into two pots, or a hand full of something that is gone', () => {
    const n = cleanNight({ pots: { bucket: 'fast', stewpot: 'fast' }, hand: 'bucket' }); expect(Object.values(n.pots)).toEqual(['fast']); expect(n.hand).toBeNull();
  });
  it('plays on without storage', () => {
    const no = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };
    expect(loadStory(no)).toEqual(newStory()); expect(() => saveStory(newStory(), no)).not.toThrow();
  });
  it('the tower goes on where it was left, but only when its time has come', () => {
    const ready = { night: {}, morning: { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true }, riddle: 'understood' };
    expect(cleanStory({ ...ready, tower: 2 }).tower).toBe(2); expect(cleanStory({ ...ready, tower: 9 }).tower).toBe(3); expect(cleanStory({ ...ready, tower: 'x' }).tower).toBe(0); expect(cleanStory({ ...ready, riddle: 'open', tower: 2 }).tower).toBe(0); expect(newStory().tower).toBe(0);
  });
});
