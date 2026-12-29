/** The workshop, played: light and order, a rusty saw, boards that are measured twice, and a step on which nothing rolls away. */
import * as THREE from 'three';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { Gauge, holdUntil } from '../../stage/hands';
import { Play, type PlayCtx } from '../../stage/play';
import { viewOf } from '../../terrain/vista';
import { hear } from '../../stage/sound';
import type { Place } from '../../stage/place';
import { BOARD, BROKEN, GOING, KERF, RISE, STEEP, STEP, TOOLS, fits, rest, rolled, rolls, stepsFrom, type ToolId } from './rules';
import { BENCH, GOGGLES, LIES, SLOT, SPARE, Shed, WINDOW, WORK } from './shed';
import { Tape } from './tape';

export async function playWorkshop(ctx: PlayCtx, onOpen: (p: Play<Place>) => void): Promise<boolean> {
  const s = new Shed(ctx.look, await viewOf('shop', ctx.look)), p = new Play(ctx, s, 'wood'), { mentor } = p.hud, sign = new Gauge(p), dog = ctx.dog; onOpen(p);
  const TABLE = { x: -0.5, y: 1.0, z: 0.35, dist: 3.7, yaw: 0.12, pitch: 0.42, low: 0.3 }, WALL = { x: 0, y: 1.3, z: -1.9, dist: 5.2, yaw: 0.06, pitch: 0.12 }, STAIR = { x: 0.15, y: 1.2, z: 0.4, dist: 2.9, yaw: 0.05, pitch: 0.42, low: 0.05 }, at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

  /* ---- light ---- */
  p.hud.air.set({ wind: 0.15, birds: 0.25 }); await p.hud.dim(true, 0); void p.hud.dim(false, 1100); await p.wait(1.2); hear.creak(0.6);
  await p.say('hero', p.by('It is so dark in here!', '"Every tool on its own nail", Adam always said. I cannot even see the nails.')); mentor.hide();
  let bright: () => void = () => {}; const day = new Promise<void>((r) => { bright = r; }); p.list = () => [{ id: 'window', icon: '🪟', label: 'Push the shutters open', x: WINDOW.x + 0.15, y: 1.5, z: WINDOW.z, stand: [WINDOW.x + 0.85, WINDOW.z - 0.75], next: true }]; p.help = () => ({ x: WINDOW.x + 0.9, z: WINDOW.z, think: 'There is light behind those shutters.', radio: 'Open the window first, dear. He never did either.' });
  p.act = async () => { s.hero.face(WINDOW.x, WINDOW.z); s.hero.hold('use'); await p.wait(0.4); hear.creak(1); s.light(1); await p.wait(0.8); hear.thud(); s.hero.hold(null); p.hud.word('Ha... ATCHOO!', p.over(s.dog.at, 0.8), { big: true }); hear.hiss(); await p.wait(1.1); bright(); }; p.free(true); await day; p.begin();
  s.look(WALL, 1.3); await p.wait(1.5); await p.say('hero', p.by('Look, shapes on the wall! Every tool has its place.', 'So that is how he works. Every tool has its shape on the wall, so he sees at once what is missing. Today everything is missing.')); mentor.hide(); s.look(null);

  /* ---- everything back to its place ---- */
  const lost = new Set<ToolId>(['hammer', 'saw', 'plane', 'square']), empty = new Set<ToolId>(lost); let held: ToolId | null = null, tidy: () => void = () => {}; const order = new Promise<void>((r) => { tidy = r; });
  p.list = () => (held ? [...empty].map((id) => ({ id: `slot-${id}`, icon: '⬛', label: 'Does it belong here?', x: SLOT[id][0], y: SLOT[id][1] + 0.3, z: -2.2, stand: [SLOT[id][0], -1.55] as [number, number] })) : [...lost].map((id) => ({ id, icon: TOOLS[id].icon, label: `Take ${TOOLS[id].name}`, x: LIES[id].x, y: LIES[id].y + 0.45, z: LIES[id].z, stand: LIES[id].stand, next: true })));
  p.act = async (id) => {
    if (!id.startsWith('slot-')) { held = id as ToolId; s.hero.hold('pick'); await p.wait(0.5); hear.drop('tin', 0.7, 0, 0.6); lost.delete(held); s.take(held); s.hero.hold(null); void p.think(p.by(`${TOOLS[held].name[4].toUpperCase()}${TOOLS[held].name.slice(5)}!`, TOOLS[held].long)); return; }
    const slot = id.slice(5) as ToolId, tool = held!; s.hero.face(SLOT[slot][0], -2.4); s.hero.hold('use'); await p.wait(0.4);
    if (slot !== tool) { ctx.noticed('logic', false); hear.drop('tin', 0.9); hear.thud(); p.hud.word('clonk', at(SLOT[slot][0], SLOT[slot][1], -2.1), { big: true }); s.hero.hold(null); void p.think(p.by('It does not fit. Another place!', 'Not its shape. Turn it, look again.')); return; }
    s.hang(tool); empty.delete(tool); held = null; hear.drop('wood', 0.5); sfx.right(); p.hud.word('click', at(SLOT[slot][0], SLOT[slot][1] + 0.1, -2.1)); s.hero.hold(null); await p.wait(0.3); if (!empty.size) tidy();
  };
  p.help = () => { const q = held ? { x: SLOT[held][0], z: -1.5 } : (() => { const id = [...lost][0] ?? 'saw'; return { x: LIES[id].stand?.[0] ?? LIES[id].x, z: LIES[id].stand?.[1] ?? LIES[id].z }; })(); return { ...q, think: held ? 'Where is its shape on the wall?' : p.by('Tools lie on the floor!', 'Something still lies around here, half under the bench.'), radio: held ? 'Look at the shape, not at the nail.' : 'I always put them back, Captain. That was not me.' }; };
  p.free(true); await order; p.begin(); s.dog.joy(); hear.bark(); s.look(WALL, 1.4); await p.wait(1.0);
  s.look({ x: SPARE.x - 0.3, y: 1.1, z: -2, dist: 2.7, yaw: -0.25, pitch: 0.12, low: 0.1 }, 1.7); await p.wait(0.9); await p.say('hero', p.by('And a new wheel! What is it for?', 'And under the shelf hangs a wheel, brand new, with a rope beside it. No shape around them, so they do not belong here. For what, I wonder.')); mentor.hide();

  /* ---- rust ---- */
  await s.walk(SLOT.saw[0], -1.55, [SLOT.saw[0], -2.4]); s.hero.hold('use'); await p.wait(0.4); s.take('saw'); await s.walk(WORK.x, WORK.z, [WORK.x, 2]); s.look(TABLE, 1.7); await p.say('hero', p.by('The saw is brown and rough. I rub it clean!', 'With this rust it bites nothing. Sand and a drop of oil, and patience.')); mentor.hide(); s.hero.hold('fix'); let k = 0, tick = 0;
  await holdUntil(p, '✨', p.by('Rub!', 'Rub off the rust'), 'rub', (dt) => { k += dt / 2.4; if (dt && (tick += dt) > 0.26) { tick = 0; hear.scratch(); } return k >= 1; }); s.clean(); s.take(null); s.tools.saw.visible = false; s.hero.hold(null); hear.star(4); hear.star(6); p.hud.word('ZING!', p.over(s.hero.at, 1.5), { big: true }); await p.wait(0.7);

  /* ---- measure, cut, compare ---- */
  const tape = new Tape(p.hud.el, !ctx.easy); p.hud.canWalk = false; let mark = 20, cuts = 0, goggles = false, tapeKnown = ctx.easy; s.pattern.visible = true; s.pattern.position.y = BENCH.h + 0.022; s.lay(BOARD); hear.thud();
  await p.say('hero', p.by('This old step fits. I need new ones, just as long!', `This is the old step from the tower: ${STEP} centimetres. I need ${BROKEN} new ones, exactly as long. The saw is sharp, and there is a tape in the drawer.`)); mentor.hide();
  for (;;) {
    let ok: () => void = () => {}; const marked = new Promise<void>((r) => { ok = r; }); const show = () => { s.line(mark); tape.set(mark); if (!ctx.easy) sign.set(`${tape.read(mark).toFixed(1)} cm`); }; show(); tape.show(true); s.look(TABLE, 1.7);
    s.onDrag = (dx) => { mark = Math.min(78, Math.max(8, mark + dx * 60)); show(); }; p.hud.canWalk = true; s.hands('mark'); p.put = { label: '✏️ Mark it here ▸', go: async () => ok() }; p.help = () => ({ x: 0.6, z: 1.3, think: p.by('The red line must stand where the old step ends.', tapeKnown ? 'The tape begins at 2. So I have to go two further.' : 'The red line shows where I cut.'), radio: 'Measure twice, cut once, says Adam. He says it three times.' }); if (!cuts) void p.think(p.by('Slide the red line!', 'I slide the mark along the board.')); p.free(true); await marked; s.hands('none'); p.begin(); hear.scratch(); tape.show(false); sign.set(null); mentor.hide();
    await saw(mark); const got = Math.round((mark - KERF / 2) * 10) / 10, how = fits(got, ctx.stage); s.cutOff(got); s.lay(BOARD - mark - KERF); s.board.position.x = -1.35 + (mark + 4) * 0.01; s.line(null); hear.thud(); p.hud.word('tok', at(-1.1, 1.2, BENCH.z)); s.look({ ...TABLE, x: -0.9, dist: 2.9 }, 1.8); await s.over(0.9, (q) => s.compare(q)); await p.wait(0.5); cuts++; if (cuts === 1) ctx.noticed('number', how === 'good'); if (how === 'good') break;
    const off = Math.abs(got - STEP), near = !ctx.easy && how === 'short' && Math.abs(off - 2) < 0.75;
    if (near && !tapeKnown) { tapeKnown = true; tape.set(mark); tape.show(true); s.look({ ...TABLE, y: 1.25 }, 1.8); await p.say('hero', `${off.toFixed(1)} centimetres too short, and I measured so well! Wait. This tape begins at 2. Its first piece broke off, who knows when. Every number on it is right, and still it lies.`, ['A new board ▸']); tape.show(false); }
    else if (how === 'short') await p.say('hero', p.by('Too short! I cannot make it longer.', `${off.toFixed(1)} centimetres too short. A saw only knows one direction. This one becomes firewood.`), ['A new board ▸']);
    else await p.say('hero', p.by('Too long! I cut again.', `${off.toFixed(1)} centimetres too long. Better than too short: wood that is still there can still go.`), ['Again ▸']);
    mentor.hide(); s.clearPiece(); s.board.position.x = -1.35; s.lay(BOARD); hear.thud();
  }
  sfx.right(); await p.say('hero', p.by('It fits! Just like the old one.', `It lies on the old one, and my finger feels no edge.${tapeKnown ? ' Theory gave me the number. The broken tape gave me the experience.' : ''}`)); mentor.hide();

  /** The saw goes through the board, by holding the button or by moving the finger. */
  async function saw(cm: number) {
    p.hud.canWalk = false; s.hero.put(WORK.x - 0.95, WORK.z, 0); s.hero.hold('use'); s.look({ x: -1.35 + cm * 0.01, y: 0.98, z: 0.42, dist: 2.5, yaw: 0.2, pitch: 0.36 }, 1.8); let deep = 0, arm = 0, last = 0, chip = goggles; const move = (by: number) => { deep = Math.min(1, deep + Math.abs(by)); arm += by * 9; const stroke = Math.sin(arm); if (Math.floor(arm / Math.PI) !== last) { last = Math.floor(arm / Math.PI); hear.saw(last % 2 === 0); if (deep < 0.98) p.hud.word(last % 2 ? 'rrrsh' : 'rrraa', at(-1.35 + cm * 0.01 + 0.1, 1.08, 0.6), { ms: 320 }); } s.sawAt(cm, deep, stroke); s.dust.scale.setScalar(Math.max(0.001, Math.min(0.85, (cuts + deep) * 0.4))); };
    s.sawAt(cm, 0, 0); s.onDrag = (dx) => move(dx * 0.32); s.hands('saw');
    const cut = (until: number) => holdUntil(p, '🪚', p.by('Saw!', 'Saw'), 'saw', (dt) => { if (dt) move(dt * 0.42); return deep >= until; });
    if (!chip) { chip = goggles = true; await cut(0.28); s.hands('none'); hear.drop('wood', 0.2); p.hud.word('OUCH!', p.over(s.hero.at, 1.65), { big: true }); s.hero.hold(null); await p.wait(0.5); await p.say('hero', p.by('Ow! That almost flew into my eye. Glasses on!', 'Ow! A splinter, one finger next to my eye. And on the wall there hang goggles. For whom, I wonder.')); mentor.hide(); s.look(null); p.hud.canWalk = true;
      let on: () => void = () => {}; const worn = new Promise<void>((r) => { on = r; }); p.list = () => [{ id: 'goggles', icon: '🥽', label: 'Put on the goggles', x: GOGGLES.x, y: GOGGLES.y + 0.3, z: GOGGLES.z, stand: [GOGGLES.x + 0.6, GOGGLES.z], next: true }]; p.act = async () => { s.hero.hold('use'); await p.wait(0.5); s.wear(); hear.lock(); s.hero.hold(null); on(); }; p.help = () => ({ x: GOGGLES.x + 0.6, z: GOGGLES.z, think: 'First the goggles.', radio: 'I only have two eyes in reserve for you, dear, and they are mine.' }); p.free(true); await worn; p.begin(); p.hud.canWalk = false; await s.walk(WORK.x - 0.95, WORK.z, [WORK.x - 0.95, 2]); s.hero.hold('use'); s.look({ x: -1.35 + cm * 0.01, y: 0.98, z: 0.42, dist: 2.5, yaw: 0.2, pitch: 0.36 }, 1.8); s.hands('saw'); }
    await cut(1); s.hands('none'); s.sawAt(null); s.hero.hold(null);
  }

  /* ---- how many ---- */
  s.clearPiece(); s.pattern.visible = false; s.board.position.x = -1.35; s.lay(BOARD); s.look({ x: 0, y: 0.95, z: 0.4, dist: 4.4, yaw: 0.08, pitch: 0.5, low: 0.45 }, 1.6); const most = stepsFrom();
  for (let first = true; ; first = false) {
    const n = await dial(mentor, 'hero', p.by('How many steps are in this long board?', `The next board is ${BOARD / 100} metres long. How many steps of ${STEP} centimetres do I get out of it?`), { icon: '🪵', min: 1, max: 6, start: 1, unit: 'steps', pictures: ctx.easy, live: (q) => { s.line(Math.min(BOARD, q * STEP)); return ctx.easy ? '' : `${q} × ${STEP} cm = ${q * STEP} cm`; }, go: 'Saw ▸' }); mentor.hide(); if (first) ctx.noticed('number', n === most); s.line(null); s.hero.hold('use');
    for (let i = 0; i < Math.min(n, most + 1); i++) { hear.saw(true); await p.wait(0.25); hear.saw(false); await p.wait(0.2); hear.thud(); } s.hero.hold(null);
    if (n === most) { await p.say('hero', p.by('Four steps! And a little rest.', `${most} steps, and ${rest(most).toFixed(1)} centimetres are left.${ctx.stage === 'planner' || ctx.stage === 'engineer' ? ` Not a full ten: every cut turned ${KERF * 10} millimetres of my board into dust.` : ` That piece belongs to ${dog} now.`}`)); break; }
    if (n > most) await p.say('hero', p.by('The last one is too small!', `Four good ones, and then a step of ${rest(most).toFixed(1)} centimetres. A step for a cat.`), ['Count again ▸']); else await p.say('hero', p.by('There is still so much wood!', `${rest(n).toFixed(0)} centimetres of good wood are left. The tower needs ${BROKEN} steps.`), ['Count again ▸']); mentor.hide(); s.lay(BOARD);
  }
  mentor.hide(); s.lay(0);

  /* ---- level ---- */
  s.stairs.visible = true; let tilt = -13; s.tilt(tilt); s.hero.put(WORK.x + 0.1, WORK.z - 0.15, 0); s.look(STAIR, 1.6); await p.say('hero', p.by('The step must lie straight, or I slide. The marble will tell me!', 'Before I climb up there with a hammer I try it here: a piece of the stairs, as steep as in the tower. Now the step has to lie so that nothing slides off. My eyes say one thing, the marble says the truth.')); mentor.hide();
  for (let tries = 0; ; tries++) {
    let put: () => void = () => {}; const down = new Promise<void>((r) => { put = r; }); s.onDrag = (dx) => { tilt = Math.min(24, Math.max(-24, tilt + dx * 26)); s.tilt(tilt); }; p.hud.canWalk = true; s.hands('step'); p.put = { label: '🔵 Put the marble on it ▸', go: async () => put() }; p.help = () => ({ x: 0.2, z: 1.2, think: 'I turn the step a little. The marble must lie still.', radio: 'Down is where the marble goes, dear. So lift that side.' }); if (!tries) void p.think(p.by('Turn the step!', 'I turn the step, and then I ask the marble.')); p.free(true); await down; s.hands('none'); p.begin(); mentor.hide();
    const way = rolls(tilt, ctx.stage); if (!tries) ctx.noticed('logic', way === 0); s.roll(0); hear.drop('tin', 0.1, 0, 0.7); await p.wait(0.35);
    if (!way) { await s.over(1.3, (q) => s.roll(Math.sin(q * 9) * 0.006 * (1 - q))); break; } const t = Math.sqrt((2 * 0.23) / ((5 / 7) * 9.81 * Math.sin((Math.abs(tilt) * Math.PI) / 180))); await s.over(Math.min(4, t), (q) => s.roll(way * Math.min(0.23, rolled(tilt, q * Math.min(4, t))))); s.roll(null); for (let i = 0; i < 4; i++) { hear.drop('wood', 0.2, 0, 1 - i * 0.2); await p.wait(0.16 - i * 0.02); } p.hud.word('tok tok tok', at(0.15 + way * 0.4, 0.95, 0.75)); await p.wait(0.4); void p.think(way > 0 ? p.by('It rolls to this side →', 'It rolls to the right: that side hangs down.') : p.by('← It rolls to that side', 'It rolls to the left: that side hangs down.')); if (Math.abs(tilt) < 4) await p.wait(1);
  }
  sfx.right(); p.hud.word('...', at(0.15, 1.45, 0.4), { ms: 1100 }); await p.wait(0.9);
  await p.say('hero', p.by('It lies still. Now I can stand on it!', `It lies still. ${ctx.stage === 'builder' ? `Each step goes up ${RISE} centimetres and ${GOING} forward. That is a good step for feet of every size.` : `${RISE} up, ${GOING} forward: that makes the stairs ${Math.round(STEEP)} degrees steep, and that is also the angle for my saw. Anything over 42 is no longer a stair, it is a ladder.`}`)); mentor.hide();
  if (ctx.age < 12) await p.say('mira', 'In real life you saw with a grown-up next to you. And with goggles, always.'); else await p.say('tamo', p.by('', 'You hung the saw back on its nail, I hope. Its shape is waiting.'));
  mentor.hide(); s.tools.saw.visible = true; s.hang('saw'); s.look(null); s.dog.joy(2.5); hear.bark(); sfx.badge(); await p.wait(1.7); tape.el.remove(); await p.hud.dim(true, 900); p.end(); return true;
}
