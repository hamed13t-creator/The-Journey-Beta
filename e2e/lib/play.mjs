// A robot player on a virtual clock: it opens the built game, steps time, taps what a player would tap, and takes pictures.
import { createRequire } from 'node:module';
import { spawn } from 'node:child_process';
import { appendFileSync, mkdirSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');

export const OUT = process.env.SHOTS || 'e2e/shots'; mkdirSync(OUT, { recursive: true });
let failed = 0;
export const ok = (cond, msg) => { console.log((cond ? 'ok   ' : 'FAIL ') + msg); if (!cond) failed++; };
export const failures = () => failed;

export async function serve(port) {
  const s = spawn('python3', ['-m', 'http.server', String(port), '-d', process.env.DIST ?? 'dist', '-b', '127.0.0.1'], { stdio: 'ignore' }), url = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { await fetch(url); break; } catch { await new Promise((r) => setTimeout(r, 200)); } }
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  return { url, browser, close: async () => { await browser.close(); s.kill(); } };
}

/** Is this thing on the screen, and can it be pressed? */
const usable = (q) => { const e = document.querySelector(q); if (!e || e.hidden || e.disabled) return false; const s = getComputedStyle(e); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05 && s.pointerEvents !== 'none'; };

export async function player(browser, url, { size: [width, height], seed = {}, dsf = 1, tag = 'play', film = null, before = null, menu = false }) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: width < 1000, isMobile: width < 1000, deviceScaleFactor: dsf, serviceWorkers: 'block' });
  await ctx.addInitScript({ path: 'e2e/lib/clock.js' });
  await ctx.addInitScript((s) => { if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); for (const [k, v] of Object.entries(s)) if (localStorage.getItem(k) === null) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); }, { 'journey.look': 'full', ...seed });
  const p = await ctx.newPage(), errors = []; let shots = 0;
  p.on('pageerror', (e) => errors.push(`${e.message} ${(e.stack || '').split('\n')[1] ?? ''}`)); p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); if (process.env.UNSAID && m.text().startsWith('unsaid ')) appendFileSync(process.env.UNSAID, m.text().slice(7) + '\n'); });      // UNSAID=file: the sentences that nobody has recorded, for scripts/voices/lines.mjs
  if (process.env.UNSAID) await p.addInitScript(() => addEventListener('unsaid', (e) => console.debug('unsaid ' + JSON.stringify(e.detail))));
  if (before) await before(p);
  await p.goto(url); await p.waitForFunction(() => window.__island, null, { timeout: 40000, polling: 200 });
  const gone = () => p.addStyleTag({ content: '#splash { display: none !important; }' });       // the logo fades on the real clock, which nobody waits for
  await gone(); const start = () => (menu ? null : p.evaluate(() => document.querySelector('.mn [data-act=play]')?.click())); await start();      // `menu`: stay there
  const T = {
    p, errors, said: [],
    game: (f, a) => p.evaluate(f, a),
    step: async (ms) => { if (film?.on) { for (let t = 0; t < ms; t += film.dt) { await p.evaluate((d) => window.__step(d, d / Math.max(1, Math.round(d / 50))), film.dt); await film.frame(p); } } else await p.evaluate((m) => { window.__blind = true; return window.__step(m); }, ms); },
    shot: async (name) => { if (film?.on) return; await p.evaluate(async () => { window.__blind = false; dispatchEvent(new Event('resize')); await window.__step(100); }); await p.screenshot({ path: `${OUT}/${tag}-${String(shots++).padStart(2, '0')}-${name}.jpg`, type: 'jpeg', quality: 86 }); },
    has: (q) => p.evaluate(usable, q),
    text: (q) => p.evaluate((s) => document.querySelector(s)?.textContent ?? '', q),
    click: async (q) => { if (film?.on) await film.tap(T, q); await p.evaluate((s) => { const e = document.querySelector(s); if (!e) throw new Error('not there: ' + s); e.click(); }, q); },
    /** Go on after a spoken line, or answer a question that has one button, as a player does after reading it. */
    next: async () => {
      const line = await p.evaluate(() => (document.querySelector('.mt.on .mt-on') ? document.querySelector('.mt.on .mt-text').textContent : null)); if (line !== null && T.said.at(-1) !== line) { T.said.push(line); if (T.said.length % 3) { await T.click('.mt.on .mt-on'); return true; } }      // every third line is heard to its end
      const q = '.mt.on:not(.note) .mt-btns .mt-btn', t = await p.evaluate((s) => { const b = document.querySelectorAll(s); return b.length === 1 && !b[0].disabled && !document.querySelector('.mt.on .mt-extra, .mt.on .dl') ? document.querySelector('.mt.on .mt-text').textContent : null; }, q);
      if (t === null) return false; T.said.push(t); if (film?.on) await T.step(Math.min(3400, 900 + t.length * 38)); await T.click(q); return true;
    },
    /** Let time pass until this can be pressed; lines with one button are answered on the way. */
    until: async (q, max = 60000) => { for (let t = 0; t < max; t += 250) { if (await T.has(q)) return; await T.next(); await T.step(250); } throw new Error(`waited ${max / 1000} s for ${q}; the bubble says: ${await T.text('.mt.on')}`); },
    /** What a finger would hit at the middle of this thing: 'ok', outside the picture, or under something else. While the player has to choose, no sign may lie at the edge either. */
    reach: (q) => p.evaluate((s) => { const e = document.querySelector(s); if (!e) return 'gone'; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return getComputedStyle(e).visibility === 'hidden' || !t ? `outside the picture (${Math.round(x)}, ${Math.round(y)})` : e !== t && !e.contains(t) ? `under .${t.className || t.tagName}` : e.classList.contains('edge') ? 'at the edge' : 'ok'; }, q),
    /** Press it as a player does. Where the hero cannot walk to a sign, it has to be in the picture: three seconds are enough for every camera. */
    press: async (q, max) => {
      await T.until(q, max);
      if (await p.evaluate((s) => !!document.querySelector(s)?.closest('.scene.choosing, .scene.still'), q)) { let r = await T.reach(q); for (let i = 0; i < 12 && r !== 'ok' && r !== 'gone'; i++) { await T.step(250); r = await T.reach(q); } if (r !== 'ok') { await T.shot('out-of-reach'); ok(false, `${tag}: ${q} can be pressed: ${r}`); } }
      else if (/sc-pin/.test(q) && (await T.reach(q)) !== 'ok') {                                        // outside the picture, but the hero can walk: go there, and the big button has to offer it
        const id = await p.evaluate((s) => { const o = window.__island.scene().of, id = document.querySelector(s)?.dataset.do, d = o.now?.find?.((x) => x.id === id); if (!d) return null; if (o.here) void o.here.walk(...(d.stand ?? [d.x, d.z])); else void o.along(d.stand); return id; }, q);
        if (id) { const there = () => p.evaluate((i) => { const b = document.querySelector('.scene .sc-act'); return !!b && !b.hidden && b.dataset.do === i; }, id); let r = 'far'; for (let i = 0; i < 160 && r !== 'ok' && !(await there()); i++) { await T.step(250); r = await T.reach(q); } if (r === 'gone' && !(await there())) return;      // the story went on meanwhile
          if (r !== 'ok' && !(await there())) { await T.shot('out-of-reach'); ok(false, `${tag}: ${q} can be reached: ${r}`); } }
      }
      await T.click(q);
    },
    /** Let time pass until something is true in the game. */
    when: async (f, max = 60000, a) => { for (let t = 0; t < max; t += 250) { if (await p.evaluate(f, a)) return; await T.next(); await T.step(250); } throw new Error(`waited ${max / 1000} s for ${f}`); },
    reload: async () => { await p.reload(); await p.waitForFunction(() => window.__island, null, { timeout: 40000, polling: 200 }); await gone(); await start(); },
    close: () => ctx.close(),
  };
  return T;
}
