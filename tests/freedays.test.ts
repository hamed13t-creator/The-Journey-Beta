import { describe, expect, it } from 'vitest';
import { KINDS, NEAR_SHOAL, after, bite, fight, kind, patience, rested, small, startFight, swing, thrown, type Fight } from '../src/freedays/fish';
import { SORTS, apart, best, feel, harvest, newRow, night, plant, ripe, size, sort, yields } from '../src/freedays/garden';
import { BOARD, DOG_KG, GAP, HERO_KG, PLACES, REST, holds, reaches, sag } from '../src/freedays/span';
import { cleanFree, friendNow, granted, newFree, nextWish, rain, sleep, type Free } from '../src/freedays/free';
import { WISHES } from '../src/freedays/wishes';

describe('fishing', () => {
  it('throws further the later the rod is let go, and the rod swings back', () => { expect(thrown(0)).toBe(3); expect(thrown(1)).toBe(20); expect(swing(0, 2)).toBeCloseTo(0); expect(swing(1, 2)).toBeCloseTo(1); expect(swing(2, 2)).toBeCloseTo(0); });
  it('waits less near the rings and in a full bay', () => { expect(patience(1, 0.1, 0.7, 0.5)).toBeLessThan(patience(NEAR_SHOAL + 1, 0.1, 0.7, 0.5)); expect(patience(1, 0.1, 1, 0.5)).toBeLessThan(patience(1, 0.1, 0.1, 0.5)); });
  it('finds a fish at every distance, of a size that its kind can have', () => { for (let m = 3; m <= 20; m += 0.5) for (const a of [0, 0.5, 0.999]) for (const b of [0, 0.4, 0.999]) { const f = bite(m, 0.7, a, b), k = kind(f.id); expect(f.cm).toBeGreaterThanOrEqual(k.keep * 0.59); expect(f.cm).toBeLessThanOrEqual(k.top); } });
  it('has bigger fish in a bay where the small ones are set free', () => { const mean = (s: number) => { let t = 0; for (let i = 0; i < 50; i++) t += bite(10, s, 0.5, i / 50).cm; return t / 50; }; expect(mean(1)).toBeGreaterThan(mean(0.1) + 2); });
  const play = (id: (typeof KINDS)[number]['id'], cm: number, easy: boolean, how: (f: Fight) => boolean) => { let f = startFight(14), s = 0; while (!f.over && s < 120) { f = fight(f, kind(id), cm, how(f), 0.05, easy); s += 0.05; } return { ...f, s }; };
  it('lands every fish for a player who winds only while it rests', () => { for (const k of KINDS) for (const easy of [true, false]) { const r = play(k.id, k.top, easy, (f) => !f.wild); expect(r.over).toBe('landed'); expect(r.s).toBeLessThan(45); } });
  it('breaks the line of a player who only pulls, and never ends for one who does nothing', () => { expect(play('bass', 55, false, () => true).over).toBe('broken'); expect(play('gilthead', 40, false, () => true).over).toBe('broken'); expect(play('mullet', 14, true, () => true).over).toBe('landed'); expect(play('banded', 20, false, () => false).over).toBe(null); });
  it('remembers what was taken: small ones count most', () => { const s = { id: 'bass', cm: 20 } as const, b = { id: 'bass', cm: 40 } as const; expect(small(s)).toBe(true); expect(small(b)).toBe(false); expect(after(0.7, s, true)).toBeLessThan(after(0.7, b, true)); expect(after(0.7, s, false)).toBeGreaterThan(0.7); expect(after(0.1, s, true)).toBe(0.1); expect(rested(0.4)).toBeGreaterThan(0.4); expect(rested(1)).toBe(1); });
});

describe('the garden', () => {
  it('gives the most with the right number of plants, and less with more', () => { for (const s of SORTS) { const get = (n: number) => yields(plant({ ...newRow(), food: 1 }, s.id, n)); expect(get(best(s.id))).toBeGreaterThan(get(Math.max(1, Math.floor(best(s.id) / 2)))); expect(get(best(s.id))).toBeGreaterThan(get(s.max)); expect(s.max).toBeGreaterThan(best(s.id)); } });
  it('makes crowded plants small', () => { expect(size(plant(newRow(), 'tomato', 5))).toBe(1); expect(size(plant(newRow(), 'tomato', 10))).toBeLessThan(0.45); expect(apart(5)).toBeCloseTo(48); });
  it('ripens in its own time with the right water, and later without', () => { for (const s of SORTS) { let r = plant(newRow(), s.id, 4); for (let i = 0; i < s.nights; i++) { expect(ripe(r)).toBe(false); r = night({ ...r, wet: 0.65 }, 0); } expect(ripe(r)).toBe(true); } let t = plant(newRow(), 'radish', 40); t = night(night({ ...t, wet: 0.1 }, 0), 0); expect(ripe(t)).toBe(false); expect(ripe(night(night(t, 0), 0))).toBe(true); });
  it('knows dust, good earth and a lake', () => { expect(feel(0.2)).toBe('dry'); expect(feel(0.65)).toBe('good'); expect(feel(0.95)).toBe('flood'); });
  it('tires the earth with tomatoes and feeds it with beans', () => { const t = harvest(plant(newRow(), 'tomato', 5)).row, b = harvest(plant(t, 'bean', 16)).row; expect(t.food).toBeLessThan(0.5); expect(b.food).toBeGreaterThan(t.food); expect(t.crop).toBe(null); expect(yields(plant(t, 'tomato', 5))).toBeLessThan(yields(plant(newRow(), 'tomato', 5))); });
});

describe('the bridge', () => {
  it('needs stones in the middle, because no board is long enough', () => { expect(BOARD).toBeLessThan(GAP); expect(PLACES.filter((p) => reaches(p.id).ok).map((p) => p.id)).toEqual(['middle']); expect(GAP / 2 + REST).toBeLessThanOrEqual(BOARD); });
  it('breaks a flat board under a person, not under a dog, and not on its edge', () => { const l = GAP / 2; expect(holds(HERO_KG, l, 'flat')).toBe(false); expect(holds(DOG_KG, l, 'flat')).toBe(true); expect(holds(HERO_KG, l, 'edge')).toBe(true); expect(sag(HERO_KG, l, 'edge')).toBeLessThan(0.01); expect(sag(HERO_KG, l, 'flat') / sag(HERO_KG, l, 'edge')).toBeCloseTo((20 / 3) ** 2, 0); });
});

describe('the days after the story', () => {
  it('makes a good save out of anything', () => { for (const raw of [null, 3, 'x', [], { rows: [null, { crop: 'pizza', n: 3 }, { crop: 'tomato', n: 900, grown: 99 }], nets: [1, 1, 77, 'a'], wish: 99, friend: { cm: 'x' }, berries: true }]) { const f = cleanFree(raw); expect(f.rows).toHaveLength(4); expect(cleanFree(JSON.parse(JSON.stringify(f)))).toEqual(f); expect(f.wish).toBeLessThan(WISHES.length); expect(f.berries).toBe(false); } expect(cleanFree({ rows: [null, null, { crop: 'tomato', n: 900, grown: 99 }] }).rows[2]).toMatchObject({ n: sort('tomato').max, grown: 5 }); });
  it('keeps a good save as it is', () => { const f: Free = { ...newFree(), day: 7, bridge: true, berries: true, nets: [0, 3], best: { bass: 41.5 }, friend: { cm: 14, day: 3 }, record: { bean: { got: 12, n: 3 } } }; expect(cleanFree(JSON.parse(JSON.stringify(f)))).toEqual(f); });
  it('goes from wish to wish, only when it is fulfilled', () => { let f = newFree(); expect(nextWish(f)).toBe(f); const steps: Partial<Free>[] = [{ best: { bass: 30 } }, { seen: ['sown'] }, { bridge: true }, { berries: true }, { nets: [0, 1, 2, 3, 4] }, { crops: { radish: 9 } }]; steps.forEach((s, i) => { expect(granted(f)).toBe(false); f = { ...f, ...s }; expect(granted(f)).toBe(true); f = nextWish(f); expect(f.wish).toBe(i + 1); }); expect(granted(f)).toBe(false); expect(WISHES[f.wish].id).toBe('come'); });
  it('sleeps: two weeks, a new morning, an empty basket', () => { const f = sleep({ ...newFree(), time: 1, basket: { fish: 2, green: 5 }, stock: 0.4 }); expect(f).toMatchObject({ day: 2, time: 0, basket: { fish: 0, green: 0 } }); expect(f.stock).toBeGreaterThan(0.4); expect(rain(5)).toBe(rain(5)); const wet = Array.from({ length: 60 }, (_, i) => rain(i)).filter((x) => x > 0).length; expect(wet).toBeGreaterThan(10); expect(wet).toBeLessThan(40); });
  it('meets the fish with the white spot again, and it has grown', () => { const f = { ...newFree(), day: 3, friend: { cm: 15, day: 2 } }; expect(friendNow(f)).toBe(null); expect(friendNow({ ...f, day: 6 })).toEqual({ id: 'gilthead', cm: 19, spot: true }); });
});
