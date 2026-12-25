// How a player gets through the repairs, one by one. Every function makes at least one mistake on the way, as people do.
const go = (T, id) => T.press(`[data-do="${id}"].sc-pin`, 90000), pins = '.sc-pin';
/** Hold a button of the scene until it is gone, or until `stop` is true. */
export async function hold(T, name, stop = () => false, max = 60000) {
  const q = `[data-hold=${name}]`; await T.until(q, 90000); const say = (type) => T.game(([s, t]) => document.querySelector(s)?.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true })), [q, type]);
  await say('pointerdown'); for (let t = 0; t < max; t += 200) { if (!(await T.has(q)) || await stop()) { await say('pointerup'); return; } await T.step(200); } throw new Error(`held ${name} for too long`);
}
export const saved = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}'));
export const done = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}').done ?? []);
/** From the island into the next repair, through the notebook and the big button. */
export async function start(T, label) {
  await T.when((l) => { const b = document.querySelector('.is-job'); return !window.__island.busy() && b && !b.hidden && b.textContent.includes(l); }, 60000, label); await T.click('.is-job'); await T.until('.scene .stage3d', 60000); await T.step(200);
}
export async function finished(T, id) {
  if (id === 'tower') { await T.when(() => (JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}').done ?? []).includes('tower'), 90000); await T.step(3800); await T.shot('the-light-at-night'); await T.when(() => !window.__island.busy()); await T.step(800); await T.shot('island-after-tower'); return; }
  await T.when((x) => (JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}').done ?? []).includes(x), 90000, id); await T.until('[data-act=close-notebook]', 60000); await T.step(700); await T.shot(`notebook-after-${id}`); await T.click('[data-act=close-notebook]'); await T.when(() => !window.__island.busy()); await T.step(800); await T.shot(`island-after-${id}`);
}
const calls = (T) => T.game(() => window.__island.scene().of.hud.stage.info().calls), rope = (T) => T.game(() => parseFloat(document.querySelector('.sc-gauge')?.textContent) || (document.querySelector('.sc-gauge')?.textContent.match(/➰/g) ?? []).length * 2);

export async function well(T) {
  await T.until(`[data-do=stone]${pins}`, 60000); await T.step(700); await T.shot('the-old-well'); const n = await calls(T);
  await go(T, 'stone'); await T.step(2900); await T.shot('a-stone-falls'); await go(T, 'rope');
  for (const metres of [6, 9.4]) { await hold(T, 'rope', async () => (await rope(T)) >= metres); await T.shot('the-rope'); await T.click('[data-act=cut]'); await hold(T, 'down'); await T.step(2300); await T.shot('down-the-shaft'); }
  for (const b of ['tub', 'holed', 'small']) { await T.press(`[data-take=${b}]`, 60000); await hold(T, 'down'); if (b === 'tub') await T.shot('too-heavy'); if (b === 'holed') await hold(T, 'up'); }
  for (let i = 0; i < 3; i++) { if (i) await hold(T, 'down'); await hold(T, 'up'); await T.step(1100); await T.shot(`water-${i}`); }
  await T.when(() => document.querySelectorAll('.mt.on .mt-btn').length > 1); await T.game(() => document.querySelector('.mt.on .mt-btn').click());                  // drink it at once
  for (const more of [0, 6]) { await T.until('.mt.on .dl [data-act=go]', 60000); for (let k = 0; k < more; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); if (more) await T.shot('how-many-buckets'); await T.click('.mt.on .dl [data-act=go]'); }
  return n;
}
const of = (T, f, a) => T.game(`(${f})(window.__island.scene().of, ${JSON.stringify(a ?? null)})`);
/** Touch the picture where a point of the scene is. */
const touch = async (T, f, a) => { const q = await T.game(`(() => { const p = window.__island.scene().of, v = (${f})(p, ${JSON.stringify(a ?? null)}); return p.hud.stage.project(v); })()`); await T.p.mouse.click(q.x, q.y); await T.step(250); };

export async function roof(T) {
  await T.until(`[data-do=ladder]${pins}`, 60000); await T.step(900); await T.shot('three-holes'); const n = await calls(T); await go(T, 'tiles'); await go(T, 'ladder');
  for (const out of [1.7, 0.3, 0.68]) { await T.when(() => window.__island.scene().of.set.touching === 'ladder', 90000); for (let i = 5; i > 0; i--) { await of(T, (p, [o, n]) => { const s = p.set; s.drag((s.out - o) / 5 / n); }, [out, i]); await T.step(80); } await T.step(500); await T.shot(`ladder-${out}`); await T.click('.sc-put'); if (out === 0.3) { await T.step(1500); await T.shot('too-steep'); } }
  await T.until('.mt.on .dl [data-act=go]', 90000); await T.shot('the-hole'); for (let k = 0; k < 3; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); await T.click('.mt.on .dl [data-act=go]');
  await T.when(() => window.__island.scene().of.set.touching === 'tiles', 60000); await T.step(1200); const { rows, cols } = await of(T, (p) => ({ rows: p.set.rows, cols: p.set.cols })), slot = (p, [r, c]) => p.set.at(r, c);
  const lay = async (r, c) => { if (!keyboard(T)) return touch(T, slot, [r, c]); await T.game((i) => document.querySelectorAll('.sc-slots button')[i].focus(), r * cols + c); await T.p.keyboard.press('Enter'); await T.step(250); };
  const all = async (order) => { for (const r of order) for (let c = 0; c < cols; c++) { await lay(r, c); if (await T.has('.mt.on .dl [data-act=go]')) { for (let k = 0; k < 12; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); await T.click('.mt.on .dl [data-act=go]'); await T.when(() => document.querySelector('.sc-gauge.on')); await T.step(400); await lay(r, c); } } };
  const down = [...Array(rows).keys()]; await all(down); await T.shot('from-the-top'); await T.press('.sc-put'); await T.step(2300); await T.shot('it-runs-in'); await T.when(() => document.querySelector('.scene:not(.busy)')); await T.step(700);
  await all(down); await all(down.reverse()); await T.shot('from-the-bottom'); await T.press('.sc-put'); await T.step(1900); await T.shot('it-runs-off'); await T.when(() => window.__island.scene()?.of.set.storm && window.__island.scene().of.set.wet > 0, 60000); await T.step(3600); await T.shot('a-dry-evening'); return n;
}
/** On a computer the robot plays with the keyboard only where it can. */
const keyboard = (T) => T.p.viewportSize().width >= 1200;
/** Hold an arrow key until `there(value)`. */
const arrow = async (T, key, value, there) => { await T.p.keyboard.down(key); for (let i = 0; i < 200 && !there(await of(T, value)); i++) await T.step(50); await T.p.keyboard.up(key); await T.step(50); if (!there(await of(T, value))) throw new Error(`the key ${key} does not get there`); };
/** Tap on the ground at a place of the scene. */
const tapAt = (T, x, z) => of(T, (p, [a, b]) => p.set.onTap({ x: a, z: b }), [x, z]);
const dialTo = async (T, n) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let k = 0; k < n; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); };

export async function field(T) {
  await T.until(`[data-do=tree]${pins}`, 60000); await T.step(900); await T.shot('the-old-field'); const n = await calls(T); await go(T, 'tree'); await T.step(3500); await T.shot('too-heavy');
  for (let i = 0; i < 5; i++) { await go(T, `weed${i}`); if (i === 3) { await T.step(1500); await T.shot('hens-want-worms'); } } await go(T, 'muck'); await T.step(3500); await T.shot('a-full-basket'); await go(T, 'bed'); await hold(T, 'dig');
  let held = 0; for (const ms of [600, 3400, 1800]) { const end = ms; held = 0; await hold(T, 'bean', async () => (held += 200) > end); await T.step(ms > 3000 ? 2600 : 1500); await T.shot(`a-bean-${ms}`); }
  await dialTo(T, 14); await T.step(600); await T.shot('a-row-of-beans'); await T.click('.mt.on .dl [data-act=go]'); await go(T, 'pail');
  for (const ms of [800, 2200]) { held = 0; await hold(T, 'pour', async () => (held += 200) > ms); await T.step(1200); await T.shot(`water-${ms}`); } await T.when(() => document.querySelector('.sc-later')?.textContent.startsWith('Day 1'), 60000); await T.step(4600); await T.shot('day-by-day'); await T.when(() => window.__island.scene().of.set.goat.at.x > -2.5, 60000); await T.step(1800); await T.shot('a-thief');
  await go(T, 'leaves'); await T.step(1500); await T.when(() => document.querySelector('.scene:not(.busy)')); let tricks = 0; for (let i = 0; i < 400 && !(await T.has('[data-do=in]')); i++) {
    const q = await of(T, (p) => ({ open: !document.querySelector('.scene.busy'), eyes: document.querySelector('.sc-gauge').className.includes('bad'), h: p.set.hero.at.toArray(), g: p.set.goat.at.toArray(), run: p.set.goat.walking }));
    if (q.open) { if (q.eyes && tricks) await tapAt(T, q.h[0], q.h[2]); else if (!q.run) { if (q.eyes) { tricks = 1; await T.shot('she-looks'); await tapAt(T, q.g[0], q.g[2]); await T.step(1300); await T.shot('she-runs'); } else await tapAt(T, q.g[0], q.g[2]); } } await T.next(); await T.step(200);
  }
  await T.step(500); await T.shot('she-came'); await go(T, 'in'); for (let i = 0; i < 60 && !(await T.has('.sc-put:not([hidden])')); i++) { if (await T.has('[data-do=in]')) await go(T, 'in'); await T.next(); await T.step(1000); } await T.when(() => document.querySelector('.scene:not(.busy) .sc-put:not([hidden])'));
  for (let i = 0; i < 40 && !(await T.has('[data-do=gate]')); i++) {
    const q = await of(T, (p) => ({ h: p.set.hens[0].at.toArray(), n: p.set.spread.length })), to = [4.4, 1.7], d = Math.hypot(to[0] - q.h[0], to[1] - q.h[2]), k = Math.min(1, 1.25 / d); if (!q.n && await T.has('.scene:not(.busy)')) { await tapAt(T, q.h[0] + (to[0] - q.h[0]) * k - 0.2, q.h[2] + (to[1] - q.h[2]) * k); await T.step(d > 6 ? 5000 : 1500); if (await T.has('.sc-put:not([hidden])')) await T.press('.sc-put'); } await T.step(700); if (i === 6) await T.shot('a-trail-of-grain');
  }
  await go(T, 'gate'); await T.step(2500); await T.shot('everybody-is-home');
  if (await T.when(() => document.querySelector('[data-do=water].sc-pin, [data-do=egg0].sc-pin'), 60000).then(() => T.has('[data-do=water].sc-pin'))) { await T.step(600); await T.shot('no-rain'); await go(T, 'water'); await T.step(6000); await T.shot('the-sun-drinks'); await go(T, 'cover'); await T.when(() => document.querySelector('[data-do=water].next')); await go(T, 'water'); await T.step(5000); await T.shot('under-a-blanket'); }
  for (let i = 0; i < 3; i++) await go(T, `egg${i}`); for (const ms of [6000, 3300]) { held = 0; await hold(T, 'milk', async () => (held += 200) > ms); await T.step(1200); await T.shot(`milk-${ms}`); } return n;
}

export async function workshop(T) {
  await T.until(`[data-do=window]${pins}`, 60000); await T.shot('a-dark-shed'); await go(T, 'window'); await T.step(3200); const n = await calls(T); await T.shot('shapes-on-the-wall');
  for (const id of ['hammer', 'saw', 'plane', 'square']) { await go(T, id); await T.step(600); if (id === 'saw') { await go(T, 'slot-square'); await T.step(300); await T.shot('it-does-not-fit'); } await go(T, `slot-${id}`); } await T.step(1500); await T.shot('order'); await hold(T, 'rub');
  const mark = async (cm) => { await T.when(() => window.__island.scene().of.set.touching === 'mark', 90000); if (keyboard(T)) { const x = (p) => p.set.mark.position.x * 100, now = await of(T, x); await arrow(T, now < cm ? 'ArrowRight' : 'ArrowLeft', x, (v) => (now < cm ? v >= cm - 1.5 : v <= cm + 1.5)); } for (let i = 0; i < 12; i++) { await of(T, (p, to) => { const x = p.set.mark.position.x * 100; p.set.drag(Math.max(-0.12, Math.min(0.12, (to - x) / 60))); }, cm); await T.step(80); } await T.step(1200); await T.shot(`mark-${cm}`); await T.click('.sc-put'); };
  await mark(await of(T, (p) => p.ctx.easy) ? 52 : 58); await hold(T, 'saw'); await T.shot('a-splinter'); await go(T, 'goggles'); let s = 0; await hold(T, 'saw', async () => ++s > 6); await T.shot('ritsch-ratsch'); await hold(T, 'saw'); await T.step(1600); await T.shot('too-short'); await mark(66); await hold(T, 'saw'); await mark(60.1); await hold(T, 'saw'); await T.step(1700); await T.shot('it-fits');
  for (const k of [4, 3]) { await dialTo(T, k); await T.step(400); await T.shot(`steps-${k + 1}`); await T.click('.mt.on .dl [data-act=go]'); await T.step(1200); }
  for (const to of [9, 0]) { await T.when(() => window.__island.scene().of.set.touching === 'step', 90000); for (let i = 0; i < 10; i++) { await of(T, (p, t) => { const now = (-p.set.trial.rotation.z * 180) / Math.PI; p.set.drag(Math.max(-0.12, Math.min(0.12, (t - now) / 26))); }, to); await T.step(80); } await T.step(500); await T.shot(`tilt-${to}`); await T.click('.sc-put'); await T.step(700); await T.shot(`marble-${to}`); }
  return n;
}

export async function port(T) {
  await T.until(`[data-do=boards]${pins}`, 60000); await T.step(800); await T.shot('the-old-pier'); const n = await calls(T); await go(T, 'boards'); await go(T, 'b7'); await hold(T, 'nail'); await go(T, 'b15'); await T.step(1700); await T.shot('rotten'); await go(T, 'b15'); await hold(T, 'nail'); await go(T, 'b24'); await hold(T, 'nail');
  const barrels = async (k) => { for (let i = 0; i < k; i++) { await T.when(() => { const b = document.querySelector('.sc-put'); return b && !b.hidden && b.textContent.includes('barrel'); }, 90000); await T.click('.sc-put'); await T.step(700); if (i === 2) await T.shot('three-barrels'); } };
  await barrels(4); await T.step(1300); await T.shot('krrrack'); await T.step(2500); await T.shot('no-post'); await go(T, 'stick');
  for (const more of [2, 2]) { await dialTo(T, more); await T.click('.mt.on .dl [data-act=go]'); await T.step(1400); await T.shot('the-sea-goes'); }
  for (const to of [0.8, 2]) { await T.when(() => window.__island.scene().of.set.touching === 'post', 90000); for (let i = 0; i < 12; i++) { await of(T, (p, t) => { p.set.drag(Math.max(-0.12, Math.min(0.12, (t - p.set.slide) / 5))); }, to); await T.step(80); } await T.step(1300); await T.shot(`post-${to}`); await T.click('.sc-put'); await hold(T, 'dig'); await barrels(5); await T.step(800); await T.shot(`barrels-${to}`); }
  await go(T, 'flag'); await hold(T, 'flag'); await T.shot('the-flag'); await T.when(() => window.__island.scene().of.set.ship.visible, 60000); await T.step(4500); await T.shot('a-boat'); await T.until('[data-hold=push]', 90000); let k = 0; await hold(T, 'push', async () => ++k > 22); await T.shot('over-the-pier'); await hold(T, 'push'); await T.when(() => window.__island.scene().of.set.part.visible, 60000); await T.step(1500); await T.shot('the-new-part'); return n;
}

/** Boards at the door, the hole, and a stair that carries: up to the landing. */
export async function stairs(T) {
  let n = 0; const lvl = (l) => T.when((k) => { const s = window.__island.scene()?.of.set; return s && s.level === k && !s.climbing; }, 90000, l), stage = () => of(T, (p) => p.ctx.stage), put = async (name, k) => { await dialTo(T, k); await T.step(300); await T.shot(name); await T.click('.mt.on .dl [data-act=go]'); }, less = async (k) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let i = 0; i < k; i++) await T.game(() => document.querySelector('.mt.on .dl [data-act=less]').click()); };
  const up = async () => { if (!keyboard(T)) return hold(T, 'climb'); await T.until('[data-hold=climb]', 60000); await T.p.keyboard.down('ArrowUp'); for (let i = 0; i < 120 && await T.has('[data-hold=climb]'); i++) await T.step(200); await T.p.keyboard.up('ArrowUp'); };
    await T.step(1500); await T.shot('inside-the-tower'); await T.until(`[data-do=boards]${pins}`, 60000); n = await calls(T); await T.shot('ground-floor'); await go(T, 'stairs'); await T.step(1200); await go(T, 'boards'); await go(T, 'stairs'); await T.step(600); await up(); await T.step(1200); await T.shot('the-gap'); const st = await stage();
    if (st === 'helper') { for (const b of [40, 20, 60, 40, 60, 80]) { await T.press(`[data-take="${b}"]`, 60000); await T.step(900); await T.shot(`post-${b}`); } }
    else if (st === 'builder') { await put('two-boards', 0); await T.step(1700); await T.shot('oof'); await put('six-boards', 4); await T.step(2300); await T.shot('slip'); await less(2); await put('four-boards', 0); }
    else { await put('30-cm', 0); await T.step(1700); await T.shot('oof'); await less(12); await put('18-cm', 0); await T.step(3300); await T.shot('oops'); await put('20-cm', 2); if (st === 'planner') { await put('34-deep', 0); await T.step(1200); await T.shot('too-far'); await less(8); await put('26-deep', 0); } }
    await hold(T, 'nail'); await T.shot('nailed'); await up(); await lvl(1); await T.step(1200); await T.shot('the-landing');
  return n;
}
/** Wires on the board: a short way, a dead end, a ring. Then a promise for dark nights, for those who count with watts. */
export async function layRing(T) {
  const put = async (name, k) => { await dialTo(T, k); await T.step(300); await T.shot(name); await T.click('.mt.on .dl [data-act=go]'); }, less = async (k) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let i = 0; i < k; i++) await T.game(() => document.querySelector('.mt.on .dl [data-act=less]').click()); };
  const lay = async (...pairs) => { for (const [a, b] of pairs) for (const q of [a, b]) await T.press(`[data-port=${q}]`); }, on = async (name) => { await T.step(300); await T.click('[data-act=current]'); await T.step(900); await T.shot(name); await T.until('[data-act=current]:not(:disabled)', 60000).catch(() => {}); }, st = await of(T, (p) => p.ctx.stage);
  await lay(['plus', 'switchA'], ['switchB', 'minus']); await on('a-short-way'); await T.when(() => document.querySelector('[data-port=plus]')); await lay(['switchB', 'minus'], ['lampB', 'minus']); if (st === 'helper') { await lay(['switchB', 'lampA']); } else { await lay(['switchB', 'fuseA']); await on('a-dead-end'); await T.when(() => document.querySelector('[data-port=plus]')); await lay(['fuseB', 'lampA']); } await T.step(300); await T.click('[data-act=current]'); await T.step(1200); await T.shot('a-ring');
  if (st === 'engineer' || st === 'planner') { await put('five-nights', 0); await T.step(5000); await T.shot('dark'); await less(3); await put('two-nights', 0); await T.step(1500); await T.shot('two-nights-go'); }
}
/** The tower, from the part that is given (0 = the stairs). */
/** The tower has four parts: play from one of them up to another. */
export async function tower(T, from = 0, to = 4) {
  const kept = (k) => T.when((n) => JSON.parse(localStorage.getItem('journey.story.v1')).tower === n, 90000, k);
  let n = 0; const lvl = (l) => T.when((k) => { const s = window.__island.scene()?.of.set; return s && s.level === k && !s.climbing; }, 90000, l), stage = () => of(T, (p) => p.ctx.stage), put = async (name, k) => { await dialTo(T, k); await T.step(300); await T.shot(name); await T.click('.mt.on .dl [data-act=go]'); }, less = async (k) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let i = 0; i < k; i++) await T.game(() => document.querySelector('.mt.on .dl [data-act=less]').click()); };
  const up = async () => { if (!keyboard(T)) return hold(T, 'climb'); await T.until('[data-hold=climb]', 60000); await T.p.keyboard.down('ArrowUp'); for (let i = 0; i < 120 && await T.has('[data-hold=climb]'); i++) await T.step(200); await T.p.keyboard.up('ArrowUp'); };
  if (from < 1) n = await stairs(T);
  if (to < 2) { await kept(1); return n; } if (from < 2) {
    await T.when(() => { const b = document.querySelector('.sc-put'); return b && !b.hidden && b.textContent.includes('ere'); }, 90000); n = Math.max(n, await calls(T)); await T.shot('the-ribbon-hangs'); await tapAt(T, 1.2, 0.6); await T.step(2500); await T.click('.sc-put'); await T.step(1200); await T.shot('not-here'); await T.when(() => document.querySelector('.scene:not(.busy) .sc-put:not([hidden])'));
    await tapAt(T, -1.5, 0.1); await T.step(3200); await T.shot('the-ribbon-flies'); await T.click('.sc-put'); await T.step(4500); await T.shot('the-crack'); await go(T, 'bottles'); for (const b of ['small', 'big']) { await T.press(`[data-take=${b}]`, 60000); await T.step(900); await T.shot(`bottle-${b}`); }
    for (const f of ['cloth', 'mortar']) { await T.press(`[data-take=${f}]`, 90000); await T.step(2200); await T.shot(`fill-${f}`); } let k = 0; await hold(T, 'mortar', async () => ++k > 7); await T.shot('half-closed'); await hold(T, 'mortar'); await go(T, 'stairs'); await T.step(500); await up();
  }
  if (to < 3) { await kept(2); return n; } if (from < 3) {
    await lvl(2); await T.step(2500); await T.shot('the-lamp-room'); await go(T, 'old'); await T.step(1100); await T.shot('a-spark'); await go(T, 'main'); await go(T, 'old'); await hold(T, 'unscrew'); await T.until('[data-port=plus]', 90000); n = Math.max(n, await calls(T)); await T.step(900);
    await layRing(T);
    await go(T, 'east'); await T.shot('blind-glass'); await hold(T, 'wipe'); await go(T, 'west'); await hold(T, 'wipe'); await T.step(1500); await T.when(() => window.__island.scene().of.set.late > 0.4, 90000); await T.shot('the-sun-goes-down');
  }
  if (to < 4) { await kept(3); return n; } await T.until(`[data-do=light]${pins}`, 90000); await T.step(700); await T.shot('it-is-dark'); n = Math.max(n, await calls(T)); await go(T, 'light'); await T.step(4500); await T.shot('it-turns'); await T.when(() => { const s = window.__island.scene().of.set; return s.shell.visible; }, 60000); await T.step(3000); n = Math.max(n, await calls(T)); await T.shot('over-the-sea');
  await T.when(() => window.__island.scene().of.set.far.bright > 0.5, 90000); await T.shot('something-shines'); await T.when(() => { const s = window.__island.scene().of.set; return s.shower && s.far.out > 0.5; }, 90000); await T.shot('little-stars'); await T.step(1500); await T.shot('the-answer'); await T.until('[data-act=end]', 90000); await T.step(1600); await T.shot('the-end'); await T.click('[data-act=end]'); return n;
}
/** On a later day the tower is a place to walk in: up, a song, the sea, the light at night, and down again. */
export async function towerVisit(T, ok, name) {
  const level = (k) => T.when((n) => { const s = window.__island.scene()?.of.set; return s && s.level === n && !s.climbing && !document.querySelector('.scene.busy'); }, 60000, k); await T.when(() => !window.__island.busy()); await T.next();
  await T.when(() => { const b = document.querySelector('.is-home'); return b && !b.hidden && b.dataset.to === 'tower'; }, 60000); await T.click('.is-home'); await T.until('.scene .stage3d', 60000); await level(0); await T.shot('visit-the-tower'); await go(T, 'up'); await level(1); for (let i = 0; i < 3; i++) await go(T, 'bottle'); await go(T, 'up'); await level(2); await T.shot('visit-the-lamp');
  await go(T, 'sea'); await T.step(1500); await T.shot('visit-the-sea'); await go(T, 'hour'); await T.when(() => document.querySelector('.scene:not(.busy)')); await T.step(900); await T.shot('visit-at-night'); await go(T, 'down'); await T.step(1500); await T.shot('visit-down'); await level(1); await go(T, 'down'); await level(0); await go(T, 'out'); await T.when(() => window.__island.view() && !window.__island.busy(), 60000); ok(true, `${name}: the tower can be visited again, up to the light and down`);
}
