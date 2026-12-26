// Low-end phone check (phase 1, M5). Run after `BASE=/ npm run build`: node e2e/perf.mjs
// A 360x640 phone with 2 GB memory and the CPU slowed 6x, with software WebGL (SwiftShader): a worst case.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { AFTER, NEXT, STORY } from './lib/seeds.mjs';

const DIST = process.env.DIST ?? 'dist', PORT = Number(process.env.PORT) || 4179, url = `http://127.0.0.1:${PORT}/`;
const server = spawn('python3', ['-m', 'http.server', String(PORT), '-d', DIST, '-b', '127.0.0.1'], { stdio: 'ignore' });
for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }

// first download: everything index.html needs (the classic beta is a separate page)
const files = ['index.html', ...readdirSync(DIST + '/assets').filter((f) => f.startsWith('main-') || f.startsWith('rng-')).map((f) => 'assets/' + f)];
const gz = files.reduce((a, f) => a + gzipSync(readFileSync(DIST + '/' + f)).length, 0);
console.log(`first download (gzip): ${(gz / 1024).toFixed(0)} KB  [budget 1,500 KB]`);

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const only = process.env.ONLY;           // island, sea, house, memory, or a repair; several with a comma
if (!only || only.split(',').includes('island')) {
const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' });
const page = await ctx.newPage();
const DONE = { v: 1, fog: '1'.repeat(1600), finds: ['woods', 'stream'], at: 18 * 40 + 12, shelter: 2, fireLit: true, boiled: true, tools: 2, food: 2, mapAsked: 9, donkey: true, fedDay: 1, waterDone: true, sea: 2, mill: true, made: ['oil'], house: { w: 3, d: 3, pitch: 45, layers: 2, logs: 120, thatch: 40, leaked: true, fixed: true, tested: true, day: 1, id: 'away' } };
await page.addInitScript(([q, story]) => {
  localStorage.setItem('journey.story.v1', JSON.stringify(story));
  localStorage.setItem('journey.quest.v2', JSON.stringify(q));
  Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 });
  localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: 'free', age: 9, limitMin: 0, nickname: 'Tester', voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } }));
}, [DONE, AFTER]);
const cdp = await ctx.newCDPSession(page);
await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
const t0 = Date.now();
await page.goto(url);
await page.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 60000 });
console.log(`first island frame: ${((Date.now() - t0) / 1000).toFixed(1)} s (CPU 6x slower, files from this machine)`);
await page.click('text=Let\'s go on', { timeout: 20000 }).catch(() => {}); await page.waitForFunction(() => !window.__island.busy(), null, { timeout: 15000 });
if (await page.isVisible('.is-build')) await page.click('.is-build');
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
await ctx.close();
}

// the scenes on the same slow phone: the sea, the old house at night, the children's room, and the repairs
const REPAIRS = ['well', 'field', 'port', 'tower'], DAY = ['day-way', 'day-hole', 'day-boards', 'day-stairs', 'day-top', 'day-roof', 'day-night'], LATER = ['second-water', 'second-bulb', 'second-wires', 'second-star', 'third-mend', 'third-voyage', 'third-columns', 'third-ship', 'third-home'], none = async () => {};
const SCENES = [['sea', 'sea', sail], ['shore', 'shore', none], ['house', 'house', none], ['memory', 'house', none, { ...STORY, riddle: 'open' }], ...REPAIRS.map((r, i) => [r, 'free', repair, { ...NEXT, done: [...NEXT.done, ...REPAIRS.slice(0, i)] }]), ...DAY.map((r, day) => [r, 'day', none, { ...STORY, riddle: day ? 'understood' : 'remembered', day, done: day > 5 ? NEXT.done : day > 2 ? ['workshop'] : [], tower: day > 3 ? 1 : 0 }]), ...LATER.map((r, k) => [r, 'day', none, { ...NEXT, day: 7 + k, done: k ? [...NEXT.done, 'well'] : NEXT.done }]), ['free-day', 'free', none, { ...NEXT, day: 16 }]];
for (const [name, step, begin, story] of SCENES) {
  if (only && !only.split(',').includes(name)) continue;
  const c = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, serviceWorkers: 'block' }), p = await c.newPage();
  await p.addInitScript(([st, story]) => { if (story) localStorage.setItem('journey.story.v1', JSON.stringify(story)); Object.defineProperty(navigator, 'deviceMemory', { get: () => 2 }); localStorage.setItem('journey.profile.v3', JSON.stringify({ v: 1, step: st, age: 13, limitMin: 0, nickname: 'Tester', voice: false, sound: false, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 } })); }, [step, story]);
  await (await c.newCDPSession(p)).send('Emulation.setCPUThrottlingRate', { rate: 6 }); await p.goto(url); await begin(p);
  await p.waitForFunction(() => window.__island?.scene()?.of?.hud?.stage.info().frames > 3, null, { timeout: 40000 });
  const t = await p.evaluate(() => new Promise((done) => { const out = []; let last = performance.now(); const f = (n) => { out.push(n - last); last = n; if (out.length < 45) requestAnimationFrame(f); else done(out.slice(5).sort((a, b) => a - b)); }; requestAnimationFrame(f); }));
  const m = t[t.length >> 1], i = await p.evaluate(() => window.__island.scene().of.hud.stage.info());
  console.log(`${name}: median frame ${m.toFixed(0)} ms (~${(1000 / m).toFixed(0)} fps), draw calls ${i.calls}, triangles ${i.tris}, light look ${i.light}`); await c.close();
}
/** Say hello, then press the big button of the next repair. */
async function repair(p) {
  await p.waitForFunction(() => window.__island?.view()?.frames > 0, null, { timeout: 60000 });
  await p.click("text=Let's go on", { timeout: 20000 }).catch(() => {}); await p.waitForFunction(() => !window.__island.busy(), null, { timeout: 15000 }); await p.click('.is-job', { timeout: 15000 });
}
/** Draw the good course on the map and sail. */
async function sail(p) {
  await p.waitForSelector('.c-chart svg', { timeout: 30000 }); await p.waitForTimeout(1500); const b = await p.locator('.c-chart svg').boundingBox(), at = (x, y) => [b.x + (x / 8) * b.width, b.y + (1 - y / 9) * b.height];
  await p.mouse.move(...at(2, 0.6)); await p.mouse.down(); await p.mouse.move(...at(2.1, 4.8), { steps: 14 }); await p.mouse.move(...at(4.9, 7.9), { steps: 14 }); await p.mouse.up(); await p.click('[data-act=sail]', { timeout: 15000 });
}
await browser.close(); server.kill();
