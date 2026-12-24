// The repairs, played by a robot player of each age: every one with its mistakes, then the island that shows what was done.
// Run after `BASE=/ npm run build`: node e2e/repairs.mjs   (ONLY=age6a,age13b PORT=4170 for a part of it)
import { serve, player, ok, failures } from './lib/play.mjs';
import * as R from './lib/repairs.mjs';
import { STORY, seed } from './lib/seeds.mjs';

const FIRST = ['well', 'roof', 'field'], THEN = ['workshop', 'port'], ALL = [...FIRST, ...THEN], SIZE = { 6: [390, 844], 10: [844, 390], 13: [1280, 720], 18: [390, 844] };
const LABEL = { well: 'well', roof: 'roof', field: 'field', workshop: 'workshop', port: 'pier', tower: 'tower' }, THING = { well: 'well', field: 'field', workshop: 'shed' };
const RUNS = Object.fromEntries([6, 10, 13, 18].flatMap((age) => [[`age${age}a`, [age, FIRST, []]], [`age${age}b`, [age, THEN, FIRST]], [`age${age}c`, [age, ['tower'], ALL]]]));
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4170);
for (const [name, [age, ids, done]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size: SIZE[age], tag: name, seed: { ...seed(age, 'free'), 'journey.story.v1': { ...STORY, riddle: 'understood', done } } });
  try {
    await T.when(() => document.querySelector('.mt.on .mt-btn') || !window.__island.busy()); await T.next(); let left = false;
    for (const id of ids) {
      await R.start(T, LABEL[id]);
      if (!left && age === 10 && id !== 'tower') { left = true; await T.until('.sc-pin', 60000); await T.reload(); await T.until('.is-job', 60000); ok(!(await R.done(T)).includes(id), `${name}: leaving in the middle of "${id}" does not count as done`); await R.start(T, LABEL[id]); }
      let calls = 0, from = 0; if (id === 'tower' && age === 10) for (; from < 3; from++) { calls = Math.max(calls, await R.tower(T, from, from + 1)); await T.reload(); await T.until('.is-job', 60000); ok((await R.saved(T)).tower === from + 1 && !(await R.done(T)).includes(id), `${name}: part ${from + 1} of the tower is saved when the player leaves`); await R.start(T, LABEL[id]); }
      calls = Math.max(calls, await R[id](T, from)); await R.finished(T, id); ok((await R.done(T)).includes(id), `${name}: ${id} is repaired`); if (id === 'tower') { ok(await T.game(() => JSON.parse(localStorage.getItem('journey.album.v2') || '[]').some((p) => p.id === 'light')), `${name}: a photo of the light is in the album`); await R.towerVisit(T, ok, name); } ok(calls < 120, `${name}: ${id} needs ${calls} draw calls (under 120)`);
      if (THING[id]) ok((await T.game(() => window.__island.items())).some((i) => i.kind === THING[id]), `${name}: the ${THING[id]} stands on the island`);
    }
    await T.reload(); await T.when(() => window.__island.view()); await T.step(1500); await T.shot('at-the-end'); ok((await R.done(T)).length === done.length + ids.length, `${name}: everything is still repaired after closing the game`); const v = await T.game(() => window.__island.view()); ok(v.calls < 120, `${name}: the island needs ${v.calls} draw calls (under 120)`);
  } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); const where = await T.game(() => window.__island.items().map((i) => `${i.kind} ${i.x},${i.z}`).join(' ')); console.log(`     ${name}: ${where}, ${T.said.length} spoken lines, robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
