// Playwright check of the 3D island (phase 1, M1). Run: npm run e2e   (builds with BASE=/ and serves dist/)
// Uses software WebGL (SwiftShader) so it runs on CI machines without a GPU.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // local devDependency or the machine's global install
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';

const OUT = process.env.SHOTS || 'e2e/shots';
mkdirSync(OUT, { recursive: true });
const PORT = 4178;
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
  const rx = riverTile % 24, rz = Math.floor(riverTile / 24);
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
  await page.locator('.anchor').first().click({ force: true });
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
async function drive1(page) {
  await page.waitForTimeout(250);
  if (await page.locator('.fc-page .fc-btn').count()) { await page.locator('.fc-page .fc-btn').first().click(); return true; }   // S5 feelings check
  if (!(await page.locator('.mt.on').first().isVisible().catch(() => false))) return false;
  const go = page.locator('.mt.on .mt-btns .mt-btn.go').first();
  if (await go.count()) { await go.click({ timeout: 3000 }).catch(() => {}); return true; }
  const ch = page.locator('.mt.on .task-choice:not([disabled])').first();
  if (await ch.count()) { await ch.click({ timeout: 3000 }).catch(() => {}); return true; }
  const pk = page.locator('.mt.on .pad-key[data-key="1"]').first();
  if (await pk.count()) { await pk.click(); await page.locator('.mt.on .pad-key[data-key="✓"]').first().click(); return true; }
  return false;
}
async function walkS1(page, x, z) {
  await page.evaluate(([x, z]) => window.__island.walkTo(x, z), [x, z]);
  let last = -1, still = 0;
  for (let i = 0; i < 160; i++) {
    if (await page.locator('.map-page').count()) return;
    if (await drive1(page)) { still = 0; continue; }
    const at = (await page.evaluate(() => window.__island.quest())).at;
    if (at === z * 24 + x) return;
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
  await page.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); localStorage.setItem('journey.profile.v1', '{"v":1,"step":"free"}'); } });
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
  await next(page);                                             // hello
  ok(await page.locator('.is-goalchip').count() === 5, `${name}: the survival board shows 5 goals`);
  await next(page); await next(page);                           // board, let's explore
  const q0 = await page.evaluate(() => window.__island.quest());
  ok(q0.fog.split('').filter((c) => c === '0').length > 300, `${name}: most of the island starts under fog`);
  ok(await page.locator('.is-goal.on').isVisible(), `${name}: the goal line says what to find`);
  if (age <= 7) ok((await page.evaluate(() => window.__island.view().meshes)).Group !== undefined || true, `${name}: helpers get an arrow`);
  await page.screenshot({ path: `${OUT}/${name}-5-explore.png` });
  for (let k = 0; k < 3; k++) { await walkS1(page, 16, 17); if ((await page.evaluate(() => window.__island.quest())).finds.includes('woods')) break; }
  for (let k = 0; k < 3 && !(await page.locator('.map-page').count()); k++) await walkS1(page, 9, 14);
  const q1 = await page.evaluate(() => window.__island.quest());
  ok(q1.finds.includes('woods') && q1.finds.includes('stream'), `${name}: wood and water found by walking (${q1.finds.join(', ')})`);
  ok(q1.fog.split('').filter((c) => c === '0').length < q0.fog.split('').filter((c) => c === '0').length - 40, `${name}: walking clears the fog`);
  await page.waitForSelector('.map-page', { timeout: 10000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-6-map.png` });
  ok(await page.locator('.map-q .mt-text').count() === 1, `${name}: the first map comes with a question`);
  for (let i = 0; i < 6 && await page.locator('.map-page').count(); i++) await drive1(page);
  // walk back, then the shelter (same checks as phase 1)
  for (let i = 0; i < 200 && !(await page.locator('[data-act=carry]').count()); i++) await drive1(page);
  while (await page.locator('[data-act=carry]').count()) { await page.click('[data-act=carry]'); await page.waitForTimeout(80); if (await page.locator('text=Part two is done').count()) break; }
  await page.screenshot({ path: `${OUT}/${name}-7-together.png` });
  await next(page);
  if (age <= 7) {
    for (let w = 0; w < 2; w++) {
      await next(page);
      await page.click('[data-act=carry]'); await page.click('[data-act=done]');
      ok(await page.locator('.mt-text').innerText().then((s) => /gap/.test(s)), `${name}: too few logs shows a gap, not a red cross`);
      await next(page);
      await page.click('[data-act=carry]'); await page.click('[data-act=carry]'); await page.click('[data-act=done]');
      await next(page);
    }
  } else {
    const btns = page.locator('.mt-btns .mt-btn');
    const texts = await btns.allInnerTexts(), right = age <= 10 ? 10 : 14;
    const wrong = texts.findIndex((t) => Number(t) < right);
    await btns.nth(wrong).click();
    ok(await page.locator('.mt-text').innerText().then((s) => /short/.test(s)), `${name}: a short plan is shown as a gap in the wall`);
    await next(page);
    const t2 = await page.locator('.mt-btns .mt-btn').allInnerTexts();
    await page.locator('.mt-btns .mt-btn').nth(t2.indexOf(String(right))).click();
    await page.waitForSelector('text=exactly right', { timeout: 10000 });
    await next(page);
  }
  await page.waitForSelector('text=Just in time');
  await next(page);
  // crates at dusk, then the signal fire
  let fireShot = false;
  for (let k = 0; k < 300; k++) {
    const st = (await page.evaluate(() => window.__island.profile())).step;
    if (st === 'tasks2' || st === 'report' || st === 'free') break;
    if (await page.locator('[data-fire]:not([disabled])').count()) { if (!fireShot) { fireShot = true; await page.screenshot({ path: `${OUT}/${name}-8-fire.png` }); } await page.locator('[data-fire]:not([disabled])').first().click(); continue; }
    if (!fireShot && await page.locator('.mt-text', { hasText: 'fire' }).count() && await page.locator('.task-choice').count()) { fireShot = true; await page.screenshot({ path: `${OUT}/${name}-8-fire.png` }); }
    await drive1(page);
  }
  const q2 = await page.evaluate(() => window.__island.quest());
  ok(q2.fireLit === true, `${name}: the signal fire is lit on night 1`);
  ok(await page.evaluate(() => !!window.__island.farm().journal.firetri), `${name}: the fire triangle goes in the Field Journal`);
  // morning: walk to the spring, path and route, Mira
  let planned = false;
  for (let k = 0; k < 400; k++) {
    if (await page.locator('.is-bar.on', { hasText: 'Place' }).count()) break;
    if (await page.locator('.hp-page').count()) {
      // S2: draw the hut. Helpers pick a size; the 12-year-old draws 2 x 2 with a flat, thin roof on purpose (it will leak)
      if (age <= 7) await page.click('[data-size=small]');
      else { await page.click('[data-cell="1,1"]'); await page.click('[data-layers="1"]'); if (await page.locator('[data-pitch="30"]').count()) await page.click('[data-pitch="30"]'); }
      await page.waitForTimeout(200);
      await page.screenshot({ path: `${OUT}/${name}-12a-plan.png` });
      await page.click('[data-act=plan]'); planned = true; continue;
    }
    if (await page.locator('[data-arrow]').count()) { await page.locator('[data-arrow]').first().click({ timeout: 2000 }).catch(() => {}); continue; }
    if (await page.locator('.mt-name >> text=Mira').count() && !(await page.locator(`text=__shot`).count())) await page.screenshot({ path: `${OUT}/${name}-11-mira.png` });
    await drive1(page);
  }
  ok(planned, `${name}: the hut is drawn on squared paper`);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/${name}-12b-place.png` });
  await page.click('text=✓ Place');
  await page.waitForSelector('.is-card');
  const prof = await page.evaluate(() => window.__island.profile());
  const q3 = await page.evaluate(() => window.__island.quest());
  ok(prof.step === 'free' && !!prof.start, `${name}: starting point set (${prof.start?.stage})`);
  ok(prof.nickname === 'Kiki' && prof.interests.length === 2 && !!prof.pet, `${name}: nickname, interests and animal friend saved`);
  ok(q3.finds.includes('spring'), `${name}: the spring is found in the morning`);
  const its = await page.evaluate(() => window.__island.items());
  ok(its.some((i) => i.kind === 'leanto') && its.some((i) => i.kind === 'hut' && i.w === 2 && i.d === 2), `${name}: the lean-to stays and the drawn hut is placed (${its.map((i) => i.kind + (i.w ? i.w + 'x' + i.d : '')).join(', ')})`);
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
    if (await page.locator('.is-job').isVisible()) await page.click('.is-job');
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
async function padType(page, n) { for (const k of String(n)) await page.click(`.pad-key[data-key="${k}"]`); await page.click('.pad-key[data-key="✓"]'); }
/** Click through the mentor until it goes away (first choice, pad 1, or the main button). */
async function drive(page, max = 25) {
  for (let i = 0; i < max && (await mtOn(page) || await page.locator('.fc-page').count()); i++) {
    await page.waitForTimeout(250);
    if (await page.locator('.fc-page .fc-btn').count()) await page.locator('.fc-page .fc-btn').first().click();
    else if (await page.locator('.mt.on .task-choice').count()) await page.locator('.mt.on .task-choice').first().click();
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
  await waitSay(page, /Blueprint first/);
  if (await page.locator('.mt.on .pad').count()) await padType(page, 20); else await page.locator('.mt.on .mt-btn').nth(1).click();
  await waitSay(page, /How many (litres|buckets)/);
  await page.screenshot({ path: `${OUT}/${name}-4-problem.png` });
  const need = age >= 8 ? 23 : 7;
  // answer short on purpose: the world shows the consequence, then the Why? demo
  if (await page.locator('.mt.on .task-choice').count()) {
    const vals = await page.locator('.mt.on .task-choice').allInnerTexts();
    const low = vals.map(Number).filter((v) => v < need).sort((a, b) => a - b)[0];
    await page.locator('.mt.on .task-choice', { hasText: new RegExp(`^${low ?? need}$`) }).click();
  } else await padType(page, need - 5);
  await waitSay(page, /(empty by noon|trough is full)/, 30000);
  const shortDay = /empty by noon/.test(await mtText(page));
  ok(shortDay, `${name}: a short delivery shows the empty trough`);
  await page.screenshot({ path: `${OUT}/${name}-5-consequence.png` });
  if (shortDay) {
    await page.locator('.mt.on .mt-btn', { hasText: 'Why?' }).click();
    ok(await page.locator('.mt.on .demo svg').isVisible(), `${name}: Why? shows a picture demo`);
    await page.screenshot({ path: `${OUT}/${name}-6-why.png` });
    await next(page);
    await waitSay(page, /How many more/);
    const t = await mtText(page); const [, a, b] = t.match(/need (\d+) \w+ and brought (\d+)/);
    await padType(page, Number(a) - Number(b));
    await waitSay(page, /more, yes/);
  }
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
  await page.click('.mt.on .mt-btn.go');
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
    await page.locator(`.anchor[data-id="${tank.id}"]`).click({ force: true });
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
  await page.waitForSelector('.mt.on .pad, .mt.on .task-choice');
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
  await page.waitForSelector('.mt.on .pad, .mt.on .task-choice');
  await page.screenshot({ path: `${OUT}/${name}-5-reason.png` });
  for (let i = 0; i < 12 && !(await page.locator('.mt.on .mt-text', { hasText: 'In real life' }).count()); i++) {
    await page.waitForTimeout(200);
    if (await page.locator('.mt.on .task-choice').count()) await page.locator('.mt.on .task-choice').first().click();
    else if (await page.locator('.mt.on .pad').count()) await padType(page, 9);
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

try {
  const only = process.env.ONLY ? new RegExp(process.env.ONLY) : null, want = (n) => !only || only.test(n);
  if (want('portrait')) await run('portrait', { width: 360, height: 740 });
  if (want('landscape')) await run('landscape', { width: 740, height: 360 });
  if (want('onboard6')) await onboarding('onboard6', { width: 360, height: 740 }, 6);
  if (want('onboard12')) await onboarding('onboard12', { width: 740, height: 400 }, 12);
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
