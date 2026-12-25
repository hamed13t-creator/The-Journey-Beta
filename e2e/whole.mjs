// Everything in one go, with nothing prepared: from the first screen to the last page of the beta and the first work on the open island.
// Run after `BASE=/ npm run build`: node e2e/whole.mjs   (ONLY=whole7,whole12 PORT=4200 for a part of it)
import { serve, player, ok, failures } from './lib/play.mjs';
import { setUp, sayYes, crossOver, shoreWalk, night, morning, memory, outOfTheHouse } from './lib/opening.mjs';
import { firstDay } from './lib/firstday.mjs';
import { secondDay } from './lib/secondday.mjs';
import { thirdDay } from './lib/thirdday.mjs';
import { bridge, livingHere } from './lib/freedays.mjs';
import * as R from './lib/repairs.mjs';

const RUNS = { whole7: [7, [360, 740]], whole12: [12, [844, 390]] };
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4200);
for (const [name, [age, size]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size, tag: name }), clock = () => T.game(() => performance.now() / 60000);
  try {
    await setUp(T, age); await sayYes(T); await crossOver(T); await shoreWalk(T); await night(T); await morning(T); await memory(T); await outOfTheHouse(T); const most = Math.max(await firstDay(T), await secondDay(T), await thirdDay(T)); ok(most < 120, `${name}: from the first screen to the last page, ${(await clock()).toFixed(0)} minutes`);
    const free = Math.max(await bridge(T), await livingHere(T)); ok(free < 120, `${name}: a bridge, a fish, a garden and an evening on the free island, ${free} draw calls, after ${(await clock()).toFixed(0)} minutes`);
  } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); console.log(`     ${name}: robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
