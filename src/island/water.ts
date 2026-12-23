/**
 * Phase 1, M3: the daily water job and what the world does with the answer.
 * Need -> pick a source -> the child fills the buckets -> the kid carries or opens the tap -> the world reacts
 * (full trough, empty trough, overflow, a leaning stand) -> only then the numbers -> now and then a planning question.
 */
import { h } from '../game/dom';
import { sfx } from './sfx';
import { logAnswer } from './log';
import { dial } from './act';
import { SeededRandom } from '../core/rng';
import type { Mentor, Who } from './mentor';
import { wait } from './mentor';
import type { Stage } from './placement';
import { BUCKET_L, emptyKg, tankKg, safeLitres, HUT_ROOF_M2, ROOF_LOSS, needs, distances, pipeNet, seasonOf, wellYield, endDay, overloaded, STAND, TANK_SIZES, GOATS, type Farm, type Tank, type StandKind, type DayReport } from './farm';
import { deliveryProblem, rateProblem, loadProblem, routeProblem, droughtProblem, optimiseProblem, OPTIMISE, check, amountOf, tierOf, nextTier, type Problem, type Demo, type Family } from './problems';
import { N, levelOf, type Terrain, type Placed } from './world';

export interface WaterCtx {
  mentor: Mentor;
  terrain: Terrain;
  items: () => Placed[];
  farm: () => Farm;
  saveFarm: (f: Farm) => void;
  stage: () => Stage;
  age: () => number;
  nick: () => string;
  /** Walk the child to a tile and back `trips` times (visual only). */
  walk: (from: [number, number], to: [number, number], trips: number) => Promise<void>;
  refresh: () => void;
  /** Add a Field Journal card (shows a small note when it is new). */
  learn: (id: string) => void;
}

const UNIT_ICON: Record<string, string> = { trips: '👣', buckets: '🪣', L: '💧', m: '📏', days: '☀️', logs: '🪵', stones: '🪨', rows: '🌱', steps: '👣', pieces: '🎋' };
/* ---------------------------------------------------------------- asking */
/** Ask a problem; resolves with the given answer (a number for the pad, an index for choices). */
export function ask(m: Mentor, who: Who, p: Problem): Promise<number> {
  const t0 = performance.now();
  return new Promise<number>((resolve) => {
    const done = (g: number) => {
      const ok = g === p.answer;
      if (ok) sfx.right(); else sfx.hmm();
      if (p.explain) logAnswer({ t: new Date().toISOString(), fam: p.family, lvl: p.level, ok, s: Math.round((performance.now() - t0) / 1000) });
      resolve(g);
    };
    const box = h('div.mt-extra.col');
    if (p.pictures?.length) box.append(h('div.task-pics', ...p.pictures.map((x) => h('span', x))));
    if (p.input === 'choice') {
      const ch = h('div.task-choices' + (p.choices!.some((c) => c.length > 12) ? '.wide' : ''));
      p.choices!.forEach((c, i) => ch.append(h('button.task-choice', { type: 'button', 'data-choice': i, onclick: () => done(i) }, c)));
      box.append(ch);
    } else if (p.answer <= 24 && Number.isInteger(p.answer) && p.answer >= 0) {        // small amounts are stacked, not typed
      void dial(m, who, p.text, { icon: UNIT_ICON[p.unit ?? ''] ?? '🔸', min: 0, max: p.answer <= 9 ? 12 : 30, start: 0, unit: p.unit, look: p.pictures?.length ? box : undefined, go: 'Done ▸' }).then(done);
      return;
    } else box.append(pad((v) => done(v), p.unit));
    m.say(who, p.text, [], box);
  });
}

/** A number pad (big keys, no phone keyboard). */
export function pad(done: (v: number) => void, unit?: string): HTMLElement {
  let v = '';
  const out = h('div.pad-out', '?');
  const show = () => { out.textContent = (v || '?') + (unit ? ` ${unit}` : ''); };
  const keys = h('div.pad');
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '⌫', '0', '✓']) keys.append(h('button.pad-key' + (k === '✓' ? '.go' : ''), { type: 'button', 'data-key': k, onclick: () => {
    if (k === '⌫') v = v.slice(0, -1); else if (k === '✓') { if (v) done(Number(v)); return; } else if (v.length < 4) v = (v === '0' ? '' : v) + k;
    show();
  } }, k));
  return h('div.pad-wrap', out, keys);
}

/* ---------------------------------------------------------------- Why? demos (small animated pictures) */
const DEMO_SVG: Record<Demo, string> = {
  short: `<svg viewBox="0 0 220 95"><text x="8" y="16">needed</text><rect x="70" y="5" width="140" height="18" rx="5" fill="#4FB3D9"/><text x="8" y="50">carried</text><rect class="grow" x="70" y="39" width="95" height="18" rx="5" fill="#F0A030"/><rect x="165" y="39" width="45" height="18" rx="5" fill="none" stroke="#E53935" stroke-dasharray="4 3"/><text x="150" y="80" fill="#E53935">missing</text></svg>`,
  capacity: `<svg viewBox="0 0 220 95"><path d="M40 30 v50 h100 v-50" fill="none" stroke="#7A4A26" stroke-width="6"/><rect class="fill" x="43" y="34" width="94" height="44" fill="#4FB3D9"/><circle class="drip" cx="144" cy="40" r="5" fill="#4FB3D9"/><circle class="drip d2" cx="150" cy="40" r="4" fill="#4FB3D9"/></svg>`,
  weight: `<svg viewBox="0 0 220 95"><g class="lean"><rect x="70" y="10" width="60" height="44" rx="6" fill="#5E8C61"/><text x="78" y="38" fill="#fff" font-size="13">215 kg</text></g><path d="M78 56 l-6 34 M122 56 l6 34" stroke="#7A4A26" stroke-width="6"/><text x="140" y="84" font-size="12">holds 150 kg</text></svg>`,
  downhill: `<svg viewBox="0 0 220 95"><path d="M10 30 L110 80 L210 80" fill="none" stroke="#8B5A2B" stroke-width="5"/><circle class="roll" cx="20" cy="28" r="7" fill="#4FB3D9"/><path d="M120 80 L200 30" stroke="#9AA3A8" stroke-width="6"/><text x="160" y="24" font-size="11">dry</text></svg>`,
  height: `<svg viewBox="0 0 220 95"><rect x="20" y="50" width="30" height="30" fill="#5E8C61"/><path class="jet" d="M50 70 q20 0 30 20" stroke="#4FB3D9" stroke-width="4" fill="none"/><rect x="120" y="10" width="30" height="30" fill="#5E8C61"/><path d="M135 40 v50" stroke="#7A4A26" stroke-width="4"/><path class="jet" d="M150 30 q40 0 55 60" stroke="#4FB3D9" stroke-width="4" fill="none"/></svg>`,
  season: `<svg viewBox="0 0 220 95"><text x="20" y="30" font-size="22">🌧️</text><rect x="60" y="14" width="120" height="16" rx="4" fill="#4FB3D9"/><text x="20" y="72" font-size="22">☀️</text><rect class="grow" x="60" y="56" width="50" height="16" rx="4" fill="#4FB3D9"/></svg>`,
};
const DEMO_CAP: Record<Demo, string> = {
  short: 'Compare what you carry with what is needed.',
  capacity: 'A trough or tank holds a fixed amount. The rest spills.',
  weight: '1 litre of water weighs 1 kg. Too heavy: the stand leans.',
  downhill: 'Water runs downhill. It never climbs up a pipe by itself.',
  height: 'A higher tank gives more pressure: water flows faster and reaches higher ground.',
  season: 'Rain fills the tank. In the dry season it only goes down.',
};
export const demoEl = (d: Demo) => h('div.demo', h('div', { html: DEMO_SVG[d] }), h('p.demo-cap', DEMO_CAP[d]));

/** Show the Why? demo for a problem, then the worked answer. */
export async function why(m: Mentor, who: Who, p: Problem) {
  await m.say(who, p.explain, ['Got it ▸'], demoEl(p.demo));
}

/* ---------------------------------------------------------------- the day's job */
export async function waterDay(c: WaterCtx): Promise<void> {
  const m = c.mentor, f0 = c.farm(), items = c.items(), stage = c.stage(), n = needs(items, f0.day);
  const season = seasonOf(f0.day), young = stage === 'helper';
  if (!n.total) { await m.say('mira', 'The goats run free on the island. Build a goat pen first, then you bring them water.', ['OK ▸']); return; }
  if (f0.doneToday) { await m.say('mira', 'The farm has its water for today. Press "End the day" when you are ready.', ['OK ▸']); return; }
  const rng = new SeededRandom(f0.day * 977 + items.length * 31);

  await m.say('mira', `Day ${f0.day}, ${season} season. ${season === 'rainy' ? 'Rain falls at night and fills the tanks.' : 'No rain now, and the sun dries everything.'}${f0.drought ? ' And the drought makes the well weak.' : ''} Let's water the farm!`);

  // where does the water come from?
  const d = distances(c.terrain, items), net = pipeNet(c.terrain, items, f0);
  const pen = items.find((p) => p.kind === 'pen')!, well = items.find((p) => p.kind === 'well');
  const tapTank = items.find((p) => p.kind === 'tank' && net.reaches.has(pen.id) && (f0.tanks[p.id]?.L ?? 0) > 0 && !f0.tanks[p.id]?.broken);
  const sources: { label: string; kind: 'river' | 'well' | 'tank' }[] = [{ label: `🏞️ River (${d.river} steps)`, kind: 'river' }];
  if (well && d.well !== null) sources.push({ label: `🪣 Well (${d.well} steps, ${wellYield(f0.day, f0.drought)} L a day)`, kind: 'well' });
  if (tapTank) sources.push({ label: `🚰 Tank tap (${f0.tanks[tapTank.id].L} L inside)`, kind: 'tank' });
  const src = sources.length > 1 ? sources[await m.say('mira', 'Where do we take the water from?', sources.map((s) => s.label))].kind : 'river';

  // the problem
  const fam: Family = young ? 'count' : 'water';
  const lvl = tierOf(f0.tiers, fam, stage);
  const p = deliveryProblem(stage, lvl, n, f0.day, rng);
  // act first: the child fills the buckets, and the farm shows whether it was enough
  const t0 = performance.now(), per = young ? 1 : BUCKET_L, real = amountOf(p, p.answer), need = Math.ceil(real / per), scene = p.text.replace(/[^.!?]*\?\s*$/, '').trim();
  const amount = await dial(m, 'mira', young ? `${scene} Fill the buckets!` : `${scene} One bucket holds ${BUCKET_L} L. Fill what we need, not a drop too few!`,
    { icon: '🪣', min: 0, max: Math.max(8, Math.ceil((need * 1.7) / 4) * 4), start: 0, unit: 'buckets', pictures: young, look: p.pictures?.length ? h('div.task-pics', ...p.pictures.map((x) => h('span', x))) : undefined, go: 'Carry them ▸' });
  const right = amount === need, litres = amount * per;
  logAnswer({ t: new Date().toISOString(), fam, lvl, ok: right, s: Math.round((performance.now() - t0) / 1000) });
  let farm = { ...c.farm(), tiers: { ...c.farm().tiers, [fam]: nextTier(lvl, right) } };

  // act: carry (walk trips) or open the tap
  const frac = need ? Math.min(1, amount / need) : 1, tapL = Math.round(n.total * frac);
  if (src === 'tank' && tapTank) {
    const tk = { ...farm.tanks[tapTank.id] }, give = Math.min(tk.L, tapL);
    tk.L -= give; farm.tanks = { ...farm.tanks, [tapTank.id]: tk };
    await m.say('tamo', `The tap is open… water runs down the pipe to the trough.`, [], undefined);
    sfx.pour();
    await wait(1400);
    applyWater(farm, n, give / n.total);
    if (give < tapL) { c.saveFarm(farm); c.refresh(); await m.say('tamo', `The tank ran dry after ${give} L! Rule 2: a tank only holds what was put in. We carry the rest from the river.`, ['OK ▸']); applyWater(farm, n, frac); }
  } else {
    const from: [number, number] = src === 'well' && well ? [well.x, well.z] : nearestRiver(c.terrain, pen);
    const nb = c.farm().stock.buckets >= 2 ? 2 : 1, trips = Math.ceil(amount / nb);
    m.say('mira', young ? `Carrying ${amount} buckets, ${nb === 2 ? '2 at a time on the yoke' : 'one at a time'}…` : `Carrying ${litres} L: ${trips} trips with ${nb === 2 ? '2 buckets on the yoke' : 'one bucket'}…`, [], undefined, { quiet: true });
    await c.walk(from, [pen.x + 1, pen.z + 1], Math.min(trips, 4));
    sfx.pour();
    applyWater(farm, n, frac);
  }
  farm.doneToday = true;
  c.saveFarm(farm); c.refresh();
  c.learn('goat'); c.learn('hen'); if (n.fields.length) c.learn('veg');

  // the world reacts first; the numbers come after
  const sum = young ? p.explain : `${p.explain} ${real % per ? `That is ${need} buckets, the last one not quite full.` : `${real} ÷ ${BUCKET_L} = ${need} buckets.`}`;
  if (amount === need) {
    farm = { ...c.farm(), stamps: c.farm().stamps + 1 }; c.saveFarm(farm);
    await m.say('mira', `The trough is full and nobody is pushing. Listen: that is the sound of happy goats! ${sum}`, ['🏅 Thank you ▸']);
  } else if (amount < need) {
    await m.say('mira', young ? 'Slurp… and it is empty! One goat is looking at you. She is still thirsty.' : `The trough is empty by noon, and the last goat is looking at you. ${n.fields.length ? 'The carrots hang their leaves too.' : 'The hens found only mud.'}`, ['Sorry, goat! ▸']);
    const more = await dial(m, 'mira', 'Back to the water. How many more?', { icon: '🪣', min: 0, max: Math.max(6, need - amount + 4), start: 0, unit: 'buckets', pictures: young, go: 'Carry them ▸' });
    sfx.pour();
    await m.say('mira', more === need - amount ? `Now everybody drinks. ${sum}` : more < need - amount ? `Still not enough, so you run once more. ${sum}` : `Now it runs over your feet, but nobody is thirsty! ${sum}`, ['OK ▸'], more === need - amount ? undefined : demoEl('short'));
    farm = { ...c.farm() }; applyWater(farm, n, 1); c.saveFarm(farm); c.refresh();
  } else {
    await m.say('mira', `Splash! It runs over the edge and ${amount - need === 1 ? 'one bucket ends' : `${amount - need} buckets end`} up in the mud. The ${n.hens ? 'hens' : 'goats'} love it. Our arms do not. ${sum}`, ['Oops ▸'], young ? undefined : demoEl('capacity'));
    c.learn('capacity');
  }

  await planning(c);
  c.refresh();
  await m.say('mira', `Thank you, ${c.nick()}! Build, plan, or press "End the day" when you are ready.`, ['OK ▸']);
}

function applyWater(f: Farm, n: ReturnType<typeof needs>, frac: number) {
  f.trough = (n.goats + n.hens) * Math.min(1, frac);
  f.field = Object.fromEntries(n.fields.map((x) => [x.id, x.L * Math.min(1, frac)]));
}

function nearestRiver(t: Terrain, pen: Placed): [number, number] {
  let best: [number, number] = [pen.x, pen.z], bd = Infinity;
  t.river.forEach((r, i) => { if (!r || !t.h[i]) return; const x = i % N, z = (i / N) | 0, dd = Math.abs(x - pen.x) + Math.abs(z - pen.z); if (dd < bd) { bd = dd; best = [x, z]; } });
  return best;
}

/* ---------------------------------------------------------------- one planning question a day (from age 8) */
async function planning(c: WaterCtx) {
  const f = c.farm(), items = c.items(), stage = c.stage(), m = c.mentor;
  if (stage === 'helper' || (!f.drought && f.day % 3)) return;               // not every day: the farm is no classroom
  const turn = (f.day / 3) % 3;
  const tanks = items.filter((p) => p.kind === 'tank' && f.tanks[p.id] && !f.tanks[p.id].broken);
  const n = needs(items, f.day);
  let p: Problem | null = null;
  if (f.drought && tanks.length) p = droughtProblem(tierOf(f.tiers, 'drought', stage), Math.max(...tanks.map((t) => f.tanks[t.id].L)) || 100, wellYield(f.day, true), n.total);
  else if ((stage === 'engineer' || stage === 'planner') && tanks.length && turn === 1) {
    const tk = f.tanks[tanks[0].id];
    p = loadProblem(tierOf(f.tiers, 'load', stage), tk);
  } else if ((stage === 'engineer' || stage === 'planner') && tanks.length && items.some((q) => q.kind === 'pipe') && turn === 2) {
    const tank = tanks[0], target = items.find((q) => q.kind === 'field') ?? items.find((q) => q.kind === 'pen')!;
    p = routeProblem(tierOf(f.tiers, 'route', stage), levelOf(c.terrain, tank), f.tanks[tank.id].stand, levelOf(c.terrain, target), target.kind === 'field' ? 'field' : 'goat pen');
  } else if (tanks.length && f.tanks[tanks[0].id].L >= n.total && n.total) p = rateProblem(tierOf(f.tiers, 'rate', stage), f.tanks[tanks[0].id].L, n.total);
  if (!p) return;
  await m.say('tamo', 'Help me think about tomorrow for a moment.', ['Tell me ▸']);
  const g = await ask(m, 'tamo', p);
  const ok = check(p, g);
  c.saveFarm({ ...c.farm(), tiers: { ...c.farm().tiers, [p.family]: nextTier(p.level, ok) } });
  if (p.family === 'route') c.learn('downhill');
  if (p.family === 'load') c.learn('weight');
  if (ok) await m.say('tamo', `Exactly. ${p.explain}`, ['Next ▸']);
  else { const i = await m.say('tamo', 'Not quite. Want to see why?', ['Why? ▸']); if (i >= 0) await why(m, 'tamo', p); }
}

/* ---------------------------------------------------------------- a new tank: choose its size and stand */
export async function tankSetup(c: WaterCtx, id: string): Promise<void> {
  const m = c.mentor, stage = c.stage();
  let cap = 100, stand: StandKind = 'short';
  if (stage === 'helper' || stage === 'builder') {
    await m.say('tamo', `I'll put your tank on a short stand. It holds ${STAND.short.kg} kg. When full, the ${cap} L tank weighs ${cap} kg of water plus ${emptyKg(cap)} kg of tank: ${cap + emptyKg(cap)} kg, so it is safe. Rain from the hut's roof fills it if it stands close to the hut.`, ['Great ▸']);
  } else if (stage === 'engineer') {
    cap = TANK_SIZES[await m.say('tamo', 'Which tank? A bigger one keeps more rain.', TANK_SIZES.map((s) => `${s} L tank`))];
    stand = (['short', 'tall'] as const)[await m.say('tamo', `Which stand? Short holds ${STAND.short.kg} kg. Tall holds ${STAND.tall.kg} kg and lifts the water 1 m higher, so it reaches higher ground and flows faster.`, ['Short stand', 'Tall stand'])];
    const p = loadProblem(tierOf(c.farm().tiers, 'load', stage), { cap, stand, L: 0, over: 0, broken: false });
    const g = await ask(m, 'tamo', p), ok = check(p, g);
    c.saveFarm({ ...c.farm(), tiers: { ...c.farm().tiers, load: nextTier(p.level, ok) } });
    await m.say('tamo', ok ? `Right. ${p.explain}` : `Hmm. ${p.explain} We'll see what the rain does!`, ['OK ▸'], ok ? undefined : demoEl('weight'));
  } else {
    const p = optimiseProblem(tierOf(c.farm().tiers, 'optimise', stage));
    const g = await ask(m, 'tamo', p), pick = OPTIMISE.options[g];
    cap = pick.cap; stand = pick.stand;
    const r = await m.say('tamo', 'Why did you choose it? Pick the best reason.', OPTIMISE.reasons.map((x) => x));
    const ok = check(p, g) && r === 0;
    c.saveFarm({ ...c.farm(), tiers: { ...c.farm().tiers, optimise: nextTier(p.level, ok) } });
    await m.say('tamo', ok ? `A planner's answer. ${p.explain}` : `We'll build what you chose. Think about it: ${p.explain}`, ['OK ▸'], demoEl('weight'));
  }
  const f = c.farm();
  c.saveFarm({ ...f, tanks: { ...f.tanks, [id]: { cap, stand, L: 0, over: 0, broken: false } } });
  c.learn('weight');
  c.refresh();
}

/* ---------------------------------------------------------------- the end of the day */
export async function endTheDay(c: WaterCtx): Promise<DayReport> {
  const m = c.mentor, before = c.farm();
  const { farm, report } = endDay(c.terrain, c.items(), before, c.age());
  c.saveFarm(farm); c.refresh();
  const lines: [Who, string, Demo?][] = [];
  if (report.happy) lines.push(['mira', `Good night! The animals drank well: ${report.eggs} eggs and ${report.milk} L of milk today.`]);
  else if (needs(c.items(), before.day).goats) lines.push(['mira', `The goats went to sleep thirsty and gave no milk today. Tomorrow we bring enough water.`]);
  if (report.rain) lines.push(['tamo', `It rained ${report.mm} mm in the night: ${report.rain} L went into the tanks.${c.stage() !== 'helper' ? ` Each mm of rain on 1 m² of roof gives 1 L, and the gutter catches about ${Math.round(ROOF_LOSS * 100)}% of it from the ${HUT_ROOF_M2} m² hut roof.` : ''}${report.spilled ? ` ${report.spilled} L overflowed: a full tank can't hold more (rule 2).` : ''}`, report.spilled ? 'capacity' : undefined]);
  for (const id of report.leaning) { const tk = farm.tanks[id]; lines.push(['tamo', `Creak… the tank stand leans! ${tk.L} L of water weigh ${tk.L} kg, plus ${emptyKg(tk.cap)} kg of tank: ${tankKg(tk)} kg, but the stand holds ${STAND[tk.stand].kg} kg. Let some water out today, or it may crack.`, 'weight']); }
  for (const id of report.cracked) { void id; lines.push(['tamo', 'Crack! A stand broke under the weight and the water ran out. Nobody was hurt. Tap the tank to build a stronger stand.', 'weight']); }
  if (report.seasonTurned) lines.push(['mira', 'The dry season has begun. No rain for a while, and in this heat the goats, the hens and the carrots all need more water. Plan your water well!', 'season']);
  if (report.droughtStarted) lines.push(['tamo', `A drought: the river is low and the well gives only ${wellYield(farm.day, true)} L a day. It's hard, but we can plan our way through it together.`, 'season']);
  if (report.rain) sfx.rain();
  for (const [who, text, demo] of lines) { if (/Creak|Crack/.test(text)) sfx.creak(); await m.say(who, text, ['Next ▸'], demo ? demoEl(demo) : undefined); }
  if (report.rain) c.learn('roofrain');
  if (report.spilled) c.learn('capacity');
  if (report.leaning.length || report.cracked.length) c.learn('weight');
  return report;
}

/** Let water out of a leaning tank: how many litres to drain to be safe? */
export async function drainTank(c: WaterCtx, id: string): Promise<void> {
  const m = c.mentor, f = c.farm(), tk = f.tanks[id];
  if (!tk || !overloaded(tk)) { await m.say('tamo', 'This tank is safe on its stand.', ['OK ▸']); return; }
  const kg = STAND[tk.stand].kg, out = tk.L - safeLitres(tk);
  const p: Problem = { family: 'load', level: 3, input: 'pad', unit: 'L', answer: out, text: `The tank has ${tk.L} L of water and weighs ${emptyKg(tk.cap)} kg empty. The stand holds ${kg} kg. How many litres must we let out to be safe?`, explain: `${tk.L} + ${emptyKg(tk.cap)} = ${tankKg(tk)} kg. ${tankKg(tk)} − ${kg} = ${out} kg too much, and 1 L weighs 1 kg: ${out} L.`, demo: 'weight' };
  const g = await ask(m, 'tamo', p);
  const L = g >= out ? Math.max(0, tk.L - g) : tk.L - g;
  const nt: Tank = { ...tk, L, over: L > safeLitres(tk) ? tk.over : 0 };
  c.saveFarm({ ...c.farm(), tanks: { ...c.farm().tanks, [id]: nt } }); c.refresh();
  await m.say('tamo', g === out ? `Exactly ${out} L. The stand stands straight again.` : g > out ? `Safe now, but we let out ${g - out} L more than needed. ${p.explain}` : `Still too heavy: ${L} L on a stand for ${kg} kg. ${p.explain}`, ['OK ▸'], g === out ? undefined : demoEl('weight'));
}

export { GOATS };
