// Playwright check of the 3D island (phase 1, M1). Run: npm run e2e   (builds with BASE=/ and serves dist/)
// Uses software WebGL (SwiftShader) so it runs on CI machines without a GPU.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // local devDependency or the machine's global install
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';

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
    if (!localStorage.getItem('journey.profile.v1')) localStorage.setItem('journey.profile.v1', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: ['animals'], voice: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
  });
  await page.goto(url);
  await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 20000 });
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${name}-1-island.png` });
  ok((await page.locator('.is-card').count()) === 5, `${name}: build tray shows 5 things`);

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

// M2: the whole onboarding, from parent setup to free building
async function onboarding(name, viewport, age) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(url);
  await page.waitForSelector('.ob-card');
  await page.screenshot({ path: `${OUT}/${name}-0-gate.png` });
  await grownUp(page); await page.click('text=Continue');
  await page.click(`[data-age="${age}"]`);
  await page.check('#ob-agree');
  await page.screenshot({ path: `${OUT}/${name}-1-parent.png` });
  await page.click('text=Next: your child makes their explorer');
  ok(await page.locator('h1', { hasText: 'Make your explorer' }).isVisible(), `${name}: profile screen after parent setup`);
  await page.fill('[aria-label=Nickname]', 'Kiki');
  await page.click('[data-part=hair]'); await page.locator('.ob-opts .ob-chip').nth(4).click();
  await page.click('[data-part=tc]'); await page.locator('.ob-opts .ob-chip').nth(5).click();
  await page.click('[data-interest=animals]'); await page.click('[data-interest=space]');
  await page.waitForTimeout(200);
  await page.screenshot({ path: `${OUT}/${name}-2-profile.png` });
  await page.click('text=Start the adventure');
  await page.waitForSelector('.storm');
  await page.screenshot({ path: `${OUT}/${name}-3-storm.png` });
  await page.waitForSelector('.mt.on', { timeout: 30000 });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${OUT}/${name}-4-tamo.png` });
  ok(await page.locator('.mt-name').innerText().then((s) => s.includes('Tamo')), `${name}: Tamo greets the child`);
  await next(page); await next(page);                         // hello, let's build
  await next(page);                                             // 4 walls and a roof
  await page.waitForSelector('text=The first wall is done', { timeout: 20000 }); await next(page);
  while (await page.locator('[data-act=carry]').count()) { await page.click('[data-act=carry]'); await page.waitForTimeout(80); if (await page.locator('text=Wall two is done').count()) break; }
  await page.screenshot({ path: `${OUT}/${name}-5-together.png` });
  await next(page);
  if (age <= 7) {
    for (let w = 0; w < 2; w++) {
      await next(page);                                         // build alone
      await page.click('[data-act=carry]'); await page.click('[data-act=done]');   // too few: a gap
      ok(await page.locator('.mt-text').innerText().then((s) => /gap/.test(s)), `${name}: too few logs shows a gap, not a red cross`);
      await next(page);
      await page.click('[data-act=carry]'); await page.click('[data-act=carry]'); await page.click('[data-act=done]');
      await next(page);
    }
  } else {
    // a wrong plan first: the wall stops short, then the right answer
    const btns = page.locator('.mt-btns .mt-btn');
    const texts = await btns.allInnerTexts(), right = age <= 10 ? 10 : 14;
    const wrong = texts.findIndex((t) => Number(t) < right);
    await btns.nth(wrong).click();
    ok(await page.locator('.mt-text').innerText().then((s) => /short/.test(s)), `${name}: a short plan is shown as a gap in the wall`);
    await page.screenshot({ path: `${OUT}/${name}-6-short.png` });
    await next(page);
    const t2 = await page.locator('.mt-btns .mt-btn').allInnerTexts();
    await page.locator('.mt-btns .mt-btn').nth(t2.indexOf(String(right))).click();
    await page.waitForSelector('text=exactly right', { timeout: 10000 });
    await next(page);
  }
  await page.waitForSelector('text=Just in time');
  await page.screenshot({ path: `${OUT}/${name}-7-roof.png` });
  await next(page);
  // tasks at dusk: labels and crates (always tap the first answer)
  for (let i = 0; i < 2; i++) { await page.waitForSelector('.mt-btns .mt-btn.go'); await next(page);
    for (let k = 0; k < 4; k++) { await page.waitForSelector('.task-choice'); if (k === 0) await page.screenshot({ path: `${OUT}/${name}-8-task${i}.png` }); await page.locator('.task-choice').first().click(); await page.waitForTimeout(1000); } }
  await page.waitForSelector('text=Next morning');
  await page.screenshot({ path: `${OUT}/${name}-9-night.png` });
  await page.click('text=Next morning');
  // morning: path, then route
  await page.waitForSelector('.mt-btns .mt-btn.go'); await next(page);
  for (let k = 0; k < 4; k++) { await page.waitForSelector('.task-choice'); if (k === 0) await page.screenshot({ path: `${OUT}/${name}-10-path.png` }); await page.locator('.task-choice').first().click(); await page.waitForTimeout(1000); }
  await page.waitForSelector('.mt-btns .mt-btn.go'); await next(page);
  for (let k = 0; k < 4; k++) {
    await page.waitForSelector('[data-arrow]', { timeout: 15000 });
    const n = Number((await page.locator('.mt-text').innerText()).match(/tap the (\d+) steps/)[1]);
    if (k === 0) await page.screenshot({ path: `${OUT}/${name}-10b-route.png` });
    for (let j = 0; j < n; j++) await page.locator('[data-arrow]').first().click();
    await page.waitForTimeout(1300);
  }
  await page.waitForSelector('.mt-name >> text=Mira', { timeout: 15000 });
  await page.screenshot({ path: `${OUT}/${name}-11-mira.png` });
  await next(page); await next(page); await next(page);
  await page.waitForSelector('.is-card');
  const prof = await page.evaluate(() => window.__island.profile());
  ok(prof.step === 'free' && !!prof.start, `${name}: starting point set (${prof.start?.stage})`);
  ok(prof.nickname === 'Kiki' && prof.interests.length === 2, `${name}: nickname and interests saved`);
  ok((await page.evaluate(() => window.__island.items())).some((i) => i.kind === 'hut'), `${name}: the shelter becomes the hut`);
  await page.screenshot({ path: `${OUT}/${name}-12-free.png` });
  // parent area shows the starting level
  await page.click('[aria-label=Parents]'); await grownUp(page); await page.click('text=Open');
  ok(await page.locator('h2', { hasText: 'Starting level' }).isVisible(), `${name}: parent area shows the starting level`);
  await page.screenshot({ path: `${OUT}/${name}-13-parents.png` });
  await page.click('text=Close');
  ok(errors.length === 0, `${name}: no JS errors ${errors.slice(0, 3).join(' | ')}`);
  await ctx.close();
}

try {
  await run('portrait', { width: 360, height: 740 });
  await run('landscape', { width: 740, height: 360 });
  await onboarding('onboard6', { width: 360, height: 740 }, 6);
  await onboarding('onboard12', { width: 740, height: 400 }, 12);
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
