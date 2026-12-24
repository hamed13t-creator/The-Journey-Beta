/**
 * The sea: fishing when the tide turns, and a raft that floats. Real figures (checked 2026-12-09):
 * - Two high tides a day, about 12 h 25 min apart (NOAA: https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html ).
 * - A log floats because wood is lighter than water. Pine is about 500 kg per m³, water 1000: each m³ of log can hold up
 *   about 500 kg more before it sinks (Archimedes). A log 2 m long and 20 cm across is about 0.063 m³: about 30 kg.
 */
import { SeededRandom, randomSeed } from '../core/rng';
import type { Quest } from './explore';
import type { Mentor } from './mentor';
import type { Stage } from './placement';
import type { Problem } from './problems';
import { sfx } from './sfx';

const shuffle = <T,>(a: T[], rng: SeededRandom) => { for (let i = a.length - 1; i > 0; i--) { const j = rng.range(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (right: string, wrong: string[], rng: SeededRandom) => { const c = shuffle([right, ...wrong], rng); return { choices: c, answer: c.indexOf(right) }; };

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

export interface SeaCtx {
  mentor: Mentor; stage: () => Stage; quest: () => Quest; setQuest: (q: Quest) => void;
  ask: (p: Problem) => Promise<boolean>; level: (f: Problem['family']) => number; learn: (id: string) => void;
  /** Walk the hero to the fishing rocks. */
  toFishing: () => Promise<void>;
  /** Put the raft on the beach. */
  raftOn: () => void;
}
const sayExplain = async (m: Mentor, ok: boolean, p: Problem) => { await m.say('tamo', `${ok ? 'Yes! ' : 'Let\'s see: '}${p.explain}`, ['Next ▸']); };

/** First the tides and one fish (take only what we need), on another day the raft. */
export async function seaStep(c: SeaCtx): Promise<void> {
  const m = c.mentor, stg = c.stage(), q0 = c.quest();
  if (!q0.sea) {
    await m.say('tamo', 'Fish bite best when the tide turns. The sea here rises and falls only a little, about 20 to 40 cm, twice a day.', ['Next ▸']);
    const p = tideQuestion(stg, c.level('tide'), new SeededRandom(randomSeed()));
    if (p) await sayExplain(m, await c.ask(p), p);
    m.hide();
    await c.toFishing();
    sfx.right();
    await m.say('tamo', 'A bite! 🐟 One fish for dinner. We keep only what we need, and put the small ones back so they can grow. (Fish from the rocks only with a grown-up, away from big waves.)', ['🐟 Into the basket']);
    c.setQuest({ ...c.quest(), sea: 1, food: Math.max(c.quest().food, 2) });
    c.learn('tides');
    return;
  }
  await m.say('tamo', 'Now a raft, to fish further out and one day visit other islands. Why does wood float?', ['Why? ▸']);
  const p = raftQuestion(stg, c.level('tide'));
  if (p) await sayExplain(m, await c.ask(p), p);
  else await m.say('tamo', 'Wood is lighter than water, so it floats. Lots of logs together can carry us!', ['Build it ▸']);
  c.raftOn(); sfx.place();
  c.setQuest({ ...c.quest(), sea: 2 });
  c.learn('float');
  await m.say('tamo', 'Five logs tied with our rope, a mast and a paddle: our raft! We always wear something that floats and stay close to the shore.', ['Hooray ▸']);
}
