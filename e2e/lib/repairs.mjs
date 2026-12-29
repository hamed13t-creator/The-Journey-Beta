// How a player gets through the repairs, one by one. Every function makes at least one mistake on the way, as people do.
const go = (T, id) => T.press(`[data-do="${id}"].sc-pin`, 90000), pins = '.sc-pin';
/** Hold a button of the scene until it is gone, or until `stop` is true. */
export async function hold(T, name, stop = () => false, max = 60000) {
  const q = `[data-hold=${name}]`; await T.until(q, 90000); const say = (type) => T.game(([s, t]) => document.querySelector(s)?.dispatchEvent(new PointerEvent(t, { bubbles: true, cancelable: true })), [q, type]);
  await say('pointerdown'); for (let t = 0; t < max; t += 200) { if (!(await T.has(q)) || await stop()) { await say('pointerup'); return; } await T.step(200); } throw new Error(`held ${name} for too long`);
}
const calls = (T) => T.game(() => window.__island.scene().of.hud.stage.info().calls), rope = (T) => T.game(() => parseFloat(document.querySelector('.sc-gauge')?.textContent) || (document.querySelector('.sc-gauge')?.textContent.match(/➰/g) ?? []).length * 2);

const of = (T, f, a) => T.game(`(${f})(window.__island.scene().of, ${JSON.stringify(a ?? null)})`);
/** Touch the picture where a point of the scene is. */
const touch = async (T, f, a) => { const q = await T.game(`(() => { const p = window.__island.scene().of, v = (${f})(p, ${JSON.stringify(a ?? null)}); return p.hud.stage.project(v); })()`); await T.p.mouse.click(q.x, q.y); await T.step(250); };

export async function roof(T) {
  await T.until(`[data-do=ladder]${pins}`, 60000); await T.step(900); await T.shot('three-holes'); const n = await calls(T); await go(T, 'tiles'); await go(T, 'ladder');
  for (const out of [1.7, 0.3, 0.68]) { await T.when(() => window.__island.scene().of.set.touching === 'ladder', 90000); for (let i = 5; i > 0; i--) { await of(T, (p, [o, n]) => { const s = p.set; s.drag((s.out - o) / 5 / n); }, [out, i]); await T.step(80); } await T.step(500); await T.shot(`ladder-${out}`); await T.click('.sc-put'); if (out === 0.3) { await T.step(1500); await T.shot('too-steep'); } }
  const slot = (p, [r, c]) => p.set.at(r, c);
  for (let i = 0; i < 3; i++) {
    await T.until('.mt.on .dl [data-act=go]', 90000); await T.shot(`the-hole-${i}`); for (let k = 0; k < 3; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); await T.click('.mt.on .dl [data-act=go]');
    await T.when(() => window.__island.scene().of.set.touching === 'tiles', 60000); await T.step(1200); const { rows, cols } = await of(T, (p) => ({ rows: p.set.rows, cols: p.set.cols }));
    const lay = async (r, c) => { if (!keyboard(T)) return touch(T, slot, [r, c]); await T.game((k) => document.querySelectorAll('.sc-slots button')[k].focus(), r * cols + c); await T.p.keyboard.press('Enter'); await T.step(250); };
    const all = async (order) => { for (const r of order) for (let c = 0; c < cols; c++) { await lay(r, c); if (await T.has('.mt.on .dl [data-act=go]')) { for (let k = 0; k < 12; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); await T.click('.mt.on .dl [data-act=go]'); await T.when(() => document.querySelector('.sc-gauge.on')); await T.step(400); await lay(r, c); } } };
    const down = [...Array(rows).keys()]; if (!i) { await all(down); await T.shot('from-the-top'); await T.press('.sc-put'); await T.step(2300); await T.shot('it-runs-in'); await T.when(() => document.querySelector('.scene:not(.busy)')); await T.step(700); await all(down); }
    await all(down.reverse()); await T.shot(`from-the-bottom-${i}`); await T.press('.sc-put'); await T.step(1900); await T.shot(`it-runs-off-${i}`); await T.when(() => window.__island.scene()?.of.set.touching === 'none', 60000);
  }
  await T.when(() => window.__island.scene()?.of.set.lying, 60000); await T.step(3600); await T.shot('after-the-roof'); return n;
}
/** On a computer the robot plays with the keyboard only where it can. */
const keyboard = (T) => T.p.viewportSize().width >= 1200;
/** Hold an arrow key until `there(value)`. */
const arrow = async (T, key, value, there) => { await T.p.keyboard.down(key); for (let i = 0; i < 200 && !there(await of(T, value)); i++) await T.step(50); await T.p.keyboard.up(key); await T.step(50); if (!there(await of(T, value))) throw new Error(`the key ${key} does not get there`); };
/** Tap on the ground at a place of the scene. */
const tapAt = (T, x, z) => of(T, (p, [a, b]) => p.set.onTap({ x: a, z: b }), [x, z]);
const dialTo = async (T, n) => { await T.until('.mt.on .dl [data-act=go]', 60000); for (let k = 0; k < n; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); };


export async function workshop(T) {
  await T.until(`[data-do=window]${pins}`, 60000); await T.shot('a-dark-shed'); await go(T, 'window'); await T.step(3200); const n = await calls(T); await T.shot('shapes-on-the-wall');
  for (const id of ['hammer', 'saw', 'plane', 'square']) { await go(T, id); await T.step(600); if (id === 'saw') { await go(T, 'slot-square'); await T.step(300); await T.shot('it-does-not-fit'); } await go(T, `slot-${id}`); } await T.step(1500); await T.shot('order'); await hold(T, 'rub');
  const mark = async (cm) => { await T.when(() => window.__island.scene().of.set.touching === 'mark', 90000); if (keyboard(T)) { const x = (p) => p.set.mark.position.x * 100, now = await of(T, x); await arrow(T, now < cm ? 'ArrowRight' : 'ArrowLeft', x, (v) => (now < cm ? v >= cm - 1.5 : v <= cm + 1.5)); } for (let i = 0; i < 12; i++) { await of(T, (p, to) => { const x = p.set.mark.position.x * 100; p.set.drag(Math.max(-0.12, Math.min(0.12, (to - x) / 60))); }, cm); await T.step(80); } await T.step(1200); await T.shot(`mark-${cm}`); await T.click('.sc-put'); };
  await mark(await of(T, (p) => p.ctx.easy) ? 52 : 58); await hold(T, 'saw'); await T.shot('a-splinter'); await go(T, 'goggles'); let s = 0; await hold(T, 'saw', async () => ++s > 6); await T.shot('ritsch-ratsch'); await hold(T, 'saw'); await T.step(1600); await T.shot('too-short'); await mark(66); await hold(T, 'saw'); await mark(60.1); await hold(T, 'saw'); await T.step(1700); await T.shot('it-fits');
  for (const k of [4, 3]) { await dialTo(T, k); await T.step(400); await T.shot(`steps-${k + 1}`); await T.click('.mt.on .dl [data-act=go]'); await T.step(1200); }
  for (const to of [9, 0]) { await T.when(() => window.__island.scene().of.set.touching === 'step', 90000); for (let i = 0; i < 10; i++) { await of(T, (p, t) => { const now = (-p.set.trial.rotation.z * 180) / Math.PI; p.set.drag(Math.max(-0.12, Math.min(0.12, (t - now) / 26))); }, to); await T.step(80); } await T.step(500); await T.shot(`tilt-${to}`); await T.click('.sc-put'); await T.step(700); await T.shot(`marble-${to}`); }
  return n;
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
  await on('shuffled'); await T.when(() => document.querySelector('[data-port=plus]')); await T.press('[data-act=all-off]'); await lay(['plus', 'switchA'], ['switchB', 'minus']); await on('a-short-way'); await T.when(() => document.querySelector('[data-port=plus]')); await lay(['switchB', 'minus'], ['lampB', 'minus']); if (st === 'helper') { await lay(['switchB', 'lampA']); } else { await lay(['switchB', 'fuseA']); await on('a-dead-end'); await T.when(() => document.querySelector('[data-port=plus]')); await lay(['fuseB', 'lampA']); } await T.step(300); await T.click('[data-act=current]'); await T.step(1200); await T.shot('a-ring');
  if (st === 'engineer' || st === 'planner') { await put('five-nights', 0); await T.step(5000); await T.shot('dark'); await less(3); await put('two-nights', 0); await T.step(1500); await T.shot('two-nights-go'); }
}
export async function well(T) {
  await T.until(`[data-do=stone]${pins}`, 60000); await T.step(700); await T.shot('the-old-well'); const n = await calls(T);
  await go(T, 'stone'); await T.step(2900); await T.shot('a-stone-falls'); await go(T, 'rope'); return n;
}
/** With the new wheel and the rope from the workshop. */
export async function water(T) {
  await T.until('[data-hold=rope]', 60000); const n = await calls(T); await T.shot('the-new-wheel');
  for (const metres of [6, 9.4]) { await hold(T, 'rope', async () => (await rope(T)) >= metres); await T.shot('the-rope'); await T.click('[data-act=cut]'); await hold(T, 'down'); await T.step(2300); await T.shot('down-the-shaft'); }
  for (const b of ['tub', 'holed', 'small']) { await T.press(`[data-take=${b}]`, 60000); await hold(T, 'down'); if (b === 'tub') await T.shot('too-heavy'); if (b === 'holed') await hold(T, 'up'); }
  for (let i = 0; i < 3; i++) { if (i) await hold(T, 'down'); await hold(T, 'up'); await T.step(1100); await T.shot(`water-${i}`); }
  await T.when(() => document.querySelectorAll('.mt.on .mt-btn').length > 1); await T.game(() => document.querySelector('.mt.on .mt-btn').click());                  // drink it at once
  for (const more of [0, 6]) { await T.until('.mt.on .dl [data-act=go]', 60000); for (let k = 0; k < more; k++) await T.game(() => document.querySelector('.mt.on .dl [data-act=more]').click()); if (more) await T.shot('how-many-buckets'); await T.click('.mt.on .dl [data-act=go]'); }
  return n;
}
