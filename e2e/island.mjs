// Playwright check of the 3D island: building, water, workshop, walking pad, offline. Run: npm run e2e   (builds with BASE=/ and serves dist/)
// The story and its days are played in story.mjs and days.mjs; ONLY=farm9 PORT=4178 runs a part.
// Uses software WebGL (SwiftShader) so it runs on CI machines without a GPU.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // local devDependency or the machine's global install
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { AFTER } from './lib/seeds.mjs';

const OUT = process.env.SHOTS || 'e2e/shots';
mkdirSync(OUT, { recursive: true });
const PORT = Number(process.env.PORT) || 4178;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', process.env.DIST ?? 'dist', '-b', '127.0.0.1'], { stdio: 'ignore' });
const url = `http://127.0.0.1:${PORT}/`;
for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
let failed = 0;
const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failed++; };

/** A save of a player whose island is known and whose story jobs are done; the hut is drawn and waits to be put down. */
const DONE = JSON.stringify({ v: 1, fog: '1'.repeat(1600), finds: ['woods', 'stream', 'spring'], at: 18 * 40 + 12, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, sniffDay: 1, waterDone: true, sea: 2, mill: true, made: ['oil'],
  house: { w: 3, d: 3, pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1 } });
const known = (page) => page.addInitScript(([q, story]) => { if (!localStorage.getItem('journey.story.v1')) localStorage.setItem('journey.story.v1', story); if (!localStorage.getItem('journey.look')) localStorage.setItem('journey.look', 'light'); if (!localStorage.getItem('journey.quest.v2')) localStorage.setItem('journey.quest.v2', q); }, [DONE, JSON.stringify(AFTER)]);
/** A button at the top; on a phone it may wait behind "More". */
const tool = async (page, label) => { const b = page.locator(`.is-tools [aria-label="${label}"]`); if (!(await b.isVisible())) await page.click('.is-menu'); await b.click(); };
/** On a phone the things to build are in their box. */
const openBox = async (page) => { if (await page.locator('.is-build').isVisible()) await page.click('.is-build'); }, take = async (page, kind) => { await openBox(page); await page.click(`[data-kind=${kind}]`); };
/** The game is open; the grandparents have told the story so far. */
async function ready(page, talk = false) {
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.click('text=Let\'s go on', { timeout: 15000 }); if (!talk) await page.waitForFunction(() => !window.__island.busy(), null, { timeout: 8000 });
}
async function run(name, viewport) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.addInitScript(() => {
    if (!localStorage.getItem('journey.profile.v3')) localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  });
  await known(page);
  await page.goto(url);
  await ready(page);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-1-island.png` });

  // the hut waits to be put down: the ghost starts on a good spot, so Place works straight away
  ok(await page.evaluate(() => window.__island.ghost()?.ok === true), `${name}: hut ghost starts on a good spot`);
  await page.screenshot({ path: `${OUT}/${name}-2-ghost.png` });
  await page.click('text=✓ Place');
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: hut placed`);
  await openBox(page); ok((await page.locator('.is-card:not(.shut)').count()) === 8, `${name}: build tray shows 8 things`);

  // a goat pen dragged onto the river is refused with a reason
  await take(page, 'pen');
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
  await tool(page, 'Zoom in');
  const c2 = await page.evaluate(() => window.__island.cam());
  ok(c2.dist < c1.dist, `${name}: zoom in moves closer (${c1.dist.toFixed(1)} -> ${c2.dist.toFixed(1)})`);
  await tool(page, 'Whole island');

  // well, then undo
  await take(page, 'well'); await page.click('text=✓ Place');
  ok((await page.evaluate(() => window.__island.items().length)) === 2, `${name}: well placed`);
  await page.click('[aria-label=Undo]');
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: undo removes the well`);

  // place everything else, reload: the layout is kept
  for (const k of ['pen', 'field', 'well', 'tank']) { await take(page, k); if (await page.evaluate(() => window.__island.ghost()?.ok)) await page.click('text=✓ Place'); else await page.click('[aria-label=Cancel]'); }
  const n = await page.evaluate(() => window.__island.items().length);
  ok(n === 5, `${name}: 5 things placed (got ${n})`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-4-built.png` });
  await page.reload();
  await ready(page);
  ok((await page.evaluate(() => window.__island.items().length)) === n, `${name}: layout kept after reload`);

  // tap a building's anchor: Move / Turn / Put away appear
  await page.locator('.anchor').first().dispatchEvent('click');
  ok(await page.locator('text=⤓ Put away').isVisible(), `${name}: tapping a building opens its actions`);
  await page.click('[aria-label=Close]');

  // light look
  await tool(page, 'Look of the island');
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

/** Set a dial (starts at its lowest value) and press its button. */
async function dialTo(page, n) {
  for (let i = 0; i < n; i++) { const b = page.locator('.mt.on .dl [data-act=more]:not([disabled])'); if (!(await b.count())) break; await b.dispatchEvent('click'); }
  await page.locator('.mt.on .dl [data-act=go]').dispatchEvent('click');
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
    if (!localStorage.getItem('journey.profile.v3')) localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: a, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  }, age);
  await known(page);
  await page.goto(url);
  await ready(page);
  await page.click('text=✓ Place');
  ok(!/water the farm/i.test(await page.locator('.is-job').innerText()), `${name}: no water job before there is a pen`);
  for (const k of ['pen', 'field']) { await take(page, k); await page.click('text=✓ Place'); }
  ok(await page.locator('.is-job').innerText().then((s) => /water the farm/i.test(s)), `${name}: the water job appears with the pen`);
  ok(await page.locator('.is-sub').innerText().then((s) => /Day 1.*rainy/i.test(s)), `${name}: day and season shown`);

  // a rain tank: its stand is chosen (and for 11+ the load is checked)
  await take(page, 'tank'); await page.click('text=✓ Place');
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
  await take(page, 'pipe');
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
  for (let i = 0; i < 60 && !(await page.locator('.fc-page').count()); i++) { await page.waitForTimeout(300); const later = page.locator('[data-act=no-page]'); if (await later.count()) await later.dispatchEvent('click'); else if (await page.locator('.mt.on .mt-btn.go').count()) await page.locator('.mt.on .mt-btn.go').first().dispatchEvent('click'); }
  await page.waitForSelector('.fc-page');
  await page.click('.fc-btn[data-feel="4"]');
  ok(await page.evaluate(() => JSON.parse(localStorage.getItem('journey.feelings.v2'))[0].f === 4), `${name}: the feelings answer stays on the phone`);
  await waitSay(page, /Good night/);
  for (let i = 0; i < 40 && !(await page.locator('.lib-page').count()); i++) { await drive(page, 1); await page.waitForTimeout(150); }      // the night, the news of the morning, the plan
  ok(await page.locator('.lib-page').isVisible(), `${name}: a happy day opens the first Library trail`);
  await page.click('.lib-page >> text=Close');
  const f2 = await page.evaluate(() => window.__island.farm());
  ok(f2.day === 2 && f2.eggs === 3 && f2.happyDays === 1, `${name}: day 2 begins, 3 eggs, 1 happy day`);
  ok(f2.tanks[tank.id].L > 0, `${name}: rain filled the tank (${f2.tanks[tank.id].L} L)`);

  // rule 3: an overloaded tank leans and can be drained (11+ chose 200 L on a short stand)
  if (age >= 11) {
    await page.evaluate((id) => { const f = JSON.parse(localStorage.getItem('journey.farm.v3')); f.tanks[id].L = 180; localStorage.setItem('journey.farm.v3', JSON.stringify(f)); }, tank.id);
    await page.reload();
    await ready(page);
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
  await tool(page, 'Parents'); await grownUp(page); await page.click('text=Open');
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
    if (!localStorage.getItem('journey.profile.v3')) localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: a, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  }, age);
  await known(page);
  await page.goto(url);
  await ready(page);
  await page.click('text=✓ Place'); for (const k of ['pen']) { await take(page, k); await page.click('text=✓ Place'); }

  // the workshop: the first visit is the safety lesson
  await take(page, 'shed');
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
  await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('journey.farm.v3')); f.day = 2; f.doneToday = true; localStorage.setItem('journey.farm.v3', JSON.stringify(f)); });
  await page.reload(); await ready(page);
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
  await tool(page, 'Field Journal');
  const cards = await page.locator('.jr-card:not(.locked)').count();
  ok(cards >= 3, `${name}: the journal shows the cards found (${cards})`);
  await page.screenshot({ path: `${OUT}/${name}-8-journal.png` });
  await page.click('.jr-page >> text=Close');
  await page.evaluate(() => { const f = JSON.parse(localStorage.getItem('journey.farm.v3')); for (const c of Object.values(f.journal)) c.due = '2000-01-01'; f.lastQuiz = ''; localStorage.setItem('journey.farm.v3', JSON.stringify(f)); });
  await page.reload(); await ready(page, true);
  await waitSay(page, /from your Field Journal/);
  ok(true, `${name}: a journal quiz starts the next session`);
  await next(page);
  await page.waitForSelector('.mt.on .task-choice');
  await page.screenshot({ path: `${OUT}/${name}-9-quiz.png` });
  await drive(page);
  ok((await page.evaluate(() => window.__island.farm())).lastQuiz !== '', `${name}: the quiz is saved`);

  await tool(page, 'Parents'); await grownUp(page); await page.click('text=Open');
  ok(await page.locator('p', { hasText: 'Safety badge: earned' }).isVisible(), `${name}: parent area shows the badge and calls`);
  await page.click('text=Close');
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
    if (!localStorage.getItem('journey.profile.v3')) localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: [], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  });
  await known(page);
  await page.goto(url);
  await ready(page);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(1500);
  await page.click('text=✓ Place');
  await ctx.setOffline(true);
  await page.reload();
  await ready(page).catch(() => {});
  const frames = await page.evaluate(() => window.__island?.view()?.frames ?? 0).catch(() => 0);
  ok(frames > 0, `${name}: the island opens with no network`);
  ok((await page.evaluate(() => window.__island.items().length)) === 1, `${name}: the saved island is still there offline`);
  await page.screenshot({ path: `${OUT}/${name}-offline.png` });
  // a new player without a network: the first screen, the comic of the favour, the sea and the house are all on the phone
  const fresh = await ctx.newPage(); fresh.on('pageerror', (e) => errors.push(String(e)));
  await fresh.addInitScript(() => localStorage.clear()); await fresh.goto(url); await fresh.waitForFunction(() => window.__island && document.querySelector('.cs-start, .fc-page, .page, .is-page'), null, { timeout: 20000 }).catch(() => {});
  ok(await fresh.evaluate(() => !!window.__island && document.body.innerText.length > 20).catch(() => false), `${name}: a new player can begin with no network`);
  const parts = await fresh.evaluate(async () => { const c = await caches.open((await caches.keys())[0]); return (await c.keys()).map((r) => new URL(r.url).pathname); });
  const lost = await fresh.evaluate(async (list) => { const bad = []; for (const u of list) if (!(await fetch(u).then((r) => r.ok).catch(() => false))) bad.push(u); return bad; }, parts);
  ok(parts.length > 20 && !lost.length, `${name}: all ${parts.length} files of the game are on the phone ${lost.join(' ')}`);
  await fresh.screenshot({ path: `${OUT}/${name}-new-player.png` });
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
  await page.addInitScript((story) => {
    if (localStorage.getItem('journey.quest.v2')) return;
    localStorage.setItem('journey.story.v1', story);
    localStorage.setItem('journey.look', 'light');
    localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, pet: { kind: 'dog', name: 'Bo' } }));
    localStorage.setItem('journey.island.v3', JSON.stringify({ v: 1, items: [{ id: 'hut1', kind: 'hut', x: 6, z: 17, r: 0, w: 3, d: 3 }] }));
    localStorage.setItem('journey.quest.v2', JSON.stringify({ v: 1, fog: '1'.repeat(1600), finds: ['woods', 'stream', 'spring', 'figs', 'soil', 'fishing'], at: 19 * 40 + 11, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, sniffDay: 1,
      house: { w: 3, d: 3, pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1, id: 'hut1' } }));
  }, JSON.stringify(AFTER));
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
    const vis = [...document.querySelectorAll('.is-home, .cp-walk, .cp-cam, .cp-jump, .cp-call, .cp-turn, .is-job, .is-tools > *, .is-board, .is-plan, .is-title')].filter((e) => e.offsetParent && !e.hidden).map((e) => [e.className, e.getBoundingClientRect()]), out = [];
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
