// How a player gets through the days on the island. The bot reads and answers; here is what needs hands: tools, a map, locks, wires, a tiller.
import { play } from './bot.mjs';
import { hold, layRing, roof, stairs, well, workshop } from './repairs.mjs';

export const saved = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}'));
export const calls = (T) => T.game(() => window.__island.scene()?.of.hud?.stage?.info().calls ?? 0);
const TOWER = ['way', 'hole', 'boards', 'stairs', 'top'], LATER = ['dream', 'prints', 'below', 'water', 'bulb', 'wires', 'star', 'mend', 'voyage', 'columns', 'ship', 'rock', 'camp', 'home'];
/** The parts in the order of this player (as in src/firstday/day.ts). */
export const order = (first) => (first === 'roof' ? ['roof', ...TOWER, 'night', ...LATER] : first === 'both' ? [...TOWER, 'roof', 'night', ...LATER] : [...TOWER, 'night', ...LATER.slice(0, 3), 'roof', ...LATER.slice(3)]);

/** Set the three rings and pull. A wrong number first, as people do. */
async function lock(T, want, wrong) {
  if (wrong) { await T.click('.sc-rings [data-ring="0+"]'); await T.click('[data-act=pull]'); await T.step(400); await T.shot('the-lock'); }
  for (let i = 0; i < 3; i++) for (let n = 0; n < 10 && +(await T.game((k) => document.querySelectorAll('.sc-rings b')[k].textContent, i)) !== want[i]; n++) await T.click(`.sc-rings [data-ring="${i}+"]`);
  await T.click('[data-act=pull]'); await T.step(2500);
}
async function map(T) {
  if (await T.has('.chart.on [data-act=fits]')) { await T.shot('the-map'); for (let i = 0; i < 24; i++) { const a = await T.game(() => parseFloat(document.querySelector('.ch-sheet').style.getPropertyValue('--turn'))); if (Math.abs(((a + 34 + 540) % 360) - 180) < 9) break; await T.click('[data-act=right]'); await T.step(60); } await T.click('[data-act=fits]'); await T.step(1400); return true; }
  if (await T.has('.chart.on [data-act=drawn]')) { const at = () => T.game(() => +document.querySelector('.ch-line').dataset.deg); for (let i = 0; i < 40 && Math.abs((await at()) - 16) > 2; i++) { await T.game((q) => document.querySelector(`.chart [data-act=${q}]`).click(), (await at()) < 16 ? 'right' : 'left'); await T.step(60); } await T.shot('a-line-to-the-north'); await T.click('.chart [data-act=drawn]'); await T.step(500); return true; }
  for (const q of ['fold', 'north']) if (await T.has(`.chart.on [data-act=${q}]`)) { await T.click(`.chart [data-act=${q}]`); await T.step(900); return true; }
  const left = await T.game(() => [...document.querySelectorAll('.chart.on .ch-pin:not(.seen):not(:disabled)')].map((e) => e.dataset.place)); if (left.length) { await T.click(`.chart [data-place=${left[Math.floor(Math.random() * left.length)]}]`); await T.step(1500); return true; }
  return false;
}
/** The night of long ago: the lamp is slid up to the ball, and the ball gets a push. */
async function stars(T) {
  const on = await T.game(() => window.__island.scene()?.of.set?.touching); if (on !== 'lamp' && on !== 'ball') return false;
  const set = (f) => T.game(`(${f})(window.__island.scene().of.set)`), M = T.p.mouse, { width: w, height: h } = T.p.viewportSize();
  if (on === 'lamp') for (let n = 0; n < 40 && await set((s) => s.touching === 'lamp'); n++) {
    const [a, b] = await set((s) => { const d = (x) => Math.atan2(Math.sin(x), Math.cos(x)); return [d(s.points.turn - s.toBall.turn) / 2.6, (s.toBall.tip - s.points.tip) / 2.6]; }), k = Math.min(1, 0.12 / Math.max(0.001, Math.hypot(a, b)));
    await M.move(w * 0.6, h * 0.62); await M.down(); for (let j = 1; j < 5; j++) { await M.move(w * 0.6 + (a * k * w * j) / 4, h * 0.62 - (b * k * w * j) / 4); await T.step(80); } await M.up(); await T.step(120);
  }
  else { for (let n = 0; n < 60 && !(await T.has('.sc-put')); n++) { await M.move(w * 0.4, h * 0.5); await M.down(); for (let j = 1; j < 5; j++) { await M.move(w * (0.4 + 0.04 * j), h * 0.5); await T.step(60); } await M.up(); await T.step(900); } await T.shot('stars-in-the-room'); await T.click('.sc-put'); await T.step(1000); }
  return true;
}
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
/** The tiller: as near to the wind as the sail pulls, and over to the other side at the edge of the lane. `south`: first home. */
async function sail(T, south) {
  const key = (k, on) => T.p.keyboard[on ? 'down' : 'up'](k), MARKS = [[-10, 212, 9, 50], [48, 218, 13, 50], [130, 150, 33, 50], [150, -190, 39, 50], [66, -188, 8, 50], [64, -164, 6, 50]]; let held = 0, m = 0; const turn = async (d) => { if (d === held) return; if (held) await key(held < 0 ? 'ArrowLeft' : 'ArrowRight', false); if (d) await key(d < 0 ? 'ArrowLeft' : 'ArrowRight', true); held = d; };
  for (let i = 0; i < 2400; i++) {
    const todo = await T.game(() => [...document.querySelectorAll('.scene .sc-act')].find((e) => !e.hidden && !e.disabled && e.getClientRects().length)?.dataset.do); if (todo) { await turn(0); await T.click(`.sc-act[data-do="${todo}"]`); await T.step(500); continue; }
    if (i > 3 && !(await T.has('.sailing .sc-goal.on'))) { await turn(0); if (!(await T.next())) { await T.step(300); } if (!(await T.game(() => !!document.querySelector('.sailing')))) return; continue; }
    if (await T.next()) { await turn(0); await T.step(200); } const q = await T.game(() => { const { hero } = window.__island.scene().of.isle; return { x: hero.at.x, z: hero.at.z, head: 180 - (hero.heading * 180) / Math.PI }; });
    if (m < MARKS.length - 1 && Math.hypot(q.x - MARKS[m][0], q.z - MARKS[m][1]) < MARKS[m][2]) m++; const to = south ? [0, 400] : MARKS[m]; let want = (Math.atan2(to[0] - q.x, q.z - to[1]) * 180) / Math.PI;
    if (Math.abs(want) < 50) { const s = wrap(q.head) >= 0 ? 1 : -1; want = 50 * (q.x > 190 && s > 0 ? -1 : q.x < 150 && s < 0 ? 1 : s); } const d = wrap(want - q.head); await turn(Math.abs(d) < 5 ? 0 : Math.sign(d)); await T.step(100); if (i === 60 || i === 700) await T.shot(`the-tiller-${i}`);
  }
  await turn(0); throw new Error('the boat does not arrive');
}
/** The broken boards: a wrong try first, then every piece is turned until it fits. */
async function boards(T) {
  if (!(await T.has('.pz')) || await T.has('.pz [data-act=keep]')) return false; await T.shot('the-pieces'); const easy = T.easy ?? false;
  for (let i = 0; i < 40 && !(await T.has('.pz [data-act=keep]')); i++) { const q = await T.game(() => { const p = document.querySelector('.pz-piece'); return p && [p.dataset.piece, p.classList.contains('held'), +p.getAttribute('aria-label').match(/(\d+)°/)[1]]; }); if (!q) break; if (i === 1 && !easy) await T.click(`.pz-gap[data-gap=${q[0]}]`).catch(() => {}); if (!q[1] || q[2]) await T.click(`.pz-piece[data-piece=${q[0]}]`); else await T.click(`.pz-gap[data-gap=${q[0]}]`); await T.step(150); }
  await T.shot('it-fits'); return true;
}
async function rub(T) {
  if (!(await T.has('.rb .rb-sheet'))) return false; if (await T.has('.rb [data-act=fold]')) { await T.shot('the-same-sign'); await T.click('.rb [data-act=fold]'); await T.step(800); return true; }
  const b = await T.game(() => { const r = document.querySelector('.rb-sheet canvas').getBoundingClientRect(); return [r.left, r.top, r.width, r.height]; }), M = T.p.mouse; await M.move(b[0] + b[2] * 0.05, b[1] + b[3] * 0.05); await M.down(); for (let i = 0; i < 9; i++) { const y = b[1] + b[3] * (0.06 + i * 0.11); await M.move(b[0] + b[2] * (i % 2 ? 0.95 : 0.05), y, { steps: 5 }); await M.move(b[0] + b[2] * (i % 2 ? 0.05 : 0.95), y, { steps: 5 }); } await M.up(); await T.step(400); if (await T.has('.rb [data-act=see]')) await T.click('.rb [data-act=see]'); return true;
}

/** One part, until it is saved. `home`: sail home first. */
async function part(T, name, k, { like, home, seen }) {
  const has = (id) => T.has(`[data-do="${id}"].sc-pin`), once = new Set(), first = async (id, f) => { if (once.has(id)) return false; once.add(id); await f(T); return true; }; let south = home && !(await saved(T)).tale.facts.includes('home'), ticks = 0;
  const see = async () => {
    if (ticks++ % 12 === 3) seen(await calls(T)); if (await T.has('.sc-rings')) { await lock(T, name === 'top' ? [2, 5, 1] : [6, 4, 5], await first('wrong', async () => {})); return true; }
    if (await T.has('.chart.on')) { if (name !== 'water') return map(T); const to = once.has('sea') ? 'well' : 'sea'; await T.click(`.chart [data-place=${to}]`); await T.step(900); once.add('sea'); await T.game(() => [...document.querySelectorAll('.chart.on button')].find((e) => e.textContent.includes('There'))?.click()); await T.step(700); return true; } if (name === 'boards' && await has('window')) return first('shop', workshop); if (name === 'stairs' && await has('boards')) return first('stairs', stairs); if (name === 'roof' && await has('ladder')) return first('roof', roof);
    if (name === 'water' && await has('stone')) return first('well', well); if (name === 'dream') return stars(T); if (name === 'wires' && await T.has('[data-port=plus]')) return first('ring', layRing); if (name === 'star') for (const id of ['dubhe', 'kochab', 'polaris']) if (!once.has(id) && await T.has(`.st-layer.on [data-star=${id}]`)) { once.add(id); await T.press(`[data-star=${id}]`); await T.step(3000); return true; }
    if (name === 'voyage' && await T.has('.pk-thing')) { await T.shot('what-do-i-need'); await T.press('[data-act=packed]'); await T.step(1200); return true; }
    if (name === 'voyage' && await T.has('.sailing .sc-goal.on')) { await sail(T, south); south = false; return true; } if (name === 'voyage' && await T.has('.comic [data-act=next]')) { await T.shot('at-the-table'); await T.click('.comic [data-act=next]'); await T.step(1300); return true; } if (name === 'ship') return (await boards(T)) || rub(T); return false;
  };
  return play(T, new Function(`return JSON.parse(localStorage.getItem('journey.story.v1')).day > ${k}`), { like, see, dials: { 'How far from': -15 } });
}
/** The workshop, and then every part from `from` up to `to`. Returns the most draw calls that were seen. */
export async function days(T, { from = 0, to = 21, like = [], home = false, ok = () => {}, name = '' } = {}) {
  let n = 0; const seen = (c) => { n = Math.max(n, c); };
  if (!from && !(await saved(T)).tale?.facts.includes('chosen')) await play(T, () => JSON.parse(localStorage.getItem('journey.story.v1')).tale.facts.includes('chosen'), { like });
  for (let k = from; k < to; k++) { const q = order((await saved(T)).tale.first)[k], did = await part(T, q, k, { like, home, seen }); ok(true, `${name}: "${q}" is played and saved (${did.length} things done)`); if (process.env.TELL) console.log('     ' + did.join(' | ').slice(0, +process.env.TELL)); }
  return n;
}
export { hold };
