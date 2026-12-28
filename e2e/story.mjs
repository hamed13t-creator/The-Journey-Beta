// The whole of chapter one, played by a robot from the menu to the free island: other ages, other ways to arrive, other choices.
// Run after `BASE=/ npm run build`: node e2e/story.mjs   (ONLY=age6,age13 PORT=4180 for a part of it, TO=opening to stop after the first morning)
import { serve, player, ok, failures } from './lib/play.mjs';
import { opening } from './lib/opening.mjs';
import { days, saved } from './lib/days.mjs';

const RUNS = {
  age6: { age: 6, size: [390, 844], boat: 'safe', berth: 'pier', like: ['roof'] }, age10: { age: 10, size: [844, 390], boat: 'safe', berth: 'sand', like: ['tower', 'wait'], again: true },
  age13: { age: 13, size: [1280, 720], boat: 'leak', berth: 'sand', like: ['both', 'take'], home: true }, age18: { age: 18, size: [390, 844], boat: 'sunk', berth: 'left', like: ['door:table', 'tower', 'leave'] },
};
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4180);
await Promise.all(Object.entries(RUNS).filter(([n]) => !only || only.includes(n)).map(async ([name, run]) => {
  const t0 = Date.now(), T = await player(S.browser, S.url, { size: run.size, tag: name }); let n = 0;
  try {
    n = await opening(T, { ...run, ok, name });
    if (process.env.TO !== 'opening') { n = Math.max(n, await days(T, { ...run, ok, name })); await T.when(() => window.__island.profile().step === 'free'); await T.when(() => !!document.querySelector('.wander'), 90000); await T.step(2000); await T.shot('the-island-is-ours'); await T.reload(); ok(true, `${name}: the island belongs to the player`); }
    ok(n < 120, `${name}: ${n} draw calls at most (under 120)`); console.log(`     ${name}: ${T.said.length} spoken lines, ${(await saved(T)).day} parts, robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } catch (e) { ok(false, `${name}: ${String(e.message).slice(0, 500)}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); await T.close();
}));
await S.close(); process.exit(failures() ? 1 : 0);
