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

try {
  await run('portrait', { width: 360, height: 740 });
  await run('landscape', { width: 740, height: 360 });
} finally {
  await browser.close();
  server.kill();
}
console.log(failed ? `${failed} check(s) failed` : 'all checks passed');
process.exit(failed ? 1 : 0);
