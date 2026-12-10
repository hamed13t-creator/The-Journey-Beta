/**
 * Story beta S2, the screens: draw the hut on squared paper, work out its materials, gather them day by day,
 * and the first storm (a leak is an honest mistake: the mentor shows why and the child fixes it).
 * The rules and numbers are in shelter.ts.
 */
import { h } from '../game/dom';
import { SeededRandom, randomSeed } from '../core/rng';
import type { Mentor } from './mentor';
import { wait } from './mentor';
import type { Stage } from './placement';
import type { Problem } from './problems';
import { sfx } from './sfx';
import {
  MIN_SIDE, MAX_SIDE, PITCHES, LOG_TRIP_M, REED_TRIP_M2, TRIPS_PER_DAY, MIN_PITCH, MIN_LAYERS,
  clampSide, logsNeeded, thatchNeeded, tripsFor, newHouse, daysLeft, planQuestions, gatherQuestion, gatherDay,
  progress, leaks, leakWhy, fixPlan, type Plan, type Pitch, type House, type Rates,
} from './shelter';

export interface HutCtx {
  mentor: Mentor;
  root: HTMLElement;
  stage: () => Stage;
  nick: () => string;
  house: () => House | undefined;
  setHouse: (h: House) => void;
  /** Ask a problem in the mentor bubble (logs it and moves the level); true when right the first time. */
  ask: (p: Problem) => Promise<boolean>;
  level: (family: Problem['family']) => number;
  /** Walk a person to a tile and back, `trips` times. */
  walk: (id: string, from: [number, number], to: [number, number], trips: number, prop?: 'log' | 'reeds') => Promise<void>;
  /** S3: what one trip brings with the tools made and the donkey. */
  rates: () => Rates;
  /** S3: breakfast and the day's camp event (rope, Dusty, the axe) before work. */
  morning: () => Promise<void>;
  hutTile: () => [number, number];
  woods: [number, number];
  reeds: () => [number, number];
  storm: (on: boolean) => void;
  refresh: () => void;
  learn: (id: string) => void;
  day: () => number;
  /** The hut came through the storm dry. */
  finished: () => void;
  /** Camera on the hut, the child and Tamo beside it. */
  focus: () => void;
}

/* ====================================================================== the plan on squared paper */
const SIZES: [string, string, number][] = [['small', '🛖 Small', 2], ['medium', '🏠 Medium', 3], ['big', '🏡 Big', 4]];

/** The planning page. Helpers pick small, medium or big; others tap the grid; builders also pick thatch layers, older ones the roof slope. */
export function planPage(root: HTMLElement, stage: Stage): Promise<Plan> {
  return new Promise((done) => {
    const plan: Plan = { w: 3, d: 2, pitch: 45, layers: stage === 'helper' ? 2 : 1, ...(stage === 'helper' ? { w: 2, d: 2 } : {}) };
    const helper = stage === 'helper', slope = stage === 'engineer' || stage === 'planner';
    const grid = h('div.hp-grid', { role: 'group', 'aria-label': 'Squared paper: 1 square is 1 metre' });
    const size = h('p.hp-size');
    const side = h('div.hp-side');
    const cells: HTMLElement[] = [];
    for (let j = MAX_SIDE - 1; j >= 0; j--) for (let i = 0; i < MAX_SIDE; i++) {
      const c = h('button.hp-cell', { type: 'button', 'data-cell': `${i},${j}`, 'aria-label': `${i + 1} by ${j + 1}` });
      c.addEventListener('click', () => set(i + 1, j + 1));
      c.addEventListener('pointerenter', (e) => { if ((e as PointerEvent).buttons) set(i + 1, j + 1); });
      cells.push(c); grid.append(c);
    }
    const set = (w: number, d: number) => { plan.w = clampSide(w); plan.d = clampSide(d); draw(); sfx.tap(); };
    const chips = (label: string, attr: string, vals: (string | number)[], names: string[], now: () => string | number, pick: (v: string) => void) => {
      const row = h('div.ob-chips');
      vals.forEach((v, k) => row.append(h('button.ob-chip', { type: 'button', [attr]: String(v), onclick: () => { pick(String(v)); draw(); } }, names[k])));
      return { row, el: h('div.hp-opt', h('h2', label), row), sync: () => row.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.getAttribute(attr) === String(now())))) };
    };
    const sizes = chips('How big?', 'data-size', SIZES.map((s) => s[0]), SIZES.map((s) => s[1]), () => SIZES.find((s) => s[2] === plan.w && s[2] === plan.d)?.[0] ?? '', (v) => { const n = SIZES.find((s) => s[0] === v)![2]; plan.w = n; plan.d = n; });
    const layers = chips('Layers of reeds on the roof', 'data-layers', [1, 2, 3], ['1 layer', '2 layers', '3 layers'], () => plan.layers, (v) => { plan.layers = Number(v); });
    const pitch = chips('Roof slope', 'data-pitch', [...PITCHES], PITCHES.map((p) => `${p}°`), () => plan.pitch, (v) => { plan.pitch = Number(v) as Pitch; });
    const note = h('p.small.muted');
    function draw() {
      cells.forEach((c) => { const [i, j] = c.dataset.cell!.split(',').map(Number); c.classList.toggle('on', i < plan.w && j < plan.d); });
      size.textContent = helper ? '' : `${plan.w} m wide × ${plan.d} m deep`;
      side.innerHTML = sideView(plan);
      sizes.sync(); layers.sync(); pitch.sync();
      note.textContent = helper ? 'A bigger hut has more room, but needs more logs and more days of work.'
        : `Bigger means more room, but more logs and more days of work.${slope ? ' A steeper roof sheds rain faster but needs more reeds.' : ' More layers keep out more rain but need more reeds.'}`;
    }
    const go = h('button.ob-btn.go', { type: 'button', 'data-act': 'plan', onclick: () => { page.remove(); done({ ...plan }); } }, helper ? 'This one! ▸' : 'Plan it ▸');
    const page = h('div.ob-page.hp-page', h('div.ob-card',
      h('h1', '✏️ Design your hut'),
      h('p.muted', helper ? 'Pick the size of your hut.' : 'Tap a square to stretch your hut. 1 square = 1 metre. The door is at the front (bottom).'),
      h('div.hp-wrap', h('div.hp-paper', grid, size, h('p.hp-door', '🚪 front')), side),
      helper ? sizes.el : null,
      helper ? null : layers.el,
      slope ? pitch.el : null,
      note, go));
    root.append(page);
    draw();
  });
}

/** A side view of the hut: walls, the roof at its slope, and the thatch as thick as its layers. */
function sideView(p: Plan): string {
  const W = 170, H = 120, base = 108, wallH = 34, half = Math.min(70, 18 * p.d) / 2 + 8, cx = W / 2;
  const rise = Math.min(80, (half - 4) * Math.tan((p.pitch * Math.PI) / 180)), top = base - wallH;
  const th = 2 + p.layers * 3;
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Side view of the hut">
    <line x1="4" y1="${base}" x2="${W - 4}" y2="${base}" stroke="#7B5232" stroke-width="3"/>
    <rect x="${cx - half + 6}" y="${top}" width="${2 * half - 12}" height="${wallH}" fill="#A86A3A" stroke="#7A4A26" stroke-width="2"/>
    <polyline points="${cx - half - 4},${top + 4} ${cx},${top - rise} ${cx + half + 4},${top + 4}" fill="none" stroke="#E2B85C" stroke-width="${th}" stroke-linejoin="round"/>
    <path d="M ${cx - half + 14} ${top} A 12 12 0 0 1 ${cx - half + 6 + 12 * Math.cos((p.pitch * Math.PI) / 180)} ${top - 12 * Math.sin((p.pitch * Math.PI) / 180)}" fill="none" stroke="#1e3a5f" stroke-width="1.5"/>
    <text x="${cx - half + 18}" y="${top - 4}" font-size="11" fill="#1e3a5f">${p.pitch}°</text>
  </svg>`;
}

/** After drawing: the planning questions (none for helpers), then the materials list. */
export async function planHut(c: HutCtx): Promise<House> {
  const m = c.mentor, stg = c.stage();
  const p = await planPage(c.root, stg);
  await m.say('tamo', stg === 'helper' ? `A ${p.w === 2 ? 'small and cosy' : p.w === 3 ? 'nice medium' : 'big'} hut! Let's count what we need.` : `A hut ${p.w} m by ${p.d} m. Before we chop anything, let's work out what we need.`, ['OK ▸']);
  for (const q of planQuestions(stg, c.level('house'), p, new SeededRandom(randomSeed()))) {
    const ok = await c.ask(q);
    await m.say('tamo', ok ? `Yes! ${q.explain}` : `Let's check together: ${q.explain}`, ['Next ▸']);
  }
  c.learn('area');
  const hs = newHouse(p), L = logsNeeded(p), R = thatchNeeded(p), days = daysLeft(hs);
  await m.say('tamo', stg === 'helper'
    ? `To build it we need lots of 🪵 logs for the walls and 🌾 reeds for the roof. We'll carry them together, a bit every day: about ${days} days of work!`
    : `Our materials list: 🪵 ${L} m of log for the walls (${tripsFor(L, LOG_TRIP_M)} trips of ${LOG_TRIP_M} m) and 🌾 ${R} m² of reeds for the roof (${tripsFor(R, REED_TRIP_M2)} trips). At ${TRIPS_PER_DAY} trips a day, that's about ${days} days of work.`, ['Where does it go? ▸']);
  return hs;
}

/* ====================================================================== a day of gathering */
export async function gatherScene(c: HutCtx): Promise<void> {
  c.focus();
  await c.morning();
  const m = c.mentor, stg = c.stage(), h0 = c.house()!, rates = c.rates();
  const logs = h0.logs < logsNeeded(h0);
  const q = gatherQuestion(stg, c.level('gather'), h0, new SeededRandom(randomSeed()), rates);
  if (q) {
    const ok = await c.ask(q);
    await m.say('tamo', `${ok ? 'Right! ' : 'Nearly. '}${q.explain} ${logs ? 'To the woods!' : 'To the stream bank!'}`, ['Off we go ▸']);
  } else await m.say('tamo', logs ? 'Let\'s carry logs from the woods for our walls! Count the trips with me.' : 'The walls are up! Now reeds from the stream bank for the roof.', ['Off we go ▸']);
  m.hide();
  const from = c.hutTile(), to = logs ? c.woods : c.reeds();
  const prop = logs ? 'log' : 'reeds';
  await Promise.all([c.walk('kid', from, to, 3, prop), c.walk('tamo', [from[0] + 1, from[1]], to, 3, prop)]);
  const r = gatherDay(h0, rates), hs: House = { ...r.house, day: c.day() };
  c.setHouse(hs); c.refresh(); sfx.place();
  const pr = progress(hs);
  if (pr.done) { await stormTest(c); return; }
  const wallsJustDone = logs && pr.walls >= 1;
  const left = daysLeft(hs, rates);
  await m.say('tamo', stg === 'helper'
    ? `${logs ? 'Look, the walls are growing! 🪵' : 'The roof is getting thicker! 🌾'} ${wallsJustDone ? 'The walls are finished! Next time: reeds for the roof.' : ''} That's enough for today.`
    : `+${r.got} ${logs ? 'm of log' : 'm² of reeds'}. ${logs ? `Walls: ${hs.logs} of ${logsNeeded(hs)} m.` : `Roof: ${hs.thatch} of ${thatchNeeded(hs)} m².`} ${wallsJustDone ? 'The walls are up! Next: reeds for the roof. ' : ''}${TRIPS_PER_DAY} trips is a full day's work. About ${left} more day${left === 1 ? '' : 's'}.`, ['OK ▸']);
}

/* ====================================================================== the first storm */
export async function stormTest(c: HutCtx): Promise<void> {
  const m = c.mentor, stg = c.stage(), hs = c.house()!;
  c.focus(); c.storm(true); sfx.rain();
  await m.say('tamo', 'The last bundle of reeds is on… and here comes a storm! Quick, inside. Let\'s see if our roof keeps us dry.', ['Go inside ▸']);
  if (stg === 'helper' && !hs.fixed) {
    // 5-7: always one thin spot, patched by tapping (no problem screen)
    await new Promise<void>((done) => {
      let left = 3;
      const row = h('div.hp-drips');
      for (let i = 0; i < 3; i++) row.append(h('button.task-choice.big', { type: 'button', 'data-drip': i, onclick: (e: Event) => {
        const b = e.currentTarget as HTMLButtonElement; b.disabled = true; b.textContent = '🌾'; sfx.tap();
        if (--left === 0) setTimeout(done, 400);
      } }, '💧'));
      m.say('tamo', `${leakWhy(hs, stg)} Tap each drip to push reeds into the thin spot.`, [], h('div.mt-extra.col', row));
    });
    c.setHouse({ ...hs, leaked: true, fixed: true });
  } else if (leaks(hs)) {
    await m.say('tamo', leakWhy(hs, stg), ['How do we fix it? ▸'], h('div.mt-extra', h('div.hp-drips.fall', ...['💧', '💧', '💧'].map((d) => h('span', d)))));
    const flat = hs.pitch < MIN_PITCH, thin = hs.layers < MIN_LAYERS;
    const right = flat && thin ? `Make the roof steeper (${MIN_PITCH}°) and add a layer` : flat ? `Make the roof steeper (${MIN_PITCH}°)` : 'Add a second layer of reeds';
    const wrong: [string, string][] = [['Make the walls taller', 'Taller walls don\'t change the roof: the rain still soaks through it.'], ['Put big stones on the roof', 'Stones hold thatch down in the wind, but the water still soaks through.']];
    const opts = [right, ...wrong.map((w) => w[0])].sort();
    for (;;) {
      const pick = opts[await m.say('tamo', 'Which fix will keep us dry?', opts)];
      if (pick === right) break;
      await m.say('tamo', wrong.find((w) => w[0] === pick)![1], ['Try again ▸']);
    }
    const fixed: House = { ...hs, ...fixPlan(hs), leaked: true, fixed: true };
    c.setHouse(fixed); c.refresh(); c.learn('thatch');
    await m.say('tamo', `Good thinking. ${flat ? 'A steeper roof is a bigger roof, so ' : ''}we need ${thatchNeeded(fixed) - hs.thatch} m² more reeds. Tonight we sleep dry in the lean-to. Tomorrow we cut more reeds and finish it.`, ['OK ▸']);
    c.storm(false);
    return;
  }
  const done = c.house()!;
  c.setHouse({ ...done, tested: true }); c.finished(); c.learn('thatch');
  await wait(300); sfx.right();
  await m.say('tamo', stg === 'helper'
    ? `Listen… not a drop! Our hut is finished, ${c.nick()}. 🏠`
    : `Listen… not a drop! A ${done.pitch}° roof with ${done.layers} layers: the rain runs off before it can soak in. Our hut is finished, ${c.nick()}! 🏠`, ['Hooray! ▸']);
  c.storm(false);
}

export { MIN_SIDE };
