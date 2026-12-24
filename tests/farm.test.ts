import { describe, expect, it } from 'vitest';
import { HOME, makeTerrain, idx, N, type Placed, type Terrain } from '../src/island/world';
import { needs, needsInBuckets, newFarm, pipeNet, endDay, overloaded, safeLitres, seasonOf, wellYield, rainFor, loadFarm, saveFarm, RAINY_DAYS, type Farm } from '../src/island/farm';
import { deliveryProblem, rateProblem, loadProblem, routeProblem, droughtProblem, optimiseProblem, OPTIMISE, nextTier, tierOf, check, amountOf } from '../src/island/problems';
import { SeededRandom } from '../src/core/rng';

/** A flat test island: everything at height 1, with a step up to height 2 at x >= 10. */
const flat = (): Terrain => { const t = makeTerrain(); t.h = t.h.map((_, i) => (i % N >= 10 ? 2 : 1)) as Terrain['h']; return t; };
const P = (kind: Placed['kind'], x: number, z: number, id = `${kind}${x}_${z}`): Placed => ({ id, kind, x, z, r: 0 });
const pipes = (z: number, from: number, to: number) => Array.from({ length: Math.abs(to - from) + 1 }, (_, k) => P('pipe', from + Math.sign(to - from) * k, z));
const withTank = (stand: 'short' | 'tall', L = 50, cap = 100): Farm => ({ ...newFarm(), tanks: { T: { cap, stand, L, over: 0, broken: false } } });

describe('farm needs (what the island asks for)', () => {
  it('needs nothing before the pen and fields exist', () => {
    expect(needs([], 1).total).toBe(0);
  });
  it('uses real figures: goats 5 L (8 L in the heat), 4 hens 1 L (2 L), a 6 m² carrot bed 12 L (24 L)', () => {
    const items = [P('pen', 3, 3), P('field', 8, 3)];
    expect(needs(items, 1).total).toBe(10 + 1 + 12);
    expect(needs(items, RAINY_DAYS + 1).total).toBe(16 + 2 + 24);
    expect(needsInBuckets(needs(items, 1))).toBe(2 + 1 + 3);
    expect(needsInBuckets(needs(items, RAINY_DAYS + 1))).toBe(4 + 1 + 5);
  });
  it('turns from rainy to dry after day 5, and the well gives less', () => {
    expect(seasonOf(RAINY_DAYS)).toBe('rainy');
    expect(seasonOf(RAINY_DAYS + 1)).toBe('dry');
    expect(wellYield(1, false)).toBeGreaterThan(wellYield(9, false));
    expect(wellYield(9, true)).toBeLessThan(wellYield(9, false));
  });
});

describe('pipes (rules 1 and 4)', () => {
  it('carries water downhill and on the flat to the pen', () => {
    const t = flat();
    const items = [P('tank', 12, 5, 'T'), ...pipes(5, 11, 6), P('pen', 3, 4, 'pen')];
    const net = pipeNet(t, items, withTank('short'));
    expect(net.wet.size).toBe(6);
    expect(net.reaches.has('pen')).toBe(true);
  });
  it('never sends water uphill from a short stand', () => {
    const t = flat();
    const items = [P('tank', 5, 5, 'T'), ...pipes(5, 6, 12)];
    const net = pipeNet(t, items, withTank('short'));
    expect(net.wet.has(idx(9, 5))).toBe(true);
    expect(net.wet.has(idx(10, 5))).toBe(false);
    expect(net.why.get(idx(10, 5))).toBe('uphill');
  });
  it('a tall stand lifts the water 1 m higher, so it reaches higher ground', () => {
    const t = flat();
    const items = [P('tank', 5, 5, 'T'), ...pipes(5, 6, 12)];
    expect(pipeNet(t, items, withTank('tall')).wet.has(idx(12, 5))).toBe(true);
  });
  it('a long pipe still carries water downhill (length only slows it)', () => {
    const t = flat();
    const long = [P('tank', 0, 8, 'T'), ...pipes(8, 1, 9)];
    expect(pipeNet(t, long, withTank('short')).wet.has(idx(9, 8))).toBe(true);
  });
  it('a broken tank or a loose pipe gives no water', () => {
    const t = flat();
    const f = withTank('short'); f.tanks.T.broken = true;
    expect(pipeNet(t, [P('tank', 5, 5, 'T'), ...pipes(5, 4, 2)], f).wet.size).toBe(0);
    expect(pipeNet(t, [P('tank', 5, 5, 'T'), P('pipe', 3, 9)], withTank('short')).dry.has(idx(3, 9))).toBe(true);
  });
});

describe('a day ends (rules 2, 3 and 5)', () => {
  const t = flat();
  const farmItems = [P('hut', 2, 2), P('tank', 4, 2, 'T'), P('pen', 6, 6, 'pen')];
  it('happy animals give eggs and milk; thirsty ones give less but never die', () => {
    const ok = endDay(t, farmItems, { ...withTank('short'), trough: 11 }, 8);
    expect(ok.report.happy).toBe(true);
    expect(ok.report.eggs).toBe(3);
    const dry = endDay(t, farmItems, { ...withTank('short'), trough: 3 }, 8);
    expect(dry.report.happy).toBe(false);
    expect(dry.report.troughShort).toBe(8);
    expect(dry.report.eggs).toBeLessThan(3);
    expect(dry.farm.day).toBe(2);
  });
  it('rain from the hut roof or the old house fills a tank next to it, and the extra spills', () => {
    // 10 mm on day 1: roof 6 m² x 10 mm x 0.8 = 48 L, plus the tank's own 0.5 m² top = 5 L
    expect(rainFor(t, farmItems, farmItems[1], 1)).toBe(53);
    expect(rainFor(t, [P('hut', 2, 2), P('tank', 25, 25, 'T')], P('tank', 25, 25, 'T'), 1)).toBe(5);
    const by = P('tank', HOME.x - 2, HOME.z + 1, 'T'); expect(rainFor(t, [by], by, 1)).toBe(53); expect(rainFor(t, [by], P('tank', HOME.x - 3, HOME.z + 1), 1)).toBe(5);
    expect(rainFor(t, farmItems, farmItems[1], RAINY_DAYS + 1)).toBe(0);
    const r = endDay(t, farmItems, withTank('tall', 80), 8);
    expect(r.farm.tanks.T.L).toBe(100);
    expect(r.report.spilled).toBe(33);
    expect(r.report.mm).toBe(10);
  });
  it('1 L = 1 kg plus the tank itself: too heavy leans, then cracks after the next day', () => {
    expect(overloaded(withTank('short', 100, 100).tanks.T)).toBe(false);   // 100 + 8 = 108 kg on 150 kg
    const f = withTank('short', 180, 200);
    expect(overloaded(f.tanks.T)).toBe(true);                               // 180 + 15 = 195 kg
    expect(safeLitres(f.tanks.T)).toBe(135);
    const d1 = endDay(t, farmItems, { ...f, day: RAINY_DAYS + 1 }, 12);
    expect(d1.farm.tanks.T.broken).toBe(false);
    expect(d1.report.leaning).toContain('T');
    const d2 = endDay(t, farmItems, d1.farm, 12);
    expect(d2.farm.tanks.T.broken).toBe(true);
    expect(d2.report.cracked).toContain('T');
  });
  it('a drought comes only for 11 and older, in the dry season', () => {
    let young = { ...newFarm(), day: 9 }, old = { ...newFarm(), day: 9 };
    young = endDay(t, farmItems, young, 9).farm; old = endDay(t, farmItems, old, 12).farm;
    expect(young.drought).toBe(false);
    expect(old.drought).toBe(true);
  });
  it('saves and loads', () => {
    const m = new Map<string, string>();
    const st = { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
    saveFarm({ ...newFarm(), day: 4, stamps: 2 }, st);
    expect(loadFarm(st)).toMatchObject({ day: 4, stamps: 2 });
    expect(loadFarm({ getItem: () => '{bad' }).day).toBe(1);
  });
});

describe('problems come from the island and are always right', () => {
  const items = [P('pen', 3, 3), P('field', 8, 3)];
  it('every delivery problem has a correct answer that matches its explanation', () => {
    for (const stage of ['helper', 'builder', 'engineer', 'planner'] as const) for (let level = 1; level <= 5; level++) for (const day of [1, 8]) for (let s = 1; s <= 20; s++) {
      const p = deliveryProblem(stage, level, needs(items, day), day, new SeededRandom(s * 97 + level));
      const right = amountOf(p, p.answer);
      expect(Number.isFinite(right)).toBe(true);
      expect(right).toBeGreaterThan(0);
      expect(p.explain.endsWith(`= ${right} ${p.unit}.`) || p.explain.includes(`= ${right} L`)).toBe(true);
      if (p.input === 'choice') { expect(p.choices!.length).toBeGreaterThanOrEqual(3); expect(new Set(p.choices).size).toBe(p.choices!.length); }
      expect(check(p, p.answer)).toBe(true);
    }
  });
  it('the youngest see buckets and pictures, not litres', () => {
    const p = deliveryProblem('helper', 1, needs(items, 1), 1, new SeededRandom(3));
    expect(p.unit).toBe('buckets');
    expect(p.pictures!.length).toBeGreaterThan(0);
    expect(amountOf(p, p.answer)).toBe(3);  // 2 goats x 1 bucket + hens 1 bucket
  });
  it('rate, drought, load, route and optimise answers follow the rules', () => {
    expect(rateProblem(3, 100, 23).answer).toBe(4);
    expect(droughtProblem(3, 100, 30, 42).answer).toBe(8);
    expect(loadProblem(2, { cap: 200, stand: 'short', L: 0, over: 0, broken: false }).answer).toBe(1);
    expect(loadProblem(2, { cap: 100, stand: 'short', L: 0, over: 0, broken: false }).answer).toBe(0);
    expect(loadProblem(4, { cap: 200, stand: 'short', L: 0, over: 0, broken: false }).answer).toBe(135);
    expect(loadProblem(2, { cap: 200, stand: 'tall', L: 0, over: 0, broken: false }).answer).toBe(0);
    expect(routeProblem(3, 2, 'short', 3, 'field').answer).toBe(1);
    expect(routeProblem(3, 2, 'tall', 3, 'field').answer).toBe(0);
    expect(routeProblem(3, 1, 'short', 1, 'pen').answer).toBe(0);
    const o = OPTIMISE.options[optimiseProblem(4).answer];
    expect(o.cost).toBeLessThanOrEqual(OPTIMISE.budget);
    expect(o.cap + (o.cap === 200 ? 15 : 8)).toBeLessThanOrEqual(o.stand === 'tall' ? 250 : 150);
  });
  it('difficulty moves one step at a time, between 1 and 5, from the stage start', () => {
    expect(tierOf({}, 'water', 'engineer')).toBe(3);
    expect(nextTier(5, true)).toBe(5);
    expect(nextTier(1, false)).toBe(1);
    expect(nextTier(3, true)).toBe(4);
  });
});
