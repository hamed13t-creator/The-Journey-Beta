/** Templates, tiers and ids (spec §2-3). Port of OrderTemplate.cs + TemplateLibrary.cs. */

export interface IntRange { min: number; max: number }

export const TemplateIds = { PV2: 'PV2', ADDR: 'ADDR', ARR: 'ARR' } as const;
export type TemplateId = (typeof TemplateIds)[keyof typeof TemplateIds];

export const ConstraintIds = {
  RegroupRequired: 'regroup_required',
  SumMax99: 'sum_max_99',
  DistinctNonZeroDigits: 'distinct_nonzero_digits',
  AddDiffersFromProduct: 'add_differs_from_product',
} as const;

export const HintStepIds = {
  HighlightDigits: 'highlight_digits',
  GhostTens: 'ghost_tens',
  GhostFirstRow: 'ghost_first_row',
  WorkedExample: 'worked_example',
} as const;
export type HintStep = (typeof HintStepIds)[keyof typeof HintStepIds];

export interface Tier {
  level: number;
  params: Record<string, IntRange>;
  constraints: string[];
}

export interface OrderTemplate {
  id: string;
  skillId: string;
  buildingId: string;
  promptKey: string;
  tiers: Tier[];
  hintSteps: string[];
}

export function minTier(t: OrderTemplate): number { return t.tiers[0].level; }
export function maxTier(t: OrderTemplate): number { return t.tiers[t.tiers.length - 1].level; }

/** Tier with this level; out-of-range levels are clamped. */
export function getTier(t: OrderTemplate, level: number): Tier {
  const l = Math.min(Math.max(level, minTier(t)), maxTier(t));
  const tier = t.tiers.find((x) => x.level === l);
  if (!tier) throw new Error(`Template ${t.id} has no tier ${l}.`);
  return tier;
}

const P = (min: number, max: number): IntRange => {
  if (max < min) throw new Error(`IntRange max (${max}) is smaller than min (${min}).`);
  return { min, max };
};

export const PlaceValue2: OrderTemplate = {
  id: TemplateIds.PV2,
  skillId: 'math.pv.2digit',
  buildingId: 'Sawmill',
  promptKey: 'order.PV2',
  hintSteps: [HintStepIds.HighlightDigits, HintStepIds.GhostTens, HintStepIds.WorkedExample],
  tiers: [
    { level: 1, params: { target: P(10, 49) }, constraints: [] },
    { level: 2, params: { target: P(10, 99) }, constraints: [] },
    { level: 3, params: { target: P(50, 99) }, constraints: [ConstraintIds.DistinctNonZeroDigits] },
  ],
};

export const AddRegroup: OrderTemplate = {
  id: TemplateIds.ADDR,
  skillId: 'math.add.regroup.2digit',
  buildingId: 'Bridge',
  promptKey: 'order.ADDR',
  hintSteps: [HintStepIds.HighlightDigits, HintStepIds.GhostTens, HintStepIds.WorkedExample],
  tiers: [
    { level: 1, params: { a: P(10, 49), b: P(2, 9) }, constraints: [ConstraintIds.RegroupRequired, ConstraintIds.SumMax99] },
    { level: 2, params: { a: P(10, 79), b: P(10, 49) }, constraints: [ConstraintIds.RegroupRequired, ConstraintIds.SumMax99] },
    { level: 3, params: { a: P(10, 89), b: P(2, 89) }, constraints: [ConstraintIds.RegroupRequired, ConstraintIds.SumMax99] },
  ],
};

export const Arrays: OrderTemplate = {
  id: TemplateIds.ARR,
  skillId: 'math.mul.arrays',
  buildingId: 'Garden',
  promptKey: 'order.ARR',
  hintSteps: [HintStepIds.HighlightDigits, HintStepIds.GhostFirstRow, HintStepIds.WorkedExample],
  tiers: [
    { level: 1, params: { rows: P(2, 3), cols: P(2, 5) }, constraints: [ConstraintIds.AddDiffersFromProduct] },
    { level: 2, params: { rows: P(2, 5), cols: P(2, 5) }, constraints: [ConstraintIds.AddDiffersFromProduct] },
    { level: 3, params: { rows: P(2, 10), cols: P(2, 10) }, constraints: [ConstraintIds.AddDiffersFromProduct] },
  ],
};

/** All templates, in the order they are introduced to the child. */
export const AllTemplates: OrderTemplate[] = [PlaceValue2, AddRegroup, Arrays];

export function getTemplate(id: string): OrderTemplate {
  const t = AllTemplates.find((x) => x.id === id);
  if (!t) throw new Error(`Unknown template id '${id}'.`);
  return t;
}
