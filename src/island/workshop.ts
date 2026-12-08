/**
 * Phase 1, M4: the workshop. The first visit is the safety lesson (Tamo shows, you try with him, then alone);
 * it earns the Safety badge. Then the child makes bamboo pipe pieces, a second bucket for a carrying yoke and
 * tank stands, each with a measuring problem. Real sizes: bamboo poles 4 m, planks 2 m, buckets 5 L.
 * A wrong step is stopped kindly and explained; no injury is ever shown.
 */
import { SeededRandom } from '../core/rng';
import type { Stage } from './placement';
import { STAND, BUCKET_L, pipesFree, type StandKind, type Stock } from './farm';
import { choiceSet, check, tierOf, nextTier, type Problem } from './problems';
import { ask, why, type WaterCtx } from './water';
import { sfx } from './sfx';

export const POLE_M = 4, PLANK_M = 2;
export const STAND_PLANKS: Record<StandKind, number> = { short: 4, tall: 6 };
export const BUCKET_PLANKS = 3;

/* ---------------------------------------------------------------- pure problems (tested) */
export function pipeProblem(stage: Stage, level: number, rng: SeededRandom, bamboo: number): { p: Problem; poles: number; pieces: number } {
  if (stage === 'helper') {
    const poles = Math.max(1, Math.min(bamboo, 2));
    return { poles, pieces: poles * 4, p: { family: 'craft', level, input: 'choice', unit: 'pieces', ...choiceSet(poles * 4, rng, 3),
      text: `Tamo cuts each bamboo pole into 4 pipe pieces. How many pieces from ${poles} pole${poles > 1 ? 's' : ''}?`,
      pictures: Array(poles).fill('🎋 ✂️ ▫️▫️▫️▫️'), explain: `${Array(poles).fill(4).join(' + ')} = ${poles * 4} pieces.`, demo: 'short' } };
  }
  if (stage === 'builder') {
    const poles = Math.max(1, Math.min(bamboo, rng.range(1, 3)));
    return { poles, pieces: poles * POLE_M, p: { family: 'craft', level, input: 'pad', unit: 'pieces', answer: poles * POLE_M,
      text: `A bamboo pole is ${POLE_M} m long. Each pipe piece is 1 m. How many pieces do you get from ${poles} pole${poles > 1 ? 's' : ''}?`,
      explain: `${poles} × ${POLE_M} m = ${poles * POLE_M} m, and each piece is 1 m: ${poles * POLE_M} pieces.`, demo: 'short' } };
  }
  const cap = Math.max(1, bamboo) * POLE_M;   // never ask for more poles than the child has
  const need = Math.min(cap, stage === 'engineer' ? rng.range(5, 11) : rng.range(13, 22)) - (cap <= 8 ? rng.range(0, 2) : 0), poles = Math.ceil(need / POLE_M);
  if (stage === 'engineer') return { poles, pieces: need, p: { family: 'craft', level, input: 'pad', unit: 'poles', answer: poles,
    text: `You need ${need} pipe pieces of 1 m. Each bamboo pole is ${POLE_M} m long. How many poles must you cut?`,
    explain: `${need} ÷ ${POLE_M} = ${(need / POLE_M).toFixed(2).replace(/\.?0+$/, '')}. Part of a pole still means cutting a whole pole, so round up: ${poles} poles.`, demo: 'short' } };
  const left = poles * POLE_M - need;
  return { poles, pieces: need, p: { family: 'craft', level, input: 'pad', unit: 'm', answer: left,
    text: `You need ${need} pipe pieces of 1 m from ${POLE_M} m bamboo poles. You cut as few poles as possible. How many metres of bamboo are left over?`,
    explain: `${need} ÷ ${POLE_M} rounds up to ${poles} poles = ${poles * POLE_M} m. ${poles * POLE_M} − ${need} = ${left} m left over.`, demo: 'short' } };
}

export function bucketProblem(stage: Stage, level: number, rng: SeededRandom): Problem {
  if (stage === 'helper') { const made = rng.range(3, 6);
    return { family: 'craft', level, input: 'choice', unit: 'staves', ...choiceSet(8 - made, rng, 2), pictures: [`${'🪵'.repeat(made)} ${'▫️'.repeat(8 - made)}`],
      text: `A bucket needs 8 wooden staves. You made ${made}. How many more?`, explain: `8 − ${made} = ${8 - made}.`, demo: 'short' }; }
  if (stage === 'builder') { const L = 10 * rng.range(2, 4);
    return { family: 'craft', level, input: 'pad', unit: 'trips', answer: L / (2 * BUCKET_L),
      text: `With 2 buckets of ${BUCKET_L} L on a yoke you carry ${2 * BUCKET_L} L each trip. How many trips for ${L} L?`, explain: `${L} ÷ ${2 * BUCKET_L} = ${L / (2 * BUCKET_L)} trips.`, demo: 'short' }; }
  if (stage === 'engineer') return { family: 'craft', level, input: 'pad', unit: 'kg', answer: 2 * BUCKET_L + 2,
    text: `Two full ${BUCKET_L} L buckets hang on the yoke. Each empty bucket weighs 1 kg. How heavy is the whole load?`,
    explain: `Water: 2 × ${BUCKET_L} L = ${2 * BUCKET_L} kg (1 L weighs 1 kg). Buckets: 2 kg. Total ${2 * BUCKET_L + 2} kg.`, demo: 'weight' };
  const L = 10 * rng.range(3, 6), mins = 4, saved = (L / BUCKET_L - L / (2 * BUCKET_L)) * mins;
  return { family: 'craft', level, input: 'pad', unit: 'minutes', answer: saved,
    text: `The farm needs ${L} L. A trip to the river and back takes ${mins} minutes. One bucket carries ${BUCKET_L} L, the yoke with 2 buckets ${2 * BUCKET_L} L. How many minutes does the yoke save?`,
    explain: `1 bucket: ${L / BUCKET_L} trips × ${mins} = ${(L / BUCKET_L) * mins} min. Yoke: ${L / (2 * BUCKET_L)} trips × ${mins} = ${(L / (2 * BUCKET_L)) * mins} min. Saved: ${saved} min.`, demo: 'short' };
}

export function standProblem(stage: Stage, level: number, kind: StandKind, rng: SeededRandom): Problem {
  const leg = STAND[kind].levels;  // metres
  if (stage === 'helper') { const cut = rng.range(1, 3);
    return { family: 'craft', level, input: 'choice', unit: 'legs', ...choiceSet(4 - cut, rng, 2), pictures: [`${'🪵'.repeat(cut)} ${'▫️'.repeat(4 - cut)}`],
      text: `A stand needs 4 legs. Tamo has cut ${cut}. How many more legs?`, explain: `4 − ${cut} = ${4 - cut}.`, demo: 'short' }; }
  if (stage === 'builder') return { family: 'craft', level, input: 'pad', unit: 'm', answer: 4 * leg + 4,
    text: `The ${kind} stand has 4 legs of ${leg} m and 4 top boards of 1 m. How many metres of wood is that?`,
    explain: `4 × ${leg} m = ${4 * leg} m, plus 4 × 1 m = 4 m. Total ${4 * leg + 4} m.`, demo: 'short' };
  const braces = stage === 'planner' ? 2 : 0, planks = (4 * leg) / PLANK_M + 4 / PLANK_M + braces;
  return { family: 'craft', level, input: 'pad', unit: 'planks', answer: planks,
    text: `Planks are ${PLANK_M} m long. The ${kind} stand needs 4 legs of ${leg} m and 4 top boards of 1 m${braces ? ', plus 2 diagonal braces of 1.5 m (one brace per plank, the rest is offcut)' : ''}. How many planks?`,
    explain: `Legs: 4 × ${leg} m = ${4 * leg} m = ${(4 * leg) / PLANK_M} planks. Top: 4 m = 2 planks.${braces ? ' Braces: 2 planks.' : ''} Total ${planks}.`, demo: 'short' };
}

/* ---------------------------------------------------------------- the safety lesson */
const STEPS: { q: string; choices: string[]; answer: number; stop: string }[] = [
  { q: 'We are going to saw a plank. What do we do first?', choices: ['🧤🥽 Put on gloves and goggles', '🪚 Pick up the saw', '🩴 Take off our shoes'],
    answer: 0, stop: 'Stop! Gear first, always: gloves, goggles and closed shoes. Tools wait on the wall until we are ready.' },
  { q: 'Where do we saw the plank?', choices: ['On my knee', 'On the bench, with the plank clamped', 'On the ground'],
    answer: 1, stop: 'Let\'s stop and think: a plank on your knee or on the ground can slip. On the bench, clamped tight, it stays still and your hands stay safe.' },
  { q: 'A friend walks in while you are sawing. What do you do?', choices: ['Keep sawing fast', 'Stop, put the saw down, then talk'],
    answer: 1, stop: 'Better to stop: when you look away, the saw can slip. Put it down, then talk.' },
  { q: 'We are finished. What now?', choices: ['Leave the saw on the floor', 'Tools back on the wall, sweep the sawdust'],
    answer: 1, stop: 'Someone could step on a saw on the floor. Every tool goes back on its hook, and we sweep up.' },
];

export async function safetyLesson(c: WaterCtx): Promise<void> {
  const m = c.mentor;
  await m.say('tamo', `Welcome to the workshop, ${c.nick()}! Real builders learn the safety rules before anything else. Watch me first.`, ['Watch ▸']);
  await m.say('tamo', 'Gloves on. Goggles on. Closed shoes. The plank goes on the bench, clamped. I saw slowly, eyes on the line. Then the saw goes back on its hook.', ['Now me ▸']);
  for (const [i, st] of STEPS.entries()) {
    for (;;) {
      const p: Problem = { family: 'craft', level: 1, input: 'choice', choices: st.choices, answer: st.answer, text: `${i < 2 ? 'Together: ' : 'Your turn: '}${st.q}`, explain: '', demo: 'short' };
      const g = await ask(m, 'tamo', p);
      if (g === st.answer) break;
      await m.say('tamo', st.stop, ['Try again ▸']);
    }
  }
  c.saveFarm({ ...c.farm(), safety: true });
  sfx.badge();
  c.learn('gear');
  await m.say('tamo', '🦺 You earned the Safety badge! The workshop is yours now. In real life, use real tools only with a grown-up next to you.', ['Great ▸']);
}

/* ---------------------------------------------------------------- the workshop visit */
async function gearCheck(c: WaterCtx): Promise<void> {
  for (;;) {
    const g = await c.mentor.say('tamo', 'Ready to work?', ['🪚 Just start', '🧤🥽 Gear on, plank clamped']);
    if (g === 1) return;
    await c.mentor.say('tamo', 'Stop! Gear on and the plank clamped first. Every time, even for a quick cut.', ['OK ▸']);
  }
}

export async function workshop(c: WaterCtx): Promise<void> {
  const m = c.mentor;
  if (!c.farm().safety) await safetyLesson(c);
  for (;;) {
    const s = c.farm().stock;
    const pick = await m.say('tamo', `What shall we make? You have ${s.planks} planks (2 m), ${s.bamboo} bamboo poles (4 m) and ${pipesFree(c.farm(), c.items())} pipe pieces. Each new day brings 4 planks and 2 poles.`,
      ['🎋 Pipe pieces', s.buckets < 2 ? '🪣 A second bucket' : '🪣 Buckets: done', '🪵 A tank stand', '✓ Done']);
    if (pick === 3 || pick < 0) return;
    if (pick === 0) await makePipes(c);
    else if (pick === 1) await makeBucket(c);
    else await makeStand(c);
  }
}

async function solve(c: WaterCtx, p: Problem): Promise<boolean> {
  const stage = c.stage(), g = await ask(c.mentor, 'tamo', p), ok = check(p, g);
  c.saveFarm({ ...c.farm(), tiers: { ...c.farm().tiers, craft: nextTier(tierOf(c.farm().tiers, 'craft', stage), ok) } });
  if (!ok) await why(c.mentor, 'tamo', p);
  return ok;
}
const take = (c: WaterCtx, d: Partial<Stock>) => {
  const f = c.farm(), s = { ...f.stock };
  for (const [k, v] of Object.entries(d) as [keyof Stock, number][]) s[k] += v;
  c.saveFarm({ ...f, stock: s });
};
const rngFor = (c: WaterCtx) => new SeededRandom(c.farm().day * 131 + c.farm().stock.pipes * 7 + c.farm().stock.planks);

async function makePipes(c: WaterCtx) {
  const f = c.farm();
  if (f.stock.bamboo < 1) { await c.mentor.say('tamo', 'No bamboo poles left. Oki brings 2 more from the river bank every new day.', ['OK ▸']); return; }
  const { p, poles, pieces } = pipeProblem(c.stage(), tierOf(f.tiers, 'craft', c.stage()), rngFor(c), f.stock.bamboo);
  if (poles > f.stock.bamboo) { await c.mentor.say('tamo', `That job needs ${poles} poles and we have ${f.stock.bamboo}. Let's wait for more bamboo.`, ['OK ▸']); return; }
  await gearCheck(c);
  const ok = await solve(c, p);
  take(c, { bamboo: -poles, pipes: pieces });
  await c.mentor.say('tamo', `${ok ? 'Exactly. ' : ''}${pieces} new pipe pieces. You have ${pipesFree(c.farm(), c.items())} ready to lay: tap 🔧 Pipe.`, ['OK ▸']);
}

async function makeBucket(c: WaterCtx) {
  const f = c.farm();
  if (f.stock.buckets >= 2) { await c.mentor.say('tamo', 'You already carry two buckets on a yoke. That is the most a young back should carry.', ['OK ▸']); return; }
  if (f.stock.planks < BUCKET_PLANKS) { await c.mentor.say('tamo', `A bucket takes ${BUCKET_PLANKS} planks. We have ${f.stock.planks}.`, ['OK ▸']); return; }
  await gearCheck(c);
  const ok = await solve(c, bucketProblem(c.stage(), tierOf(f.tiers, 'craft', c.stage()), rngFor(c)));
  take(c, { planks: -BUCKET_PLANKS, buckets: 1 });
  await c.mentor.say('tamo', `${ok ? 'Right! ' : ''}A second bucket and a yoke for your shoulders: now you carry ${2 * BUCKET_L} L each trip.`, ['OK ▸']);
}

async function makeStand(c: WaterCtx) {
  const f = c.farm(), items = c.items();
  const tanks = items.filter((q) => q.kind === 'tank');
  if (!tanks.length) { await c.mentor.say('tamo', 'Build a rain tank first, then we make a stand for it.', ['OK ▸']); return; }
  const target = tanks.find((q) => f.tanks[q.id]?.broken) ?? tanks[0];
  const kind: StandKind = (['short', 'tall'] as const)[await c.mentor.say('tamo', `Which stand? Short (1 m) holds ${STAND.short.kg} kg and takes ${STAND_PLANKS.short} planks. Tall (2 m) holds ${STAND.tall.kg} kg, sends water 1 m higher and takes ${STAND_PLANKS.tall} planks.`, ['Short stand', 'Tall stand'])];
  if (f.stock.planks < STAND_PLANKS[kind]) { await c.mentor.say('tamo', `We need ${STAND_PLANKS[kind]} planks and have ${f.stock.planks}. More wood comes every day.`, ['OK ▸']); return; }
  await gearCheck(c);
  const ok = await solve(c, standProblem(c.stage(), tierOf(f.tiers, 'craft', c.stage()), kind, rngFor(c)));
  take(c, { planks: -STAND_PLANKS[kind] });
  const f2 = c.farm(), old = f2.tanks[target.id] ?? { cap: 100, stand: 'short' as StandKind, L: 0, over: 0, broken: false };
  c.saveFarm({ ...f2, tanks: { ...f2.tanks, [target.id]: { ...old, stand: kind, broken: false, over: 0 } } });
  c.learn('weight');
  if (kind === 'tall') c.learn('pressure');
  c.refresh();
  await c.mentor.say('tamo', `${ok ? 'Well measured. ' : ''}The tank stands on its new ${kind} stand.`, ['OK ▸']);
}
