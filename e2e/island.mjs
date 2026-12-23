// Playwright check of the 3D island (phase 1, M1). Run: npm run e2e   (builds with BASE=/ and serves dist/)
// Uses software WebGL (SwiftShader) so it runs on CI machines without a GPU.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // local devDependency or the machine's global install
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.env.SHOTS || 'e2e/shots';
mkdirSync(OUT, { recursive: true });
const PORT = Number(process.env.PORT) || 4178;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', 'dist', '-b', '127.0.0.1'], { stdio: 'ignore' });
const url = `http://127.0.0.1:${PORT}/`;
for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failed++; };

async function run(name, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    if (!localStorage.getItem('journey.profile.v2')) localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-1-island.png` });
  ok((await page.locator('.is-card').count()) === 7, `${name}: build tray shows 7 things`);

  // place the hut: the ghost starts on a good spot, so Place works straight away
  await page.click('[data-kind=hut]');
  ok(await page.evaluate(() => window.__island.ghost()?.ok === true), `${name}: hut ghost starts on a good spot`);
  await page.screenshot({ path: `${OUT}/${name}-2-ghost.png` });
  await page.click('text=✓ Place');
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: hut placed`);

  // a goat pen dragged onto the river is refused with a reason
  await page.click('[data-kind=pen]');
  const t = await page.evaluate(() => window.__island.terrain());
  const riverTile = t.river.findIndex((r, i) => r && t.h[i] === 2);
  const rx = riverTile % 40, rz = Math.floor(riverTile / 40);
  await page.evaluate(([x, z]) => window.__island.v3().centerOn(x, z), [rx, rz]); await page.waitForTimeout(400);
  const p = await page.evaluate(([x, z]) => window.__island.tileToScreen(x, z), [rx, rz]);
  await page.mouse.click(p.x, p.y);
  await page.waitForTimeout(150);
  const g = await page.evaluate(() => window.__island.ghost());
  ok(g && g.ok === false, `${name}: pen over the river is not allowed`);
  ok(await page.locator('.is-what small').innerText().then((s) => /river/i.test(s)), `${name}: the reason names the river`);
  await page.screenshot({ path: `${OUT}/${name}-3-river-refused.png` });
  await page.click('[aria-label=Cancel]');

  // pan with one finger (mouse drag) moves the camera; zoom buttons change distance
  const c0 = await page.evaluate(() => window.__island.cam());
  const box = await page.locator('canvas.island3d').boundingBox();
  const sx = box.x + box.width * 0.3, sy = box.y + box.height * 0.7;
  await page.mouse.move(sx, sy);
  await page.mouse.down(); await page.mouse.move(sx + 80, sy - 40, { steps: 6 }); await page.mouse.up();
  const c1 = await page.evaluate(() => window.__island.cam());
  ok(Math.hypot(c1.x - c0.x, c1.z - c0.z) > 0.5, `${name}: dragging pans the camera`);
  await page.click('[aria-label="Zoom in"]');
  const c2 = await page.evaluate(() => window.__island.cam());
  ok(c2.dist < c1.dist, `${name}: zoom in moves closer (${c1.dist.toFixed(1)} -> ${c2.dist.toFixed(1)})`);
  await page.click('[aria-label="Whole island"]');

  // well, then undo
  await page.click('[data-kind=well]'); await page.click('text=✓ Place');
  ok((await page.evaluate(() => window.__island.items().length)) === 2, `${name}: well placed`);
  await page.click('[aria-label=Undo]');
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: undo removes the well`);

  // place everything else, reload: the layout is kept
  for (const k of ['pen', 'field', 'well', 'tank']) { await page.click(`[data-kind=${k}]`); if (await page.evaluate(() => window.__island.ghost()?.ok)) await page.click('text=✓ Place'); else await page.click('[aria-label=Cancel]'); }
  const n = await page.evaluate(() => window.__island.items().length);
  ok(n === 5, `${name}: 5 things placed (got ${n})`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-4-built.png` });
  await page.reload();
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  ok((await page.evaluate(() => window.__island.items().length)) === n, `${name}: layout kept after reload`);

  // tap a building's anchor: Move / Turn / Put away appear
  await page.locator('.anchor').first().dispatchEvent('click');
  ok(await page.locator('text=⤓ Put away').isVisible(), `${name}: tapping a building opens its actions`);
  await page.click('[aria-label=Close]');

  // light look
  await page.click('.is-tools .is-chip:last-child');
  await page.waitForTimeout(300);
  const info = await page.evaluate(() => window.__island.view());
  console.log(`     ${name}: draw calls ${info.calls}, triangles ${info.tris}, light ${info.light}`);
  ok(info.calls < 120, `${name}: under 120 draw calls`);
  await page.screenshot({ path: `${OUT}/${name}-5-look.png` });

  // the classic beta still opens
  await page.goto(url + 'classic.html');
  ok(await page.locator('#app').innerText().then((s) => s.length > 10), `${name}: classic beta still opens`);
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
async function grownUp(page) {
  const t = await page.locator('.ob-card p', { hasText: 'times' }).first().innerText();
  const m = t.match(/(\w+) times (\w+)/);
  await page.locator('.ob-card input[type=number]').first().fill(String(WORDS.indexOf(m[1]) * WORDS.indexOf(m[2])));
}
const next = (page) => page.locator('.mt-btns .mt-btn.go').click();

// M2 + story beta S1: the whole first day, from parent setup to free building
/** Set a dial (starts at its lowest value) and press its button. */
async function dialTo(page, n) {
  for (let i = 0; i < n; i++) { const b = page.locator('.mt.on .dl [data-act=more]:not([disabled])'); if (!(await b.count())) break; await b.dispatchEvent('click'); }
  await page.locator('.mt.on .dl [data-act=go]').dispatchEvent('click');
}
let lastText = '', repeats = 0;
const heard = new Set();
/** One step forward, whatever is on the screen: talk, dials, taps, drawing. */
async function drive1(page) {
  await page.waitForTimeout(200);
  if (await page.locator('.fc-page .fc-btn').count()) { await page.locator('.fc-page .fc-btn').first().dispatchEvent('click'); return true; }   // S5 feelings check
  if (await page.locator('[data-act=no-page]').count()) { await page.locator('[data-act=no-page]').dispatchEvent('click'); return true; }
  if (await page.locator('[data-act=gave]').count()) { await page.locator('[data-act=gave]').dispatchEvent('click'); return true; }
  if (await page.locator('.map-page [data-act=close-map]:visible').count()) { await page.click('.map-page [data-act=close-map]'); return true; }
  if (await page.locator('.lib-page').count()) { await page.click('.lib-page >> text=Close'); return true; }
  if (!(await page.locator('.mt.on').first().isVisible().catch(() => false))) return false;
  const text = await page.locator('.mt.on .mt-text').first().innerText().catch(() => '');
  heard.add(text);
  if (text === lastText) repeats++; else { lastText = text; repeats = 0; }
  if (await page.locator('.mt.on .dl').count()) {
    const n = /my part|same as mine|next part/i.test(text) ? 3 : /walk east/i.test(text) ? 3 : /how long do we (rest|wait)/i.test(text) ? 6 : /mirror|turn it again/i.test(text) ? 6 : /how often/i.test(text) ? 8 : 4;
    await dialTo(page, n + Math.min(8, repeats)).catch(() => {}); return true;
  }
  for (const sel of ['[data-star=north]', '[data-tap="dry wood"]:not([disabled])', '[data-tap="a spark"]:not([disabled])', '[data-tap="air"]:not([disabled])', '[data-tap]:not([disabled])', '[data-order="1"]:not([disabled])', '[data-order="2"]:not([disabled])', '[data-order="3"]:not([disabled])']) {
    const b = page.locator(`.mt.on ${sel}`).first();
    if (await b.count()) { await b.dispatchEvent('click').catch(() => {}); return true; }
  }
  if (await page.locator('[data-act=plan-done]').count()) for (const j of ['wood', 'water', 'shelter', 'fire']) await page.locator(`[data-job=${j}]`).dispatchEvent('click');
  const go = page.locator('.mt.on .mt-btns .mt-btn.go').first();
  if (await go.count()) { await go.dispatchEvent('click').catch(() => {}); return true; }
  const ch = page.locator('.mt.on .task-choice:not([disabled])').first();
  if (await ch.count()) { await ch.dispatchEvent('click').catch(() => {}); return true; }
  const pk = page.locator('.mt.on .pad-key[data-key="1"]').first();
  if (await pk.count()) { await pk.dispatchEvent('click'); await page.locator('.mt.on .pad-key[data-key="✓"]').first().dispatchEvent('click'); return true; }
  return false;
}
async function walkS1(page, x, z) {
  await page.evaluate(([x, z]) => window.__island.walkTo(x, z), [x, z]);
  let last = -1, still = 0;
  for (let i = 0; i < 160; i++) {
    if (await page.locator('.map-page').count()) return;
    if (await drive1(page)) { still = 0; continue; }
    const at = (await page.evaluate(() => window.__island.quest())).at;
    if (at === z * 40 + x) return;
    if (at === last) { if (++still > 10) return; } else still = 0;
    last = at;
  }
}
async function onboarding(name, viewport, age) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('journey.look', 'light'); localStorage.setItem('journey.profile.v1', '{"v":1,"step":"free"}'); } });
  await page.goto(url);
  await page.waitForSelector('.ob-card');
  ok(await page.evaluate(() => localStorage.getItem('journey.profile.v1') === null), `${name}: phase 1 saves are removed (testers start fresh)`);
  await page.screenshot({ path: `${OUT}/${name}-0-gate.png` });
  await grownUp(page); await page.click('text=Continue');
  await page.click(`[data-age="${age}"]`);
  await page.selectOption('[aria-label="Daily play time"]', '0');   // the story now runs longer than a 20-minute day
  await page.check('#ob-agree');
  await page.screenshot({ path: `${OUT}/${name}-1-parent.png` });
  await page.click('text=Next: your child makes their explorer');
  ok(await page.locator('h1', { hasText: 'Make your explorer' }).isVisible(), `${name}: profile screen after parent setup`);
  await page.fill('[aria-label=Nickname]', 'Kiki');
  await page.click('[data-part=hair]'); await page.locator('.ob-opts .ob-chip').nth(4).click();
  await page.click('[data-part=tc]'); await page.locator('.ob-opts .ob-chip').nth(5).click();
  await page.click('[data-interest=animals]'); await page.click('[data-interest=space]');
  ok(await page.locator('text=Start the adventure').isDisabled(), `${name}: an animal friend must be picked first`);
  await page.click(age <= 7 ? '[data-pet=goat]' : '[data-pet=cat]');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/${name}-2-profile.png` });
  await page.click('text=Start the adventure');
  await page.waitForSelector('.storm');
  await page.screenshot({ path: `${OUT}/${name}-3-storm.png` });
  await page.waitForSelector('.mt.on', { timeout: 30000 });
  await page.waitForTimeout(700);
  ok(/made it through the storm/.test(await page.locator('.mt-text').innerText()), `${name}: the animal friend climbs out of the boat`);
  await page.screenshot({ path: `${OUT}/${name}-4-pet.png` });
  await next(page); await page.waitForTimeout(2500);
  ok(await page.locator('.mt-name').innerText().then((s) => s.includes('Tamo')), `${name}: Tamo greets the child`);
  const quest = () => page.evaluate(() => window.__island.quest()), prof1 = () => page.evaluate(() => window.__island.profile());
  const q0 = await quest(), seenText = new Set(), shots = new Set();
  const snap0 = async (k) => { if (shots.has(k)) return; shots.add(k); await page.waitForTimeout(350); await page.screenshot({ path: `${OUT}/${name}-${k}.png` }); };
  ok(q0.fog.split('').filter((c) => c === '0').length > 1000, `${name}: most of the island starts under fog`);
  let mapSeen = false, drawn = false, areaText = '';
  for (let k = 0; k < 900; k++) {
    const st = (await prof1()).step;
    if (st === 'free') break;
    const text = (await page.locator('.mt.on .mt-text').count()) ? await page.locator('.mt.on .mt-text').first().innerText().catch(() => '') : '';
    if (text) seenText.add(text);
    if (await page.locator('.map-page').count()) { mapSeen = true; await snap0('6-map'); }
    if (await page.locator('.mt.on .dl').count()) await snap0('7-dial');
    if (await page.locator('.pl-jobs').count()) await snap0('5b-plan');
    if (await page.locator('.crate').count()) await snap0('5c-crates');
    if (st === 'shelter') await snap0('7b-shelter');
    if (st === 'night') await snap0('8-night');
    if (await page.locator('.task-choice.stone').count()) await snap0('9-stones');
    if (await page.locator('.dw-panel').count()) {
      const step = await page.locator('.dw-panel').getAttribute('data-step');
      if (step === 'floor') {
        await page.waitForTimeout(1300);
        await page.click(age <= 7 ? '[data-shape=square]' : '[data-shape=ell]'); await page.waitForTimeout(300); await snap0('12a-floor'); await page.click('[data-act=floor-done]');
      } else if (step === 'door') await page.click('[data-act=door-done]');
      else if (step === 'windows') { await snap0('12a-windows'); if (age <= 7) { await page.click('[data-act=draw-done]'); drawn = true; } else await page.click('[data-act=windows-done]'); }
      else {
        if (age > 7) { await page.click('[data-layers="1"]'); if (await page.locator('[data-pitch="30"]').count()) await page.click('[data-pitch="30"]'); }   // flat and thin on purpose: it will leak
        await snap0('12a-roof'); await page.click('[data-act=draw-done]'); drawn = true;
      }
      await page.waitForTimeout(200); continue;
    }
    if (await drive1(page)) continue;
    if (st === 'explore') {
      await snap0('5-explore');
      const q = await quest(), to = !q.keepsake ? [16, 19] : !q.finds.includes('woods') ? [16, 17] : !q.finds.includes('stream') ? [9, 14] : null;
      if (to && (await page.locator('.is-goal.on').count())) await walkS1(page, ...to);
    }
  }
  const q2 = await quest(), said = [...seenText, ...heard].join(' | ');
  ok(q2.finds.includes('woods') && q2.finds.includes('stream'), `${name}: wood and water found by walking (${q2.finds.join(', ')})`);
  ok(q2.keepsake?.kind === 'tracks', `${name}: the first mission comes from the interests (${q2.keepsake?.kind})`);
  ok(age <= 7 ? /Give one to everybody/.test(said) && !mapSeen : /Hold your hand up to the sun/.test(said) && mapSeen, `${name}: the first day fits the age`);
  ok(q2.fireLit === true && await page.evaluate(() => !!window.__island.farm().journal.firetri), `${name}: the signal fire is lit on night 1`);
  ok(Object.keys((await prof1()).runs).length >= (age <= 7 ? 2 : 4), `${name}: the level was noticed from play (${Object.keys((await prof1()).runs).join(', ')})`);
  ok(drawn, `${name}: the hut is drawn on the land`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-12b-place.png` });
  await page.waitForSelector('.is-card');
  const prof = await page.evaluate(() => window.__island.profile());
  const q3 = await page.evaluate(() => window.__island.quest());
  ok(prof.step === 'free' && !!prof.start, `${name}: starting point set (${prof.start?.stage})`);
  ok(prof.nickname === 'Kiki' && prof.interests.length === 2 && !!prof.pet, `${name}: nickname, interests and animal friend saved`);
  ok(q3.finds.includes('spring'), `${name}: the spring is found in the morning`);
  const its = await page.evaluate(() => window.__island.items());
  ok(its.some((i) => i.kind === 'leanto') && its.some((i) => i.kind === 'hut' && (age <= 7 ? i.w === 2 && i.d === 2 && !i.cells : !!i.cells)), `${name}: the lean-to stays and the drawn hut is placed (${its.map((i) => i.kind + (i.w ? i.w + 'x' + i.d : '')).join(', ')})`);
  ok((await page.evaluate(() => window.__island.quest())).shelter === 1, `${name}: shelter is a lean-to until the hut is done`);
  await page.screenshot({ path: `${OUT}/${name}-12-free.png` });
  // S2: gather day by day (the walls rise, then the roof), then the first storm
  let leaked = false, days = 0, wallShot = false, donkeyShot = false, carryShot = false;
  for (let k = 0; k < 500; k++) {
    const hs = await page.evaluate(() => window.__island.house());
    if (hs?.tested) break;
    if (!donkeyShot && (await page.locator('.mt.on .mt-text', { hasText: 'Dusty' }).count())) { donkeyShot = true; await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${name}-14b-donkey.png` }); }
    if (!carryShot && hs && hs.logs > 0 && !(await page.locator('.mt.on').isVisible())) { carryShot = true; await page.screenshot({ path: `${OUT}/${name}-14c-carry.png` }); }
    if (!wallShot && hs && hs.logs > 0) { wallShot = true; await page.waitForTimeout(600); await page.screenshot({ path: `${OUT}/${name}-14-walls.png` }); }
    const fix = page.locator('.mt.on .mt-btn', { hasText: /steeper|second layer/ });
    if (await fix.count()) { leaked = true; await page.screenshot({ path: `${OUT}/${name}-15-leak.png` }); await fix.first().click(); continue; }
    if (await page.locator('[data-drip]:not([disabled])').count()) { if (!leaked) await page.screenshot({ path: `${OUT}/${name}-15-leak.png` }); leaked = true; await page.locator('[data-drip]:not([disabled])').first().click({ force: true }); continue; }
    if (await drive1(page)) continue;
    if (await page.locator('.is-job').isVisible()) { if (/End day/.test(await page.locator('.is-job').innerText())) days++; await page.click('.is-job'); }
  }
  const hs1 = await page.evaluate(() => window.__island.house());
  ok(hs1?.tested === true && (await page.evaluate(() => window.__island.quest())).shelter === 2, `${name}: the hut is built over ${days + 1} days and passes the storm`);
  ok(leaked, `${name}: the first storm finds a leak and the child fixes it`);
  ok(await page.evaluate(() => !!window.__island.farm().journal.thatch), `${name}: the thatch rule goes in the Field Journal`);
  const q4 = await page.evaluate(() => window.__island.quest());
  ok(q4.tools >= 1 && q4.donkey === true && q4.fedDay > 0, `${name}: S3 rope made (tools ${q4.tools}), Dusty the donkey joined, breakfast eaten`);
  ok(await page.evaluate(() => { const j = window.__island.farm().journal; return !!j.rope && !!j.donkey; }), `${name}: rope and donkey cards in the Field Journal`);
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${OUT}/${name}-16-hut.png` });
  // go inside and make a bed
  const hutId = (await page.evaluate(() => window.__island.items())).find((i) => i.kind === 'hut').id;
  for (let i = 0; i < 20 && await mtOn(page); i++) await drive1(page);
  await page.locator(`.anchor[data-id="${hutId}"]`).dispatchEvent('click');
  await page.click('[data-act=go-in]'); await page.waitForSelector('.dw-panel [data-piece]');
  await page.waitForTimeout(1200);
  await page.click('[data-piece=bed]'); await page.waitForTimeout(300);
  if (await page.locator('.mt.on .dl').count()) await dialTo(page, 1);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${name}-16b-inside.png` });
  if (await page.locator('[data-act=put]:not([disabled])').count()) await page.click('[data-act=put]');
  if (await page.locator('[data-piece=petbed]:not([disabled])').count()) { await page.click('[data-piece=petbed]'); await page.waitForTimeout(300); if (await page.locator('.mt.on .dl').count()) await dialTo(page, 0); await page.waitForTimeout(200); if (await page.locator('[data-act=put]:not([disabled])').count()) await page.click('[data-act=put]'); }
  await page.screenshot({ path: `${OUT}/${name}-16c-room.png` });
  await page.click('[data-act=leave]'); await page.waitForTimeout(700);
  ok((await page.evaluate(() => window.__island.quest())).room?.length >= 1, `${name}: furniture made for the house`);
  // S4: the water choice (6: a well, 12: a dam), then Land (6) or Sea (12)
  const shot = new Set();
  const snap = async (k) => { if (!shot.has(k)) { shot.add(k); await page.waitForTimeout(400); await page.screenshot({ path: `${OUT}/${name}-${k}.png` }); } };
  for (let k = 0; k < 600; k++) {
    const q = await page.evaluate(() => window.__island.quest());
    if (q.pathStep >= 2) break;
    if (await page.locator('[data-plan]').count()) { await snap('17-water'); await page.click(age <= 7 ? '[data-plan=well]' : '[data-plan=dam]'); continue; }
    if (await page.locator('[data-path]').count()) { await snap('18-path'); await page.click(age <= 7 ? '[data-path=land]' : '[data-path=sea]'); continue; }
    if (await page.locator('[data-crop]').count()) { await snap('19-seeds'); await page.click('[data-crop=beans]'); continue; }
    if (await page.locator('.is-bar.on', { hasText: 'Place' }).count()) { await page.click('text=✓ Place'); continue; }
    if (await page.locator('.mt.on .mt-text', { hasText: /oxen|raft|dam/i }).count()) await snap('20-' + (age <= 7 ? 'oxen' : 'sea'));
    if (await drive1(page)) continue;
    if (await page.locator('.is-job').isVisible()) await page.click('.is-job').catch(() => {});
  }
  const q5 = await page.evaluate(() => window.__island.quest());
  ok(q5.waterDone === true && q5.water === (age <= 7 ? 'well' : 'dam'), `${name}: S4 water plan done (${q5.water})`);
  ok(q5.path === (age <= 7 ? 'land' : 'sea') && q5.pathStep === 2 && q5.food >= 2, `${name}: S4 ${q5.path} path done, food goal met`);
  if (age <= 7) ok(q5.crop === 'beans' && (await page.evaluate(() => window.__island.items())).some((i) => i.kind === 'well'), `${name}: well dug and beans sown after the oxen ploughed`);
  else ok((await page.evaluate(() => window.__island.items())).some((i) => i.kind === 'raft') && q5.dam !== undefined, `${name}: the dam and the raft are on the island`);
  await page.waitForTimeout(500);
  await page.screenshot({ path: `${OUT}/${name}-21-s4.png` });
  // S5: the day rhythm (album photos at big moments, today's plan, the campfire, feelings, story so far on return)
  await page.waitForFunction(() => (localStorage.getItem('journey.album.v1') || '').includes('"path"'), null, { timeout: 8000 }).catch(() => {});
  const album = await page.evaluate(() => JSON.parse(localStorage.getItem('journey.album.v1') || '[]').map((p) => p.id));
  for (const p of await page.evaluate(() => JSON.parse(localStorage.getItem('journey.album.v1') || '[]'))) writeFileSync(`${OUT}/${name}-album-${p.id}.jpg`, Buffer.from(p.src.split(',')[1], 'base64'));
  ok(['leanto', 'hut', 'donkey', 'water', 'path'].every((id) => album.includes(id)), `${name}: S5 album photos at the big moments (${album.join(', ')})`);
  if (!(await page.locator('.is-plan-i').count())) await page.click('.is-plan-h');   // folded on a sideways phone
  ok(await page.locator('.is-plan').isVisible() && /Campfire/.test(await page.locator('.is-plan').innerText()), `${name}: S5 today's plan is shown with the campfire last`);
  await page.screenshot({ path: `${OUT}/${name}-21b-plan.png` });
  ok(await page.evaluate(() => (JSON.parse(localStorage.getItem('journey.feelings.v1') || '[]')).length >= 1), `${name}: S5 the feelings check was asked at a campfire`);
  await page.click('[aria-label="Photo album"]');
  ok(await page.locator('.al-photo').count() >= 5, `${name}: S5 the album opens with photos`);
  await page.screenshot({ path: `${OUT}/${name}-22-album.png` });
  await page.locator('.al-page button', { hasText: 'Close' }).click();
  await page.reload();
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await waitSay(page, /story so far/);
  ok(true, `${name}: S5 "the story so far" greets the explorer on return`);
  await page.screenshot({ path: `${OUT}/${name}-23-sofar.png` });
  await drive(page);
  // the board and the map open
  await page.click('.is-goalchip >> nth=0');
  ok(await page.locator('h1', { hasText: 'Survival board' }).isVisible(), `${name}: the survival board opens`);
  await page.screenshot({ path: `${OUT}/${name}-12b-board.png` });
  await page.click('text=Open my map');
  ok(await page.locator('.map-cv').isVisible(), `${name}: the map opens from the board`);
  for (let i = 0; i < 12 && await page.locator('.map-page').count(); i++) {   // a map question may come first in free play
    if (await page.locator('[data-act=close-map]:visible').count()) { await page.click('[data-act=close-map]'); continue; }
    const mq = page.locator('.map-page .mt.on');
    if (await mq.locator('.mt-btn.go').count()) await mq.locator('.mt-btn.go').first().click();
    else if (await mq.locator('.task-choice').count()) await mq.locator('.task-choice').first().click();
    else if (await mq.locator('.pad-key').count()) { await mq.locator('.pad-key[data-key="1"]').click(); await mq.locator('.pad-key[data-key="✓"]').click(); }
    await page.waitForTimeout(300);
  }
  // parent area shows the starting level and exploring
  await page.click('[aria-label=Parents]'); await grownUp(page); await page.click('text=Open');
  ok(await page.locator('h2', { hasText: 'Starting level' }).isVisible(), `${name}: parent area shows the starting level`);
  ok(await page.locator('h2', { hasText: 'Exploring' }).isVisible(), `${name}: parent area shows exploring`);
  await page.screenshot({ path: `${OUT}/${name}-13-parents.png` });
  await page.locator('.ob-page').last().locator('button', { hasText: 'Close' }).click();
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// M3: the water and the farm
const mtOn = (page) => page.locator('.mt.on').isVisible();
const mtText = (page) => page.locator('.mt.on .mt-text').innerText();
async function waitSay(page, re, timeout = 15000) {
  await page.waitForFunction((src) => { const el = document.querySelector('.mt.on .mt-text'); return !!el && new RegExp(src, 'i').test(el.textContent); }, re.source, { timeout });
}
async function padType(page, n) { if (await page.locator('.mt.on .dl').count()) { await dialTo(page, n); return; } for (const k of String(n)) await page.click(`.pad-key[data-key="${k}"]`); await page.click('.pad-key[data-key="✓"]'); }
/** Click through the mentor until it goes away (first choice, pad 1, or the main button). */
async function drive(page, max = 25) {
  for (let i = 0; i < max && (await mtOn(page) || await page.locator('.fc-page').count()); i++) {
    await page.waitForTimeout(250);
    if (await page.locator('.fc-page .fc-btn').count()) await page.locator('.fc-page .fc-btn').first().click();
    else if (await page.locator('.mt.on .task-choice').count()) await page.locator('.mt.on .task-choice').first().click();
    else if (await page.locator('.mt.on .dl').count()) await dialTo(page, 4);
    else if (await page.locator('.mt.on .pad').count()) await padType(page, 1);
    else if (await page.locator('.mt.on .mt-btn.go').count()) await page.locator('.mt.on .mt-btn.go').click();
  }
}
async function farmRun(name, viewport, age) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((a) => {
    if (!localStorage.getItem('journey.profile.v2')) localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: a, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  }, age);
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  ok(await page.locator('.is-job').isHidden(), `${name}: no water job before there is a pen`);
  for (const k of ['hut', 'pen', 'field']) { await page.click(`[data-kind=${k}]`); await page.click('text=✓ Place'); }
  ok(await page.locator('.is-job').innerText().then((s) => /water the farm/i.test(s)), `${name}: the water job appears with the pen`);
  ok(await page.locator('.is-sub').innerText().then((s) => /Day 1.*rainy/i.test(s)), `${name}: day and season shown`);

  // a rain tank: its stand is chosen (and for 11+ the load is checked)
  await page.click('[data-kind=tank]'); await page.click('text=✓ Place');
  await page.waitForSelector('.mt.on');
  if (age >= 11) {
    await page.locator('.mt.on .mt-btn', { hasText: '200 L' }).click();
    await page.locator('.mt.on .mt-btn', { hasText: 'Short stand' }).click();
    await waitSay(page, /safe on it when full/);
    await page.screenshot({ path: `${OUT}/${name}-1-load-question.png` });
    await page.locator('.mt.on .task-choice', { hasText: 'No, too heavy' }).click();
    await waitSay(page, /Right/);
  }
  await page.screenshot({ path: `${OUT}/${name}-2-tank-setup.png` });
  await drive(page);
  const tank = (await page.evaluate(() => window.__island.items())).find((i) => i.kind === 'tank');
  const tk0 = (await page.evaluate(() => window.__island.farm())).tanks[tank.id];
  ok(!!tk0 && tk0.cap === (age >= 11 ? 200 : 100), `${name}: tank set up (${tk0?.cap} L, ${tk0?.stand} stand)`);

  // pipes: tap tiles next to the tank
  await page.click('[data-kind=pipe]');
  ok(await page.locator('text=✓ Done').isVisible(), `${name}: pipe mode opens`);
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const p = await page.evaluate(([x, z]) => window.__island.tileToScreen(x, z), [tank.x + dx, tank.z + dz]);
    await page.mouse.click(p.x, p.y); await page.waitForTimeout(120);
  }
  const nPipes = (await page.evaluate(() => window.__island.items())).filter((i) => i.kind === 'pipe').length;
  ok(nPipes >= 1, `${name}: pipes laid (${nPipes})`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-3-pipes.png` });
  await page.click('text=✓ Done');

  // the day's water job
  await page.click('.is-job');
  await waitSay(page, /Day 1, rainy season/); await next(page);
  await page.waitForSelector('.mt.on .dl');
  await page.screenshot({ path: `${OUT}/${name}-4-buckets.png` });
  await dialTo(page, 2);                                          // too few on purpose: the farm shows it
  await waitSay(page, /(empty by noon|Slurp)/, 30000);
  ok(true, `${name}: too few buckets shows the empty trough, no red cross`);
  await page.screenshot({ path: `${OUT}/${name}-5-consequence.png` });
  await next(page);
  await waitSay(page, /How many more/); await dialTo(page, 3);
  await waitSay(page, /(everybody drinks|Still not enough|runs over)/);
  await drive(page);
  const f1 = await page.evaluate(() => window.__island.farm());
  ok(f1.doneToday && f1.trough === 11, `${name}: the trough gets its 11 L (${f1.trough})`);
  ok(await page.locator('.badge', { hasText: '😊' }).count() === 1, `${name}: the pen badge shows happy animals`);
  ok(await page.locator('.is-job').innerText().then((s) => /End day 1/.test(s)), `${name}: the job turns into End day`);
  await page.screenshot({ path: `${OUT}/${name}-7-watered.png` });

  // end the day: produce, rain, tomorrow
  await page.click('.is-job');
  await waitSay(page, /What a day|quiet day/);
  const vNight = await page.evaluate(() => window.__island.view());
  ok(vNight.stars && vNight.sky > 0.8, `${name}: the campfire recap comes under the night sky with stars`);
  ok(await page.locator('.mt.on .mt-text').innerText().then((s) => /watered the animals/.test(s)), `${name}: Tamo recaps what we did today`);
  await page.screenshot({ path: `${OUT}/${name}-7b-campfire.png` });
  for (let i = 0; i < 12 && !(await page.locator('.fc-page').count()); i++) { await page.waitForTimeout(300); if (await page.locator('.mt.on .mt-btn.go').count()) await page.locator('.mt.on .mt-btn.go').first().dispatchEvent('click'); }
  await page.waitForSelector('.fc-page');
  await page.click('.fc-btn[data-feel="4"]');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('journey.feelings.v1'))[0].f === 4), `${name}: the feelings answer stays on the phone`);
  await waitSay(page, /Good night/);
  await drive(page);
  ok(await page.locator('.lib-page').isVisible(), `${name}: a happy day opens the first Library trail`);
  await page.click('.lib-page >> text=Close');
  const f2 = await page.evaluate(() => window.__island.farm());
  ok(f2.day === 2 && f2.eggs === 3 && f2.happyDays === 1, `${name}: day 2 begins, 3 eggs, 1 happy day`);
  ok(f2.tanks[tank.id].L > 0, `${name}: rain filled the tank (${f2.tanks[tank.id].L} L)`);

  // rule 3: an overloaded tank leans and can be drained (11+ chose 200 L on a short stand)
  if (age >= 11) {
    await page.evaluate((id) => { const f = JSON.parse(localStorage.getItem('journey.farm.v2')); f.tanks[id].L = 180; localStorage.setItem('journey.farm.v2', JSON.stringify(f)); }, tank.id);
    await page.reload();
    await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
    ok(await page.locator('.badge', { hasText: '⚠️' }).count() === 1, `${name}: the heavy tank shows a warning`);
    await page.locator(`.anchor[data-id="${tank.id}"]`).dispatchEvent('click');
    await page.click('text=💧 Let water out');
    await waitSay(page, /let out to be safe/);
    await padType(page, 45);
    await waitSay(page, /stands straight again/);
    await drive(page);
    ok((await page.evaluate((id) => window.__island.farm().tanks[id].L, tank.id)) === 135, `${name}: draining 45 L makes it safe`);
  }
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-8-day2.png` });

  // parents see the farm
  await page.click('[aria-label=Parents]'); await grownUp(page); await page.click('text=Open');
  ok(await page.locator('h2', { hasText: 'Farm' }).isVisible(), `${name}: parent area shows the farm`);
  await page.click('text=Close');
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// M4: workshop, safety badge, Oki's fix-it, Field Journal, Library
async function m4Run(name, viewport, age) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((a) => {
    if (!localStorage.getItem('journey.profile.v2')) localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: a, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  }, age);
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  for (const k of ['hut', 'pen']) { await page.click(`[data-kind=${k}]`); await page.click('text=✓ Place'); }
  const ready = () => page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });

  // the workshop: the first visit is the safety lesson
  await page.click('[data-kind=shed]');
  ok(await page.evaluate(() => window.__island.ghost()?.ok === true), `${name}: workshop ghost on a good spot`);
  await page.click('text=✓ Place');
  await waitSay(page, /Welcome to the workshop/); await next(page);
  await waitSay(page, /Gloves on/); await next(page);
  await waitSay(page, /What do we do first/);
  await page.locator('.mt.on .task-choice', { hasText: 'Pick up the saw' }).click();
  await waitSay(page, /Gear first, always/);
  ok(true, `${name}: a wrong step is stopped kindly`);
  await page.screenshot({ path: `${OUT}/${name}-1-safety-stop.png` });
  await next(page);
  for (const right of ['gloves and goggles', 'clamped', 'put the saw down', 'back on the wall']) {
    await page.waitForSelector('.mt.on .task-choice');
    await page.locator('.mt.on .task-choice', { hasText: new RegExp(right, 'i') }).click();
    await page.waitForTimeout(150);
  }
  await waitSay(page, /Safety badge/);
  await page.screenshot({ path: `${OUT}/${name}-2-badge.png` });
  await next(page);
  ok((await page.evaluate(() => window.__island.farm())).safety === true, `${name}: Safety badge earned`);

  // make pipe pieces from bamboo
  await waitSay(page, /What shall we make/);
  const before = (await page.evaluate(() => window.__island.farm())).stock;
  await page.locator('.mt.on .mt-btn', { hasText: 'Pipe pieces' }).click();
  await page.locator('.mt.on .mt-btn', { hasText: 'Just start' }).click();
  await waitSay(page, /Stop! Gear on/); await next(page);
  await page.locator('.mt.on .mt-btn', { hasText: 'Gear on' }).click();
  await page.waitForSelector('.mt.on .pad, .mt.on .dl, .mt.on .task-choice');
  const q = await mtText(page);
  await page.screenshot({ path: `${OUT}/${name}-3-craft.png` });
  let a;
  if (/How many pieces do you get from (\d+)/.test(q)) a = Number(q.match(/from (\d+)/)[1]) * 4;
  else if (/You need (\d+) pipe pieces of 1 m\. Each/.test(q)) a = Math.ceil(Number(q.match(/need (\d+)/)[1]) / 4);
  if (a !== undefined) await padType(page, a); else await page.locator('.mt.on .task-choice').first().click();
  await waitSay(page, /new pipe pieces/);
  await next(page);
  await page.locator('.mt.on .mt-btn', { hasText: 'Done' }).click();
  const after = (await page.evaluate(() => window.__island.farm())).stock;
  ok(after.pipes > before.pipes && after.bamboo < before.bamboo, `${name}: bamboo becomes pipe pieces (${before.pipes} -> ${after.pipes})`);

  // Oki's first call, on day 2 after the water job
  await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('journey.farm.v2')); f.day = 2; f.doneToday = true; localStorage.setItem('journey.farm.v2', JSON.stringify(f)); });
  await page.reload(); await ready();
  ok(await page.locator('.is-job').innerText().then((s) => /Oki needs help/.test(s)), `${name}: Oki calls for help`);
  await page.click('.is-job');
  await waitSay(page, /tap drips/); await next(page);
  await waitSay(page, /what do we do first/i);
  await page.screenshot({ path: `${OUT}/${name}-4-call.png` });
  await page.locator('.mt.on .task-choice').nth(1).click();
  await waitSay(page, /close the valve/i);
  ok(true, `${name}: skipping the valve is stopped`);
  await next(page);
  await page.locator('.mt.on .task-choice').first().click();
  await waitSay(page, /Valve closed/); await next(page);
  await page.waitForSelector('.mt.on .pad, .mt.on .dl, .mt.on .task-choice');
  await page.screenshot({ path: `${OUT}/${name}-5-reason.png` });
  for (let i = 0; i < 12 && !(await page.locator('.mt.on .mt-text', { hasText: 'In real life' }).count()); i++) {
    await page.waitForTimeout(200);
    if (await page.locator('.mt.on .task-choice').count()) await page.locator('.mt.on .task-choice').first().click();
    else if (await page.locator('.mt.on .pad, .mt.on .dl').count()) await padType(page, 9);
    else await page.locator('.mt.on .mt-btn.go').click();
  }
  const real = await mtText(page);
  ok(age < 12 ? /ask an adult/.test(real) : /main stop valve/.test(real), `${name}: the real-life card fits the age`);
  await page.screenshot({ path: `${OUT}/${name}-6-real-life.png` });
  await drive(page);
  const f = await page.evaluate(() => window.__island.farm());
  ok(f.calls.includes('drip') && f.journal.valve && f.journal.drips, `${name}: the call is done and its cards are in the journal`);
  ok(f.trails.length === 1 && await page.locator('.lib-page').isVisible(), `${name}: Did you know? opens a Library trail`);
  await page.click('[data-trail]');
  ok(await page.locator('.lib-box h3', { hasText: 'Try at home' }).isVisible(), `${name}: the trail shows a home experiment`);
  await page.screenshot({ path: `${OUT}/${name}-7-trail.png`, fullPage: false });
  await page.click('.lib-page >> text=Close');

  // the Field Journal and a spaced quiz the next day
  await page.click('[aria-label="Field Journal"]');
  const cards = await page.locator('.jr-card:not(.locked)').count();
  ok(cards >= 3, `${name}: the journal shows the cards found (${cards})`);
  await page.screenshot({ path: `${OUT}/${name}-8-journal.png` });
  await page.click('.jr-page >> text=Close');
  await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('journey.farm.v2')); for (const c of Object.values(f.journal)) c.due = '2000-01-01'; f.lastQuiz = ''; localStorage.setItem('journey.farm.v2', JSON.stringify(f)); });
  await page.reload(); await ready();
  await waitSay(page, /from your Field Journal/);
  ok(true, `${name}: a journal quiz starts the next session`);
  await next(page);
  await page.waitForSelector('.mt.on .task-choice');
  await page.screenshot({ path: `${OUT}/${name}-9-quiz.png` });
  await drive(page);
  ok((await page.evaluate(() => window.__island.farm())).lastQuiz !== '', `${name}: the quiz is saved`);

  await page.click('[aria-label=Parents]'); await grownUp(page); await page.click('text=Open');
  ok(await page.locator('p', { hasText: 'Safety badge: earned' }).isVisible(), `${name}: parent area shows the badge and calls`);
  await page.click('text=Close');
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// The Last Light: from the first page to Lio, on a farm that is already running
async function lightRun(name, viewport, age) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript((a) => {
    if (localStorage.getItem('journey.quest.v1')) return;
    localStorage.setItem('journey.look', 'light');
    localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: a, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, pet: { kind: 'dog', name: 'Bo' } }));
    localStorage.setItem('journey.island.v2', JSON.stringify({ v: 1, items: [{ id: 'hut1', kind: 'hut', x: 9, z: 15, r: 0, w: 3, d: 3, cells: '100111111' }] }));
    localStorage.setItem('journey.quest.v1', JSON.stringify({ v: 1, fog: '0'.repeat(1600), finds: ['woods', 'stream', 'spring'], at: 18 * 40 + 11, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, water: 'well', waterDone: true, path: 'land', pathStep: 2, crop: 'beans', keepsake: { kind: 'cairn', x: 14, z: 19 },
      house: { w: 3, d: 3, cells: '100111111', pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1, id: 'hut1' } }));
  }, age);
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  const quest = () => page.evaluate(() => window.__island.quest()), shots = new Set();
  const snap0 = async (k) => { if (shots.has(k)) return; shots.add(k); await page.waitForTimeout(300); await page.screenshot({ path: `${OUT}/${name}-${k}.png` }); };
  const fog0 = (await quest()).fog.split('').filter((c) => c === '0').length;
  let q = await quest();
  for (let k = 0; k < 1500; k++) {
    if (k % 5 === 0) q = await quest();
    if (q.ending) break;
    if (await page.locator('.st-sky').count()) await snap0('2-star');
    if (await page.locator('.mt-text', { hasText: /map says/ }).count()) await snap0('1-map');
    if (await page.locator('.mt-text', { hasText: /mirror/ }).count()) await snap0('4-mirror');
    if (await page.locator('.mt-text', { hasText: /in balance/ }).count()) await snap0('3-mill');
    if (await page.locator('.mt-text', { hasText: /It goes round/ }).count()) await snap0('5-light');
    if (await page.locator('.mt-name', { hasText: 'Noor' }).count()) await snap0('6-noor');
    if (await page.locator('.mt-name', { hasText: 'Lio' }).count()) await snap0('7-lio');
    if (await drive1(page)) continue;
    if (await page.locator('.is-job').isVisible() && !(await page.evaluate(() => window.__island.busy()))) await page.click('.is-job', { timeout: 2000 }).catch(() => {});
  }
  q = await quest();
  ok(['page1', 'page2', 'page3', 'page4', 'page5'].every((p) => q.finds.includes(p)), `${name}: all 5 of Noor's pages found (${q.finds.join(', ')})`);
  ok(q.mill === true && q.made?.includes('oil'), `${name}: the mill turns and the olives became oil`);
  ok(q.relit === true && q.fog.split('').filter((c) => c === '0').length === 0 && fog0 > 1000, `${name}: the light is back and the fog is gone`);
  ok(q.ending === true, `${name}: Lio is welcomed`);
  ok((q.told ?? []).length >= 3, `${name}: evenings were told (${(q.told ?? []).join(', ')})`);
  // the far lands: gather bamboo, open the bag, make the basket
  for (let i = 0; i < 40 && await mtOn(page); i++) await drive1(page);
  await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('journey.quest.v1')); s.res = { ...s.res, bamboo: 4 }; localStorage.setItem('journey.quest.v1', JSON.stringify(s)); });
  await page.reload(); await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.waitForTimeout(800); for (let i = 0; i < 40 && await mtOn(page); i++) await drive1(page);
  await page.click('[aria-label="My bag"]'); await page.click('[data-make=basket]');
  await page.screenshot({ path: `${OUT}/${name}-8-bag.png` });
  ok((await quest()).made?.includes('basket'), `${name}: a basket is made from bamboo`);
  await page.click('[data-act=close-bag]');
  await page.evaluate(() => window.__island.walkTo(36, 11)); await page.waitForTimeout(500);
  for (let i = 0; i < 200; i++) { const r = (await quest()).res; if (r?.stone) break; await drive1(page); }
  ok((await quest()).res?.stone > 0, `${name}: stone gathered in the quarry`);
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

// M5: offline. Load once (the service worker caches the game), then cut the network and reload.
async function offlineRun(name) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.addInitScript(() => {
    if (!localStorage.getItem('journey.profile.v2')) localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: [], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await page.click('[data-kind=hut]'); await page.click('text=✓ Place');
  await ctx.setOffline(true);
  await page.reload();
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 }).catch(() => {});
  const frames = await page.evaluate(() => window.__island?.view()?.frames ?? 0).catch(() => 0);
  ok(frames > 0, `${name}: the island opens with no network`);
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: the saved island is still there offline`);
  await page.screenshot({ path: `${OUT}/${name}-offline.png` });
  ok(errors.length === 0, `${name}: no JS errors offline ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

/* ---------- the walking pad, jump, camera ring, compass and calling the animals ---------- */
async function padRun(name, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    if (localStorage.getItem('journey.quest.v1')) return;
    localStorage.setItem('journey.look', 'light');
    localStorage.setItem('journey.profile.v2', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, pet: { kind: 'dog', name: 'Bo' } }));
    localStorage.setItem('journey.island.v2', JSON.stringify({ v: 1, items: [{ id: 'hut1', kind: 'hut', x: 9, z: 15, r: 0, w: 3, d: 3 }] }));
    localStorage.setItem('journey.quest.v1', JSON.stringify({ v: 1, fog: '1'.repeat(1600), finds: ['woods', 'stream', 'spring', 'figs', 'soil', 'fishing'], at: 19 * 40 + 11, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, sniffDay: 1,
      house: { w: 3, d: 3, pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1, id: 'hut1' } }));
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.click('text=Let\'s go on', { timeout: 8000 }).catch(() => {});            // the story so far
  await page.waitForSelector('.cp-walk', { state: 'visible', timeout: 8000 }).catch(async () => { await page.screenshot({ path: `${OUT}/${name}-0-no-pad.png` }); throw new Error('the walking pad does not show'); });
  const kid = () => page.evaluate(() => { const p = window.__island.v3().people.get('kid').p.position; return { x: p.x, y: p.y, z: p.z }; });
  const friend = (w) => page.evaluate((k) => { const v = window.__island.v3(), a = v[k].a.position, p = v.people.get('kid').p.position; return Math.hypot(a.x - p.x, a.z - p.z); }, w);
  const cam = () => page.evaluate(() => window.__island.cam()), mid = async (sel) => { const b = await page.locator(sel).boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2, b.width / 2]; };
  const held = async (sel, ms) => { const [x, y] = await mid(sel); await page.mouse.move(x, y); await page.mouse.down(); await page.waitForTimeout(ms); await page.mouse.up(); };
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}-1-buttons.png` });
  // nothing covers anything else
  const hits = await page.evaluate(() => {
    const vis = [...document.querySelectorAll('.cp-walk, .cp-cam, .cp-jump, .cp-call, .cp-turn, .is-job, .is-tools > *, .is-board, .is-plan, .is-title')].filter((e) => e.offsetParent && !e.hidden).map((e) => [e.className, e.getBoundingClientRect()]), out = [];
    vis.forEach(([a, r], i) => { if (r.left < 0 || r.right > innerWidth) out.push(a + ' off screen'); vis.slice(i + 1).forEach(([b, q]) => { if (/cp-cam/.test(a + b) && /cp-turn/.test(a + b)) return; const w = Math.min(r.right, q.right) - Math.max(r.left, q.left), h = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (w > 3 && h > 3) out.push(`${a} / ${b}`); }); });
    return out;
  });
  ok(!hits.length, `${name}: no button covers another${hits.length ? ` (${hits.join('; ')})` : ''}`);

  // walk with the pad: up on the screen, then stop
  const a0 = await kid();
  await held('.cp-walk .cp-arrow.down', 1500);
  const a1 = await kid(); await page.waitForTimeout(500); const a2 = await kid();
  const went = { x: a1.x - a0.x, z: a1.z - a0.z }, yaw = (await cam()).yaw;
  ok(Math.hypot(went.x, went.z) > 0.8, `${name}: holding the pad walks (${Math.hypot(went.x, went.z).toFixed(1)} m)`);
  ok(went.x * Math.sin(yaw) + went.z * Math.cos(yaw) > 0.5, `${name}: down on the pad is down on the screen`);
  ok(Math.hypot(a2.x - a1.x, a2.z - a1.z) < 0.35, `${name}: letting go stops`);
  ok(await page.evaluate(() => { const i = window.__island, p = i.v3().people.get('kid').p.position; return i.quest().at === Math.floor(p.z + 20) * 40 + Math.floor(p.x + 20); }), `${name}: the game knows where the explorer stands`);

  // the animals stay behind, come when called, and stay again
  ok((await friend('pet')) > 0.9 || (await friend('donkey')) > 1.5, `${name}: the animals do not follow (dog ${(await friend('pet')).toFixed(1)} m away)`);
  await page.click('[data-friend=pet]');
  await page.waitForTimeout(3500);
  ok((await friend('pet')) < 1.2, `${name}: the dog comes when called`);
  ok((await friend('donkey')) > 1.5, `${name}: the donkey was not called and stays away (${(await friend('donkey')).toFixed(1)} m)`);
  await page.screenshot({ path: `${OUT}/${name}-2-called.png` });
  await page.click('[data-friend=pet]');
  ok((await page.getAttribute('[data-friend=pet]', 'aria-pressed')) === 'false', `${name}: the dog can be told to stay`);

  // jump
  await page.evaluate(() => { const v = window.__island.v3(), r = v.people.get('kid').p.userData; window.__top = 0; const f = () => { window.__top = Math.max(window.__top, (r.adult?.root ?? r.body).position.y); requestAnimationFrame(f); }; f(); });
  await page.click('.cp-jump'); await page.waitForTimeout(1300);
  ok((await page.evaluate(() => window.__top)) > 0.25, `${name}: the explorer jumps`);

  // never into the sea or the river, however long the pad is pushed
  await page.keyboard.down('ArrowLeft'); await page.waitForTimeout(6000); await page.keyboard.up('ArrowLeft'); await page.waitForTimeout(200);
  ok(await page.evaluate(() => { const i = window.__island, t = i.terrain(), at = i.quest().at; return t.h[at] > 0 && (!t.river[at] || at === 14 * 40 + 7); }), `${name}: the explorer stays on dry land`);

  // camera: move, turn, north up
  if (await page.locator('.mt.on').count()) await page.click('.mt-btn >> nth=0');
  await page.waitForSelector('.cp-cam', { state: 'visible' });
  const c0 = await cam(); await held('.cp-cam .cp-arrow.up', 700); const c1 = await cam();
  ok(-(c1.x - c0.x) * Math.sin(c0.yaw) - (c1.z - c0.z) * Math.cos(c0.yaw) > 1, `${name}: the camera arrow moves the picture up`);
  await page.click('[aria-label="Turn the camera right"]'); await page.waitForTimeout(900);
  const c2 = await cam(); ok(c2.yaw - c1.yaw > 0.4, `${name}: the camera turns`);
  await page.screenshot({ path: `${OUT}/${name}-3-turned.png` });
  await page.click('.cp-compass'); await page.waitForTimeout(1200);
  ok(Math.abs(Math.sin((await cam()).yaw)) < 0.01 && /north is at the top/.test(await page.getAttribute('.cp-compass', 'aria-label')), `${name}: a tap on the compass puts north at the top`);
  // a tap on the ground still walks
  const b0 = await kid(); await page.evaluate(() => { const i = window.__island; i.v3().centerOn(10, 20); }); await page.waitForTimeout(500);
  const to = await page.evaluate(() => window.__island.tileToScreen(10, 20)); await page.mouse.click(to.x, to.y); await page.waitForTimeout(4000);
  const b1 = await kid(); ok(Math.hypot(b1.x - b0.x, b1.z - b0.z) > 0.8, `${name}: tapping the ground still works`);
  await page.screenshot({ path: `${OUT}/${name}-4-north.png` });
  ok(errors.length === 0, `${name}: no page errors${errors.length ? ` (${errors[0]})` : ''}`);
  await ctx.close();
}

try {
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, want = (n) => !only || only.test(n);
  if (want('portrait')) await run('portrait', { width: 360, height: 740 });
  if (want('landscape')) await run('landscape', { width: 740, height: 360 });
  if (want('pad360')) await padRun('pad360', { width: 360, height: 740 });
  if (want('pad740')) await padRun('pad740', { width: 740, height: 360 });
  if (want('padwide')) await padRun('padwide', { width: 1280, height: 800 });
  if (want('onboard6')) await onboarding('onboard6', { width: 360, height: 740 }, 6);
  if (want('onboard12')) await onboarding('onboard12', { width: 740, height: 400 }, 12);
  if (want('light6')) await lightRun('light6', { width: 360, height: 740 }, 6);
  if (want('light12')) await lightRun('light12', { width: 740, height: 400 }, 12);
  if (want('farm9')) await farmRun('farm9', { width: 360, height: 740 }, 9);
  if (want('farm12')) await farmRun('farm12', { width: 740, height: 400 }, 12);
  if (want('m4a')) await m4Run('m4a', { width: 360, height: 740 }, 9);
  if (want('m4b')) await m4Run('m4b', { width: 740, height: 400 }, 13);
  if (want('offline')) await offlineRun('offline');
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
