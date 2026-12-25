// How a player gets through the third day: the boat, the way around the island, and the north. With the mistakes that people make.
import { scene } from './opening.mjs';
import { calls, day, kept, pin, push, walk } from './firstday.mjs';

export const PARTS = ['mend', 'voyage', 'columns', 'ship', 'home'], FIRST = 11;
const act = async (T, id, times = 1) => { for (let i = 0; i < times; i++) await push(T, id); };
async function mend(T) {
  await T.step(2200); await T.shot('the-broken-boat'); let n = await calls(T); await T.until('.sc-act[data-do=pull-the-rope]', 90000); await T.step(400); await T.shot('a-rope'); await act(T, 'pull-the-rope'); await T.step(2300); await T.shot('light-in-the-water'); await act(T, 'pull-the-rope', 2); await T.step(500); await T.shot('stuck');
  await T.when(() => /rolls/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('it-rolls'); await T.until('[data-do=pull].sc-pin', 60000); await T.step(1500); await T.shot('logs'); await pin(T, 'pull'); await T.step(500);
  for (let i = 0; i < 4; i++) { await pin(T, 'log'); await T.step(900); if (i < 2) await T.shot(`logs-under-her-${i}`); await pin(T, 'pull'); await T.step(1700); if (i < 2) await T.shot(`she-rolls-${i}`); if (i === 1) { await pin(T, 'pull'); await T.step(600); } } n = Math.max(n, await calls(T));
  await T.until('[data-do=narrow].sc-pin', 90000); await T.step(700); await T.shot('three-boards'); for (const id of ['narrow', 'small', 'right']) { await pin(T, id); await T.step(1000); await T.shot(`the-board-${id}`); }
  await act(T, 'hammer', 2); await T.step(500); await T.shot('nails'); await act(T, 'hammer'); await act(T, 'pour'); await T.step(1800); await T.shot('it-drips'); n = Math.max(n, await calls(T)); await pin(T, 'low-back'); await pin(T, 'keel'); await T.step(500); await T.shot('tar'); await pin(T, 'low-front'); await act(T, 'pour'); await T.step(1800); await T.shot('one-more-up-there'); await pin(T, 'top'); await T.step(600); await T.shot('tight');
  await T.until('[data-do=bow].sc-pin', 90000); await T.step(700); await T.shot('a-new-mast'); await pin(T, 'stern'); await T.step(2300); await T.shot('one-rope'); await pin(T, 'left'); await T.step(2300); await T.shot('two-ropes'); await pin(T, 'bow'); await T.step(2300); await T.shot('three-ropes'); if (await T.has('[data-do=right].sc-pin') || !(await T.has('.mt.on'))) { await T.when(() => document.querySelector('[data-do=right].sc-pin') || /stands/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); if (await T.has('[data-do=right].sc-pin')) await pin(T, 'right'); }
  await T.when(() => /stands/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('it-stands'); await act(T, 'push-the-boat'); await T.step(1500); await T.shot('she-rolls-down'); await T.step(1500); await T.shot('she-swims'); return n;
}
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
/** Steer as somebody does who has understood the wind: as near to it as the sail pulls, and over to the other side at the edge of the lane. */
async function helm(T, to, { near = 50, lane = [150, 190], max = 900, seen = () => {} } = {}) {
  const key = (k, on) => T.p.keyboard[on ? 'down' : 'up'](k); let held = 0; const hold = async (d) => { if (d === held) return; if (held) await key(held < 0 ? 'ArrowLeft' : 'ArrowRight', false); if (d) await key(d < 0 ? 'ArrowLeft' : 'ArrowRight', true); held = d; };
  for (let i = 0; i < max; i++) {
    if (i > 3 && !(await T.has('.sailing .sc-goal.on'))) { await hold(0); return i; }       // she glides into the bay by herself
    if (await T.next()) { await hold(0); await T.step(300); } const q = await T.game(() => { const { hero } = window.__island.scene().of.isle; return { x: hero.at.x, z: hero.at.z, head: 180 - (hero.heading * 180) / Math.PI }; }); if (Math.hypot(q.x - to.x, q.z - to.z) < to.r) { await hold(0); return i; }
    let want = (Math.atan2(to.x - q.x, q.z - to.z) * 180) / Math.PI; if (Math.abs(want) < near) { const s = wrap(q.head) >= 0 ? 1 : -1; want = near * (q.x > lane[1] && s > 0 ? -1 : q.x < lane[0] && s < 0 ? 1 : s); } const d = wrap(want - q.head); await hold(Math.abs(d) < 5 ? 0 : Math.sign(d)); await seen(i, q); await T.step(100);
  }
  await hold(0); throw new Error('the boat does not arrive');
}
async function voyage(T) {
  let n = 0; await T.step(1500); await T.shot('out-of-the-bay'); await T.until('.sailing .sc-goal.on', 60000); await T.step(1800); await T.shot('the-tiller'); n = await calls(T); const look = (name, at) => async (i) => { if (i === at) { await T.shot(name); n = Math.max(n, await calls(T)); } };
  await helm(T, { x: 14, z: 208, r: 11 }, { seen: look('around-the-rocks', 40) }); await helm(T, { x: 130, z: 150, r: 33 }, { seen: look('so-fast', 50) }); await T.p.keyboard.up('ArrowLeft');
  await helm(T, { x: 150, z: 60, r: 50 }, { near: 0, max: 12 }).catch(() => {}); await T.when(() => /flap|sail/i.test(document.querySelector('.mt.on:not(.note)')?.textContent ?? ''), 40000).catch(() => {}); await T.shot('the-sail-flaps');
  await helm(T, { x: 150, z: -190, r: 39 }, { seen: async (i) => { if ([14, 60, 130, 220].includes(i)) { await T.shot(`zigzag-${i}`); n = Math.max(n, await calls(T)); } } }); await T.step(900); await T.shot('the-line-on-the-map');
  await helm(T, { x: 92, z: -183, r: 12.5 }, { seen: look('behind-the-island', 30) }); await T.step(2600); await T.shot('a-bay'); n = Math.max(n, await calls(T)); await T.step(5000); await T.shot('nobody-drew-it'); return n;
}
async function columns(T, keys) {
  await T.step(2500); await T.shot('a-practical-post'); let n = await calls(T); await act(T, 'tie'); await T.step(600); await T.shot('tied'); n = Math.max(n, await walk(T, 'the-hill', keys, 'up-the-hill')); await T.step(2600); await T.shot('what-shone'); n = Math.max(n, await calls(T));
  for (const id of ['stones', 'chain', 'ball']) { await pin(T, id); await T.step(1500); await T.shot(`look-at-${id}`); if (id === 'ball') { await act(T, 'turn', 2); await T.step(400); await T.shot('little-stars'); n = Math.max(n, await calls(T)); } } await T.when(() => /Shells|shells/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('an-arrow');
  await walk(T, 'the-steps', keys, 'to-the-steps'); await T.step(4500); await T.shot('two-and-two'); n = Math.max(n, await calls(T)); await pin(T, 'left'); await T.step(500); await pin(T, 'right'); await T.step(1200); await T.shot('half-a-line'); await pin(T, 'bow'); await pin(T, 'stern'); await T.when(() => /ship/i.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('a-ship'); return Math.max(n, await calls(T));
}
async function ship(T) {
  await T.step(1900); await T.shot('so-long'); let n = await calls(T); await T.until('.sc-act[data-do=dig]', 60000); await T.shot('boards-under-the-sand'); await act(T, 'dig', 3); await T.step(300); await T.shot('dig'); await act(T, 'dig', 2); await T.step(1800); await T.shot('worn-lines'); await T.until('.rb .rb-sheet', 60000); await T.step(500);
  const box = await T.game(() => { const r = document.querySelector('.rb-sheet canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), at = (x, y) => [box[0] + box[2] * x, box[1] + box[3] * y], M = T.p.mouse; await M.move(...at(0.06, 0.06)); await M.down(); for (let i = 0; i < 5; i++) { const y = 0.07 + i * 0.12; await M.move(...at(i % 2 ? 0.95 : 0.05, y), { steps: 4 }); await M.move(...at(i % 2 ? 0.05 : 0.95, y), { steps: 4 }); } await M.up(); await T.step(200); await T.shot('half-rubbed'); for (let i = 0; i < 12 && !(await T.has('.rb [data-act=see]')); i++) { await T.click('.rb [data-act=rub]'); await T.step(60); } await T.step(300); await T.shot('the-sign');
  await T.press('.rb [data-act=see]'); await T.step(1200); await T.shot('the-same-sign'); await T.press('.rb [data-act=fold]'); await T.when(() => /tower|finds us/.test(document.querySelector('.mt.on')?.textContent ?? ''), 90000); await T.shot('the-light-finds-her'); n = Math.max(n, await calls(T)); await T.when(() => /know the way|home is/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('home-with-the-wind'); return Math.max(n, await calls(T));
}
async function home(T) { await T.step(2000); await pin(T, 'radio'); await T.when(() => /found her/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('so-you-have-found-her'); const n = await calls(T); await T.until('.th-end [data-act=end]', 90000); await T.step(1500); await T.shot('end-of-the-beta'); await T.click('.th-end [data-act=end]'); return n; }
/** From one part up to another. Returns the most draw calls that were seen. */
export async function thirdDay(T, { keys = false, from = 0, to = PARTS.length, ok = () => {}, name = '' } = {}) {
  let n = 0; const play = { mend: () => mend(T), voyage: () => voyage(T), columns: () => columns(T, keys), ship: () => ship(T), home: () => home(T) };
  for (let k = from; k < to; k++) { await scene(T); n = Math.max(n, await play[PARTS[k]]()); await kept(T, FIRST + k + 1); ok(await day(T) === FIRST + k + 1, `${name}: the part "${PARTS[k]}" is saved`); } return n;
}
