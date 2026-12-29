// The awkward player: loses the network, starts again, taps the open sea, and closes the game in the middle of everything. Nothing may get stuck.
// Run after `BASE=/ npm run build`: node e2e/awkward.mjs   (ONLY=lost,reset,night,closed PORT=4195)
import { serve, player, ok, failures } from './lib/play.mjs';
import { play } from './lib/bot.mjs';
import { days } from './lib/days.mjs';
import { ALL, seed, story } from './lib/seeds.mjs';

const PHONE = [390, 844], SIDE = [844, 390], step = (T) => T.game(() => window.__island.profile().step);
const at = (day) => ({ ...seed(10, 'day'), 'journey.story.v1': story(day) });
/** A few things done, then closed and opened again, then to the end. */
const closed = (day) => [at(day), async (T, n) => { const t = Date.now(); await play(T, () => performance.now() > 14000, { max: 12 }).catch(() => {}); await T.reload(); await days(T, { from: day, to: day + 1, ok, name: `${n}, closed on the way` }); return t; }];
const RUNS = {
  /** The network goes away before the next part was loaded. */
  lost: [seed(10, 'favour'), async (T, n) => {
    await T.until('[data-act=try-again]', 30000); ok(true, `${n}: a part that does not arrive says so`); await T.p.unroute('**/favour-*.js'); await T.reload(); await T.until('.comic .comic-box.on', 30000); ok(true, `${n}: and the next time it is there`);
  }, async (p) => { await p.route('**/favour-*.js', (r) => r.abort()); }],
  /** Start again needs two taps, and then nothing is left. */
  reset: [at(9), async (T, n) => {
    ok(/%/.test(await T.text('.mn-far')), `${n}: the menu shows the progress (${await T.text('.mn-far')})`); await T.click('.mn [data-act=reset]'); ok(await T.game(() => !!localStorage.getItem('journey.story.v1')), `${n}: one tap deletes nothing`);
    await T.click('.mn [data-act=reset]'); await T.p.waitForTimeout(1500); await T.p.waitForFunction(() => document.querySelector('.mn'), null, { timeout: 20000, polling: 200 }); ok(!(await T.game(() => localStorage.getItem('journey.story.v1'))) && await step(T) === 'profile' && !(await T.has('.mn-far')), `${n}: two taps, and it is a new game`);
  }, null, true],
  /** An older story, saved before this chapter was written. */
  older: [{ ...seed(10, 'day'), 'journey.story.v1': { v: 1, riddle: 'understood', day: 9, night: story(0).night, morning: { woke: true, looked: ['photos'], read: true, called: true } } }, async (T, n) => { await T.until('.scene .stage3d', 60000); await T.step(3000); ok(true, `${n}: goes on`); }],
  /** The sea is not a way, and the menu lies over the running game. */
  sea: [{ ...seed(10, 'free'), 'journey.story.v1': story(ALL, ['cap']) }, async (T, n) => {
    await T.until('.wander:not(.busy) .sc-goal.on', 90000); const pos = () => T.game(() => { const b = window.__island.scene().of.isle.body; return [b.x, b.z]; }); await T.game(() => { void window.__island.scene().of.along({ x: -20, z: 170 }); }); await T.step(20000); const [x, z] = await pos(); ok(z < 125, `${n}: nobody walks on the sea (${x.toFixed(0)}, ${z.toFixed(0)})`);
    await T.click('[data-act=menu]'); await T.until('.mn [data-act=play]'); await T.click('.mn [data-act=exit]'); ok(/saved/.test(await T.text('.mn-say')), `${n}: exit says that everything is saved`); await T.click('.mn [data-act=play]'); await T.step(500); ok(!(await T.has('.mn')) && await T.has('.sc-goal'), `${n}: and "continue" goes on`);
  }],
  ...Object.fromEntries([2, 3, 4, 7, 9, 12, 14, 15, 16, 19, 20].map((d) => [`part${d}`, closed(d)])),
};
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4195), todo = Object.entries(RUNS).filter(([n]) => !only || only.includes(n));
await Promise.all([0, 1, 2, 3].map(async () => {
  for (let r = todo.shift(); r; r = todo.shift()) {
    const [name, [save, run, before, menu]] = r, T = await player(S.browser, S.url, { size: name.length % 2 ? PHONE : SIDE, tag: name, seed: save, before, menu });
    try { await run(T, name); } catch (e) { ok(false, `${name}: ${String(e.message).slice(0, 400)}`); await T.shot('failed').catch(() => {}); }
    const bad = T.errors.filter((e) => name !== 'lost' || !/favour|ERR_FAILED/.test(e)); ok(!bad.length, `${name}: no errors on the page ${bad.slice(0, 3).join(' | ')}`); await T.close();
  }
}));
await S.close(); process.exit(failures() ? 1 : 0);
