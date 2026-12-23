// The days after the first letter, played by a robot: a drawn hut and its storm, the donkey, water, the land or the sea,
// the windmill and the far lands. Run after `BASE=/ npm run build`: node e2e/days.mjs   (ONLY=first6,far12 PORT=4190)
import { serve, player, ok, failures } from './lib/play.mjs';
import { live, drive, dial, once } from './lib/drive.mjs';
import { profile } from './lib/seeds.mjs';

const quest = (T) => T.game(() => window.__island.quest()), house = (T) => T.game(() => window.__island.house()), cards = (T) => T.game(() => window.__island.farm().journal), N = 40;
/** Everybody has finished talking and the player may walk about again. */
const talkOver = async (T) => { for (let i = 0; i < 240 && await T.game(() => window.__island.busy() || !!document.querySelector('.mt.on:not(.note)')); i++) await drive(T); };
/** Draw a hut on the ground: the youngest a square, the others an L with a thin flat roof that will leak. */
async function draw(T, young, snap) {
  await T.click('[data-kind=hut]');
  for (let k = 0; k < 200 && !(await house(T)); k++) {
    const step = await T.game(() => document.querySelector('.dw-panel')?.dataset.step);
    if (step === 'floor') { await T.step(1300); await T.click(young ? '[data-shape=square]' : '[data-shape=ell]'); await snap('floor'); await T.click('[data-act=floor-done]'); }
    else if (step === 'door') await T.click('[data-act=door-done]');
    else if (step === 'windows') { await snap('windows'); await T.click(young ? '[data-act=draw-done]' : '[data-act=windows-done]'); }
    else if (step) { if (!young) { await T.click('[data-layers="1"]'); if (await T.has('[data-pitch="30"]')) await T.click('[data-pitch="30"]'); } await snap('roof'); await T.click('[data-act=draw-done]'); }
    else await drive(T);
    await T.step(200);
  }
}
async function firstDays(T, name, age) {
  const young = age <= 7, snap = once(T); await T.when(() => window.__island.profile().step === 'free' && window.__island.view()); await T.step(1500);
  const q0 = await quest(T); ok(q0.shelter === 1 && q0.fireLit && q0.boiled && q0.fog.split('0').length > 1000, `${name}: the morning begins at the old house, and most of the island is under clouds`);
  await draw(T, young, snap); const hs0 = await house(T); ok(!!hs0?.id, `${name}: a hut is drawn on the land`);
  const made = (await T.game(() => window.__island.items())).find((i) => i.kind === 'hut'); ok(young ? made.w === 2 && made.d === 2 && !made.cells : !!made.cells, `${name}: it has the drawn shape (${made.w}x${made.d}${made.cells ? ', cells ' + made.cells : ''})`);
  let leaked = false;
  await live(T, () => window.__island.house()?.tested, async () => {
    if (/Dusty/.test(await T.text('.mt.on .mt-text'))) await snap('donkey'); if ((await house(T)).logs > 0) await snap('walls');
    const fix = await T.game(() => { const b = [...document.querySelectorAll('.mt.on .mt-btn')].find((e) => /steeper|second layer/.test(e.textContent)) ?? document.querySelector('[data-drip]:not([disabled])'); if (b) b.click(); return !!b; });
    if (fix) { leaked = true; await snap('leak'); } return fix;
  });
  const q = await quest(T), j = await cards(T); ok(q.shelter === 2, `${name}: the hut comes through its storm`); ok(leaked, `${name}: the first storm finds a leak and the player mends it`);
  ok(q.tools >= 1 && q.donkey && q.fedDay > 0, `${name}: rope is made (tools ${q.tools}), Dusty the donkey joined, breakfast eaten`); ok(['thatch', 'rope', 'donkey'].every((k) => j[k]), `${name}: thatch, rope and donkey are in the Field Journal`);
  // inside the hut: a bed
  await talkOver(T); await T.game((id) => document.querySelector(`.anchor[data-id="${id}"]`).click(), made.id); await T.press('[data-act=go-in]'); await T.until('.dw-panel [data-piece]'); await T.step(1200); await T.click('[data-piece=bed]'); await T.step(300); if (await T.has('.mt.on .dl')) await dial(T, 1);
  await T.step(500); if (await T.has('[data-act=put]')) await T.click('[data-act=put]'); await T.step(300); await snap('room'); await T.click('[data-act=leave]'); await T.step(700); ok((await quest(T)).room?.length >= 1, `${name}: a bed stands in the hut`);
  // water, then the land (6) or the sea (12)
  await live(T, () => window.__island.quest().pathStep >= 2, async () => {
    for (const [q1, pick, pic] of [['[data-plan]', young ? '[data-plan=well]' : '[data-plan=dam]', 'water'], ['[data-path]', young ? '[data-path=land]' : '[data-path=sea]', 'path'], ['[data-crop]', '[data-crop=beans]', 'seeds']]) if (await T.has(q1)) { await snap(pic); await T.click(pick); return true; }
    return T.game(() => { const b = [...document.querySelectorAll('.is-bar.on button')].find((e) => /Place/.test(e.textContent)); if (b) b.click(); return !!b; });
  });
  const q5 = await quest(T), items = await T.game(() => window.__island.items()); ok(q5.waterDone && q5.water === (young ? 'well' : 'dam'), `${name}: the water plan is done (${q5.water})`); ok(q5.path === (young ? 'land' : 'sea') && q5.food >= 2, `${name}: ${q5.path} gives food`);
  ok(young ? q5.crop === 'beans' && items.some((i) => i.kind === 'well') : items.some((i) => i.kind === 'raft') && q5.dam !== undefined, `${name}: ${young ? 'the well is dug and beans are sown' : 'the dam and the raft are on the island'}`); await T.step(1500); await snap('land-or-sea');
  const album = await T.game(() => JSON.parse(localStorage.getItem('journey.album.v2') || '[]').map((p) => p.id)); ok(['hut', 'donkey', 'water', 'path'].every((id) => album.includes(id)), `${name}: photos of the big moments (${album.join(', ')})`);
  ok(await T.game(() => JSON.parse(localStorage.getItem('journey.feelings.v2') || '[]').length > 0), `${name}: the evening fire asked how the day was`);
  await talkOver(T); await T.reload(); await T.when(() => /story so far/.test(document.querySelector('.mt.on .mt-text')?.textContent ?? ''), 20000).catch(() => {}); ok(T.said.some((t) => /story so far/.test(t)) || /story so far/.test(await T.text('.mt.on .mt-text')), `${name}: "the story so far" on coming back`);
}
async function farLands(T, name) {
  const snap = once(T); await T.when(() => window.__island.view()); await talkOver(T);
  await live(T, () => window.__island.quest().made?.includes('oil'), async () => { if (/sail/i.test(await T.text('.mt.on .mt-text'))) await snap('sail'); return false; }, 1500); await snap('oil');
  const q = await quest(T); ok(q.mill && q.finds.includes('olives') && q.finds.includes('windmill'), `${name}: the windmill turns and the olives became oil`);
  await talkOver(T); await T.game(() => { const s = JSON.parse(localStorage.getItem('journey.quest.v2')); s.res = { ...s.res, bamboo: 4 }; localStorage.setItem('journey.quest.v2', JSON.stringify(s)); }); await T.reload(); await T.when(() => window.__island.view()); await T.step(800); await talkOver(T);
  await T.click('[aria-label="My bag"]'); await T.click('[data-make=basket]'); await snap('bag'); ok((await quest(T)).made?.includes('basket'), `${name}: a basket is made from bamboo`); await T.click('[data-act=close-bag]');
  await T.game(() => window.__island.walkTo(36, 11)); for (let i = 0; i < 400 && !(await quest(T)).res?.stone; i++) await drive(T); ok((await quest(T)).res?.stone > 0, `${name}: stone is gathered in the quarry`);
}

const hut = { w: 3, d: 3, cells: '100111111', pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1, id: 'hut1' };
const FAR = { 'journey.island.v3': { v: 1, items: [{ id: 'hut1', kind: 'hut', x: 6, z: 17, r: 0, w: 3, d: 3, cells: '100111111' }] },
  'journey.quest.v2': { v: 1, fog: '0'.repeat(N * N), finds: ['woods', 'stream', 'spring'], at: 18 * N + 12, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, water: 'well', waterDone: true, path: 'land', pathStep: 2, crop: 'beans', house: hut } };
const RUNS = { first6: [firstDays, 6, [360, 740]], first12: [firstDays, 12, [740, 400]], far6: [farLands, 6, [360, 740]], far12: [farLands, 12, [740, 400]] };
const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4190);
for (const [name, [play, age, size]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size, tag: name, seed: { 'journey.look': 'light', 'journey.profile.v3': profile(age, 'free'), ...(play === farLands ? FAR : { 'journey.profile.v3': profile(age, 'house'), 'journey.story.v1': { v: 1, night: { beat: 'asleep', pots: { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, bed: [-3.1, 0.4], fire: true, kettle: 'safe', drunk: true, eaten: true }, morning: { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true } } }) } });
  try { await play(T, name, age); } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  ok(!T.names?.has('You'), `${name}: the hero speaks with their own name (${[...(T.names ?? [])].join(', ')})`);
  ok(!T.errors.length, `${name}: no errors on the page ${T.errors.slice(0, 3).join(' | ')}`); console.log(`     ${name}: robot time ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
