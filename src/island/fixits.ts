/**
 * Phase 1, M4: Oki's plumbing fix-its. Three calls (a dripping tap, a leaking joint, a trough that won't fill),
 * each at 3 levels by age (easy 5-9, medium 10-14, advanced 15-20). Every call runs: look -> make safe (close the
 * valve first, always) -> reason it out -> fix and test -> an "In real life" card. Under 12 the card always says
 * stop and ask an adult. Real figures: a drip is about 1/4 mL (USGS), 10 m of water height gives about 1 bar.
 */
import { SeededRandom } from '../core/rng';
import { check, type Problem } from './problems';
import { ask, why, type WaterCtx } from './water';

export type CallId = 'drip' | 'joint' | 'trough';
export const CALL_ORDER: CallId[] = ['drip', 'joint', 'trough'];
export type Band = 'easy' | 'medium' | 'advanced';
export const bandFor = (age: number): Band => (age <= 9 ? 'easy' : age <= 14 ? 'medium' : 'advanced');
export const DROPS_PER_L = 4000, MIN_PER_DAY = 1440;

export interface Call {
  id: CallId;
  intro: string;
  look: string[];
  safe: { q: string; choices: string[]; answer: number; stop: string };
  problems: Problem[];
  fixed: string;
  cards: string[];
}

const P = (text: string, choices: string[] | null, answer: number, explain: string, extra: Partial<Problem> = {}): Problem =>
  ({ family: 'fixit', level: 3, input: choices ? 'choice' : 'pad', ...(choices ? { choices } : {}), answer, text, explain, demo: 'short', ...extra });

/** The next call Oki makes: one a day, from day 2, after the farm has its water. */
export function nextCall(done: string[], day: number, callDay: number, doneToday: boolean): CallId | null {
  if (day < 2 || !doneToday || callDay === day) return null;
  return CALL_ORDER.find((c) => !done.includes(c)) ?? null;
}

export function makeCall(id: CallId, band: Band, rng: SeededRandom): Call {
  const young = band === 'easy';
  const valve = (where: string) => ({
    q: 'Before we touch anything, what do we do first?',
    choices: young ? [`Tell a grown-up and close the valve ${where}`, 'Take it apart straight away', 'Bang it with a hammer'] : [`Close the valve ${where}`, 'Unscrew the parts straight away', 'Bang it with a hammer'],
    answer: 0,
    stop: 'Stop! First we stop the water: close the valve. Then nothing sprays, and everything else is safe.',
  });
  if (id === 'drip') {
    const ps: Problem[] = [];
    if (band === 'easy') {
      const n = rng.range(5, 9);
      ps.push(P('Oki put a bowl under the tap. Count the drops that fell while we watched.', null, n, `Let's count again: ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}. ${n} drops.`, { pictures: Array(n).fill('💧'), unit: 'drops' }));
      ps.push(P('Does a dripping tap waste water?', ['Yes: drop by drop, it adds up', 'No: drops are too small'], 0, 'Yes. About 4,000 drops make a litre, and a dripping tap drips all day and all night.'));
    } else {
      const N = [25, 50, 75][rng.range(0, 2)], L = (N * MIN_PER_DAY) / DROPS_PER_L;
      ps.push(P(`Oki counted ${N} drips in one minute. About ${DROPS_PER_L.toLocaleString('en')} drips make 1 litre, and a day has ${MIN_PER_DAY.toLocaleString('en')} minutes. How many litres does the tap waste in a day?`, null, L,
        `${N} × ${MIN_PER_DAY.toLocaleString('en')} = ${(N * MIN_PER_DAY).toLocaleString('en')} drips a day. ÷ ${DROPS_PER_L.toLocaleString('en')} = ${L} L.`, { unit: 'L' }));
      if (band === 'advanced') {
        const coins = Math.round((L * 365 * 3) / 1000), opts = [Math.max(1, Math.round(coins / 10)), coins, coins * 10];
        ps.push(P(`Water costs 3 island coins for every 1,000 L. About how much does ${L} L a day cost in a year?`, opts.map((x) => `About ${x} coins`), 1,
          `${L} L × 365 days = ${(L * 365).toLocaleString('en')} L = ${(L * 365 / 1000).toFixed(1)} × 1,000 L. × 3 coins ≈ ${coins} coins.`));
        ps.push(P('A new washer (the rubber ring that seals the tap) costs 1 coin. Is fixing it worth it?', ['Yes: it pays for itself within weeks', 'No: it costs too much'], 0, `The leak costs about ${coins} coins a year, so 1 coin is paid back within weeks.`));
      }
    }
    return { id, intro: 'Help! My kitchen tap drips all night. Drip… drip… drip… I can\'t sleep!', look: ['🚰', '💧', '💧', '💧'], safe: valve('under the sink'), problems: ps,
      fixed: young ? 'A grown-up changes the little rubber washer inside the tap. We open the valve again: no more drips! Oki can sleep.' : 'We fit a new washer, the rubber ring that seals the tap. We open the valve slowly and test: no more drips!', cards: ['valve', 'drips'] };
  }
  if (id === 'joint') {
    const ps: Problem[] = [];
    if (band === 'easy') ps.push(P('Look at the pipe. Where is the wet patch?', ['Spot A', 'Spot B', 'Spot C'], 1, 'Spot B is wet and shiny. The others are dry.', { pictures: ['A ▫️', 'B 💦', 'C ▫️'] }));
    else if (band === 'medium') ps.push(P('The pipe runs down the wall: joint A at the top, then B, C, and D at the floor. The puddle is under C. We dry the pipe and watch: the first drop appears at B and runs down. Which joint leaks?', ['A', 'B', 'C', 'D'], 1,
      'Water runs down the outside of the pipe. It drips off at C, but it starts at B. Always look above the puddle.', { pictures: ['A', '│', 'B 💧', '│', 'C', '│', 'D', '🫧'] }));
    else {
      const m = [12, 15, 20][rng.range(0, 2)], bar = m / 10;
      ps.push(P(`The water in Oki's tank is ${m} m above this joint. Every 10 m of height gives about 1 bar. About what is the pressure at the joint?`, [`About ${bar / 10} bar`, `About ${bar} bar`, `About ${bar * 10} bar`], 1, `${m} m ÷ 10 m = ${bar} bar.`));
      ps.push(P('Which new joint do we fit?', ['Tape and string (no rating)', 'A joint rated for 10 bar', 'A garden hose clip rated for 1 bar'], 1, `${bar} bar is more than the hose clip's 1 bar. Pick a part rated well above the pressure, so it never bursts: 10 bar.`));
    }
    return { id, intro: 'There\'s water on my floor! It\'s coming from the pipes by the wall.', look: ['🧱', '🔧', '💦'], safe: valve('where the water comes into the house'), problems: ps,
      fixed: young ? 'A grown-up tightens the joint. We open the valve slowly and wait… the floor stays dry!' : 'We fit the new joint, open the valve slowly and watch for a minute: dry. Fixed!', cards: ['valve'] };
  }
  const ps: Problem[] = [];
  if (band === 'easy') {
    ps.push(P('Look at the tank. What is wrong?', ['The tank is empty', 'The goats hid the water', 'The pipe is too long'], 0, 'The tank shows 0 L. No water in the tank means no water in the pipe.', { pictures: ['🛢️', '0 L'] }));
    ps.push(P('What can we do today?', ['Carry water with buckets and wait for rain', 'Shout at the tank'], 0, 'Buckets today, and rain on the roof will fill the tank again.'));
  } else if (band === 'medium') ps.push(P('The water in the tank is at 3 m. The pipe runs over ground at 2 m, then a bump at 3.5 m, then down to the trough at 1 m. Where does the water stop?', ['At the 2 m part', 'At the 3.5 m bump', 'At the trough'], 1,
    'Water only reaches places lower than the water in the tank. 3.5 m is higher than 3 m, so it stops before the bump.', { pictures: ['🛢️ 3 m', '➡️ 2 m', '⛰️ 3.5 m', '➡️ 1 m 🐐'] }));
  else ps.push(P('Three pipe routes from a tank whose water is at 4 m. A: 9 pieces, highest ground 4.5 m. B: 12 pieces, highest ground 3 m. C: 15 pieces, highest ground 2 m. Which route works with the fewest pieces?', ['A', 'B', 'C'], 1,
    'A crosses 4.5 m, higher than the water at 4 m, so it stays dry. B and C both work; B uses fewer pieces.'));
  return { id, intro: 'Mira sent me: the pipe to her trough gives no water, and the goats are waiting!', look: ['🛢️', '➰', '🐐'], safe: valve('on the tank'), problems: ps,
    fixed: band === 'easy' ? 'We tell Mira. Today we carry buckets, and the rain will fill the tank again.' : 'We lay the pipe around the high ground, open the tank valve and… water runs into the trough!', cards: ['valve', 'downhill'] };
}

export const realLife = (age: number): string => age < 12
  ? '🏠 In real life: stop and ask an adult. Never take taps or pipes apart on your own.'
  : '🏠 In real life: find the main stop valve (often under the kitchen sink, or where the water pipe comes into the house). Turn the handle clockwise, or the lever a quarter turn across the pipe, to close it. Call a plumber if water is near sockets or wires, if the leak is big, or if the valve won\'t close.';

/** Play one call. Returns how many problems were right first time. */
export async function runCall(c: WaterCtx, id: CallId): Promise<number> {
  const m = c.mentor, call = makeCall(id, bandFor(c.age()), new SeededRandom(c.farm().day * 53 + CALL_ORDER.indexOf(id)));
  await m.say('oki', call.intro, ['Let\'s go ▸']);
  for (;;) {
    const g = await ask(m, 'oki', { family: 'fixit', level: 1, input: 'choice', choices: call.safe.choices, answer: call.safe.answer, text: call.safe.q, explain: '', demo: 'short', pictures: call.look });
    if (g === call.safe.answer) break;
    await m.say('tamo', call.safe.stop, ['Try again ▸']);
  }
  await m.say('oki', 'Valve closed. The water is stopped. Now we can look properly.', ['Next ▸']);
  let right = 0;
  for (const p of call.problems) {
    const g = await ask(m, 'oki', p);
    if (check(p, g)) { right++; await m.say('oki', `Yes! ${p.explain}`, ['Next ▸']); }
    else await why(m, 'tamo', p);
  }
  await m.say('oki', call.fixed, ['Next ▸']);
  await m.say('tamo', realLife(c.age()), ['Got it ▸']);
  const f = c.farm();
  c.saveFarm({ ...f, calls: [...f.calls, id], callDay: f.day });
  for (const k of call.cards) c.learn(k);
  await m.say('oki', `Thank you, ${c.nick()}! You're a real fixer.`, ['OK ▸']);
  return right;
}
