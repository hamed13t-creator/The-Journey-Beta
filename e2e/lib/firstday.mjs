// How a player gets through the first day: the way to the tower, a lever, a hole in the stairs, the workshop, the map, the roof. With the mistakes that people make.
import { scene } from './opening.mjs';
import { hold, roof, stairs, workshop } from './repairs.mjs';

export const PARTS = ['way', 'hole', 'boards', 'stairs', 'top', 'roof', 'night'];
export const day = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1')).day), kept = (T, n) => T.when((k) => JSON.parse(localStorage.getItem('journey.story.v1')).day >= k, 120000, n), pin = (T, id) => T.press(`[data-do="${id}"].sc-pin`, 120000), push = (T, id) => T.press(`.sc-act[data-do="${id}"]`, 120000), calls = (T) => T.game(() => window.__island.scene().of.hud.stage.info().calls), easy = (T) => T.game(() => window.__island.scene().of.ctx.easy);
/** Tap the sign (it walks there), or go with the arrow keys as on a computer. */
export async function walk(T, id, keys, name) {
  await T.until(`[data-do="${id}"].sc-pin`, 120000); await T.step(1800); await T.shot(name); const n = await calls(T); if (!keys) { await pin(T, id); await T.step(7000); await T.shot(`${name}-on-the-way`); await T.when((q) => !document.querySelector(`[data-do="${q}"].sc-pin`), 120000, id); return n; }
  const key = async (k, on) => T.p.keyboard[on ? 'down' : 'up'](k); for (let i = 0; i < 700 && await T.has(`[data-do="${id}"].sc-pin`); i++) { const a = await T.game(() => +(/-?\d+/.exec(document.querySelector('.sc-goal i').style.transform)?.[0] ?? 0)); await key('ArrowUp', Math.abs(a) < 60); await key('ArrowLeft', a < -8); await key('ArrowRight', a > 8); if (i % 12 === 11) { await T.p.keyboard.press('Space'); } await T.step(150); if (i === 60) await T.shot(`${name}-on-the-way`); }
  for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight']) await T.p.keyboard.up(k); return n;
}
export async function door(T) {
  await push(T, 'pull-the-door'); await T.step(700); await T.shot('klonk'); for (let i = 0; i < 2; i++) await push(T, 'push-the-stone'); await T.until('.sc-act[data-do="take-the-beam"]', 60000); await T.shot('the-dog-found-a-beam'); await push(T, 'take-the-beam'); const small = await easy(T);
  if (small) for (const at of ['middle', 'far', 'near']) { await T.until(`[data-take=${at}]`, 60000); if (at === 'middle') await T.shot('where-does-it-lie'); await T.click(`[data-take=${at}]`); await T.step(1300); await T.shot(`the-stone-${at}`); }
  else for (const k of [0, -21, 6]) { await T.until('.mt.on .dl [data-act=go]', 60000); for (let i = 0; i < Math.abs(k); i++) await T.game((q) => document.querySelector(`.mt.on .dl [data-act=${q}]`).click(), k < 0 ? 'less' : 'more'); await T.step(200); if (!k) await T.shot('where-does-it-lie'); await T.click('.mt.on .dl [data-act=go]'); await T.step(1100); await T.shot(`the-stone-${k}`); }
  await push(T, 'roll-the-stone'); await T.step(900); await T.shot('it-rolls'); await push(T, 'open-the-door'); await T.step(1500); await T.shot('it-opens');
}
export async function top(T, keys) {
  await T.until('.sc-act[data-do=switch]', 120000); await T.shot('the-lamp'); const n = await calls(T); for (let i = 0; i < 3; i++) await push(T, 'switch'); const m = await walk(T, 'the-railing', keys, 'to-the-railing');
  await T.until('.chart.on [data-act=fits]', 90000); await T.step(900); await T.shot('the-map-upside-down'); await T.click('[data-act=fits]'); await T.step(300); await T.shot('it-does-not-fit'); for (let i = 0; i < 24; i++) { const a = await T.game(() => parseFloat(document.querySelector('.ch-sheet').style.getPropertyValue('--turn'))); if (Math.abs(((a + 34 + 540) % 360) - 180) < 9) break; await T.click('[data-act=right]'); await T.step(60); }
  await T.shot('the-map-fits'); await T.click('[data-act=fits]'); await T.until('.ch-pin', 60000); await T.step(1400); await T.shot('the-signs'); const many = Math.max(n, m, await calls(T)); for (const id of ['well', 'fish', 'salt', 'field', 'clay', 'wood', 'shop']) { await T.click(`[data-place=${id}]`); await T.step(1900); await T.shot(`see-${id}`); }
  await T.click('.chart [data-act=north]'); await T.step(1500); await T.shot('the-empty-north'); await T.click('.chart [data-act=fold]'); await T.until('[data-take=roof]', 90000); await T.shot('clouds'); await T.click('[data-take=lamp]'); await T.press('[data-take=roof]', 60000); return many;
}
export async function evening(T) {
  await T.until('[data-do=radio].sc-pin', 120000); await T.step(600); await T.shot('a-dry-night'); const n = await calls(T); await pin(T, 'radio'); await T.when(() => document.querySelector('.mt.on')?.textContent.includes('Haha'), 90000); await T.shot('they-laugh'); await pin(T, 'sleep'); return n;
}
/** From one part up to another. Returns the most draw calls that were seen. */
export async function firstDay(T, { keys = false, from = 0, to = PARTS.length, ok = () => {}, name = '' } = {}) {
  let n = 0; const seen = (k) => { n = Math.max(n, k ?? 0); };
  const play = {
    way: async () => { await T.step(1800); await T.shot('out-of-the-house'); seen(await walk(T, 'the-tower', keys, 'follow-the-big-light')); await door(T); },
    hole: async () => { await pin(T, 'stairs'); await hold(T, 'climb'); await T.step(1900); await T.shot('the-step-breaks'); seen(await calls(T)); await T.until('[data-do=step].sc-pin', 90000); await T.shot('the-old-step'); await pin(T, 'step'); await pin(T, 'out'); },
    boards: async () => { seen(await walk(T, 'the-workshop', keys, 'to-the-workshop')); seen(await workshop(T)); },
    stairs: async () => { seen(await walk(T, 'the-tower', keys, 'with-four-boards')); await stairs(T); await pin(T, 'book'); await T.until('[data-act=keep]', 60000); await T.step(4000); await T.shot('the-notebook'); await T.click('[data-act=keep]'); await pin(T, 'stairs'); await hold(T, 'climb'); },
    top: async () => seen(await top(T, keys)),
    roof: async () => { seen(await walk(T, 'the-roof', keys, 'home-before-the-rain')); seen(await roof(T)); },
    night: async () => seen(await evening(T)),
  };
  for (let k = from; k < to; k++) { await scene(T); await play[PARTS[k]](); await kept(T, k + 1); ok(await day(T) === k + 1, `${name}: the part "${PARTS[k]}" is saved`); } return n;
}
