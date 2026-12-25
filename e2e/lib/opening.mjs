// How a player gets through the opening, scene by scene. Used by the play-throughs and for the films.
const story = (T) => T.game(() => JSON.parse(localStorage.getItem('journey.story.v1') ?? '{}'));
export const scene = (T) => T.until('.scene .stage3d', 60000).then(() => T.step(100));

/** Who are you, and the avatar maker: the youngest keep the travel clothes, the others choose. */
export async function setUp(T, age) {
  const type = (q, v) => T.game(([s, x]) => { const e = document.querySelector(s); e.value = x; e.dispatchEvent(new Event('input', { bubbles: true })); }, [q, v]), band = age <= 8 ? '5-8' : age <= 14 ? '9-14' : age <= 18 ? '15-18' : '18+';
  await T.until('[data-act=next]'); await T.shot('first-screen'); await T.click('[data-act=next]'); if (!(await T.text('.ob-msg')).includes('Still missing')) throw new Error('an empty page was accepted');
  await type('[aria-label=Nickname]', age % 2 ? 'Zed' : 'Sky'); await T.click(`[data-band="${band}"]`); await T.click(`[data-body=${age % 2 ? 'm' : 'f'}]`); await T.shot('who-are-you'); await T.click('[data-act=next]');
  await T.until('.av-view canvas'); await T.step(600); if (age > 8) { await T.click('[data-outfit=summer]'); await T.click('[data-group=bottom]'); await T.click('[data-colour="#4F6B45"]'); await T.click('[data-group=scarf]'); await T.click(`[data-shape=${age > 14 ? 'none' : 'scarf'}]`); } await T.step(700); await T.shot('hero'); await T.click('[data-act=done]');
}
export async function sayYes(T) {
  await T.until('.comic .comic-box.on');
  for (let i = 0; i < 14 && await T.has('.comic'); i++) { await T.step(1600); if (await T.has('[data-act=yes]')) { await T.shot('yes'); await T.click('[data-act=yes]'); } else if (await T.has('.comic [data-act=next]')) await T.click('.comic [data-act=next]'); }
  await T.when(() => window.__island.profile().step !== 'favour');
}
export async function crossOver(T, crash = true) {
  const M = T.p.mouse; await T.until('.c-chart svg'); await T.step(1200);
  const b = await T.game(() => { const r = document.querySelector('.c-chart svg').getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; }), at = (x, y) => [b[0] + (x / 8) * b[2], b[1] + (1 - y / 9) * b[3]];
  const draw = async (...way) => { await M.move(...at(...way[0])); await M.down(); for (const p of way.slice(1)) { await M.move(...at(...p), { steps: 14 }); await T.step(300); } await M.up(); await T.step(600); };
  if (crash) { await draw([2, 0.6], [3.6, 3.5]); await T.shot('rocks'); await T.press('[data-act=again]'); }
  await draw([2, 0.6], [2.1, 4.8], [4.9, 7.9]); await T.step(1600); await T.shot('course'); await T.press('[data-act=sail]');
  await T.step(9000); await T.shot('at-sea'); await T.until('.tiller', 120000); await T.step(1200); await T.shot('tiller');
  let n = 0; for (; n < 480 && await T.has('.tiller'); n++) {
    const k = await T.game(() => { const s = window.__island.scene().of.state; return ((s.best - s.head + 540) % 360) - 180; });
    await T.p.keyboard[k < -4 ? 'down' : 'up']('ArrowLeft'); await T.p.keyboard[k > 4 ? 'down' : 'up']('ArrowRight'); await T.step(250); if (n === 14) await T.shot('against-the-current');
  }
  await T.p.keyboard.up('ArrowLeft'); await T.p.keyboard.up('ArrowRight'); await T.when(() => window.__island.profile().step !== 'sea'); return { seconds: n / 4 };
}
/** From the pier to the door: most children tap the sign; `keys` walks there with the arrow keys, as on a computer. */
export async function shoreWalk(T, { keys = false } = {}) {
  await scene(T); await T.until('[data-do=pull-the-rope]'); await T.step(1200); await T.shot('landed'); const info = () => T.game(() => window.__island.scene().of.hud.stage.info().calls), calls = [await info()]; let pulls = 0;
  for (; pulls < 14 && await T.has('[data-do=pull-the-rope]'); pulls++) { await T.click('[data-do=pull-the-rope]'); await T.step(900); }
  await T.when(() => document.querySelector('.mt.on .mt-btn')); await T.shot('the-boat'); calls.push(await info()); await T.when(() => document.querySelector('.sc-goal.on')); await T.step(1800); await T.shot('find-the-house'); calls.push(await info());
  if (!keys) await T.press('[data-do=the-door].sc-pin');
  else for (let n = 0; n < 240 && await T.has('[data-do=the-door].sc-pin'); n++) { const a = await T.game(() => +(/-?\d+/.exec(document.querySelector('.sc-goal i').style.transform)?.[0] ?? 0)); for (const [k, on] of [['ArrowUp', Math.abs(a) < 60], ['ArrowLeft', a < -14], ['ArrowRight', a > 14]]) await T.p.keyboard[on ? 'down' : 'up'](k); await T.step(200); }
  for (const k of ['ArrowUp', 'ArrowLeft', 'ArrowRight']) await T.p.keyboard.up(k);
  await T.until('[data-do=push-the-door]'); await T.step(1200); await T.shot('door'); calls.push(await info());
  for (let k = 0; k < 3; k++) await T.press('[data-do=push-the-door]');
  await T.when(() => window.__island.profile().step === 'house'); return { calls: Math.max(...calls), pulls };
}
export async function night(T, { leave = false } = {}) {
  const go = (id) => T.press(`[data-do="${id}"].sc-pin`, 90000), pin = '[data-do="pot:saucepan"].sc-pin';
  await scene(T); await T.until('[data-do=window].sc-pin', 120000); await T.step(600); await T.shot('window-open'); await go('window');
  for (const [i, id] of ['stool', 'broom', 'rope'].entries()) { await T.until('[data-do="hold:rope"].sc-pin', 60000); if (!(await T.has(`[data-do="hold:${id}"].sc-pin`))) continue; if (!i) await T.shot('what-holds-it'); await go(`hold:${id}`); await go(`try:${id}`); await T.step(2400); await T.shot(`window-${id}`); }      // the stool slides, the broom falls, the rope holds
  await T.until(pin, 90000); await T.step(900); await T.shot('house-at-night'); const info = () => T.game(() => window.__island.scene().of.hud.stage.info().calls); let calls = await info();
  for (const [a, b] of [['saucepan', 'fast'], ['stewpot', 'steady'], ['bucket', 'slow']]) { await go(`pot:${a}`); await go(`drip:${b}`); }
  await T.until('[data-do=stove].sc-pin');
  if (leave) { await T.reload(); await scene(T); await T.until('[data-do=stove].sc-pin', 90000); }                     // the pots are still where they were put
  await go('stove'); for (const set of [['log'], ['grass'], ['grass', 'sticks', 'wetlog'], ['grass', 'sticks', 'log']]) { await T.until('[data-fuel=grass]', 60000); for (const f of set) await T.click(`[data-fuel=${f}]`); await T.click('[data-act=match]'); if (set.includes('wetlog')) { await T.step(2000); await T.shot('smoke'); } }
  await go('kettle'); await T.until('[data-do^="fill"].sc-pin'); await T.click('[data-do^="fill"].sc-pin'); await go('kettle:back'); await go('boil');
  await T.press('[data-act=off]'); await T.step(18500); await T.click('[data-act=off]'); await go('drink');                 // too early the first time, then a full minute of rolling water
  await go('carpet'); await T.step(1500); await go('hatch'); await T.until('[data-do=door].sc-pin', 90000); await T.shot('store'); calls = Math.max(calls, await info()); if (await T.has('[data-do=up].sc-pin')) throw new Error('up without food');
  await go('food:jar'); await T.step(1500); await T.shot('round-lid'); await go('door'); await T.step(3000); await T.shot('locked-door'); await go('food:potatoes'); await go('food:lentils'); await go('up'); await go('cook');
  for (const more of [1, 8, 3, 3]) {                                                                                 // too little water, too much, then right
    await T.when(() => document.querySelector('.mt.on [data-act=more]') || JSON.parse(localStorage.getItem('journey.story.v1')).night.eaten); if (!(await T.has('.mt.on [data-act=more]'))) break;
    for (let q = 0; q < more; q++) await T.game(() => document.querySelector('.mt.on [data-act=more]').click()); await T.click('.mt.on [data-act=go]'); await T.step(400);
  }
  await T.step(1500); await T.shot('at-the-table');
  await go('mattress'); await T.press('.sc-put', 60000); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).night.left); await T.shot('not-here'); await go('mattress'); await T.until('.sc-put', 60000); await T.step(300);                // too cold here: it lies there, and is taken again
  await T.game(() => window.__island.scene().of.inside.onTap({ x: -3.1, z: 0.4 })); await T.step(10000); await T.press('.sc-put'); await T.step(1500); await T.shot('dry-corner');
  await go('sleep');
  await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).night.beat === 'asleep'); return { night: (await story(T)).night, calls };
}
export async function morning(T) {
  const go = (id) => T.press(`[data-do="${id}"].sc-pin`, 90000);
  await T.until('[data-do="look:ball"].sc-pin', 90000); await T.shot('morning'); await go('look:photos'); await T.step(1500); await T.shot('only-dust'); await go('look:ball'); await T.step(3000); await T.shot('nail'); for (const b of ['recipes', 'plants', 'engine']) await go(`look:${b}`);
  await T.until('[data-do=letter].sc-pin', 60000); await T.shot('the-dog-found-it'); await go('letter');
  await T.until('[data-act=fold]', 30000); await T.step(9000); await T.shot('letter'); await T.click('[data-act=fold]');
  const two = '.mt.on .mt-btns .mt-btn + .mt-btn'; await T.until(two, 60000); await T.shot('two-questions'); await T.click(two);
  await T.until('[data-do=nail].sc-pin', 90000); return (await story(T)).morning;
}
/** Touch the empty nail: the night of long ago, with the lamp and the ball of stars. */
export async function memory(T, { look = true } = {}) {
  const go = (id) => T.press(`[data-do="${id}"].sc-pin`, 90000), set = (f) => T.game(`(${f})(window.__island.scene().of.set)`), M = T.p.mouse, { width: w, height: h } = T.p.viewportSize();
  await go('nail'); await T.until('[data-do=cousin].sc-pin', 90000); await T.shot('six-years-old'); const calls = await T.game(() => window.__island.scene().of.hud.stage.info().calls);
  if (look) { await go('window'); await T.step(5000); await T.shot('the-big-light'); }
  await go('cousin'); await T.when(() => document.querySelector('.mt.on')?.textContent.includes('only the wind'), 90000); await T.step(700); await T.shot('grandma'); await T.when(() => window.__island.scene().of.set.touching === 'lamp', 90000); await T.step(1800); await T.shot('the-lamp');
  for (let n = 0; n < 40 && await set((s) => s.touching === 'lamp'); n++) {                      // slide the light toward the ball, as a finger would
    const [a, b] = await set((s) => { const d = (x) => Math.atan2(Math.sin(x), Math.cos(x)); return [d(s.points.turn - s.toBall.turn) / 2.6, (s.toBall.tip - s.points.tip) / 2.6]; }), k = Math.min(1, 0.12 / Math.max(0.001, Math.hypot(a, b)));
    await M.move(w * 0.6, h * 0.62); await M.down(); for (let j = 1; j < 5; j++) { await M.move(w * 0.6 + (a * k * w * j) / 4, h * 0.62 - (b * k * w * j) / 4); await T.step(80); } await M.up(); await T.step(120); if (n === 2) await T.shot('light-goes-straight');
  }
  await T.when(() => window.__island.scene().of.set.touching === 'ball', 90000); await T.shot('stars'); const still = await set((s) => s.ball.stars.count);
  for (let n = 0; n < 60 && !(await T.has('.sc-put')); n++) { await M.move(w * 0.4, h * 0.5); await M.down(); for (let j = 1; j < 5; j++) { await M.move(w * (0.4 + 0.04 * j), h * 0.5); await T.step(60); } await M.up(); await T.step(900); if (n === 4) await T.shot('stars-travel'); }
  await T.step(1500); await T.shot('dance'); await T.click('.sc-put'); await T.until('[data-do=photo].sc-pin', 90000); await T.shot('twelve-years-later'); return { calls, still, riddle: (await story(T)).riddle };
}
export async function outOfTheHouse(T) { await T.press('[data-do=out].sc-pin', 90000); await T.when(() => window.__island.profile().step === 'free' && !window.__island.scene() && window.__island.view(), 90000); }
/** On the island: `hints` times the big button, then up to the tower alone, where the riddle falls into place and the notebook opens. */
export async function riddle(T, hints = 0) {
  const free = () => T.when(() => !window.__island.busy() && !document.querySelector('.mt.on:not(.note)') && document.querySelector('.is-job')?.textContent.includes('light'), 60000); await free(); await T.step(600); await T.shot('where-is-such-a-light');
  for (let i = 0; i < hints; i++) { await T.click('.is-job'); if (i === 1) { await T.until('[data-act=fold]', 30000); await T.step(600); await T.shot('the-old-photo'); await T.click('[data-act=fold]'); } if (i === 2) { await T.step(2600); await T.shot('the-dog-knows'); } await free(); }
  await T.game(() => window.__island.walkTo(15, 8)); await T.when(() => window.__island.busy(), 60000); await T.step(2300); await T.shot('the-big-lamp'); await T.until('[data-act=close-notebook]', 60000); await T.step(700); await T.shot('the-notebook'); const said = (await story(T)).riddle; await T.click('[data-act=close-notebook]'); await T.when(() => !window.__island.busy()); return said;
}
/** Later: into the old house again by a tap on it, the letter once more, the window shut with a push of the foot, and out. */
export async function visit(T) {
  const go = (id) => T.press(`[data-do="${id}"].sc-pin`, 90000), at = await T.game(() => window.__island.tileToScreen(12, 17)); await T.p.mouse.click(at.x, at.y);
  if (await T.has('[data-act=go-home]')) await T.click('[data-act=go-home]');
  await scene(T); await T.until('[data-do=letter].sc-pin', 60000); await T.step(1500); await T.shot('house-by-day'); await go('letter'); await T.until('[data-act=fold]', 30000); await T.click('[data-act=fold]');
  await go('window'); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).shut); await T.step(500); await T.shot('window-shut'); await T.until('[data-do=out].sc-pin', 60000); const windowGone = !(await T.has('[data-do=window].sc-pin')); await go('out');
  await T.when(() => !window.__island.scene() && window.__island.view()); await T.step(1500); await T.shot('outside-again'); return { windowGone, at: await T.game(() => window.__island.quest().at) };
}
