/** Template + tier + seed -> concrete order (spec §3). Port of OrderGenerator.cs / OrderInstance.cs. */
import { SeededRandom } from './rng';
import { ConstraintIds, getTier, TemplateIds, type OrderTemplate, type Tier } from './templates';

export interface OrderInstance {
  templateId: string;
  skillId: string;
  tier: number;
  seed: number;
  values: Record<string, number>; // keys in sorted order
  expectedAnswer: number;
  promptKey: string;
}

const MAX_ATTEMPTS = 10000;

export function hasSameValues(a: OrderInstance | null | undefined, b: OrderInstance | null | undefined): boolean {
  if (!a || !b || a.templateId !== b.templateId) return false;
  const ka = Object.keys(a.values), kb = Object.keys(b.values);
  if (ka.length !== kb.length) return false;
  return ka.every((k) => k in b.values && b.values[k] === a.values[k]);
}

export function orderToString(o: OrderInstance): string {
  const parts = Object.entries(o.values).map(([k, v]) => `${k}=${v}`);
  return `${o.templateId} t${o.tier} seed ${o.seed} [${parts.join(', ')}] -> ${o.expectedAnswer}`;
}

export function computeAnswer(templateId: string, v: Record<string, number>): number {
  switch (templateId) {
    case TemplateIds.PV2: return v.target;
    case TemplateIds.ADDR: return v.a + v.b;
    case TemplateIds.ARR: return v.rows * v.cols;
    default: throw new Error(`No answer rule for template '${templateId}'.`);
  }
}

export function satisfiesConstraints(tier: Tier, v: Record<string, number>): boolean {
  for (const c of tier.constraints) {
    switch (c) {
      case ConstraintIds.RegroupRequired:
        if ((v.a % 10) + (v.b % 10) < 10) return false;
        break;
      case ConstraintIds.SumMax99:
        if (v.a + v.b > 99) return false;
        break;
      case ConstraintIds.DistinctNonZeroDigits: {
        const tens = Math.floor(v.target / 10), ones = v.target % 10;
        if (ones === 0 || ones === tens) return false;
        break;
      }
      case ConstraintIds.AddDiffersFromProduct:
        if (v.rows + v.cols === v.rows * v.cols) return false;
        break;
      default:
        throw new Error(`Unknown constraint '${c}'.`);
    }
  }
  return true;
}

/** Deterministic: the same inputs always give the same order. Never repeats `previous`'s values. */
export function generateOrder(template: OrderTemplate, tierLevel: number, seed: number, previous?: OrderInstance | null): OrderInstance {
  const tier = getTier(template, tierLevel);
  const rng = new SeededRandom(seed);
  const names = Object.keys(tier.params).sort(); // ordinal, same draw order as C#

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const values: Record<string, number> = {};
    for (const n of names) values[n] = rng.range(tier.params[n].min, tier.params[n].max);
    if (!satisfiesConstraints(tier, values)) continue;
    const order: OrderInstance = {
      templateId: template.id,
      skillId: template.skillId,
      tier: tier.level,
      seed,
      values,
      expectedAnswer: computeAnswer(template.id, values),
      promptKey: template.promptKey,
    };
    if (hasSameValues(order, previous)) continue;
    return order;
  }
  throw new Error(`Could not generate an order for ${template.id} tier ${tier.level}: constraints may be impossible.`);
}
