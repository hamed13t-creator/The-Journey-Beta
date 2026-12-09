/**
 * Phase 1, M3: the problem generator. It reads the island (what is built, the season, the tank, the stand, the heights),
 * picks a problem family for the child's stage, and sets 5 dials from the family's level (1 to 5):
 *   number size (visitors with more animals), steps, which value is unknown, problem type, pictures versus words.
 * A right first answer turns the level up, a miss turns it down. Seeded, so the same day gives the same problem.
 */
import { SeededRandom } from '../core/rng';
import type { Stage } from './placement';
import { GOATS, HENS, BUCKET_L, STAND, seasonOf, goatNeed, henNeed, emptyKg, tankKg, safeLitres, type Needs, type Tank } from './farm';

export type Family = 'count' | 'water' | 'rate' | 'load' | 'route' | 'drought' | 'optimise' | 'craft' | 'fixit' | 'map' | 'fire' | 'house' | 'gather' | 'flow' | 'tide' | 'crop';
export const FAMILY_NAME: Record<Family, string> = {
  count: 'Counting and adding buckets', water: 'Litres for the farm (groups and adding)', rate: 'How long a tank lasts',
  load: 'Weight on the stand', route: 'Height and pipes', drought: 'Planning for the drought', optimise: 'Best setup on a budget',
  craft: 'Measuring in the workshop', fixit: 'Plumbing fix-its (reasoning)',
  map: 'Maps, scale and compass', fire: 'Fire safety (fire triangle)', house: 'House plans: area, perimeter, materials',
  gather: 'Gathering and tools (measuring, time)', flow: 'Water sources: slope, depth, volume', tide: 'Tides and the sea', crop: 'Crops and soil (biology)',
};

export interface Problem {
  family: Family;
  level: number;
  text: string;
  pictures?: string[];             // shown above the question (pictures dial)
  input: 'pad' | 'choice';
  choices?: string[];
  answer: number;                  // the number (pad) or the index of the right choice
  unit?: string;
  explain: string;                 // the worked answer Tamo or Mira gives after a miss
  demo: Demo;                      // the Why? mini-experiment for this problem
  deliver?: boolean;               // the answer is the amount of water carried today
  extra?: number;                  // water already in the trough (missing-part problems)
}
export type Demo = 'short' | 'capacity' | 'weight' | 'downhill' | 'height' | 'season';

export const startLevel = (stage: Stage) => ({ helper: 1, builder: 2, engineer: 3, planner: 4 }[stage]);
export function tierOf(tiers: Record<string, number>, f: Family, stage: Stage) { return tiers[f] ?? startLevel(stage); }
export function nextTier(level: number, firstTryRight: boolean) { return Math.max(1, Math.min(5, level + (firstTryRight ? 1 : -1))); }

const pics = (n: number, e: string) => Array(Math.max(0, Math.min(n, 30))).fill(e);
// litres a day, rounded real figures: sheep 4 to 6.5 L (OMAFRA), a duck about 1 L, a donkey about 20 L
const VISITORS: [string, string, number][] = [['sheep', '🐑', 5], ['ducks', '🦆', 1], ['donkeys', '🫏', 20]];

/* ---------- the day's water: how much do we carry? ---------- */
export function deliveryProblem(stage: Stage, level: number, n: Needs, day: number, rng: SeededRandom): Problem {
  const hasField = n.fields.length > 0, fieldL = hasField ? n.fields[0].L : 0, nf = n.fields.length;
  const season = seasonOf(day);
  const visitor = level >= 4 ? VISITORS[rng.range(0, VISITORS.length - 1)] : null, vCount = visitor ? rng.range(2, 3) : 0;
  const words = level >= 5 || stage === 'engineer' || stage === 'planner';
  if (stage === 'helper') {
    const gB = Math.ceil(goatNeed(day) / BUCKET_L), goatsB = GOATS * gB, hensB = 1, fieldB = hasField ? Math.ceil(fieldL / BUCKET_L) * nf : 0, vB = visitor ? 1 : 0;
    const inTrough = level >= 3 ? rng.range(1, 2) : 0;
    const total = goatsB + hensB + (level >= 2 ? fieldB : 0) + vB - inTrough;
    const parts = [`The ${GOATS} goats need ${gB === 1 ? '1 bucket' : `${gB} buckets`} each`, 'the hens need 1 bucket together'];
    if (level >= 2 && fieldB) parts.push(`the field needs ${fieldB} buckets`);
    if (visitor) parts.push(`and Oki's ${vCount} ducks need 1 bucket together`);
    const B = (n: number) => '🪣'.repeat(n);
    const pictures = words ? undefined : [...pics(GOATS, '🐐' + B(gB)), '🐔' + B(1), ...(level >= 2 && fieldB ? ['🥕' + B(fieldB)] : []), ...(vB ? ['🦆'.repeat(vCount) + B(1)] : [])];
    return {
      family: 'count', level, input: 'choice', unit: 'buckets', deliver: true, extra: inTrough,
      text: `${parts.join(', ')}.${inTrough ? ` There are already ${inTrough} buckets in the trough.` : ''} How many buckets do we carry?`,
      pictures, ...choiceSet(total, rng, 3),
      explain: `${[goatsB, hensB, level >= 2 ? fieldB : 0, vB].filter(Boolean).join(' + ')}${inTrough ? ` − ${inTrough}` : ''} = ${total} buckets.`,
      demo: 'short',
    };
  }
  // builder and up: litres
  const gL = goatNeed(day), goatsL = GOATS * gL, hensL = HENS * henNeed(day), fieldsL = fieldL * nf, vL = vCount * (visitor?.[2] ?? 0);
  const inTrough = level >= 4 ? rng.range(2, 5) : 0;
  const steps: string[] = [`${GOATS} goats drink ${gL} L each${season === 'dry' ? ' in this heat' : ''}`, `the ${HENS} hens drink ${hensL} L together`];
  if (level >= 2 && fieldsL) steps.push(nf > 1 ? `each of the ${nf} fields needs ${fieldL} L` : `the field needs ${fieldL} L${season === 'dry' ? ' (dry season)' : ''}`);
  if (visitor) steps.push(`Oki's ${vCount} ${visitor[0]} drink ${visitor[2]} L each`);
  const total = goatsL + hensL + (level >= 2 ? fieldsL : 0) + vL - inTrough;
  if (stage === 'planner' && level >= 4) {
    const pct = [10, 20, 25, 50][rng.range(0, 3)], base = total + inTrough, hot = Math.round(base * pct / 100);
    return {
      family: 'water', level, input: 'pad', unit: 'L', deliver: true, extra: inTrough,
      text: `${steps.join(', ')}. Today is hot: everyone needs ${pct}% more.${inTrough ? ` ${inTrough} L are already in the trough.` : ''} How many litres do we bring?`,
      answer: base + hot - inTrough,
      explain: `Usual need ${base} L, plus ${pct}% (${hot} L) = ${base + hot} L${inTrough ? `, minus the ${inTrough} L already there = ${base + hot - inTrough} L` : ''}.`, demo: 'short',
    };
  }
  return {
    family: 'water', level, input: stage === 'builder' && level <= 2 ? 'choice' : 'pad', unit: 'L', deliver: true, extra: inTrough,
    text: `${steps.join(', ')}.${inTrough ? ` ${inTrough} L are already in the trough.` : ''} How many litres do we bring today?`,
    pictures: words ? undefined : [...pics(GOATS, '🐐'), '🐔', ...(level >= 2 ? pics(nf, '🥕') : []), ...pics(vCount, visitor?.[1] ?? '')].filter(Boolean),
    ...(stage === 'builder' && level <= 2 ? choiceSet(total, rng, 6) : { answer: total }),
    explain: `${GOATS} × ${gL} = ${goatsL} L, + ${hensL} L${level >= 2 && fieldsL ? ` + ${fieldsL} L` : ''}${vL ? ` + ${vCount} × ${visitor![2]} = ${vL} L` : ''}${inTrough ? ` − ${inTrough} L` : ''} = ${total} L.`,
    demo: 'short',
  };
}

/* ---------- a planning question from the island's own tank ---------- */
export function rateProblem(level: number, tankL: number, dailyL: number): Problem {
  const days = Math.floor(tankL / dailyL), left = tankL - days * dailyL;
  return {
    family: 'rate', level, input: 'pad', unit: 'days',
    text: `Your tank holds ${tankL} L now. The farm drinks ${dailyL} L a day and no rain comes. How many full days will it last?`,
    answer: days, explain: `${dailyL} L a day: ${days} × ${dailyL} = ${days * dailyL} L. ${left ? `${left} L are left, not enough for one more day.` : 'Nothing is left.'} So ${days} full days.`, demo: 'season',
  };
}

export function loadProblem(level: number, tk: Tank): Problem {
  const kg = STAND[tk.stand].kg, empty = emptyKg(tk.cap);
  if (level <= 3) {
    const full = tankKg({ ...tk, L: tk.cap }), ok = full <= kg;
    return {
      family: 'load', level, input: 'choice', choices: ['Yes, it is safe', 'No, too heavy'], answer: ok ? 0 : 1,
      text: `Your stand holds ${kg} kg. 1 litre of water weighs 1 kg, and the empty ${tk.cap} L tank weighs ${empty} kg. Is the tank safe on it when full?`,
      explain: `Full: ${tk.cap} kg of water + ${empty} kg of tank = ${full} kg. The stand holds ${kg} kg, so it is ${ok ? 'safe' : `${full - kg} kg too heavy`}.`, demo: 'weight',
    };
  }
  const safe = safeLitres(tk);
  return {
    family: 'load', level, input: 'pad', unit: 'L',
    text: `Your stand holds ${kg} kg. The empty tank weighs ${empty} kg and can hold ${tk.cap} L. How many litres of water can it hold safely?`,
    answer: safe, explain: `${kg} kg − ${empty} kg for the tank leaves ${kg - empty} kg for water, and 1 L weighs 1 kg${tk.cap < kg - empty ? `. But the tank is full at ${tk.cap} L` : ''}, so ${safe} L at most.`, demo: 'weight',
  };
}

export function routeProblem(level: number, ground: number, stand: 'short' | 'tall', target: number, targetName: string): Problem {
  const head = ground + STAND[stand].levels, ok = target < head;
  return {
    family: 'route', level, input: 'choice', choices: ['Yes, it flows there', 'No, it cannot'], answer: ok ? 0 : 1,
    text: `The tank stands on ground ${ground} m high, on a ${STAND[stand].levels} m ${stand} stand, so its water is at ${head} m. Can the water flow through a pipe to the ${targetName} at ${target} m?`,
    explain: `Water flows only downhill. ${head} m is ${ok ? 'higher than' : target === head ? 'the same as' : 'lower than'} ${target} m, so ${ok ? 'yes, it flows' : 'no: raise the tank or move the ' + targetName}.`, demo: 'downhill',
  };
}

export function droughtProblem(level: number, tankL: number, wellL: number, dailyL: number): Problem {
  const lack = Math.max(1, dailyL - wellL), days = Math.floor(tankL / lack);
  return {
    family: 'drought', level, input: 'pad', unit: 'days',
    text: `Drought! The river is low and the well gives only ${wellL} L a day. The farm needs ${dailyL} L a day. The tank holds ${tankL} L to make up the rest. How many full days until the tank is empty?`,
    answer: days, explain: `Each day the tank gives ${dailyL} − ${wellL} = ${lack} L. ${tankL} ÷ ${lack} = ${days} full days${tankL % lack ? ` (${tankL % lack} L left over)` : ''}.`, demo: 'season',
  };
}

export const OPTIMISE = {
  budget: 60,
  options: [
    { label: '100 L tank + short stand (30 planks)', cap: 100, stand: 'short' as const, cost: 30 },
    { label: '200 L tank + short stand (45 planks)', cap: 200, stand: 'short' as const, cost: 45 },
    { label: '200 L tank + tall stand (60 planks)', cap: 200, stand: 'tall' as const, cost: 60 },
    { label: '100 L tank + tall stand (45 planks)', cap: 100, stand: 'tall' as const, cost: 45 },
  ],
  reasons: [
    'It holds the most water safely, reaches higher ground, and fits the 60 planks.',
    'It is the cheapest, so it must be the best.',
    'A bigger tank is always best, even if the stand is too weak.',
  ],
};
export function optimiseProblem(level: number): Problem {
  return {
    family: 'optimise', level, input: 'choice', choices: OPTIMISE.options.map((o) => o.label), answer: 2,
    text: `You have ${OPTIMISE.budget} planks for your rain tank. A short stand (1 m) holds 150 kg, a tall stand (2 m) holds 250 kg. Empty tanks weigh 8 kg (100 L) and 15 kg (200 L). Which setup is best?`,
    explain: 'A full 200 L tank weighs 200 + 15 = 215 kg: too heavy for a short stand (150 kg), safe on a tall one (250 kg). It holds the most, sends water 1 m higher and uses exactly 60 planks.', demo: 'weight',
  };
}

/** Choices around the right number (for the youngest and for easy levels). */
export function choiceSet(right: number, rng: SeededRandom, spread: number): { choices: string[]; answer: number } {
  const set = new Set([right]);
  for (let k = 0; set.size < 4 && k < 40; k++) { const w = right + (rng.range(0, 1) ? 1 : -1) * rng.range(1, spread); if (w > 0) set.add(w); }
  const all = [...set];
  for (let i = all.length - 1; i > 0; i--) { const j = rng.range(0, i); [all[i], all[j]] = [all[j], all[i]]; }
  return { choices: all.map(String), answer: all.indexOf(right) };
}

/** Is this answer right? Pad answers are numbers; choice answers are indexes. */
export const check = (p: Problem, given: number) => given === p.answer;
/** The number of water units the child decided to bring (choice problems hold the number in the label). */
export const amountOf = (p: Problem, given: number) => (p.input === 'choice' ? Number(p.choices![given]) : given);
