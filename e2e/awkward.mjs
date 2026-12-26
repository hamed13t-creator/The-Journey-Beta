// The awkward player: waits for minutes, taps signs in the middle of a question, taps the open sea, loses the network,
// deletes everything. Nothing may get stuck. Run after `BASE=/ npm run build`: node e2e/awkward.mjs   (ONLY=wake,supper PORT=4195)
import { serve, player, ok, failures } from './lib/play.mjs';
import { shoreWalk, visit } from './lib/opening.mjs';
import { door, evening } from './lib/firstday.mjs';
import { AFTER, NEXT, STORY, profile } from './lib/seeds.mjs';

const POTS = { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, BED = [-3.1, 0.4], MORNING = { woke: false, looked: [], read: false, called: false };
const night = (more) => ({ 'journey.story.v1': { v: 1, night: { beat: 'needs', pots: POTS, bed: BED, fire: true, stove: ['log'], kettle: 'safe', drunk: true, eaten: true, lentils: true, ...more }, morning: MORNING } });
const saved = (T, key) => T.game((k) => JSON.parse(localStorage.getItem(k) ?? 'null'), key), pins = (T) => T.game(() => document.querySelectorAll('.sc-pin').length), text = (T) => T.text('.mt.on .mt-text');
const hero = (T) => T.game(() => { const a = window.__island.scene().of.inside.hero.at; return [a.x, a.z]; });
/** Through the question for grown-ups, into their pages. */
async function grownUps(T, open) {
  const W = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']; await T.click(open); await T.until('.ob-card input[type=number]');
  const m = (await T.game(() => [...document.querySelectorAll('.ob-card')].at(-1).textContent)).match(/(\w+) times (\w+)/), at = (w) => W.findIndex((q) => w.toLowerCase().endsWith(q));
  await T.game((n) => { const card = [...document.querySelectorAll('.ob-card')].at(-1), i = card.querySelector('input[type=number]'); i.value = n; i.dispatchEvent(new Event('input', { bubbles: true })); [...card.querySelectorAll('button')].find((b) => /Open/.test(b.textContent)).click(); }, String(at(m[1]) * at(m[2]))); await T.step(300);
}

const RUNS = {
  /** Sleeps, and then does not answer the first line of the morning for two minutes. */
  wake: [profile(13, 'house'), night({ beat: 'bed' }), async (T, n) => {
    await T.press('[data-do=sleep].sc-pin', 60000); await T.when(() => /rain has stopped/.test(document.querySelector('.mt.on .mt-text')?.textContent ?? ''), 60000); await T.step(120000);
    ok(/rain has stopped/.test(await text(T)) && await T.has('.mt.on .mt-btn') && !(await pins(T)), `${n}: after two quiet minutes the first line of the morning still waits`); await T.game(() => document.querySelector('.sc-need').click()); await T.step(500);
    ok(/rain has stopped/.test(await text(T)), `${n}: a tap on the list does not take it away`); await T.until('[data-do="look:photos"].sc-pin', 60000); ok((await saved(T, 'journey.story.v1')).morning.woke, `${n}: the hero is awake and the morning is saved`);
    const a = await hero(T); let most = 0; for (const k of ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown']) { await T.p.keyboard.down(k); await T.step(900); await T.p.keyboard.up(k); const b = await hero(T); most = Math.max(most, Math.hypot(b[0] - a[0], b[1] - a[1])); }
    ok(most > 0.4, `${n}: the arrows move the hero away from the bed (${most.toFixed(1)} m)`);
  }],
  /** A child of 9 who does not read alone gets the easy words, so three cups are right. */
  supper: [profile(9, 'house', { readsAlone: 'no' }), night({ window: 'tied', below: 'open', door: true, eaten: false, bed: null }), async (T, n) => {
    await T.press('[data-do=cook].sc-pin', 60000); await T.until('.mt.on [data-act=more]', 30000); await T.game(() => document.querySelector('[data-need=food]').click()); await T.step(3000);
    ok(await T.has('.mt.on [data-act=go]'), `${n}: a tap on a sign leaves the question where it is`); await T.click('.mt.on [data-act=more]'); await T.click('.mt.on [data-act=more]'); await T.click('.mt.on [data-act=go]');
    await T.when(() => /Mmm/.test(document.querySelector('.mt.on .mt-text')?.textContent ?? ''), 20000).catch(() => {}); ok(/Mmm!.*three cups/.test(await text(T)), `${n}: three cups of water for one cup of lentils is right ("${await text(T)}")`);
  }],
  /** The picture is slow while the boat comes in: it gets lighter, and the scene goes on. */
  slow: [profile(13, 'shore'), { 'journey.look': 'auto' }, async (T, n) => {
    await T.until('[data-do=pull-the-rope]'); const light = await T.game(() => window.__island.scene().of.hud.stage.info().light); await shoreWalk(T);
    ok((await T.game(() => window.__island.profile().step)) === 'house', `${n}: the evening on the shore goes on to its end`); ok(light, `${n}: the picture got lighter by itself`);
  }],
  /** Nobody touches anything for minutes; then somebody walks into the sea and away into the dark. */
  lostshore: [profile(8, 'shore'), {}, async (T, n) => {
    const at = () => T.game(() => { const b = window.__island.scene().of.isle.body; return [b.x, b.z, b.y]; }); await T.until('[data-do=pull-the-rope]'); await T.step(60000); ok(await T.has('[data-do=pull-the-rope]'), `${n}: after a quiet minute the boat still waits on its rope`);
    for (let k = 0; k < 14 && await T.has('[data-do=pull-the-rope]'); k++) { await T.click('[data-do=pull-the-rope]'); await T.step(900); } await T.when(() => document.querySelector('.sc-goal.on')); await T.step(24000);
    ok(/arrow/.test(await T.text('.mt.on .mt-text')), `${n}: who stands still gets help ("${await T.text('.mt.on .mt-text')}")`); ok(await T.game(() => { const o = window.__island.scene().of.isle, d = o.pal.dog.at; return Math.hypot(d.x - o.body.x, d.z - o.body.z) > 3; }), `${n}: and the dog ran ahead to show the way`);
    for (const [k, name, ms] of [['ArrowDown', 'the sea', 9000], ['ArrowUp', 'the hill', 9000], ['ArrowLeft', 'the west', 15000], ['ArrowRight', 'the east', 25000]]) { await T.p.keyboard.down(k); await T.step(ms); await T.p.keyboard.up(k); const [x, z, y] = await at(); ok(Math.hypot(x + 30, z - 83) < 41 && y > -1, `${n}: running into ${name} ends at ${x.toFixed(0)}, ${z.toFixed(0)}, height ${y.toFixed(1)}`); }
for (const [x, z] of [[-95, 83], [30, 83]]) { await T.game((p) => { void window.__island.scene().of.isle.walk([p]); }, { x, z }); await T.step(16000); const a = await at(); ok(Math.hypot(a[0] + 30, a[1] - 83) < 40.5, `${n}: tonight the way to ${x}, ${z} ends in the dark at ${a[0].toFixed(0)}, ${a[1].toFixed(0)}`); }
    for (let k = 0; k < 3 && !(await T.has('[data-do=push-the-door]')); k++) { await T.press('[data-act=goal]'); await T.step(16000); } await T.until('[data-do=push-the-door]'); ok(true, `${n}: a tap on the arrow leads to the door, also from there`);
  }],
  /** The network goes away before the next part was loaded. */
  lost: [profile(10, 'favour'), {}, async (T, n) => {
    ok(await T.has('[data-act=try-again]'), `${n}: a part that does not arrive says so`); await T.p.unroute('**/favour-*.js'); await T.p.evaluate(() => document.querySelector('[data-act=try-again]').click()); await T.p.waitForTimeout(1500); await T.p.waitForFunction(() => window.__island, null, { timeout: 20000, polling: 200 });
    await T.until('.comic .comic-box.on', 30000); ok(true, `${n}: "Try again" opens it`);
  }],
  /** Taps far out at sea; the sound off in the rain; everything deleted while the game still saves. */
  parent: [profile(9, 'house'), night({ eaten: false }), async (T, n) => {
    await T.until('.sc-pin', 60000); await T.step(500); const beds = () => T.game(() => window.__island.scene().of.hud.air.beds.size), before = await beds(); await grownUps(T, '.sc-menu');
    const box = (i) => T.game((k) => document.querySelectorAll('.ob-check input')[k].click(), i); await box(1); await T.step(500); ok(before > 1 && (await beds()) === 0, `${n}: sound off: the rain, the wind and the fire are silent (${before} were playing)`); await box(1); await T.step(300); ok((await beds()) === before, `${n}: sound on: they are back`);
    await T.game(() => { const keep = localStorage.getItem('journey.profile.v3'); addEventListener('beforeunload', () => localStorage.setItem('journey.profile.v3', keep)); const del = () => document.querySelector('.ob-btn.danger').click(); del(); del(); }); await T.p.waitForTimeout(1500); await T.p.waitForFunction(() => window.__island, null, { timeout: 20000, polling: 200 });
    const p = await T.game(() => window.__island.profile()); ok(p.step === 'profile' && !p.nickname && !p.band, `${n}: deleted is deleted, also when the game saves at the last moment`);
  }],
  /** A finger on a phone: the game answers when it lands, not when it leaves, and only once. The mattress never stays in the hands. */
  finger: [profile(9, 'house'), night({ bed: null }), async (T, n) => {
    const cdp = await T.p.context().newCDPSession(T.p), touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] }), middle = (q) => T.game((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, q), carried = () => saved(T, 'journey.story.v1').then((s) => s.night);
    await T.until('.sc-pin', 60000); await T.p.touchscreen.tap(...(await middle('.sc-need'))); await T.step(300);          // the first tap wakes the sound
    await T.press('[data-do=mattress].sc-pin', 60000); await T.until('.sc-put', 60000); await T.step(200); const at = await middle('.sc-put');
    await touch('touchStart', ...at); await T.step(60); ok(!(await T.has('.sc-put')), `${n}: the button answers while the finger is still down`); await T.step(900); await touch('touchEnd'); await T.step(6000);
    let s = await carried(); ok(s.left && !s.bed, `${n}: in the cold room the mattress lies on the floor, out of the hands`); await T.until('[data-do=mattress].sc-pin', 60000);
    await T.reload(); await T.until('[data-do=mattress].sc-pin', 60000); s = await carried(); ok(!!s.left && await T.game((l) => { const m = window.__island.scene().of.inside.mattress.position; return Math.hypot(m.x - l[0], m.z - l[1]) < 0.3; }, s.left), `${n}: it is still there after closing the game`);
    await T.press('[data-do=mattress].sc-pin', 60000); await T.until('.sc-put', 60000); await T.game(() => window.__island.scene().of.inside.onTap({ x: -3.1, z: 0.4 })); await T.step(10000); await T.press('.sc-put'); await T.step(1500); ok(!!(await carried()).bed, `${n}: and it can be taken again to the stove`); await T.until('[data-do=sleep].sc-pin', 60000); ok(true, `${n}: with the bed as the last thing the hero can sleep`);
  }],
  /** The game is closed with the rope in the hands, and again down in the store with the food but before the door was seen. */
  store: [profile(10, 'house'), night({ window: 'stuck', pots: {}, bed: null, fire: false, kettle: 'empty', drunk: false, eaten: false, lentils: false }), async (T, n) => {
    const state = () => saved(T, 'journey.story.v1').then((s) => s.night), go = (id) => T.press(`[data-do="${id}"].sc-pin`, 60000);
    await go('hold:rope'); await T.until('[data-do="try:rope"].sc-pin', 60000); await T.reload(); await T.until('[data-do="hold:rope"].sc-pin', 60000); ok((await state()).window === 'stuck', `${n}: the rope hangs on its nail again, and the window still waits`); await go('hold:rope'); await go('try:rope'); await T.until('[data-do="pot:bucket"].sc-pin', 60000); ok((await state()).window === 'tied', `${n}: and now it holds`);
  }],
  below: [profile(10, 'house'), night({ window: 'tied', below: 'open', door: false, bed: null, eaten: false, lentils: false }), async (T, n) => {
    const state = () => saved(T, 'journey.story.v1').then((s) => s.night), go = (id) => T.press(`[data-do="${id}"].sc-pin`, 60000);
    await go('hatch'); await go('food:lentils'); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).night.lentils, 30000); await T.until('[data-do=door].sc-pin', 30000); ok(!(await T.has('[data-do=up].sc-pin')) && await T.has('[data-do=door].sc-pin'), `${n}: with the food in the hands there is still the door to see`);
    await T.reload(); await T.until('[data-do=hatch].sc-pin', 60000); ok(!(await T.has('[data-do=cook].sc-pin')) && (await state()).lentils, `${n}: closed in the store, the game opens in the kitchen, and the way down is still there`);
    await go('hatch'); await T.until('[data-do=door].sc-pin', 60000); ok(!(await T.has('[data-do="food:jar"].sc-pin')), `${n}: nobody has to look for food twice`); await T.step(30000); await go('door'); await go('up'); await T.until('[data-do=cook].sc-pin', 60000); ok((await state()).door, `${n}: after the door the supper can be cooked`);
    const a = await hero(T); await T.p.keyboard.down('ArrowRight'); await T.step(700); await T.p.keyboard.up('ArrowRight'); const b = await hero(T); ok(Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.3, `${n}: and the arrows move the hero in the kitchen again`);
  }],
  /** The morning: closed again when four places were searched, before the letter, and in the middle of the call. */
  morning: [profile(13, 'house'), { 'journey.story.v1': { v: 1, night: { beat: 'asleep', window: 'tied', below: 'open', door: true, pots: POTS, bed: BED, fire: true, stove: ['log'], kettle: 'safe', drunk: true, eaten: true, lentils: true }, morning: { woke: true, looked: ['recipes', 'plants', 'engine', 'photos'], read: false, called: false } } }, async (T, n) => {
    const state = () => saved(T, 'journey.story.v1').then((s) => s.morning), go = (id) => T.press(`[data-do="${id}"].sc-pin`, 60000), two = '.mt.on .mt-btns .mt-btn + .mt-btn';
    await go('look:ball'); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).morning.looked.length === 5, 30000); await T.reload(); await T.until('[data-do=letter].sc-pin', 60000); ok(!(await T.has('[data-do^=look].sc-pin')), `${n}: after closing the game nothing is searched twice, and the dog still waits at the bed`);
    await go('letter'); await T.until('[data-act=fold]', 60000); await T.step(3000); await T.click('[data-act=fold]'); await T.until(two, 60000); ok((await state()).read && !(await state()).called, `${n}: the letter was read, and the call has begun`);
    await T.reload(); await T.until(two, 90000); await T.click(two); await T.until('[data-do=nail].sc-pin', 90000); ok((await state()).called && await T.has('[data-do=out].sc-pin'), `${n}: closed in the middle of the call, the radio calls again, and then every way is open`);
  }],
  /** The first day: stands still, wanders off, falls into the sea, and closes the game after the hard work at the door. */
  quietday: [profile(8, 'day'), { 'journey.story.v1': STORY }, async (T, n) => {
    const at = () => T.game(() => { const b = window.__island.scene().of.isle.body; return [b.x, b.z, b.y]; }), day = async () => (await saved(T, 'journey.story.v1')).day ?? 0; await T.until('[data-do=the-tower].sc-pin', 60000); await T.step(24000);
    ok(/arrow|only have to walk/.test(await T.text('.mt.on .mt-text')), `${n}: who stands still gets help ("${await T.text('.mt.on .mt-text')}")`); ok(await T.game(() => { const o = window.__island.scene().of.isle, d = o.pal.dog.at; return Math.hypot(d.x - o.body.x, d.z - o.body.z) > 3; }), `${n}: and the dog ran ahead`);
    for (const [x, z, name] of [[0, 60, 'the field'], [-32, 0, 'the mountain'], [-32, 60, 'the wall of the house'], [-50, 100, 'the sea']]) { await T.game((p) => { void window.__island.scene().of.isle.walk([p]); }, { x, z }); await T.step(15000); const a = await at(), c = await T.game(() => { const p = window.__island.scene().of.isle.camera.position; return [p.x, p.z]; }); ok(Math.hypot(a[0] + 58, a[1] - 96) < 83 && a[2] > -1 && !(Math.abs(c[0] + 32) < 5.1 && Math.abs(c[1] - 60) < 4.1), `${n}: going to ${name} ends at ${a[0].toFixed(0)}, ${a[1].toFixed(0)}, height ${a[2].toFixed(1)}, and the camera stays out of the house`); }
    for (let k = 0; k < 4 && !(await T.has('[data-do=pull-the-door]')); k++) { if (await T.has('[data-act=goal]')) await T.press('[data-act=goal]'); await T.step(16000); } await T.until('[data-do=pull-the-door]'); ok(true, `${n}: a tap on the arrow leads to the tower, also from there`);
    await T.click('[data-do=pull-the-door]'); await T.step(1500); await T.reload(); await T.until('[data-do=the-tower].sc-pin', 60000); ok(await day() === 0, `${n}: closed before the door was open, the day begins again at the house`); await T.press('[data-do=the-tower].sc-pin'); await door(T); await T.until('[data-do=stairs].sc-pin', 60000); ok(await day() === 1, `${n}: the open door is saved`);
    await T.reload(); await T.until('[data-do=stairs].sc-pin', 60000); ok(true, `${n}: and who comes back stands in the tower`);
  }],
  /** With both arms full: jumps, falls into the water, and still brings the boards up. */
  porter: [profile(13, 'day'), { 'journey.story.v1': { ...STORY, riddle: 'understood', day: 3, done: ['workshop'] } }, async (T, n) => {
    const arms = () => T.game(() => window.__island.scene().of.isle.pose); await T.until('[data-do=the-tower].sc-pin', 60000); ok(await arms() === 'carry', `${n}: the boards are in both arms`); for (let k = 0; k < 3; k++) { await T.p.keyboard.press('Space'); await T.step(900); } ok(await arms() === 'carry', `${n}: also after a jump`);
    await T.game(() => { void window.__island.scene().of.isle.walk([{ x: -40, z: 92 }]); }); await T.step(20000); ok(await arms() === 'carry', `${n}: and after a bath`); await T.shot('wet-boards'); await grownUps(T, '.sc-menu'); await T.game(() => document.querySelectorAll('.ob-check input')[0].click()); await T.game(() => [...document.querySelectorAll('.ob-card button')].find((b) => /Back|Close|Done/.test(b.textContent))?.click()); await T.step(400); await T.press('[data-do=the-tower].sc-pin'); await T.until('[data-do=boards].sc-pin', 120000); ok(await T.game(() => window.__island.scene().mentor.voice === false), `${n}: they arrive in the tower, and the voice that was switched off stays off`);
  }],
  /** The map with a finger and with the arrow keys; closed in the middle, it is unfolded again. */
  chart: [profile(13, 'day'), { 'journey.story.v1': { ...STORY, riddle: 'understood', day: 4, done: ['workshop'], tower: 1 } }, async (T, n) => {
    const turn = () => T.game(() => parseFloat(document.querySelector('.ch-sheet').style.getPropertyValue('--turn'))), up = async () => { for (let i = 0; i < 3; i++) await T.press('.sc-act[data-do=switch]', 60000); await T.press('[data-do=the-railing].sc-pin', 60000); await T.until('.chart.on [data-act=fits]', 90000); await T.step(900); };
    await up(); const a = await turn(), b = await T.game(() => { const r = document.querySelector('.ch-sheet').parentElement.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, Math.min(r.width, r.height) * 0.3]; }); await T.p.mouse.move(b[0] + b[2], b[1]); await T.p.mouse.down(); await T.p.mouse.move(b[0], b[1] + b[2], { steps: 8 }); await T.p.mouse.up(); const c = await turn(); ok(Math.abs(((c - a - 90 + 540) % 360) - 180) < 8, `${n}: a quarter turn of the finger is a quarter turn of the paper (${a.toFixed(0)} to ${c.toFixed(0)})`);
    await T.reload(); await up(); for (let i = 0; i < 80 && Math.abs((((await turn()) + 34 + 540) % 360) - 180) > 6; i++) await T.p.keyboard.press('ArrowRight'); await T.click('[data-act=fits]'); await T.until('.ch-pin', 30000); ok(true, `${n}: the arrow keys turn it until it fits, also after closing the game`); ok(!(await T.has('.chart [data-act=fold]:not([hidden])')), `${n}: it stays open until some places were looked at`);
    const over = await T.game(() => { const r = [...document.querySelectorAll('.ch-pin')].map((e) => e.getBoundingClientRect()); let least = 999; r.forEach((p, i) => r.slice(i + 1).forEach((q) => { least = Math.min(least, Math.hypot(p.x - q.x, p.y - q.y) - p.width); })); return least; }); ok(over > -6, `${n}: every sign on the map can be touched (${over.toFixed(0)} px between the nearest two)`);
    for (const id of ['well', 'salt', 'wood']) { await T.click(`[data-place=${id}]`); await T.step(1500); } await T.click('.chart [data-act=north]'); await T.step(1200); await T.click('.chart [data-act=fold]'); await T.until('[data-take=roof]', 60000); ok(!(await T.has('.chart.on')), `${n}: folded, and the clouds come`);
  }],
  /** Closed in the rain after the roof: the roof stays done. A save from before this day was built also finds its way. */
  secondnight: [profile(9, 'day'), { 'journey.story.v1': { ...NEXT, day: 6, done: ['roof', 'workshop'] } }, async (T, n) => {
    await T.until('[data-do=radio].sc-pin', 60000); await T.press('[data-do=radio].sc-pin'); await T.step(1500); await T.reload(); await T.until('[data-do=radio].sc-pin', 60000); ok(true, `${n}: closed in the middle of the call, the radio waits again, and nobody climbs on the roof twice`); await evening(T); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).day === 7, 60000); await T.until('.chart.on [data-place=well]', 90000); ok((await T.game(() => window.__island.profile().step)) === 'day', `${n}: the first day is over, and the second one begins without a break`);
  }],
  /** The night of the stars with a finger and with keys: looks around, takes the right star at once, closes the game, and draws the line by hand. */
  stars: [profile(14, 'day'), { 'journey.story.v1': { ...NEXT, day: 10, done: ['roof', 'workshop', 'well'] } }, async (T, n) => {
    const on = async () => { await T.press('.sc-act[data-do=light]', 90000); await T.until('.st-layer.on [data-star=polaris]', 90000); await T.step(600); }, at = () => T.game(() => { const r = document.querySelector('[data-star=polaris]').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; });
    await on(); await T.reload(); await on(); ok(true, `${n}: closed under the stars, the evening begins again`); const a = await at(); await T.p.mouse.move(150, 300); await T.p.mouse.down(); await T.p.mouse.move(150, 360, { steps: 6 }); await T.step(200); const v = await at(); await T.p.mouse.move(250, 360, { steps: 6 }); await T.p.mouse.up(); await T.step(200); const b = await at(); ok(b[0] - v[0] > 60 && v[1] - a[1] > 40, `${n}: the sky follows the finger (${(b[0] - v[0]).toFixed(0)}, ${(v[1] - a[1]).toFixed(0)} px)`);
    for (let i = 0; i < 4; i++) await T.p.keyboard.press('ArrowLeft'); await T.step(200); const e = await at(); for (let i = 0; i < 9; i++) await T.p.keyboard.press('ArrowRight'); await T.step(200); const c = await at(); ok(e[0] > b[0] + 40 && c[0] < b[0] - 40, `${n}: the arrow keys turn the head`); const seen = await T.game(() => { let k = 0, all = 0; for (const e of document.querySelectorAll('.st-star')) { if (e.style.visibility === 'hidden') continue; const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2; if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) continue; all++; const top = document.elementFromPoint(x, y); if (top?.closest('.st-star')) k++; } return [k, all]; }); ok(seen[0] >= seen[1] - 2 && seen[1] > 6, `${n}: ${seen[0]} of ${seen[1]} stars can be touched`);
    await T.p.mouse.move(...c); await T.p.mouse.down(); await T.p.mouse.move(c[0] - 60, c[1] + 10, { steps: 5 }); await T.p.mouse.up(); await T.step(400); ok(await T.has('.st-layer.on [data-star=polaris]'), `${n}: pulling at a star does not choose it`); const d = await at(); await T.p.mouse.click(...d); await T.when(() => /has not moved/.test(document.querySelector('.mt.on')?.textContent ?? ''), 60000); ok(true, `${n}: the pole star, at the first try`); await T.until('.chart.on [data-act=drawn]', 120000); await T.step(900); await T.shot('a-line');
    const deg = () => T.game(() => +document.querySelector('.ch-line').dataset.deg), foot = await T.game(() => { const s = document.querySelector('.ch-sheet').getBoundingClientRect(), l = document.querySelector('.ch-line'); return [s.x + (parseFloat(l.style.left) / 100) * s.width, s.y + (parseFloat(l.style.top) / 100) * s.height]; }); await T.p.mouse.move(foot[0] - 20, foot[1] - 60); await T.p.mouse.down(); await T.p.mouse.move(foot[0] + 60, foot[1] - 80, { steps: 8 }); await T.p.mouse.up(); ok(Math.abs((await deg()) - 37) < 4, `${n}: the line follows the finger (${await deg()} degrees)`);
    await T.click('.chart [data-act=drawn]'); await T.step(200); ok(/right/.test(await T.text('.ch-words')), `${n}: too far to the right, and it says so`); for (let i = 0; i < 60 && (await deg()) > 16; i++) await T.p.keyboard.press('ArrowLeft'); await T.click('.chart [data-act=drawn]'); await T.press('.chart [data-act=fold]', 60000); await T.until('.sc-act[data-do=pull-the-rope]', 120000); const s = await saved(T, 'journey.story.v1'); ok(s.day === 11 && s.done.includes('tower'), `${n}: the light is kept, and the next morning begins at the broken boat`);
  }],
  /** Closed at the open cupboard: the bulb stays new, and only this part begins again. */
  cupboard: [profile(8, 'day'), { 'journey.story.v1': { ...NEXT, day: 9, done: ['roof', 'workshop', 'well'] } }, async (T, n) => {
    for (const id of ['radio', 'run', 'stand', 'main', 'box']) await T.press(`[data-do=${id}].sc-pin`, 120000); await T.until('[data-act=keep]', 90000); await T.reload(); await T.until('[data-do=radio].sc-pin', 90000); ok(await T.game(() => window.__island.scene().of.set.lamp.fresh.visible), `${n}: the new bulb is still in`); await T.step(130000); ok(await T.has('[data-do=radio].sc-pin'), `${n}: after two quiet minutes the radio still waits`);
  }],
  /** At the tiller: straight into the wind, into the rocks, out to the open sea, closed on the way, and home by the arrow keys. */
  sailor: [profile(14, 'day'), { 'journey.story.v1': { ...NEXT, day: 12, done: [...NEXT.done, 'well'] } }, async (T, n) => {
    const boat = () => T.game(() => { const { hero } = window.__island.scene().of.isle; return [hero.at.x, hero.at.z]; }), told = () => T.text('.mt.on .mt-text'); await T.until('.sailing .sc-goal.on', 60000); await T.step(1500); await T.p.keyboard.down('ArrowRight'); let rocks = false; for (let i = 0; i < 160 && !rocks; i++) { await T.step(250); rocks = /[Rr]ocks/.test(await told()); } await T.p.keyboard.up('ArrowRight'); ok(rocks, `${n}: the boat stops at the rocks, and nothing is lost`);
    const a = await boat(); await T.step(6000); const b = await boat(); ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 3, `${n}: she comes free by herself`); await T.reload(); await T.until('.sailing .sc-goal.on', 60000); ok((await saved(T, 'journey.story.v1')).day === 12, `${n}: closed at sea, she starts again in the bay, and the boat stays repaired`);
    await T.step(100000); const c = await boat(); ok(Math.abs(c[0]) < 176 && Math.abs(c[1]) < 240, `${n}: nobody at the tiller for a long time, and the boat is still near the island (${c.map((v) => v.toFixed(0))})`); await T.shot('nobody-steers');
  }],
  /** The posts in another order, the paper with the button instead of a finger, and closed with the pencil in the hand. */
  pencil: [profile(12, 'day'), { 'journey.story.v1': { ...NEXT, day: 14, done: [...NEXT.done, 'well'] } }, async (T, n) => {
    const toPaper = async () => { for (let i = 0; i < 5; i++) await T.press('.sc-act[data-do=dig]', 90000); await T.until('.rb.on [data-act=rub]', 60000); await T.step(500); }; await toPaper(); for (let i = 0; i < 3; i++) await T.click('.rb [data-act=rub]'); await T.reload(); await toPaper(); let k = 0; while (!(await T.has('.rb [data-act=see]')) && k < 20) { await T.click('.rb [data-act=rub]'); k++; } ok(k > 4 && k < 20, `${n}: ${k} pushes on the button draw it too`);
    await T.click('.rb [data-act=see]'); await T.step(900); const fits = await T.game(() => [...document.querySelectorAll('.rb-sheet, .rb-words, .rb button')].every((e) => { const r = e.getBoundingClientRect(); return r.top > -6 && r.bottom < innerHeight + 6 && r.left > -6 && r.right < innerWidth + 6; })); ok(fits, `${n}: both pictures, the words and the button are on the screen`); await T.click('.rb [data-act=fold]'); await T.when(() => JSON.parse(localStorage.getItem('journey.story.v1')).day === 15, 120000); await T.reload(); await T.until('[data-do=radio].sc-pin', 90000); ok(true, `${n}: closed after the way home, the radio waits`);
  }],
  /** Somebody who already lived on the open island before the third day was built: the north first, and then the free days. */
  northwaits: [profile(11, 'free'), { 'journey.story.v1': { ...AFTER, day: 11 } }, async (T, n) => {
    await T.until('.sc-act[data-do=pull-the-rope]', 90000); ok(true, `${n}: the broken boat comes first`); await T.game(() => { const s = JSON.parse(localStorage.getItem('journey.story.v1')); localStorage.setItem('journey.story.v1', JSON.stringify({ ...s, day: 15 })); }); await T.reload(); await T.press('[data-do=radio].sc-pin', 90000); await T.press('.th-end [data-act=end]', 120000);
    await T.until('.wander:not(.busy) .sc-goal.on', 120000); ok((await saved(T, 'journey.story.v1')).day === 16, `${n}: and then the island belongs to the player`); await T.reload(); await T.until('.wander:not(.busy) .sc-goal.on', 90000); ok((await T.game(() => window.__island.profile().step)) === 'free', `${n}: also the next time`);
  }],
  /** The older open island of somebody who finished an older story: it stays as it is, and its house has rooms. */
  olderisland: [profile(10, 'free'), { 'journey.story.v1': AFTER }, async (T, n) => {
    await T.when(() => window.__island.view()); await T.step(800); for (let i = 0; i < 12; i++) { await T.next(); await T.step(250); } const h = await visit(T); ok(h.windowGone && h.at === 18 * 40 + 12, `${n}: into the house by day, and out again at the door`); ok(!(await T.game(() => window.__island.busy())), `${n}: the island is free to play`);
  }],
  oldsave: [profile(10, 'free'), { 'journey.story.v1': { ...STORY, day: undefined, hints: 2 } }, async (T, n) => {
    await T.until('[data-do=the-tower].sc-pin', 90000); ok((await T.game(() => window.__island.profile().step)) === 'day', `${n}: who was looking for the light on the old island now walks to it`);
  }],
  /** Other clothes in the middle of the game. */
  clothes: [profile(13, 'free', { look: { body: 'm', top: 'ranger', tc: '#245F6B', extra: 'backpack' } }), { 'journey.story.v1': AFTER }, async (T, n) => {
    await T.when(() => window.__island.view()); await T.step(800); for (let i = 0; i < 12; i++) { await T.next(); await T.step(250); } const look = () => T.game(() => window.__island.profile().look), wearNow = () => T.click('[aria-label="My clothes"]').then(() => T.until('.av-view canvas'));
    await wearNow(); ok(await T.game(() => document.querySelector('[data-outfit=traveller]') && !window.__island.v3()), `${n}: the island rests while the hero is dressed`); await T.click('[data-outfit=sailor]'); await T.click('[data-act=back]'); await T.when(() => window.__island.view()); ok((await look()).top === 'ranger', `${n}: "Back" changes nothing`);
    await wearNow(); await T.click('[data-outfit=summer]'); await T.click('[data-group=scarf]'); await T.click('[data-shape=scarf]'); await T.step(500); await T.shot('dressed'); await T.click('[data-act=done]'); await T.when(() => window.__island.view()); const l = await look(); ok(l.top === 'tee' && l.bottom === 'shorts' && l.neck === 'scarf', `${n}: the new clothes are saved`); await T.step(1200); await T.shot('on-the-island');
  }],
  sea: [profile(9, 'free'), { 'journey.story.v1': AFTER, 'journey.quest.v2': { v: 1, fog: '1'.repeat(1600), finds: [], at: 18 * 40 + 12, shelter: 1, fireLit: true, boiled: true, tools: 0, food: 0, fedDay: 1 } }, async (T, n) => {
    await T.when(() => window.__island.view()); await T.step(800); const at = () => T.game(() => window.__island.quest().at), a = await at(); for (const [x, z] of [[-5, 11], [44, 20], [12, 45], [0, 0]]) { await T.game(([i, k]) => window.__island.v3().ev.tapTile(i, k), [x, z]); await T.step(2500); }
    ok((await at()) === a, `${n}: a tap on the open sea does not send the hero across the island`); await T.click('.is-job'); for (let i = 0; i < 40; i++) { await T.step(250); await T.next(); } ok(!T.said.some((t) => /hut is dry/.test(t)), `${n}: nobody speaks of a hut that was not built`);
  }],
};

const only = process.env.ONLY?.split(','), S = await serve(Number(process.env.PORT) || 4195);
for (const [name, [who, seed, play]] of Object.entries(RUNS)) {
  if (only && !only.includes(name)) continue;
  const t0 = Date.now(), T = await player(S.browser, S.url, { size: [390, 844], tag: name, seed: { 'journey.profile.v3': who, ...seed }, before: name === 'lost' ? (p) => p.route('**/favour-*.js', (r) => r.abort()) : null });
  try { if (name === 'lost') await T.step(1500); await play(T, name); } catch (e) { ok(false, `${name}: ${e.message}`); await T.shot('failed').catch(() => {}); }
  const bad = T.errors.filter((e) => name !== 'lost' || !/favour|ERR_FAILED/.test(e)); ok(!bad.length, `${name}: no errors on the page ${bad.slice(0, 3).join(' | ')}`); console.log(`     ${name}: ${((Date.now() - t0) / 1000).toFixed(0)} s`); await T.close();
}
await S.close(); process.exit(failures() ? 1 : 0);
