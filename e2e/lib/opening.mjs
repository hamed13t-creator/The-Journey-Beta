// How a player gets from the first screen to the first morning.
import { play } from './bot.mjs';

const step = (T) => T.game(() => window.__island.profile().step);
const until = (name) => new Function(`return window.__island.profile().step !== '${name}'`);
/** Who are you, and the avatar maker: the youngest keep the travel clothes, the others choose. */
async function setUp(T, age) {
  const type = (q, v) => T.game(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [q, v]), band = age <= 8 ? '5-8' : age <= 14 ? '9-14' : age <= 18 ? '15-18' : '18+';
  await T.until('[data-act=next]'); await T.shot('first-screen'); await T.click('[data-act=next]'); if (!(await T.text('.ob-msg')).includes('Still missing')) throw new Error('an empty page was accepted');
  await type('[aria-label=Nickname]', age % 2 ? 'Zed' : 'Sky'); await T.click(`[data-band="${band}"]`); await T.click(`[data-body=${age % 2 ? 'm' : 'f'}]`); await T.shot('who-are-you'); await T.click('[data-act=next]');
  await T.until('.av-view canvas'); await T.step(600); if (age > 8) { await T.click('[data-outfit=summer]'); await T.click('[data-group=bottom]'); await T.click('[data-colour="#4F6B45"]'); await T.click('[data-group=scarf]'); await T.click(`[data-shape=${age > 14 ? 'none' : 'scarf'}]`); } await T.step(700); await T.shot('hero'); await T.click('[data-act=done]');
}
/** What the first day asks of two hands: lift the light, steer or row where the bow should point, and take the thing that is needed now. */
const hands = (T, seen) => {
  let k = 0; const shown = new Set();
  return async () => {
    const s = await T.game(() => {
      const o = window.__island.scene()?.of; if (!o) return null; const calls = o.hud?.stage?.info().calls ?? 0;
      if (o.set?.lifting) { o.set.steer(0, 1); return { calls, what: 'light' }; } if (!o.state?.steering) return { calls };
      const d = o.state.want - o.state.head; o.push = Math.abs(d) < 4 ? 0 : Math.sign(d); return { calls, what: 'steering' };
    }); if (!s) return false; seen(s.calls); const now = await T.game(() => { const b = document.querySelector('.sc-act:is([data-do=row], [data-do=reef], [data-do=push-rock])'); if (!b || b.hidden || b.disabled) return null; b.click(); return b.dataset.do; });
    const what = now ?? s.what; if (what && !shown.has(what)) { shown.add(what); await T.shot(what); } else if (k++ % 90 === 45) await T.shot('on-the-way');
    if (!what) return false; await T.step(250); return true;
  };
};
/** All of it. Returns the most draw calls that were seen. */
export async function opening(T, { age, like = [], ok, name, again = false }) {
  let n = 0; const seen = (c) => { n = Math.max(n, c); }, is = async (s, t) => ok(await step(T) === s, `${name}: ${t}`), reload = async (s) => { if (!again) return; await T.reload(); await is(s, `closed and opened again, still at "${s}"`); };
  await setUp(T, age); await is('favour', 'the hero is made'); const see = hands(T, seen), part = (name) => play(T, until(name), { like, see, max: 5000 });
  await part('favour'); await is('sea', 'the night of the stars, grandpa\'s window and the harbour'); await reload('sea'); await part('sea'); await is('shore', 'through the storm'); await reload('shore');
  await part('shore'); await is('house', 'over the rock and up to the open door'); const did = await part('house'); if (process.env.TELL) console.log('     ' + did.join(' | ').slice(0, +process.env.TELL)); await is('day', 'the first night and the first morning are over'); await reload('day'); return n;
}
