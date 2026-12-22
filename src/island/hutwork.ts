/**
 * Building the hut, day by day: the child decides the load and the trips, the walls show the result,
 * and the first storm (a leak is an honest mistake: the mentor shows why and the child fixes it).
 * The rules and numbers are in shelter.ts.
 */
import { h } from '../game/dom';
import type { Mentor } from './mentor';
import { wait } from './mentor';
import type { Stage, Skill } from './placement';
import { sfx } from './sfx';
import {
  TRIPS_PER_DAY, MIN_PITCH, MIN_LAYERS, thatchNeeded, progress, leaks, leakWhy, fixPlan,
  haul, haulNow, leftNow, fairLoad, pieceOf, type House, type Rates,
} from './shelter';
import { dial } from './act';

export interface HutCtx {
  mentor: Mentor;
  stage: () => Stage;
  nick: () => string;
  house: () => House | undefined;
  setHouse: (h: House) => void;
  /** Pictures instead of numbers. */
  easy: () => boolean;
  /** Quiet evidence for the starting level: what the child just did made sense (or not yet). */
  noticed: (skill: Skill, ok: boolean) => void;
  donkey: () => boolean;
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

/* ====================================================================== a day of gathering */
/** The dial for one trip's load or the number of trips, in the words of each age. */
async function gatherPlan(c: HutCtx, hs: House, rates: Rates): Promise<{ load: number; trips: number }> {
  const m = c.mentor, easy = c.easy(), what = haulNow(hs), fair = fairLoad(what, rates), left = leftNow(hs), icon = what === 'logs' ? '🪵' : '🌾';
  const per = pieceOf(what), donkey = c.donkey(), friend = donkey ? 'Dusty' : 'Tamo';
  const face = (n: number) => (n > fair ? `${friend}: 😣` : n >= fair - 1 ? `${friend}: 😀` : `${friend}: 🙂`);
  const load = await dial(m, 'tamo', easy
    ? `${what === 'logs' ? 'To the woods! Load the logs.' : 'To the stream! Load the reeds.'} Not too heavy for ${friend}!`
    : `${what === 'logs' ? 'The poles are 2 m long' : 'Each bundle covers 1 m² of roof'}. Load up for each trip. ${donkey ? 'Dusty takes a fair share, but she sits down when it is too much.' : 'We carry them on our shoulders, you and me.'}`,
    { icon, min: 1, max: fair + 4, start: 1, unit: what === 'logs' ? 'poles a trip' : 'bundles a trip', pictures: easy, live: face, go: 'Load up ▸' });
  if (easy) return { load, trips: TRIPS_PER_DAY };
  const trips = await dial(m, 'tamo', `${what === 'logs' ? 'The walls still need' : 'The roof still needs'} ${left} ${what === 'logs' ? 'm of poles' : 'm² of reeds'}. How often do we go before dark? There is light for ${TRIPS_PER_DAY} trips.`,
    { icon: '👣', min: 1, max: TRIPS_PER_DAY, start: 1, unit: 'trips', go: 'Off we go ▸' });
  const guess = load * per * trips;                                     // evidence for the hidden level finding: a sensible plan
  c.noticed('number', load <= fair && (trips === TRIPS_PER_DAY || (guess >= left && guess - left < load * per)));
  return { load, trips };
}

export async function gatherScene(c: HutCtx): Promise<void> {
  c.focus();
  await c.morning();
  const m = c.mentor, h0 = c.house()!, rates = c.rates(), easy = c.easy();
  const { load, trips } = await gatherPlan(c, h0, rates);
  m.hide();
  const from = c.hutTile(), r = haul(h0, load, trips, rates), logs = r.what === 'logs', to = logs ? c.woods : c.reeds(), prop = logs ? 'log' : 'reeds';
  const shown = Math.min(3, r.trips);
  await Promise.all([c.walk('kid', from, to, shown, prop), c.walk('tamo', [from[0] + 1, from[1]], to, shown, prop)]);
  const hs: House = { ...r.house, day: c.day() };
  c.setHouse(hs); c.refresh(); sfx.place();
  const pr = progress(hs), unit = logs ? 'm' : 'm²', per = pieceOf(r.what), fair = fairLoad(r.what, rates), carried = Math.min(load, fair);
  if (r.tired) await m.say('tamo', c.donkey()
    ? `Dusty sat down in the path and would not move! ${easy ? 'Too heavy.' : `${load} was too much for one trip, so we managed only ${r.trips} trips.`} Look at her face. A lighter load gets more done.`
    : `Oof! My back! ${easy ? 'Too heavy for us.' : `${load} was too much for one trip, so we managed only ${r.trips} trips.`} A lighter load gets more done.`, ['Sorry! ▸']);
  if (pr.done) { await stormTest(c); return; }
  const sum = easy ? '' : `${carried}${logs ? ' poles × 2 m' : ' bundles'} × ${r.trips} trips = ${carried * per * r.trips} ${unit}. `;
  const wallsJustDone = logs && pr.walls >= 1;
  const see = wallsJustDone ? `The walls are up!${r.over ? ` ${easy ? 'Some logs are left' : `${r.over} m is left over`}: good firewood.` : ' Not a stick left over.'} Next: reeds for the roof.`
    : logs ? `Look, the walls are ${pr.walls > 0.6 ? 'over my head' : pr.walls > 0.3 ? 'up to my belt' : 'up to my knees'}.${easy ? '' : ` ${r.short} m to go.`}`
      : `The roof is growing from the bottom up, like fish scales.${easy ? '' : ` ${r.short} m² to go.`}`;
  await m.say('tamo', `${sum}${see}`, ['Rest now ▸']);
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

