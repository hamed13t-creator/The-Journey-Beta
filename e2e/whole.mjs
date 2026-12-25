// Everything in one go, with nothing prepared: from the first screen to the last page of the beta and the first work on the open island.
// Run after `BASE=/ npm run build`: node e2e/whole.mjs   (ONLY=whole7,whole12 PORT=4200 for a part of it)
import { serve, player, ok, failures } from './lib/play.mjs';
import { setUp, sayYes, crossOver, shoreWalk, night, morning, memory, outOfTheHouse } from './lib/opening.mjs';
import { firstDay } from './lib/firstday.mjs';
import { secondDay } from './lib/secondday.mjs';
import { thirdDay } from './lib/thirdday.mjs';
import * as R from './lib/repairs.mjs';

const RUNS = { whole7: [7, [360, 740]], whole12: [12, [844, 390]] };
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4200);
for (const [name, [age, size]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size, tag: name }), clock = () => T.game(() => performance.now() / 60000);
  try {
    await setUp(T, age); await sayYes(T); await crossOver(T); await shoreWalk(T); await night(T); await morning(T); await memory(T); await outOfTheHouse(T); const most = Math.max(await firstDay(T), await secondDay(T), await thirdDay(T)); ok(most < 120, `${name}: from the first screen to the last page, ${(await clock()).toFixed(0)} minutes`);
    await T.when(() => window.__island.profile().step === 'free' && window.__island.view() && !window.__island.busy(), 90000); await R.start(T, 'field'); const calls = await R.field(T); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).done.includes('field') && !window.__island.busy(), 90000); ok((await R.done(T)).includes('field') && calls < 120, `${name}: field, ${calls} draw calls, after ${(await clock()).toFixed(0)} minutes`);
    ok((await R.done(T)).length === 6 && !(await T.game(() => window.__island.busy())), `${name}: the light shines, and the island is free to play`);
  } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); console.log(`     ${name}: robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
