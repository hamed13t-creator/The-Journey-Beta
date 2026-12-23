// The awkward player: waits for minutes, taps signs in the middle of a question, taps the open sea, loses the network,
// deletes everything. Nothing may get stuck. Run after `BASE=/ npm run build`: node e2e/awkward.mjs   (ONLY=wake,supper PORT=4195)
import { serve, player, ok, failures } from './lib/play.mjs';
import { shoreWalk } from './lib/opening.mjs';
import { profile } from './lib/seeds.mjs';

const POTS = { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, BED = [-3.1, 0.4], MORNING = { woke: false, taken: [], dropped: null, read: false, looked: false, called: false };
const night = (more) => ({ 'journey.story.v1': { v: 1, night: { beat: 'needs', pots: POTS, bed: BED, fire: true, stove: ['log'], kettle: 'safe', drunk: true, eaten: true, lentils: true, ...more }, morning: MORNING } });
const saved = (T, key) => T.game((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key), pins = (T) => T.game(() => document.querySelectorAll('.sc-pin').length), text = (T) => T.text('.mt.on .mt-text');
const hero = (T) => T.game(() => { const a = window.__island.scene().of.inside.hero.at; return [a.x, a.z]; });
/** Through the question for grown-ups, into their pages. */
async function grownUps(T, open) {
  const W = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']; await T.click(open); await T.until('.ob-card input[type=number]');
  const m = (await T.game(() => [...document.querySelectorAll('.ob-card')].at(-1).textContent)).match(/(\w+) times (\w+)/), at = (w) => W.findIndex((q) => w.toLowerCase().endsWith(q));
  await T.game((n) => { const card = [...document.querySelectorAll('.ob-card')].at(-1), i = card.querySelector('input[type=number]'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); [...card.querySelectorAll('button')].find((b) => /Open/.test(b.textContent)).click(); }, String(at(m[1]) * at(m[2]))); await T.step(300);
}

const RUNS = {
  /** Sleeps, and then does not answer the first line of the morning for two minutes. */
  wake: [profile(13, 'house'), night({ beat: 'bed' }), async (T, n) => {
    await T.press('[data-do=sleep].sc-pin', 60000); await T.when(() => /rain has stopped/.test(document.querySelector('.mt.on .mt-text')?.textContent ?? ''), 60000); await T.step(120000);
    ok(/rain has stopped/.test(await text(T)) && await T.has('.mt.on .mt-btn') && !(await pins(T)), `${n}: after two quiet minutes the first line of the morning still waits`); await T.game(() => document.querySelector('.sc-need').click()); await T.step(500);
    ok(/rain has stopped/.test(await text(T)), `${n}: a tap on the list does not take it away`); await T.until('[data-do="book:photos"].sc-pin', 60000); ok((await saved(T, 'journey.story.v1')).morning.woke, `${n}: the hero is awake and the morning is saved`);
    const a = await hero(T); let most = 0; for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) { await T.p.keyboard.down(k); await T.step(900); await T.p.keyboard.up(k); const b = await hero(T); most = Math.max(most, Math.hypot(b[0] - a[0], b[1] - a[1])); }
    ok(most > 0.4, `${n}: the arrows move the hero away from the bed (${most.toFixed(1)} m)`);
  }],
  /** A child of 9 who does not read alone gets the easy words, so three cups are right. */
  supper: [profile(9, 'house', { readsAlone: 'no' }), night({ eaten: false, lentils: false }), async (T, n) => {
    await T.press('[data-do=pantry].sc-pin', 60000); await T.press('[data-food=lentils]', 30000); await T.until('.mt.on [data-act=more]', 30000); await T.game(() => document.querySelector('[data-need=water]').click()); await T.step(3000);
    ok(await T.has('.mt.on [data-act=go]'), `${n}: a tap on a sign leaves the question where it is`); await T.click('.mt.on [data-act=more]'); await T.click('.mt.on [data-act=more]'); await T.click('.mt.on [data-act=go]');
    await T.when(() => /Mmm/.test(document.querySelector('.mt.on .mt-text')?.textContent ?? ''), 20000).catch(() => {}); ok(/Mmm!.*three cups/.test(await text(T)), `${n}: three cups of water for one cup of lentils is right ("${await text(T)}")`);
  }],
  /** The picture is slow while the boat comes in: it gets lighter, and the scene goes on in the same view. */
  slow: [profile(13, 'shore'), { 'journey.look': 'auto' }, async (T, n) => {
    await T.when(() => window.__island.v3()); await T.game(() => { window.__view = window.__island.v3(); }); const wide = () => T.game(() => { const c = document.querySelector('canvas.island3d'); return c.width / c.clientWidth; }), w = await wide();
    await T.until('[data-do=pull-the-rope]'); await T.step(5000); const same = await T.game(() => window.__view === window.__island.v3()); ok(same, `${n}: the view of the scene stays the same one`); ok((await wide()) < w, `${n}: it draws fewer pixels`);
    await shoreWalk(T); ok((await T.game(() => window.__island.profile().step)) === 'house', `${n}: the evening on the shore goes on to its end`);
  }],
  /** The network goes away before the next part was loaded. */
  lost: [profile(10, 'favour'), {}, async (T, n) => {
    ok(await T.has('[data-act=try-again]'), `${n}: a part that does not arrive says so`); await T.p.unroute('**/favour-*.js'); await T.p.evaluate(() => document.querySelector('[data-act=try-again]').click()); await T.p.waitForTimeout(1500); await T.p.waitForFunction(() => window.__island, null, { timeout: 20000, polling: 200 });
    await T.until('.comic .comic-box.on', 30000); ok(true, `${n}: "Try again" opens it`);
  }],
  /** Taps far out at sea; the sound off in the rain; everything deleted while the game still saves. */
  parent: [profile(9, 'house'), night({ eaten: false }), async (T, n) => {
    await T.until('.sc-pin', 60000); await T.step(500); const beds = () => T.game(() => window.__island.scene().of.hud.air.beds.size), before = await beds(); await grownUps(T, '.sc-menu');
    const box = (i) => T.game((k) => document.querySelectorAll('.ob-check input')[k].click(), i); await box(1); await T.step(500); ok(before > 1 && (await beds()) === 0, `${n}: sound off: the rain, the wind and the fire are silent (${before} were playing)`); await box(1); await T.step(300); ok((await beds()) === before, `${n}: sound on: they are back`);
    await T.game(() => { const keep = localStorage.getItem('journey.profile.v3'); addEventListener('beforeunload', () => localStorage.setItem('journey.profile.v3', keep)); const del = () => document.querySelector('.ob-btn.danger').click(); del(); del(); }); await T.p.waitForTimeout(1500); await T.p.waitForFunction(() => window.__island, null, { timeout: 20000, polling: 200 });
    const p = await T.game(() => window.__island.profile()); ok(p.step === 'parent' && !p.nickname && !p.consentAt, `${n}: deleted is deleted, also when the game saves at the last moment`);
  }],
  sea: [profile(9, 'free'), { 'journey.quest.v2': { v: 1, fog: '1'.repeat(1600), finds: [], at: 18 * 40 + 12, shelter: 1, fireLit: true, boiled: true, tools: 0, food: 0, fedDay: 1 } }, async (T, n) => {
    await T.when(() => window.__island.view()); await T.step(800); const at = () => T.game(() => window.__island.quest().at), a = await at(); for (const [x, z] of [[-5, 11], [44, 20], [12, 45], [0, 0]]) { await T.game(([i, k]) => window.__island.v3().ev.tapTile(i, k), [x, z]); await T.step(2500); }
    ok((await at()) === a, `${n}: a tap on the open sea does not send the hero across the island`); await T.click('.is-job'); for (let i = 0; i < 40 && !(await T.has('[data-plan]')); i++) { await T.step(250); await T.next(); } ok(!T.said.some((t) => /hut is dry/.test(t)), `${n}: nobody speaks of a hut that was not built`);
  }],
};

const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4195);
for (const [name, [who, seed, play]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size: [390, 844], tag: name, seed: { 'journey.profile.v3': who, ...seed }, before: name === 'lost' ? (p) => p.route('**/favour-*.js', (r) => r.abort()) : null });
  try { if (name === 'lost') await T.step(1500); await play(T, name); } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  const bad = T.errors.filter((e) => name !== 'lost' || !/favour|ERR_FAILED/.test(e)); ok(!bad.length, `${name}: no errors on the page ${bad.slice(0, 3).join(' | ')}`); console.log(`     ${name}: ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
