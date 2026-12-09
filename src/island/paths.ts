/**
 * Story beta S4 (rules only): the water choice, then the needs director's two paths, Land or Sea.
 *
 * Real figures (checked 2026-12-09):
 * - A suction hand pump at the top of a well can lift water only about 7 m (air pressure can push it up at most
 *   about 10 m in theory). Deeper water needs a pump down in the well, or a rope and bucket. Akvopedia:
 *   https://akvopedia.org/wiki/Suction_plunger_handpump
 * - Wells close to the sea can draw salty water (sea water seeps into the ground water near the shore).
 * - Water pressure grows with depth: about 1 bar more for every 10 m of water, so a dam wall is thicker at the bottom,
 *   and a spillway lets flood water pass over safely.
 * - A channel must slope downhill all the way; where it drops steeply, running water digs it out (erosion), so it is
 *   lined with stones.
 * - Broad beans: sow in autumn or spring, rows about 45 cm apart, plants 15 to 23 cm apart (RHS:
 *   https://www.rhs.org.uk/vegetables/broad-beans/grow-your-own ). Beans, like other legumes, feed nitrogen to the soil.
 * - Tomatoes need warmth: sow in spring, plant out when frosts are over (RHS). Wheat in the Mediterranean is sown in
 *   autumn and harvested in early summer.
 * - Two high tides a day, about 12 h 25 min apart (NOAA: https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html ); in the
 *   Mediterranean the tide rises only about 20 to 40 cm.
 * - A log floats because wood is lighter than water. Pine is about 500 kg per m³, water 1000: each m³ of log can hold up
 *   about 500 kg more before it sinks (Archimedes). A log 2 m long and 20 cm across is about 0.063 m³: about 30 kg.
 */
import type { Stage } from './placement';
import type { Problem } from './problems';
import { SeededRandom } from '../core/rng';
import { N, idx, inside, flowsTo, type Terrain, type Placed } from './world';

export type WaterPlan = 'channel' | 'well' | 'tank' | 'dam';
export const WATER_PLANS: { id: WaterPlan; emoji: string; name: string; good: string; hard: string; minAge: number }[] = [
  { id: 'channel', emoji: '🏞️', name: 'Dig a channel', good: 'Brings the stream close to the farm. Water flows by itself.', hard: 'It must slope downhill all the way. Stream water must be boiled to drink.', minAge: 5 },
  { id: 'well', emoji: '🪣', name: 'Dig a well', good: 'The cleanest water, even in a drought.', hard: 'Slow digging. A hand pump at the top lifts water only about 7 m.', minAge: 5 },
  { id: 'tank', emoji: '🛢️', name: 'Raise a rain tank', good: 'Rain from the roof, stored high so it flows to the farm.', hard: 'Only fills when it rains. The stand must hold the weight.', minAge: 5 },
  { id: 'dam', emoji: '🧱', name: 'Build a small dam', good: 'A pond that stores water for the dry season.', hard: 'Water pushes hard on the wall, hardest at the bottom. Floods need a spillway.', minAge: 11 },
];
export const plansFor = (age: number) => WATER_PLANS.filter((p) => age >= p.minAge);

/* ---------------------------------------------------------------- the well */
export const SUCTION_MAX_M = 7;
/** How deep the ground water is under a tile: the shore is shallow but salty, the plain about 4 m, the hill about 9 m. */
export function wellDepth(t: Terrain, x: number, z: number): { m: number; salty: boolean } {
  const l = t.h[idx(x, z)];
  return l <= 1 ? { m: 2, salty: true } : l === 2 ? { m: 4, salty: false } : { m: 9, salty: false };
}
export const pumpWorks = (depth: number) => depth <= SUCTION_MAX_M;

const shuffle = <T,>(a: T[], rng: SeededRandom) => { for (let i = a.length - 1; i > 0; i--) { const j = rng.range(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (right: string, wrong: string[], rng: SeededRandom) => { const c = shuffle([right, ...wrong], rng); return { choices: c, answer: c.indexOf(right) }; };

export function wellQuestion(stage: Stage, level: number, depth: number, rng: SeededRandom): Problem | null {
  if (stage === 'helper') return null;
  if (stage === 'builder') return { family: 'flow', level, input: level >= 3 ? 'pad' : 'choice', unit: 'days', ...(level >= 3 ? { answer: depth } : pick(String(depth), [String(depth + 2), String(depth * 2), '1'], rng)),
    text: `The water is ${depth} m down. We can dig 1 m a day, safely, with the sides held up. How many days of digging?`,
    explain: `${depth} m ÷ 1 m a day = ${depth} days.`, demo: 'short' };
  return { family: 'flow', level, input: 'choice', ...pick(pumpWorks(depth) ? 'Yes' : 'No', [pumpWorks(depth) ? 'No' : 'Yes'], rng),
    text: `The water is ${depth} m down. A hand pump at the top of the well sucks water up, but air pressure can only push it about ${SUCTION_MAX_M} m. Will the pump work here?`,
    explain: pumpWorks(depth) ? `${depth} m is less than ${SUCTION_MAX_M} m, so the pump can lift it.` : `${depth} m is more than ${SUCTION_MAX_M} m: the water would stop rising. We need a rope and bucket, or a pump down in the well.`, demo: 'height' };
}

/* ---------------------------------------------------------------- the channel */
export interface ChannelNet { wet: Set<number>; uphill: Set<number> }
/** Water enters a channel tile next to the stream and runs on through joined channel tiles, never uphill. */
export function channelNet(t: Terrain, items: Placed[]): ChannelNet {
  const ch = new Set(items.filter((p) => p.kind === 'channel').map((p) => idx(p.x, p.z)));
  const wet = new Set<number>(), todo: number[] = [];
  const D: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const i of ch) {
    const x = i % N, z = (i / N) | 0;
    if (D.some(([a, b]) => inside(x + a, z + b) && t.river[idx(x + a, z + b)] && flowsTo(t, idx(x + a, z + b), i))) { wet.add(i); todo.push(i); }
  }
  while (todo.length) {
    const i = todo.pop()!, x = i % N, z = (i / N) | 0;
    for (const [a, b] of D) { const j = idx(x + a, z + b); if (inside(x + a, z + b) && ch.has(j) && !wet.has(j) && flowsTo(t, i, j)) { wet.add(j); todo.push(j); } }
  }
  const uphill = new Set([...ch].filter((i) => !wet.has(i) && D.some(([a, b]) => { const x = (i % N) + a, z = ((i / N) | 0) + b; const j = idx(x, z); return inside(x, z) && (wet.has(j) || t.river[j]) && t.h[i] > t.h[j]; })));
  return { wet, uphill };
}

export function channelQuestion(stage: Stage, level: number, rng: SeededRandom): Problem | null {
  if (stage === 'helper') return null;
  if (stage === 'builder') return { family: 'flow', level, input: 'choice', ...pick('Downhill all the way', ['Uphill to the farm', 'Up and down like a wave'], rng),
    text: 'Our channel will carry stream water to the farm. Which way must it go?', explain: 'Water only runs downhill (or along flat ground). One uphill bit and it stops there.', demo: 'downhill' };
  if (stage === 'engineer') return { family: 'flow', level, input: 'pad', unit: 'cm', answer: 10,
    text: 'A gentle channel drops about 1 cm for every metre. Ours is 10 m long. How many cm lower is the end than the start?',
    explain: '10 m × 1 cm = 10 cm. Gentle is good: too steep and the water digs the channel out.', demo: 'downhill' };
  return { family: 'flow', level, input: 'choice', unit: '%', ...pick('100%', ['1%', '10%', '50%'], rng),
    text: 'From the hill to the plain the ground drops 1 m in 1 m of channel. As a slope, that is…', explain: 'Drop ÷ length = 1 ÷ 1 = 100%. Much too steep: there we line the channel with stones so it does not wash away.', demo: 'downhill' };
}

/* ---------------------------------------------------------------- the dam (11+) */
export const BAR_PER_10M = 1;
export function damQuestions(stage: Stage, level: number, rng: SeededRandom): Problem[] {
  const out: Problem[] = [{ family: 'flow', level, input: 'choice', ...pick('At the bottom', ['At the top', 'The same everywhere'], rng),
    text: 'Water pushes on a dam wall. Where does it push hardest?', explain: 'Pressure grows with depth: about 1 bar more for every 10 m. So the wall is thickest at the bottom.', demo: 'weight' }];
  out.push(stage === 'planner'
    ? { family: 'flow', level, input: 'choice', unit: 'bar', ...pick('0.2', ['2', '0.02', '20'], rng), text: 'Our pond is 2 m deep. About how much extra pressure is there at the bottom of the wall?', explain: '1 bar for every 10 m, so 2 m gives about 0.2 bar.', demo: 'weight' }
    : { family: 'flow', level, input: 'choice', ...pick('A spillway', ['A taller flag', 'A thinner wall'], rng), text: 'In a big storm the pond could overflow and wash the dam away. What do dams have for that?', explain: 'A spillway: a low, strong path where extra water can pass safely.', demo: 'weight' });
  return out;
}

/* ---------------------------------------------------------------- the needs director: Land or Sea */
export type Path = 'land' | 'sea';
/** Suggest the path that fits the child's interests (plants, animals -> land; machines, building -> sea, the raft). */
export function suggestPath(interests: string[]): Path {
  const land = interests.filter((i) => i === 'plants' || i === 'animals').length, sea = interests.filter((i) => i === 'machines' || i === 'building' || i === 'space').length;
  return sea > land ? 'sea' : 'land';
}

export type CropId = 'beans' | 'wheat' | 'tomato';
export const CROPS: Record<CropId, { emoji: string; name: string; when: 'rainy' | 'dry'; card: string }> = {
  beans: { emoji: '🫘', name: 'Broad beans', when: 'rainy', card: 'Sow in autumn or spring, rows 45 cm apart, plants about 20 cm apart. Beans feed nitrogen to the soil.' },
  wheat: { emoji: '🌾', name: 'Wheat', when: 'rainy', card: 'Sown in autumn, it grows with the winter rain and is harvested in early summer. Bread!' },
  tomato: { emoji: '🍅', name: 'Tomatoes', when: 'dry', card: 'Need warmth and lots of water. Sow in spring and plant out when the cold is over; tie them to stakes.' },
};
export const cropFits = (c: CropId, season: 'rainy' | 'dry') => CROPS[c].when === season;

export function rowQuestion(stage: Stage, level: number): Problem | null {
  if (stage === 'helper') return null;
  if (stage === 'builder') return { family: 'crop', level, input: 'pad', unit: 'plants', answer: 10,
    text: 'Each bean plant needs 20 cm of row. Our row is 2 m long. How many plants fit in the row?', explain: '2 m = 200 cm. 200 ÷ 20 = 10 plants.', demo: 'short' };
  if (stage === 'engineer') return { family: 'crop', level, input: 'pad', unit: 'rows', answer: 4,
    text: 'Rows of beans need 45 cm each, side by side. How many whole rows fit across our 2 m bed?', explain: '200 ÷ 45 = 4.4, so 4 whole rows (the rest is the path).', demo: 'short' };
  return { family: 'crop', level, input: 'pad', unit: 'plants', answer: 60,
    text: 'Our bed is 3 m long and 2 m wide. Rows 45 cm wide run along the 3 m side, plants every 20 cm. How many plants?', explain: '200 ÷ 45 → 4 rows. 300 ÷ 20 = 15 plants a row. 4 × 15 = 60 plants.', demo: 'short' };
}

/* ---------------------------------------------------------------- the sea */
export const TIDE_GAP_MIN = 12 * 60 + 25;
export const fmtTime = (min: number) => { const m = ((min % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
export function tideQuestion(stage: Stage, level: number, rng: SeededRandom): Problem | null {
  if (stage === 'helper') return null;
  const hi = rng.range(5, 8) * 60 + rng.range(0, 5) * 10, next = hi + TIDE_GAP_MIN;
  const opts = [fmtTime(next), fmtTime(hi + 12 * 60), fmtTime(hi + 6 * 60 + 12), fmtTime(hi + 24 * 60)];
  if (stage === 'builder') return { family: 'tide', level, input: 'choice', ...pick(fmtTime(hi + 12 * 60), [fmtTime(hi + 6 * 60), fmtTime(hi + 24 * 60), fmtTime(hi + 2 * 60)], rng),
    text: `High tide was at ${fmtTime(hi)}. The sea comes up about twice a day, roughly every 12 hours. About when is the next high tide?`,
    explain: `${fmtTime(hi)} + 12 hours ≈ ${fmtTime(hi + 12 * 60)} (really 12 h 25 min, so a little later: ${fmtTime(next)}).`, demo: 'short' };
  return { family: 'tide', level, input: 'choice', ...pick(opts[0], opts.slice(1, 4), rng),
    text: `High tide was at ${fmtTime(hi)}. High tides come every 12 h 25 min. When is the next one?`,
    explain: `${fmtTime(hi)} + 12 h 25 min = ${fmtTime(next)}. Each day the tides come about 50 minutes later.`, demo: 'short' };
}

export const LOG_LIFT_KG = 30;
export function raftQuestion(stage: Stage, level: number): Problem | null {
  if (stage === 'helper') return null;
  if (stage === 'builder') return { family: 'tide', level, input: 'pad', unit: 'logs', answer: 4,
    text: `Each log can hold up about ${LOG_LIFT_KG} kg before it sinks. You, Tamo and the fishing gear weigh about 110 kg. How many logs at least?`,
    explain: `3 logs hold 90 kg: not enough. 4 logs hold 120 kg: enough. (Real rafts get extra logs to be safe.)`, demo: 'weight' };
  if (stage === 'engineer') return { family: 'tide', level, input: 'pad', unit: 'kg', answer: 500,
    text: 'A log floats because wood is lighter than water. Pine is about 500 kg per m³, water 1000 kg per m³. How many kg can 1 m³ of pine hold up before it sinks?',
    explain: '1000 − 500 = 500 kg for each m³ (Archimedes: the water pushes up with the weight of the water moved).', demo: 'weight' };
  return { family: 'tide', level, input: 'pad', unit: 'kg', answer: 31,
    text: 'A pine log is 2 m long and 20 cm across: volume = π × 0.1² × 2 m³. It holds up (1000 − 500) kg per m³. About how many kg, to the nearest kg?',
    explain: 'π × 0.01 × 2 ≈ 0.0628 m³. 0.0628 × 500 ≈ 31 kg.', demo: 'weight' };
}
