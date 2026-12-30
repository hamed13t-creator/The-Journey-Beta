// A player who reads, answers, and does whatever the picture offers. It knows no scene by heart; what needs a trick comes in as `see`.
/** Hold a button until it is gone (or for `max` milliseconds). */
export async function hold(T, q, max = 9000) {
  const say = (type) => T.game(([s, t]) => document.querySelector(s)?.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true })), [q, type]);
  await say('pointerdown'); for (let t = 0; t < max && await T.has(q); t += 200) await T.step(200); await say('pointerup');
}
const pick = (T, prefs, tried) => T.game(([like, old]) => {
  const free = (q) => [...document.querySelectorAll(q)].filter((e) => !e.disabled && !e.hidden && e.getClientRects().length && !e.closest('.off') && +getComputedStyle(e).opacity > 0.05 && getComputedStyle(e).visibility !== 'hidden'), id = (e) => e.dataset.take ?? e.dataset.do ?? e.dataset.star ?? e.dataset.place;
  const best = (list) => list.find((e) => like.includes(id(e))) ?? list.slice().sort((a, b) => (old[id(a)] ?? 0) - (old[id(b)] ?? 0))[0];
  const take = free('.mt.on [data-take]'); if (take.length) return ['take', id(best(take))];
  if (free('.mt.on .dl [data-act=go]').length) return ['dial', document.querySelector('.mt.on .mt-text')?.textContent ?? ''];
  const page = free('.av [data-act=done], [data-act=fold], [data-act=keep], [data-act=close-page]'), end = document.querySelector('[data-act=end]'); if (end) page.push(end); if (page.length) return ['page', page[0].dataset.act];
  const act = free('.scene .sc-act'); if (act.length && !free('.sc-goal.on').length && ((old[act[0].dataset.do] ?? 0) < 3 || !free('.sc-pin').some((e) => (old[id(e)] ?? 0) < 3))) return ['act', act[0].dataset.do];
  const held = free('[data-hold]'); if (held.length) return ['hold', held[0].dataset.hold];
  if (document.querySelector('.scene.busy:not(.choosing)')) return null;
  const liked = free('.sc-pin').find((e) => like.includes(id(e)) && (old[id(e)] ?? 0) < 3); if (liked) return ['pin', id(liked)];
  const goal = document.querySelector('.scene:not(.busy) .sc-goal.on'), there = free('.scene .sc-act').filter((e) => !['home', 'shop', 'tower'].includes(e.dataset.do))[0]; if (goal && !document.querySelector('.wander')) return ['goal', goal.textContent]; if ((there?.classList.contains('near') && (old[there.dataset.do] ?? 0) < 2) || (there && goal)) return ['act', there.dataset.do];
  const pins = free('.sc-pin'), next = pins.filter((e) => e.classList.contains('next')), put = free('.sc-put'); if (put.length && !next.length) return ['put', put[0].textContent];
  if (goal && !next.length) return ['goal', goal.textContent];
  const fresh = next.filter((e) => (old[id(e)] ?? 0) < 3), b = best(fresh.length ? fresh : pins); return b ? ['pin', id(b)] : null;
}, [prefs, tried]);
const walked = async (T) => { for (let i = 0; i < 300 && await T.game(() => window.__island.scene()?.of.isle?.walking); i++) await T.step(200); };
/** Play until `done`. `like`: what to choose when there is a choice. `see` may handle something special first, and says so. Returns what was done. */
export async function play(T, done, { like = [], see = async () => false, max = 1400, dials = {} } = {}) {
  const tried = {}, did = []; let quiet = 0;
  for (let k = 0; k < max; k++) {
    if (await T.game(done).catch(() => false)) return did; if (await T.next()) { await T.step(150); quiet = 0; continue; } if (await see(did)) { quiet = 0; continue; }
    const two = await T.game(() => { const b = [...document.querySelectorAll('.mt.on:not(.note) .mt-btns .mt-btn')].filter((e) => !e.disabled); return b.length > 1 && !document.querySelector('.mt.on .mt-extra, .mt.on .dl') ? b.length : 0; }); if (two) { await T.game(() => [...document.querySelectorAll('.mt.on:not(.note) .mt-btns .mt-btn')].at(-1).click()); did.push('answer'); await T.step(300); continue; }
    const w = await pick(T, like, tried); if (!w) { await T.step(300); if (++quiet > 260) throw new Error(`nothing to do for ${quiet * 0.3} s; last: ${did.slice(-4)}; the bubble says: ${await T.text('.mt.on')}`); continue; }
    const [kind, id] = w; quiet = 0; tried[id] = (tried[id] ?? 0) + 1; did.push(`${kind}:${id}`.slice(0, 60)); if (tried[id] > 60) throw new Error(`the same again and again: ${kind} ${id}`);
    if (kind === 'take') await T.press(`.mt.on [data-take="${id}"]`); else if (kind === 'page') { await T.step(1500); await T.press(`[data-act=${id}]`); } else if (kind === 'act') await T.press(`.sc-act[data-do="${id}"]`); else if (kind === 'put') await T.press('.sc-put'); else if (kind === 'hold') await hold(T, `[data-hold="${id}"]`); else if (kind === 'goal') { await T.click('[data-act=goal]'); await T.step(1000); await walked(T); } else if (kind === 'pin') { if (await T.reach(`[data-do="${id}"].sc-pin`) === 'under .sc-goal on') { await T.click('[data-act=goal]'); await T.step(600); await walked(T); continue; } await T.press(`[data-do="${id}"].sc-pin`).catch((e) => { if (!/not there/.test(e.message)) throw e; }); if (await T.has('.wander')) await walked(T); }
    else { const n = Object.entries(dials).find(([q]) => id.includes(q))?.[1] ?? tried[id] % 9; for (let i = 0; i < Math.abs(n); i++) await T.game((q) => document.querySelector(`.mt.on .dl [data-act=${q}]`)?.click(), n < 0 ? 'less' : 'more'); await T.click('.mt.on .dl [data-act=go]'); }
    await T.step(400);
  }
  throw new Error(`still waiting for ${done}; last: ${did.slice(-6)}; all: ${JSON.stringify(did.reduce((c, d) => ({ ...c, [d]: (c[d] ?? 0) + 1 }), {}))}`);
}
