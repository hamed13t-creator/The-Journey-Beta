// How a player gets through the second day: water from the map, a new bulb, a call, the wires, and the star that never moves. With the mistakes that people make.
import { scene } from './opening.mjs';
import { calls, day, kept, pin, walk } from './firstday.mjs';
import { hold, layRing, well } from './repairs.mjs';

export const PARTS = ['water', 'bulb', 'wires', 'star'], FIRST = 7;
const choose = async (T, id) => { await T.until(`.chart.on [data-place=${id}]`, 90000); await T.click(`.chart [data-place=${id}]`); await T.step(500); await T.shot(`on-the-map-${id}`); await T.click('.chart [data-act=there]'); };
async function water(T, keys) {
  await T.step(2600); await T.shot('an-empty-bottle'); let n = await calls(T); await T.until('.chart.on [data-place=sea]', 90000); await T.step(900); await T.shot('three-times-water');
  await choose(T, 'sea'); await T.step(3400); await T.shot('a-taste-of-the-sea'); n = Math.max(n, await calls(T)); await choose(T, 'stream'); await choose(T, 'well'); n = Math.max(n, await walk(T, 'the-well', keys, 'to-the-well')); return Math.max(n, await well(T));
}
async function bulb(T) {
  await T.until('[data-do=panel].sc-pin', 120000); await T.step(700); await T.shot('blind-windows'); const n = await calls(T); await pin(T, 'bulb'); await T.step(900); await T.shot('first-the-switch');
  await pin(T, 'panel'); await T.until('[data-hold=wash]', 60000); await T.shot('a-dirty-panel'); await hold(T, 'wash'); await T.step(900); await T.shot('blue');
  await pin(T, 'main'); await pin(T, 'bulb'); await T.until('[data-hold=unscrew]', 60000); await T.shot('the-old-bulb'); await hold(T, 'unscrew'); await T.until('.bb', 60000); await T.step(500); await T.shot('a-box-of-bulbs');
  for (const id of (await T.game(() => [...document.querySelectorAll('.bb')].map((b) => b.dataset.take))).filter((x) => x !== 'good')) await T.press(`.bb[data-take=${id}]:not(:disabled)`, 60000); await T.press('.bb[data-take=good]', 60000); await hold(T, 'screw'); await T.step(700); await T.shot('the-new-bulb');
  await pin(T, 'east'); await hold(T, 'wipe'); await pin(T, 'west'); await hold(T, 'wipe'); await T.until('[data-do=light].sc-pin', 60000); await T.step(1500); await T.shot('clean'); await pin(T, 'light'); await T.step(1600); await pin(T, 'light'); await T.step(2600); await T.shot('click'); return n;
}
async function wires(T) {
  await pin(T, 'radio'); await T.step(3000); await T.shot('grandpa'); const n = await calls(T); await T.until('[data-do=run].sc-pin', 120000); await T.step(600); await T.shot('run'); await pin(T, 'run'); await T.step(1400); await T.shot('around-the-lamp'); await pin(T, 'stand'); await T.step(2600); await T.shot('in-the-way');
  await pin(T, 'box'); await T.step(600); await pin(T, 'main'); await pin(T, 'box'); await T.step(3400); await T.shot('loose-wires'); await T.until('[data-act=keep]', 90000); await T.step(4600); await T.shot('a-paper'); await T.click('[data-act=keep]');
  await T.until('[data-act=close-page]', 90000); await T.step(2200); await T.shot('the-page'); await T.click('[data-act=close-page]'); await layRing(T); return n;
}
async function star(T) {
  await T.until('.sc-act[data-do=light]', 90000); await T.shot('the-evening'); let n = await calls(T); await T.click('.sc-act[data-do=light]'); await T.step(2200); await T.shot('light'); await T.when(() => document.querySelector('.mt.on')?.textContent.includes('turn'), 60000); await T.step(900); await T.shot('over-the-bay'); n = Math.max(n, await calls(T));
  for (const id of ['dubhe', 'kochab', 'polaris']) { await T.until(`.st-layer.on [data-star=${id}]`, 90000); await T.step(700); await T.shot(`before-${id}`); if (id === 'dubhe') n = Math.max(n, await calls(T)); await T.click(`[data-star=${id}]`); await T.step(5200); await T.shot(`after-${id}`); }
  await T.when(() => document.querySelector('.mt.on')?.textContent.includes('mountain'), 90000); await T.step(500); await T.shot('under-the-star'); await T.when(() => /shines|Between the two/.test(document.querySelector('.mt.on')?.textContent ?? ''), 120000); await T.shot('something-shines'); n = Math.max(n, await calls(T)); await T.next(); await T.when(() => /ittle stars/.test(document.querySelector('.mt.on')?.textContent ?? ''), 120000); await T.shot('little-stars');
  await T.until('.chart.on [data-act=drawn]', 120000); await T.step(900); await T.shot('a-line'); await T.click('.chart [data-act=drawn]'); await T.step(500); await T.shot('through-the-rock'); const at = () => T.game(() => +document.querySelector('.ch-line').dataset.deg);
  for (let i = 0; i < 40 && Math.abs((await at()) - 16) > 2; i++) { await T.game((q) => document.querySelector(`.chart [data-act=${q}]`).click(), (await at()) < 16 ? 'right' : 'left'); await T.step(60); } await T.step(400); await T.shot('through-the-gap'); await T.click('.chart [data-act=drawn]');
  await T.until('.chart [data-act=fold]', 90000); await T.step(1200); await T.shot('nobody-was-there'); await T.click('.chart [data-act=fold]'); await T.when(() => document.querySelector('.mt.on')?.textContent.includes('omorrow'), 60000); await T.shot('tomorrow'); return n;
}
/** From one part up to another. Returns the most draw calls that were seen. */
export async function secondDay(T, { keys = false, from = 0, to = PARTS.length, ok = () => {}, name = '' } = {}) {
  let n = 0; const play = { water: () => water(T, keys), bulb: () => bulb(T), wires: () => wires(T), star: () => star(T) };
  for (let k = from; k < to; k++) { await scene(T); n = Math.max(n, await play[PARTS[k]]()); await kept(T, FIRST + k + 1); ok(await day(T) === FIRST + k + 1, `${name}: the part "${PARTS[k]}" is saved`); } return n;
}
