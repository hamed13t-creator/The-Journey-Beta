// The opening, played from the first screen to the end of the third day by a robot player of each age.
// Run after `BASE=/ npm run build`: node e2e/story.mjs   (ONLY=age6,age13 PORT=4180 for a part of it)
import { serve, player, ok, failures } from './lib/play.mjs';
import { setUp, sayYes, crossOver, shoreWalk, night, morning, memory, outOfTheHouse, visit, scene } from './lib/opening.mjs';
import { firstDay } from './lib/firstday.mjs';
import { secondDay } from './lib/secondday.mjs';
import { thirdDay } from './lib/thirdday.mjs';

const RUNS = { age6: [6, [390, 844]], age10: [10, [844, 390]], age13: [13, [1280, 720]], age18: [18, [390, 844]] };
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4180);
for (const [name, [age, size]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size, tag: name, dsf: Number(process.env.DSF) || 1 }), step = () => T.game(() => window.__island.profile().step), at = () => T.game(() => performance.now() / 1000);
  try {
    await setUp(T, age); ok(await step() === 'favour', `${name}: the hero is made and the story begins`);
    await sayYes(T); ok(await step() === 'sea', `${name}: the hero said yes to the favour`);
    const plan = await crossOver(T); ok(await step() === 'shore', `${name}: the boat reached the port (steered for ${plan.seconds} s)`);
    // leaving and coming back goes on at the same place
    await T.reload(); ok(await step() === 'shore', `${name}: after closing the game the story goes on at the shore`);
    const walk = await shoreWalk(T, { keys: age === 13 }); ok(await step() === 'house', `${name}: through the stuck door into the house`); ok(walk.calls < 120, `${name}: the shore needs ${walk.calls} draw calls (under 120)`);
    const n = await night(T, { leave: age === 13 }); ok(n.night.beat === 'asleep', `${name}: a dry corner, warmth, safe water and food before sleep`); ok(n.calls < 120, `${name}: the house needs ${n.calls} draw calls (under 120)`);
    const m = await morning(T); ok(m.read && m.called && m.looked.length === 5, `${name}: every place was empty, the letter was read, and the grandparents were asked`);
    const mem = await memory(T, { look: age !== 18 }); ok(mem.riddle === 'remembered' && mem.still > 20, `${name}: at six years old, light goes straight and the ball makes ${mem.still} stars of it`); ok(mem.calls < 120, `${name}: the children's room needs ${mem.calls} draw calls (under 120)`);
    if (age === 10) { await T.reload(); await scene(T); }                                        // waking up under the nail is not lost when the game is closed
    await outOfTheHouse(T); ok(await step() === 'day', `${name}: the door opens to the island in the morning`);
    const calls = await firstDay(T, { keys: age === 13, ok, name }); ok(calls < 120, `${name}: the first day needs ${calls} draw calls (under 120)`);
    if (age === 6) await T.reload(); const more = await secondDay(T, { keys: age === 13, ok, name }); ok(more < 120, `${name}: the second day needs ${more} draw calls (under 120)`);
    if (age === 10) await T.reload(); const north = await thirdDay(T, { keys: age === 13, ok, name }); ok(north < 120, `${name}: the third day needs ${north} draw calls (under 120)`); await T.when(() => window.__island.profile().step === 'free' && window.__island.view(), 90000); await T.step(3800); await T.shot('the-light-at-night'); await T.when(() => !window.__island.busy(), 90000);
    const start = await T.game(() => window.__island.profile().start); ok(!!start, `${name}: the starting level was found quietly (${start?.stage})`);
    await T.step(1500); await T.shot('free'); const v = await T.game(() => window.__island.view()); ok(v.calls < 120, `${name}: the island needs ${v.calls} draw calls (under 120)`);
    ok((await T.game(() => window.__island.items())).some((i) => i.kind === 'shed'), `${name}: the workshop stands on the island`); const h = await visit(T); ok(h.windowGone && h.at === 18 * 40 + 12, `${name}: back into the house by day, and out again at the door`);
    ok(/field/.test(await T.text('.is-job')), `${name}: the next work is the field`); ok(!(await T.game(() => window.__island.busy())), `${name}: the island is free to play`);
    console.log(`     ${name}: ${(await at() / 60).toFixed(1)} minutes of play since the last start, ${T.said.length} spoken lines, robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
