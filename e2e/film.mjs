// Films one part of the opening on the virtual clock: node e2e/film.mjs <part> <age> <WxH> <out.mp4>
// Every frame is drawn in full and kept as a JPEG picture; ffmpeg makes the film at the end. Needs the built game.
import { spawn } from 'node:child_process';
import { serve, player } from './lib/play.mjs';
import { AFTER, NEXT, STORY as MORNING, seed } from './lib/seeds.mjs';
import { memory } from './lib/opening.mjs';
import { PARTS, firstDay } from './lib/firstday.mjs';
import { PARTS as SECOND, secondDay } from './lib/secondday.mjs';
import { PARTS as THIRD, thirdDay } from './lib/thirdday.mjs';
import * as F from './lib/freedays.mjs';
import * as R from './lib/repairs.mjs';

const [part, age, size, out] = process.argv.slice(2), FPS = 12, dt = 1000 / FPS, [w, h] = size.split('x').map(Number);
const STEP = { hero: 'profile', favour: 'favour', chart: 'sea', sea: 'sea', shore: 'shore', night: 'house', hatch: 'house', morning: 'house', memory: 'house', well: 'free', field: 'free', port: 'free', howl: 'free', lamp: 'free', light: 'free' };
const pots = { saucepan: 'fast', stewpot: 'steady', bucket: 'slow' }, met = { pots, bed: [-3.1, 0.4], fire: true, kettle: 'safe', drunk: true, eaten: true };
const STORY = { night: null, hatch: { night: { ...met, bed: null, window: 'tied', below: 'carpet', eaten: false, lentils: false, beat: 'needs' } }, morning: { night: { ...met, beat: 'asleep' } }, memory: { ...MORNING, riddle: 'open' } };
['well', 'field', 'port'].forEach((id, i, all) => { STORY[id] = { ...NEXT, done: [...NEXT.done, ...all.slice(0, i)] }; });
PARTS.forEach((id, day) => { STEP[`day-${id}`] = 'day'; STORY[`day-${id}`] = { ...MORNING, riddle: day ? 'understood' : 'remembered', day, done: day > 5 ? NEXT.done : day > 2 ? ['workshop'] : [], tower: day > 3 ? 1 : 0 }; });
SECOND.forEach((id, k) => { STEP[`second-${id}`] = 'day'; STORY[`second-${id}`] = { ...NEXT, day: 7 + k, done: k ? [...NEXT.done, 'well'] : NEXT.done }; });
THIRD.forEach((id, k) => { STEP[`third-${id}`] = 'day'; STORY[`third-${id}`] = { ...NEXT, day: 11 + k, done: [...NEXT.done, 'well'] }; });
const grow = (crop, n, grown, wet = 0.12) => ({ crop, n, grown, food: 0.8, wet, watered: false }), met2 = ['free', 'called', 'seeds', 'sown', 'stream', 'bridge', 'fished'];
const FREE = { 'free-fish': {}, 'free-bridge': { day: 3, wish: 2, seen: met2.slice(0, 4) }, 'free-garden': { day: 8, wish: 3, bridge: true, berries: true, seen: met2, rows: [grow('tomato', 5, 5), grow('strawberry', 7, 4), grow('lettuce', 16, 2), grow(null, 0, 0)] }, 'free-seal': { day: 9, wish: 4, bridge: true, berries: true, nets: [0, 1, 2], seen: [...met2, 'hens'] } };
Object.keys(FREE).forEach((id) => { STEP[id] = 'free'; STORY[id] = { ...NEXT, day: 16 }; });
const TOWER = ['howl', 'lamp', 'light'];                 // the tower is long: one film for each of its parts
TOWER.forEach((id, k) => { STORY[id] = { ...MORNING, riddle: 'understood', done: AFTER.done.slice(0, 5), tower: k + 1 }; });
const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
let frames = 0;
const film = {
  on: false, dt,
  frame: async (p) => { ff.stdin.write(await p.screenshot({ type: 'jpeg', quality: 88 })); frames++; },
  /** A ring where the finger goes down. */
  tap: async (T, q) => { await T.game((s) => { const r = document.querySelector(s).getBoundingClientRect(), d = document.createElement('div'); d.className = 'film-tap'; d.style.cssText = `position:fixed;z-index:99;pointer-events:none;left:${r.x + r.width / 2 - 26}px;top:${r.y + r.height / 2 - 26}px;width:52px;height:52px;border-radius:50%;border:5px solid #fff;box-shadow:0 0 0 2px #0008;opacity:.9`; document.body.append(d); }, q); await T.step(dt * 2); await T.game(() => document.querySelectorAll('.film-tap').forEach((x) => x.remove())); },
};
const S = await serve(Number(process.env.PORT) || 4200 + Object.keys(STEP).indexOf(part)), T = await player(S.browser, S.url, { size: [w, h], film, tag: `film-${part}`, seed: { ...seed(+age, STEP[part]), ...(STORY[part] ? { 'journey.story.v1': { v: 1, ...STORY[part] } } : {}), ...(FREE[part] ? { 'journey.free.v1': { v: 1, ...FREE[part] } } : {}) } });
await T.game(() => { window.__blind = false; });
/** The signs are shown for a moment before one is pressed, so that a viewer sees what the player sees. */
const roll = async (ms) => { film.on = true; await T.game(() => { window.__blind = false; }); await T.step(ms); }, cut = () => { film.on = false; }, go = async (id) => { const q = `[data-do="${id}"].sc-pin`; await T.until(q, 90000); if (film.on) await T.step(900); await T.press(q, 90000); }, M = T.p.mouse;
/** Drag the mouse along a way while the film runs. */
const drag = async (...way) => { await M.move(...way[0]); await M.down(); for (let i = 1; i < way.length; i++) for (let k = 1; k <= 14; k++) { await M.move(way[i - 1][0] + ((way[i][0] - way[i - 1][0]) * k) / 14, way[i - 1][1] + ((way[i][1] - way[i - 1][1]) * k) / 14); await T.step(dt); } await M.up(); };
const chart = async () => { await T.until('.c-chart svg'); const b = await T.game(() => { const r = document.querySelector('.c-chart svg').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }); return (x, y) => [b[0] + (x / 8) * b[2], b[1] + (1 - y / 9) * b[3]]; };

const hello = async () => { await T.when(() => document.querySelector('.mt.on .mt-btn') || !window.__island.busy()); await T.next(); };
const PLAY = {
  hero: async () => {
    const pick = async (q, ms = 900) => { await T.click(q); await T.step(ms); };
    await T.until('[data-act=next]'); await roll(1200); await T.p.fill('[aria-label=Nickname]', 'Sky'); await T.step(500); await pick('[data-band="9-14"]', 500); await pick('[data-body=f]', 700); await T.click('[data-act=next]'); await T.until('.av-view canvas'); await T.step(1800);
    for (const id of ['summer', 'sailor', 'explorer']) await pick(`[data-outfit=${id}]`, 1300);
    await pick('[data-group=hair]', 1000); await pick('[data-shape=pony]', 1300); await pick('[data-group=scarf]', 800); await pick('[data-shape=none]', 1100); await pick('[data-shape=scarf]', 900);
    await pick('[data-group=bottom]', 800); await pick('[data-colour="#4F6B45"]', 1000); await pick('[data-shape=skirt]', 1300); await pick('[data-act=dice]', 1300); await pick('[data-act=dice]', 1600);
  },
  favour: async () => { await T.until('.comic .comic-box.on'); await roll(1700); for (let i = 0; i < 14 && await T.has('.comic'); i++) { if (await T.has('[data-act=yes]')) { await T.step(900); await T.click('[data-act=yes]'); } else if (await T.has('.comic [data-act=next]')) await T.click('.comic [data-act=next]'); await T.step(2100); if (!(await T.has('.comic-go .mt-btn')) && !(await T.has('[data-act=yes]'))) break; } },
  chart: async () => { const at = await chart(); await roll(1500); await drag(at(2, 0.6), at(3.6, 3.5)); await T.step(1700); await T.click('[data-act=again]'); await T.step(500); await drag(at(2, 0.6), at(2.1, 4.8), at(4.9, 7.9)); await T.step(3400); await T.click('[data-act=sail]'); await T.step(8000); },
  sea: async () => {
    const at = await chart(); cut(); await drag(at(2, 0.6), at(2.1, 4.8), at(4.9, 7.9)); await T.press('[data-act=sail]'); await T.until('.mt.on:not(.note) .mt-btn'); await T.next(); await T.step(7000); await T.when(() => window.__island.scene().of.state.y > 5.1);
    await roll(100); await T.until('.tiller', 120000); await T.step(2500);
    for (let n = 0; n < 400 && await T.has('.tiller'); n++) { const k = await T.game(() => { const s = window.__island.scene().of.state; return ((s.best - s.head + 540) % 360) - 180; }); await T.p.keyboard[k < -4 ? 'down' : 'up']('ArrowLeft'); await T.p.keyboard[k > 4 ? 'down' : 'up']('ArrowRight'); await T.step(dt * 3); }
    await T.p.keyboard.up('ArrowLeft'); await T.p.keyboard.up('ArrowRight'); await T.when(() => window.__island.profile().step !== 'sea');
  },
  shore: async () => {
    await roll(4200); await T.until('[data-do=pull-the-rope]'); await T.step(1600); await T.click('[data-do=pull-the-rope]'); await T.step(2600);                                              // the first pull goes against the wave
    for (let k = 0; k < 9 && await T.has('[data-do=pull-the-rope]'); k++) { for (let i = 0; i < 40 && !(await T.has('[data-do=pull-the-rope].now')); i++) await T.step(dt); await T.click('[data-do=pull-the-rope]'); await T.step(1100); }
    await T.when(() => document.querySelector('.sc-goal.on')); await T.step(2200); await T.press('[data-do=the-door].sc-pin'); await T.until('[data-do=push-the-door]'); await T.step(1400); for (let k = 0; k < 3; k++) { await T.press('[data-do=push-the-door]'); await T.step(700); } await T.step(1200);
  },
  night: async () => {
    await T.until('.scene .stage3d'); await roll(200); await T.until('[data-do=window].sc-pin', 120000); await T.step(900); await go('window'); await T.until('[data-do="hold:rope"].sc-pin', 60000); for (const id of ['stool', 'broom', 'rope']) if (await T.has(`[data-do="hold:${id}"].sc-pin`)) { await T.step(500); await go(`hold:${id}`); await go(`try:${id}`); await T.step(2500); if (id !== 'rope') await T.until('[data-do="hold:rope"].sc-pin', 60000); }
    await T.until('[data-do="pot:bucket"].sc-pin', 60000); await T.step(600); await go('pot:bucket'); await go('drip:fast'); await T.step(1500); cut();
    for (const [a, b] of [['stewpot', 'steady'], ['saucepan', 'slow']]) { await go(`pot:${a}`); await go(`drip:${b}`); } await T.until('[data-do=stove].sc-pin'); await roll(300); await go('stove');
    for (const set of [['grass', 'sticks', 'wetlog'], ['grass', 'sticks', 'log']]) { await T.until('[data-fuel=grass]', 60000); for (const f of set) { await T.click(`[data-fuel=${f}]`); await T.step(300); } await T.click('[data-act=match]'); await T.step(4200); }
  },
  hatch: async () => { await T.until('.scene .stage3d'); await roll(200); await T.until('[data-do=carpet].sc-pin', 60000); await T.step(700); await go('carpet'); await T.step(1500); await go('hatch'); await T.until('[data-do=door].sc-pin', 90000); await T.step(900); await go('food:jar'); await T.step(500); await go('door'); await T.step(1500); await go('food:lentils'); await go('up'); await T.step(800); await go('cook');
    await T.until('.mt.on [data-act=more]', 60000); const more = age <= 8 ? 2 : age <= 11 ? 5 : age <= 14 ? 8 : 14;   // three cups of water for each cup of lentils
    for (let q = 0; q < more; q++) { await T.click('.mt.on [data-act=more]'); await T.step(250); } await T.click('.mt.on [data-act=go]'); await go('mattress'); await T.until('.sc-put', 60000); await T.game(() => window.__island.scene().of.inside.onTap({ x: -3.1, z: 0.4 })); await T.step(7000); await T.press('.sc-put'); await go('sleep'); await T.step(5000); },
  memory: async () => { await T.until('[data-do=nail].sc-pin', 60000); await roll(600); await memory(T); await T.step(1500); },
  ...Object.fromEntries(PARTS.map((id, k) => [`day-${id}`, async () => { await T.until('.scene .stage3d'); await roll(200); await firstDay(T, { from: k, to: k + 1 }); await T.step(id === 'roof' ? 0 : 1200); }])),
  ...Object.fromEntries(SECOND.map((id, k) => [`second-${id}`, async () => { await T.until('.scene .stage3d'); await roll(200); await secondDay(T, { from: k, to: k + 1 }); await T.step(id === 'star' ? 3000 : 0); }])),
  ...Object.fromEntries(THIRD.map((id, k) => [`third-${id}`, async () => { await T.until('.scene .stage3d'); await roll(200); await thirdDay(T, { from: k, to: k + 1 }); }])),
  'free-fish': async () => { await F.out(T); await roll(3500); await F.fishing(T, [{}, {}]); await F.evening(T); await T.step(2500); },
  'free-bridge': async () => { await F.out(T); cut(); await F.near(T, 34, 50); await roll(300); await F.bridge(T); await T.step(2500); },
  'free-garden': async () => { await F.out(T); await roll(5500); cut(); await F.near(T, 8, 60); await roll(400); await F.care(T, 0); await F.sow(T, 3, 'radish', 48); await F.near(T, 14, 60); await T.step(1500); },
  'free-seal': async () => { await F.out(T); cut(); await F.near(T, -14, 88); await roll(300); await F.nets(T); await T.step(2500); },
  ...Object.fromEntries(Object.entries({ well: 'well', field: 'field', port: 'pier' }).map(([id, label]) => [id, async () => { await hello(); await R.start(T, label); await roll(100); await R[id](T); await R.finished(T, id); await T.step(1500); }])),
  ...Object.fromEntries(TOWER.map((id, k) => [id, async () => { await hello(); await R.start(T, 'tower'); await roll(100); await R.tower(T, k + 1, k + 2); if (id === 'light') { await R.finished(T, 'tower'); await T.step(2500); } }])),
  morning: async () => { await T.until('.scene .stage3d'); await roll(200); await T.until('[data-do="look:ball"].sc-pin', 90000); await T.step(600); await go('look:recipes'); await go('look:ball'); await T.step(3000); cut(); for (const b of ['plants', 'engine']) await go(`look:${b}`); await roll(100); await go('look:photos'); await go('letter'); await T.until('[data-act=fold]', 30000); await T.step(9000); await T.click('[data-act=fold]'); const two = '.mt.on .mt-btns .mt-btn + .mt-btn'; await T.until(two, 60000); await T.step(2200); await T.game(() => document.querySelector('.mt.on .mt-btns .mt-btn').click()); await T.until('[data-do=nail].sc-pin', 90000); await T.step(2500); },
};
try { await PLAY[part](); } catch (e) { console.log('stopped:', e.message); process.exitCode = 1; }
ff.stdin.end(); await new Promise((r) => ff.on('close', r)); console.log(`${part}: ${frames} pictures, ${(frames / FPS).toFixed(0)} s`, T.errors); await S.close();
