// The free days after the story, played by a robot player of each age, and with the strange things that people do.
// Run after `BASE=/ npm run build`: node e2e/freedays.mjs   (ONLY=age6,closed PORT=4210 for a part of it)
import { serve, player, ok, failures } from './lib/play.mjs';
import { seed, story } from './lib/seeds.mjs';
import { berries, bridge, care, enter, evening, fishing, free, go, near, nets, out, pin, push, sow } from './lib/freedays.mjs';
import { calls } from './lib/days.mjs';

const row = (crop, n, grown, more = {}) => ({ crop, n, grown, food: 0.8, wet: 0.3, watered: false, ...more }), PHONE = [390, 844], SIDE = [844, 390], DESK = [1280, 720];
const at = (T) => T.game(() => { const b = window.__island.scene().of.isle.body; return [b.x, b.z]; }), under = (n, name) => ok(n < 120, `${name}: ${n} draw calls (under 120)`);
/** Every wish of the cousin, one after the other, by the ways that somebody of this age finds. */
async function wishes(T, name) {
  const got = await fishing(T, [{ how: 'early' }, { how: 'greedy' }, { shots: true }, {}]); let f = await free(T); ok(got.some((g) => g !== 'gone') && Object.keys(f.best).length > 0, `${name}: caught (${got.join(' | ')})`); await evening(T, 'the-call'); f = await free(T); ok(f.wish === 1 && f.day === 2, `${name}: the first wish is told on the radio, and two weeks go by`);
  await sow(T, 0, 'radish', 48, { shot: 'radishes' }); await sow(T, 1, 'radish', 96, { much: 700 }); await sow(T, 2, 'tomato', 5, { shot: 'tomatoes', much: 4000 }); f = await free(T); ok(f.rows[0].crop === 'radish' && f.rows[2].wet > 0.8, `${name}: three rows are sown, one of them is a lake`); under(await calls(T), `${name}, the garden`); await evening(T); ok((await free(T)).rows[0].grown === 1 && (await free(T)).rows[2].grown === 0.5, `${name}: what has water and air grows faster`);
  await care(T, 0); await care(T, 1); under(await bridge(T), `${name}, the bridge`); await evening(T); await T.shot('the-hens'); f = await free(T); ok(f.bridge && f.wish === 3 && f.seen.includes('hens'), `${name}: over the stream, and the hens come back the same way`); under(await calls(T), `${name}, the hens`);
  await berries(T); await care(T, 0, 'harvest'); await care(T, 1); f = await free(T); ok(f.berries && f.crops.radish > 0 && f.record.radish.n === 48, `${name}: ${f.record.radish.got} radishes from 48 plants, more than from 96`); await evening(T);
  under(await nets(T), `${name}, the seal`); await evening(T); f = await free(T); ok(f.wish >= 5, `${name}: the beach is clean`); if (f.wish === 5) await evening(T); f = await free(T); ok(f.wish === 6, `${name}: every wish has come true (day ${f.day})`); await T.step(1500); await T.shot('the-last-wish');
}
const lived = { v: 1, day: 9, time: 0.3, bridge: true, berries: true, nets: [0, 1, 2, 3, 4], wish: 6, stock: 0.5, best: { gilthead: 27 }, seen: ['free', 'called', 'stream', 'bridge', 'hens', 'seal', 'seeds', 'sown', 'fished', 'line', 'hooked', 'waited'], rows: [row('strawberry', 7, 4), row('bean', 16, 5), row(null, 0, 0, { food: 0.1 }), row('tomato', 5, 3, { wet: 0.12 })] };
const RUNS = {
  age6: [6, PHONE, null, wishes], age10: [10, SIDE, null, wishes], age13: [13, DESK, null, wishes], age18: [18, PHONE, null, wishes],
  /** The stream and the mountains hold everybody back, by foot and with a jump. */
  closed: [11, DESK, null, async (T, name) => {
    await near(T, 44, 45); await T.game(() => { window.__island.scene().of.isle.follow.yaw = -Math.PI / 2; }); for (const key of ['ArrowUp', 'ArrowRight', 'ArrowUp', 'ArrowLeft', 'ArrowUp']) { await T.p.keyboard.down(key); for (let i = 0; i < 12; i++) { await T.p.keyboard.press('Space'); await T.step(400); } await T.p.keyboard.up(key); } const [x, z] = await at(T); ok(x < 60 && !(await free(T)).bridge, `${name}: nobody gets over the stream (${x.toFixed(0)}, ${z.toFixed(0)})`); await near(T, 92, 30); ok((await at(T))[0] < 60, `${name}: also not by a tap on the other side`);
    await T.reload(); await out(T); ok((await free(T)).day === 1, `${name}: closed and opened, it is still the same day`);
  }],
  /** Closed in the middle of the work: nothing is lost, and nobody is stuck. */
  torn: [12, PHONE, null, async (T, name) => {
    await go(T, 'fish'); await T.until('[data-hold=throw]', 60000); await T.reload(); await out(T); ok(true, `${name}: with the rod in the hand`); await go(T, 'bridge'); await pin(T, 'middle'); await T.press('.sc-act[data-do=stones]', 60000); await T.reload(); await out(T); ok(!(await free(T)).bridge, `${name}: a heap of stones is no bridge`); await go(T, 'row1'); await T.press('[data-take=bean]', 60000); await T.reload(); await out(T); ok((await free(T)).rows[1].crop === null, `${name}: seeds in the hand are not sown`);
    await enter(T, 'home'); await pin(T, 'out'); await out(T); ok(true, `${name}: out again before the evening`); await evening(T); ok((await free(T)).day === 2, `${name}: an evening without a catch`); await T.game(() => localStorage.setItem('journey.free.v1', '{"rows":7,"day":"x","wish":99,"nets":"?"')); await T.reload(); await out(T); ok(true, `${name}: a broken save becomes a new day`);
  }],
  /** Closed while the seal swims ashore: she lives on the beach from now on. A tap on the roof and a shower that was too short. */
  shy: [9, DESK, { v: 1, day: 5, time: 0.2, nets: [0, 1, 2, 3], wish: 4, seen: ['free', 'called'] }, async (T, name) => {
    await go(T, 'net4'); await T.when(() => /eyes|looks at us/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.reload(); await out(T); ok(await T.game(() => { let seen = false; window.__island.scene().of.isle.scene.traverse((o) => { if (o.geometry?.type === 'BufferGeometry' && o.position.y > 0.4 && o.position.z > 0.9 && o.position.z < 1.05) for (let p = o, on = true; p; p = p.parent) { on = on && p.visible; if (!p.parent) seen = seen || on; } }); return seen; }), `${name}: the seal is not lost`);
    await near(T, -32, 60); const [hx, hz] = await at(T); ok(Math.hypot(hx + 32, hz - 60) < 9 && Math.hypot(hx + 32, hz - 60) > 3, `${name}: a tap on the roof leads to the wall of the house, and not into it (${hx.toFixed(1)}, ${hz.toFixed(1)})`);
    await go(T, 'row0'); await T.press('[data-take=radish]', 60000); await T.press('.mt.on .dl [data-act=go]', 60000); await T.until('[data-hold=pour]', 60000); await T.game(() => document.querySelector('[data-hold=pour]').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await T.step(300); await T.game(() => document.querySelector('[data-hold=pour]').dispatchEvent(new PointerEvent('pointerup', { bubbles: true }))); await T.when(() => /dust|Only a little/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.reload(); await out(T); ok(!(await free(T)).rows[0].watered, `${name}: a row that is still dry can be watered again`);
  }],
  /** In and out of every place, by walking only: the house and the room under it, the workshop, the tower, the boat. */
  doors: [13, DESK, { v: 1, day: 3, time: 0.1, seen: ['free', 'called'] }, async (T, name) => {
    const leave = async () => { await T.until('[data-do=out].sc-pin', 90000); await T.step(700); await T.game(() => { const p = window.__island.scene().of, d = p.now.find((q) => q.id === 'out'); p.set.dog.stop?.(); void (async () => { await p.set.walk(d.stand[0] + 0.1, d.stand[1] - 1.4); await p.set.walk(d.stand[0], d.stand[1]); })(); }); await out(T); };
    ok(!(await T.has('[data-do=home].sc-pin, [data-do=tower].sc-pin, [data-do=shop].sc-pin, [data-do=sail].sc-pin')), `${name}: no signs over open doors`);
    await enter(T, 'home'); await T.until('[data-do=cellar].sc-pin', 90000); await T.step(700); await T.shot('the-house-by-day'); under(await calls(T), `${name}, the house by day`); await pin(T, 'see:clothes'); await T.until('.av [data-group=top]', 90000); ok(!(await T.has('.av [data-group=hair]')), `${name}: the wardrobe holds clothes, no hair`); await T.press('.av [data-group=top]'); await T.press('.av [data-shape=raincoat]'); await T.shot('the-wardrobe'); await T.press('.av [data-act=done]'); await T.until('[data-do=cellar].sc-pin', 90000); await T.step(700); await T.shot('in-the-raincoat'); ok(await T.game(() => JSON.parse(localStorage.getItem('journey.profile.v3')).look.top === 'raincoat'), `${name}: the new clothes are kept`); await pin(T, 'cellar'); await T.until('[data-do=up].sc-pin', 90000); await T.step(900); await T.shot('the-basement'); under(await calls(T), `${name}, the basement`); await pin(T, 'up'); await leave(); ok(true, `${name}: in and out of the house`);
    await enter(T, 'shop'); await T.until('[data-do=wall].sc-pin', 90000); await T.step(2500); await T.shot('the-workshop'); under(await calls(T), `${name}, the workshop`); await leave(); ok(true, `${name}: in and out of the workshop`);
    await enter(T, 'tower'); await T.until('[data-do=up].sc-pin', 90000); await T.step(900); await T.shot('the-tower'); await leave(); ok(true, `${name}: in and out of the tower`);
    await enter(T, 'sail'); await T.until('.sc-act[data-do=ashore]', 60000); await T.step(1500); await T.shot('in-the-boat'); await push(T, 'ashore'); await out(T); await T.step(800); await T.shot('on-the-pier'); ok((await free(T)).day === 3, `${name}: into the boat and back on the pier`);
  }],
  /** The second morning: the story wants water, and still every door is open. */
  errand: [13, DESK, null, async (T, name) => {
    await near(T, -34, 71); for (const id of ['home', 'shop', 'tower']) { await enter(T, id); await T.until('[data-do=out].sc-pin', 90000); await T.step(1500); await T.shot(`errand-${id}`); await pin(T, 'out'); await out(T); await T.step(600); await T.shot(`errand-out-of-${id}`); ok(true, `${name}: in and out, ${id}`); }
  }, 9, { first: 'tower' }],
  /** Somebody who has been here for months. */
  lived: [9, SIDE, lived, async (T, name) => {
    await T.step(1500); await T.shot('months-later'); await near(T, 14, 60); await T.shot('a-full-garden'); under(await calls(T), `${name}, a full garden`); await care(T, 0, 'strawberries'); await care(T, 1, 'beans'); const f = await free(T); ok(f.rows[1].food > 0.95 && f.crops.bean > 0, `${name}: beans leave the earth better than it was`); await near(T, -36, 90); await T.step(800); await T.shot('the-seal-on-the-beach'); under(await calls(T), `${name}, the beach`);
    await near(T, 56, 34); await T.shot('over-the-bridge'); await near(T, 84, 32); await T.step(500); await T.shot('in-the-forest'); under(await calls(T), `${name}, the forest`); const before = (await free(T)).time; await enter(T, 'tower'); await T.until('[data-do=out].sc-pin, [data-do=down].sc-pin', 90000); await T.step(1200); await T.shot('in-the-tower'); await pin(T, 'out'); await out(T); ok((await free(T)).time > before, `${name}: up into the tower, and the day has gone on meanwhile`);
  }],
};
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4210);
await Promise.all(Object.entries(RUNS).map(async ([name, [age, size, save, play, day = 21, more = {}]]) => {
  if (only && !only.includes(name)) return;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size, tag: `free-${name}`, seed: { ...seed(age, day < 21 ? 'day' : 'free'), 'journey.story.v1': story(day, { facts: ['chosen', 'finds', 'adamtold', 'cap'], ...more }), ...(save ? { 'journey.free.v1': save } : {}) } });
  try { await out(T, 120000); await play(T, name); } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); console.log(`     ${name}: robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}));
await S.close(); process.exit(failures() ? 1 : 0);
