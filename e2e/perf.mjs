// Low-end phone check (phase 1, M5). Run after `BASE=/ npm run build`: node e2e/perf.mjs
// A 360x640 phone with 2 GB memory and the CPU slowed 6x, with software WebGL (SwiftShader): a worst case.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';

const DIST = process.env.DIST ?? 'dist', PORT = 4179, url = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', DIST, '-b', '127.0.0.1'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

// first download: everything index.html needs (the classic beta is a separate page)
const files = ['index.html', ...readdirSync(DIST + '/assets').filter((f) => f.startsWith('main-') || f.startsWith('rng-')).map((f) => 'assets/' + f)];
const gz = files.reduce((a, f) => a + gzipSync(readFileSync(DIST + '/' + f)).length, 0);
console.log(`first download (gzip): ${(gz / 1024).toFixed(0)} KB  [budget 1,500 KB]`);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
await page.addInitScript(() => {
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
  localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', consentAt: '2026-12-08T00:00:00Z', age: 9, limitMin: 0, nickname: 'Tester', interests: [], voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
});
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 60000 });
console.log(`first island frame: ${((Date.now() - t0) / 1000).toFixed(1)} s (CPU 6x slower, files from this machine)`);
for (const k of ['hut', 'pen', 'field', 'well', 'shed']) { await page.click(`[data-kind=${k}]`); if (await page.evaluate(() => window.__island.ghost()?.ok)) await page.click('text=✓ Place'); else await page.click('[aria-label=Cancel]'); await page.waitForTimeout(300); }
await page.waitForTimeout(800);

// pan for 2 seconds and time the frames
const box = await page.locator('canvas.island3d').boundingBox();
const sx = box.x + box.width * 0.3, sy = box.y + box.height * 0.6;
await page.evaluate(() => { window.__ft = []; let last = performance.now(); const f = (n) => { window.__ft.push(n - last); last = n; if (window.__ft.length < 400) requestAnimationFrame(f); }; requestAnimationFrame(f); });
await page.mouse.move(sx, sy); await page.mouse.down();
for (let i = 0; i < 20; i++) { await page.mouse.move(sx + (i % 2 ? 60 : -60), sy + (i % 2 ? -30 : 30), { steps: 4 }); }
await page.mouse.up();
const ft = (await page.evaluate(() => window.__ft)).slice(5).sort((a, b) => a - b);
const med = ft[Math.floor(ft.length / 2)];
const info = await page.evaluate(() => window.__island.view());
console.log(`while panning: median frame ${med.toFixed(0)} ms (~${(1000 / med).toFixed(0)} fps), draw calls ${info.calls}, triangles ${info.tris}, light look ${info.light}`);
if (process.env.DEBUG) console.log(JSON.stringify(info.meshes));

// idle: after 20 s with no touch the island stops drawing (battery)
await page.waitForTimeout(22000);
const f1 = (await page.evaluate(() => window.__island.view())).frames;
await page.waitForTimeout(3000);
const f2 = (await page.evaluate(() => window.__island.view())).frames;
console.log(`idle after 20 s: ${f2 - f1} frames drawn in 3 s (0 = asleep)`);
const heap = await page.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null);
console.log(`JS memory: ${heap ?? '?'} MB`);
await browser.close(); server.kill();
