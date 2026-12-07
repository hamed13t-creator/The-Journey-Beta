import { describe, expect, it } from 'vitest';
import { computeAnswer, generateOrder, hasSameValues, orderToString, satisfiesConstraints } from '../src/core/generator';
import { SeededRandom } from '../src/core/rng';
import { AddRegroup, AllTemplates, Arrays, ConstraintIds, getTemplate, getTier, PlaceValue2, type OrderTemplate } from '../src/core/templates';

const SEEDS = 1000;
const cases = AllTemplates.flatMap((t) => t.tiers.map((tier) => [t.id, tier.level] as [string, number]));

describe.each(cases)('%s tier %i', (id, level) => {
  const t = getTemplate(id);
  it('same seed gives same order', () => {
    for (let seed = 0; seed < 50; seed++) {
      const a = generateOrder(t, level, seed), b = generateOrder(t, level, seed);
      expect(hasSameValues(a, b)).toBe(true);
      expect(a.expectedAnswer).toBe(b.expectedAnswer);
    }
  });
  it('constraints hold over 1000 seeds', () => {
    const tier = getTier(t, level);
    for (let seed = 0; seed < SEEDS; seed++) {
      const o = generateOrder(t, level, seed);
      expect(o.templateId).toBe(id);
      expect(o.tier).toBe(level);
      expect(o.seed).toBe(seed);
      expect(o.promptKey).toBe(t.promptKey);
      expect(Object.keys(o.values).length).toBe(Object.keys(tier.params).length);
      for (const [k, r] of Object.entries(tier.params)) {
        expect(o.values[k]).toBeGreaterThanOrEqual(r.min);
        expect(o.values[k]).toBeLessThanOrEqual(r.max);
      }
      expect(satisfiesConstraints(tier, o.values)).toBe(true);
      expect(o.expectedAnswer).toBe(computeAnswer(id, o.values));
    }
  });
  it('never the same values twice in a row', () => {
    for (let seed = 0; seed < SEEDS; seed++) {
      const prev = generateOrder(t, level, seed);
      expect(hasSameValues(generateOrder(t, level, seed, prev), prev)).toBe(false);
    }
  });
});

it('known seed matches the Unity greybox output (cross-platform determinism)', () => {
  expect(orderToString(generateOrder(AddRegroup, 3, 48213))).toBe('ADDR t3 seed 48213 [a=55, b=15] -> 70');
});

it('ADDR always regroups and stays under 100', () => {
  for (const tier of AddRegroup.tiers)
    for (let seed = 0; seed < SEEDS; seed++) {
      const { a, b } = generateOrder(AddRegroup, tier.level, seed).values;
      expect((a % 10) + (b % 10)).toBeGreaterThanOrEqual(10);
      expect(a + b).toBeLessThanOrEqual(99);
    }
});

it('ARR: added never equals product', () => {
  for (const tier of Arrays.tiers)
    for (let seed = 0; seed < SEEDS; seed++) {
      const o = generateOrder(Arrays, tier.level, seed);
      expect(o.values.rows + o.values.cols).not.toBe(o.expectedAnswer);
    }
});

it('generates varied orders', () => {
  const seen = new Set<number>();
  for (let seed = 0; seed < 100; seed++) seen.add(generateOrder(PlaceValue2, 1, seed).values.target);
  expect(seen.size).toBeGreaterThan(20);
});

it('tier level is clamped', () => {
  expect(generateOrder(PlaceValue2, 0, 1).tier).toBe(1);
  expect(generateOrder(PlaceValue2, 9, 1).tier).toBe(3);
});

const custom = (id: string, params: Record<string, { min: number; max: number }>, constraints: string[]): OrderTemplate => ({
  id, skillId: 'x', buildingId: 'x', promptKey: 'x', hintSteps: [], tiers: [{ level: 1, params, constraints }],
});

it('unknown constraint throws', () => {
  expect(() => generateOrder(custom('PV2', { target: { min: 10, max: 20 } }, ['regroup_requierd']), 1, 1)).toThrow(/Unknown constraint/);
});

it('impossible constraints throw instead of hanging', () => {
  const t = custom('ADDR', { a: { min: 10, max: 10 }, b: { min: 2, max: 2 } }, [ConstraintIds.RegroupRequired]);
  expect(() => generateOrder(t, 1, 1)).toThrow(/Could not generate/);
});

it('SeededRandom range stays inside', () => {
  const rng = new SeededRandom(7);
  for (let i = 0; i < 10000; i++) {
    const v = rng.range(2, 5);
    expect(v >= 2 && v <= 5).toBe(true);
  }
});

it('negative seeds behave like C# (uint) casts', () => {
  expect(() => new SeededRandom(-5).nextSeed()).not.toThrow();
  expect(new SeededRandom(-1).nextULong()).toBe(new SeededRandom(0xffffffff).nextULong());
});
