// How a player gets from the first screen to the first morning.
import { play } from './bot.mjs';

const step = (T) => T.game(() => window.__island.profile().step), saved = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}'));
const until = (name) => new Function(`return window.__island.profile().step !== '${name}'`);
/** Hold the tiller to the left or to the right for a moment. */
const turn = async (T, d) => { await T.p.keyboard[d < -4 ? 'down' : 'up']('ArrowLeft'); await T.p.keyboard[d > 4 ? 'down' : 'up']('ArrowRight'); await T.step(150); };

/** Who are you, and the avatar maker: the youngest keep the travel clothes, the others choose. */
async function setUp(T, age) {
  const type = (q, v) => T.game(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [q, v]), band = age <= 8 ? '5-8' : age <= 14 ? '9-14' : age <= 18 ? '15-18' : '18+';
  await T.until('[data-act=next]'); await T.shot('first-screen'); await T.click('[data-act=next]'); if (!(await T.text('.ob-msg')).includes('Still missing')) throw new Error('an empty page was accepted');
  await type('[aria-label=Nickname]', age % 2 ? 'Zed' : 'Sky'); await T.click(`[data-band="${band}"]`); await T.click(`[data-body=${age % 2 ? 'm' : 'f'}]`); await T.shot('who-are-you'); await T.click('[data-act=next]');
  await T.until('.av-view canvas'); await T.step(600); if (age > 8) { await T.click('[data-outfit=summer]'); await T.click('[data-group=bottom]'); await T.click('[data-colour="#4F6B45"]'); await T.click('[data-group=scarf]'); await T.click(`[data-shape=${age > 14 ? 'none' : 'scarf'}]`); } await T.step(700); await T.shot('hero'); await T.click('[data-act=done]');
}
/** Grandpa's question, the bag, and the harbour. */
async function favour(T, from) {
  let k = 0; const see = async () => {
    if (await T.has('.pk-thing')) { await T.shot('packing'); await T.game((k) => [...document.querySelectorAll('.pk-thing')].slice(k, k + 6).forEach((b) => b.click()), from); await T.shot('packed'); await T.press('[data-act=packed]'); await T.step(1200); return true; }
    for (const a of ['yes', 'next']) if (await T.has(`.comic [data-act=${a}]`)) { if (k++ % 3 === 0) await T.shot(`page-${k}`); await T.click(`.comic [data-act=${a}]`); await T.step(1500); return true; } return false;
  };
  await play(T, until('favour'), { see });
}
/** `boat`: how she comes over: 'safe', 'leak' (touches one rock) or 'sunk' (looks for more of them, goes down, and starts again). */
async function crossOver(T, boat) {
  const M = T.p.mouse; await T.until('.c-chart svg'); await T.step(1200);
  const b = await T.game(() => { const r = document.querySelector('.c-chart svg').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), at = (x, y) => [b[0] + (x / 8) * b[2], b[1] + (1 - y / 9) * b[3]];
  const draw = async (...way) => { await M.move(...at(...way[0])); await M.down(); for (const p of way.slice(1)) { await M.move(...at(...p), { steps: 14 }); await T.step(300); } await M.up(); await T.step(600); };
  await draw([2, 0.6], [3.6, 3.5]); await T.shot('rocks'); await T.press('[data-act=again]'); await draw([2, 0.6], [2.1, 4.8], [4.9, 7.9]); await T.step(1600); await T.shot('course'); await T.press('[data-act=sail]');
  await T.until('.tiller', 60000); await T.shot('the-tiller'); const wrap = (d) => ((d + 540) % 360) - 180, state = () => T.game(() => window.__island.scene().of.state), ROCK = [3.6, 3.5]; let n = 0;
  for (; n < 4800; n++) {
    const s = await state(); if (!(await T.has('.tiller'))) { if (s.sunk && s.water >= 1) { await turn(T, 0); await T.shot('she-sinks'); await T.next(); await T.step(1200); continue; } break; }
    const hunt = boat === 'sunk' ? !s.sunk : boat === 'leak' && !s.hurt, to = hunt ? ROCK : s.y < 4.6 ? [2.1, 5] : null, want = to ? (Math.atan2(to[0] - s.x, to[1] - s.y) * 180) / Math.PI : s.best;
    await turn(T, wrap(want - s.head)); if (s.water > 0.4 && !hunt && await T.has('[data-act=bail]')) for (let i = 0; i < 3; i++) await T.click('[data-act=bail]'); if (n === 60) await T.shot('at-sea'); if (s.hurt && n % 40 === 0) await T.shot('a-hole');
  }
  await turn(T, 0); if (await T.has('.tiller')) throw new Error('the crossing has no end'); await play(T, until('sea'), {});
}
/** Into the bay, to the pier or onto the sand, and up to the house. */
async function shore(T, to, seen) {
  const goal = { pier: -24.2, left: -28.2, sand: -20 }[to]; let bay = false; const see = async () => {
    seen(await T.game(() => window.__island.scene()?.of.hud?.stage?.info().calls ?? 0)); if (!bay) { bay = true; await T.shot('the-bay'); }
    if (!(await T.has('.sailing'))) return false; const x = await T.game(() => window.__island.scene().of.isle.hero.at.x); await turn(T, Math.abs(goal - x) < 0.6 ? 0 : (goal - x) * 9); return true;
  };
  await play(T, until('shore'), { see: async () => { const r = await see(); if (!r) await turn(T, 0); return r; } }); await turn(T, 0);
}
/** The first night, and the first morning. */
async function house(T, like, seen) {
  let fires = 0, looks = 0, puts = 0; const see = async () => {
    if (looks++ % 12 === 3) seen(await T.game(() => window.__island.scene()?.of.hud?.stage?.info().calls ?? 0));
    if (await T.has('[data-fuel=grass]')) { const set = [['log'], ['grass', 'sticks', 'wetlog'], ['grass', 'sticks', 'log']][Math.min(fires++, 2)]; for (const f of set) if (await T.has(`[data-fuel=${f}]`)) await T.click(`[data-fuel=${f}]`); await T.click('[data-act=match]'); await T.step(2500); await T.shot(`fire-${fires}`); return true; }
    if (await T.has('.sc-put')) { if (puts++) { await T.game(() => window.__island.scene().of.inside.onTap({ x: -3.1, z: 0.4 })); await T.step(9000); await T.shot('a-dry-corner'); } await T.press('.sc-put'); await T.step(1500); return true; }      // at the first place it is too cold
    if (await T.has('[data-act=off]')) { await T.step(18500); await T.click('[data-act=off]'); await T.step(500); return true; } return false;
  };
  return play(T, until('house'), { like, see, max: 900, dials: { litre: 4, water: 4 } });
}
/** All of it. Returns the most draw calls that were seen. */
export async function opening(T, { age, boat = 'safe', berth = 'sand', like = [], ok, name, again = false }) {
  let n = 0; const seen = (c) => { n = Math.max(n, c); }, is = async (s, t) => ok(await step(T) === s, `${name}: ${t}`), reload = async (s) => { if (!again) return; await T.reload(); await is(s, `closed and opened again, still at "${s}"`); };
  await setUp(T, age); await is('favour', 'the hero is made'); await favour(T, age % 5); await is('sea', 'the bag is packed'); await crossOver(T, boat); await is('shore', `over the sea (${boat})`); await reload('shore');
  await shore(T, berth, seen); await is('house', `landed: ${(await saved(T)).tale.boat}`); const did = await house(T, like, seen); if (process.env.TELL) console.log('     ' + did.join(' | ').slice(0, +process.env.TELL)); await is('day', 'the first night and the first morning are over'); await reload('day'); return n;
}
