// How a player lives on the island after the story: fishing, the bridge, the garden, the nets, the berries, and the evening. With the mistakes that people make.
import { calls } from './days.mjs';

export const pin = (T, id) => T.press(`[data-do="${id}"].sc-pin`, 120000), push = (T, id) => T.press(`.sc-act[data-do="${id}"]`, 120000);

export const free = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.free.v1') ?? '{}'));
const hold = (T, id, on) => T.game(([q, v]) => document.querySelector(`[data-hold=${q}]`)?.dispatchEvent(new PointerEvent(v ? 'pointerdown' : 'pointerup', { bubbles: true, cancelable: true })), [id, on]);
const there = (T, id) => T.has(`[data-hold=${id}]`), now = (T, id) => T.game((q) => { const e = document.querySelector(`[data-hold=${q}]`); return e && { now: e.classList.contains('now'), tight: +e.style.getPropertyValue('--tight') }; }, id);
/** The player is free; walk to a place by its sign (or by the wish at the top) until its work begins. */
export async function out(T, max = 90000) { await T.until('.wander:not(.busy) .sc-goal.on', max); await T.step(300); }
export async function go(T, id) {
  const sign = `[data-do="${id}"].sc-pin`; await out(T); if (!(await T.has(sign))) { const s = await T.game((q) => window.__island.scene().of.now.find((z) => z.id === q)?.stand, id); if (!s) throw new Error(`nothing to do here: ${id}`); await near(T, s.x, s.z); }
  await T.press(`${sign}, .sc-act[data-do="${id}"]`, 60000); await T.when(() => document.querySelector('.scene.busy') || !document.querySelector('.wander'), 90000); await T.step(400);
}
/** Walk in through an open door, without a sign and without a button. */
export async function enter(T, id) { await out(T); if (await T.has(`.sc-act[data-do="${id}"]`)) await push(T, id); // just came out of it
  else await walkIn(T, id); await T.when(() => document.querySelector(".scene.busy") || !document.querySelector(".wander"), 120000); await T.step(400); }
async function walkIn(T, id) { const s = await T.game((q) => window.__island.scene().of.now.find((z) => z.id === q)?.stand, id); if (!s) throw new Error(`no door here: ${id}`); await T.game((p) => { void window.__island.scene().of.along(p); }, s); }
/** Walk near a place that has no sign yet. */
export async function near(T, x, z) { await out(T); await T.game(([a, b]) => { void window.__island.scene().of.along({ x: a, z: b }); }, [x, z]); await T.when(() => !window.__island.scene().of.isle.walking, 90000); await T.step(400); }

/** One throw. `how`: good = near the rings and with patience; greedy = always winding. Returns what came of it. */
export async function cast(T, { how = 'good', keep = null, shots = false } = {}) {
  await T.until('[data-hold=throw]', 60000); await T.step(700); await hold(T, 'throw', true); for (let i = 0; i < 120; i++) { await T.step(50); const d = await T.game(() => { const q = window.__island.scene().of.isle.scene.children.map((g) => g.children).find((c) => c.some((o) => o.geometry?.parameters?.innerRadius === 0.26)), m = q.find((o) => o.geometry?.parameters?.innerRadius === 0.26), r = q.find((o) => o.geometry?.parameters?.innerRadius === 0.8); return m && r && m.visible ? Math.abs(m.position.z - r.position.z) : 99; }); if (d < 0.9) break; } if (shots) await T.shot('the-throw'); await hold(T, 'throw', false);
  await T.until('[data-hold=strike]', 20000); if (shots) { await T.step(900); await T.shot('the-float'); } if (how === 'early') { for (let i = 0; i < 3; i++) { await hold(T, 'strike', true); await T.step(100); await hold(T, 'strike', false); await T.step(400); } }
  for (let i = 0; i < 600 && await there(T, 'strike'); i++) { if ((await now(T, 'strike'))?.now) { if (shots) await T.shot('it-bites'); await hold(T, 'strike', true); await T.step(100); await hold(T, 'strike', false); break; } await T.step(150); }
  let on = false, seen = 0; for (let i = 0; i < 900; i++) { if (await there(T, 'wind')) { const wild = await T.game(() => window.__island.scene().of.isle.pose === 'push'), want = how === 'greedy' || !wild; if (want !== on) { await hold(T, 'wind', want); on = want; } if (shots && wild && !seen++) { await T.step(150); await T.shot('it-pulls'); } await T.step(80); } else if (await T.has('.fd-board')) break; else if (await T.has('[data-do=throw-again].sc-pin')) return 'gone'; else { await T.next(); await T.step(200); } }
  await T.step(300); if (shots) await T.shot('the-board'); const cm = await T.text('.fd-cm'); await T.click(`.fd-board [data-act=${keep ?? !/line/.test(cm) ? 'keep' : 'free'}]`); await T.until('[data-do=throw-again].sc-pin', 60000); return cm;
}
export async function fishing(T, throws = [{ shots: true }]) { await go(T, 'fish'); const got = []; for (const [i, t] of throws.entries()) { got.push(await cast(T, t)); if (i < throws.length - 1) await pin(T, 'throw-again'); } await pin(T, 'stop-fishing'); return got; }

const dial = async (T, n) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let i = 0; i < 100; i++) { const v = await T.game(() => +/\d+/.exec(document.querySelector('.dl-num').textContent)[0]); if (v === n) break; await T.click(`.mt.on .dl [data-act=${v < n ? 'more' : 'less'}]`); } await T.step(200); };
/** Water a row until the earth is dark; `much` = how long the bucket pours (milliseconds). */
export async function water(T, much = 2300) {
  for (let i = 0; i < 400; i++) { if (await there(T, 'pour')) { await hold(T, 'pour', true); await T.step(much); await hold(T, 'pour', false); much = 1500; await T.step(500); } if (await T.has('.wander:not(.busy) .sc-goal.on')) return; await T.next(); await T.step(150); }
}
/** Whatever a row needs today. */
export async function care(T, i, shot) { await go(T, `row${i}`); await T.step(1200); if (shot) await T.shot(shot); await water(T); }
export async function sow(T, i, crop, n, { much, shot } = {}) { await go(T, `row${i}`); await T.press(`[data-take=${crop}]`, 60000); await dial(T, n); if (shot) await T.shot(shot); await T.click('.mt.on .dl [data-act=go]'); await water(T, much); }

export async function bridge(T, { wrong = true } = {}) {
  await go(T, 'bridge'); await T.step(1500); await T.shot('the-stream'); let n = await calls(T); const stones = async (id) => { await pin(T, id); for (let i = 0; i < 3; i++) { await push(T, 'stones'); await T.step(850); } };
  if (wrong) { await stones('near'); await T.step(1300); await T.shot('too-short'); } await stones('middle'); await T.step(500); await T.shot('stones-in-the-middle');
  if (wrong) { await T.press('[data-take=flat]', 60000); await T.step(1700); await T.shot('the-dog-goes-first'); await T.when(() => /I\.\.\.|Now me/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.next(); await T.step(1500); await T.shot('me-too'); await T.step(500); await T.shot('crack'); }
  await T.press('[data-take=edge]', 90000); await T.step(1700); await T.shot('on-its-edge'); await push(T, 'hammer'); await T.step(1200); await push(T, 'hammer'); await T.step(1200); await T.shot('boards-across'); await push(T, 'hammer'); await T.step(3600); await T.shot('a-bridge'); n = Math.max(n, await calls(T)); await out(T); return n;
}
export async function berries(T) { await go(T, 'berries'); await T.step(1300); await T.shot('red-berries'); await out(T); }
export async function nets(T) { let n = 0; for (const i of [0, 1, 2, 3, 4]) { if ((await free(T)).nets?.includes(i)) continue; await go(T, `net${i}`); if (!i) { await T.step(200); await T.shot('an-old-net'); } if (i < 4) await out(T); } await T.when(() => /eyes|looks at us/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('two-eyes'); n = await calls(T); await T.next(); await T.step(5200); await T.shot('she-comes'); await T.when(() => /seal/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); await T.shot('the-seal'); await out(T); return n; }
/** Home, supper, the call, and two weeks later. */
export async function evening(T, name) {
  const day = (await free(T)).day; await enter(T, 'home'); for (let i = 0; i < 40 && !(await T.has('[data-do=radio].sc-pin, [data-do=supper].sc-pin')); i++) { if (await T.has('[data-do=home].sc-pin')) await pin(T, 'home'); await T.next(); await T.step(300); }
  if (await T.has('[data-do=supper].sc-pin')) await pin(T, 'supper'); await pin(T, 'radio'); await T.step(2500); if (name) await T.shot(name); await pin(T, 'sleep'); await T.when((d) => JSON.parse(localStorage.getItem('journey.free.v1')).day > d, 60000, day); await out(T);
}
/** A quiet day: a fish, a row in the garden, and the evening. Returns the most draw calls that were seen. */
export async function livingHere(T) { let n = 0; const look = async () => { n = Math.max(n, await calls(T)); }; await look(); await fishing(T, [{}]); await look(); await sow(T, 0, 'lettuce', 16); await look(); await evening(T); await T.step(1500); await look(); return n; }
