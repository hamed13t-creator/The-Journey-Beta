/**
 * Around the island: the player holds the tiller. Out of the bay the wind helps; on the east side it comes from ahead, and
 * the only way north is a zigzag. Nobody can fail: rocks only stop the boat, and a dolphin shows the way to whoever needs it.
 * And nobody asks where to: whoever steers south, away from the island, sails home.
 */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { h } from '../game/dom';
import { CYL, M, add } from '../island/kit';
import { lookOf } from '../island/mentor';
import { normLook } from '../island/people';
import { sfx } from '../island/sfx';
import { Actor } from '../stage/actor';
import { did, note } from '../story/tale';
import { hear } from '../stage/sound';
import { ease, easeTurn } from '../stage/stage';
import { aim } from '../terrain/heading';
import { loadIsland } from '../terrain/load';
import { DAY } from '../terrain/mood';
import { Log } from './log';
import { NEEDS, leaksAtSea } from './mending';
import { mended } from './shore';
import { Dolphin, Wake, WindSigns } from './water';
import { DOOR, DRAUGHT, MARKS, SEA, TOP, UPWIND, deadZone, drive, leeward, offWind, sail, tacked, wrap, zigzag, type Boat } from './wind';

const RAD = Math.PI / 180, START: Boat = { x: -21, z: 121, head: 172, speed: 2.5 };
/** Samy sits in the middle of the boat, with a cooking pot on his head. */
export function samy(): Actor { const a = Actor.person(normLook(lookOf('cousin')), 1.7), pot = add(CYL(0.15, 0.13, 0.16, 14), M('#6E7678', { metalness: 0.5, roughness: 0.4 }), 0, 1.16, 0.02, a.obj); pot.castShadow = true; a.hold('sit'); return a; }
/** After so many seconds on one stretch the wind becomes kinder. */
const LONG = 130;
type Told = 'flaps' | 'tack' | 'bump';

export async function aroundTheIsland(o: Outside): Promise<'north' | 'home'> {
  const { isle, hud, ctx } = o, { hero, follow, film } = isle, dog = isle.pal.dog, name = ctx.dog, boat = mended(!!NEEDS[ctx.tale().boat].hole), wake = new Wake(), signs = new WindSigns(deadZone(ctx.easy)), fish = new Dolphin(), log = new Log(await loadIsland()), told = new Set<Told>(), once = (k: Told) => !told.has(k) && !!told.add(k);
  let b: Boat = { ...START }, easy = ctx.easy, mark = 0, playing = false, heel = 0, shove = 0, lost = 0, still = 0, leg = 0, stalls = 0, tacks = 0, way = 0, since = 9, outside = 0;
  const friend = did(ctx.tale(), 'home') ? samy() : null, mayGo = !friend; let south = 0, home = false, wet = leaksAtSea(ctx.tale()); if (friend) isle.scene.add(friend.obj);
  o.berth.group.visible = false; isle.scene.add(boat.obj, wake.mesh, signs.group, fish.obj); isle.fence = null; isle.onTap = () => { /* nobody walks on the sea */ }; isle.pal.free = false; hud.el.classList.add('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '⛵'; hud.side.append(log.el);
  fish.onJump = () => { if (playing) hear.splash(); }; fish.onDive = (at) => hud.word('splash', at, { cold: true, ms: 600 });
  const g = isle.ground, deep = (x: number, z: number) => g.land(x, z) < -DRAUGHT && g.rock(x, z) < -DRAUGHT, free = (q: Boat) => { const a = q.head * RAD; return (ctx.easy ? [0.8, -0.8] : [2.6, 0, -2.4]).every((d) => deep(q.x + Math.sin(a) * d, q.z - Math.cos(a) * d)); };

  /* ---- the sign at the top: where to, and how far ---- */
  const arrow = h('i', { 'aria-hidden': 'true' }), far = h('small'), chip = h('div.sc-goal', { role: 'status' }, arrow, h('span', o.by('To the north!', 'Around the island')), ctx.easy ? null : far); hud.top.replaceChildren(chip);

  /* ---- the boat in the water ---- */
  isle.carried = (dt, time) => {
    const k = b.speed / TOP, pull = drive(b.head, easy), side = leeward(b.head); heel = ease(heel, side * pull * k * 0.24 * (offWind(b.head) > 150 ? 0.3 : 1), 2.2, dt); boat.obj.position.set(b.x, 0.03 + Math.sin(time * 1.7) * 0.05 + Math.sin(time * 2.9) * 0.02, b.z); boat.obj.rotation.set(Math.sin(time * 1.9) * 0.025 - k * 0.03, Math.PI - b.head * RAD, heel + Math.sin(time * 1.3) * 0.02, 'YXZ');
    boat.blow(time, pull ? side * Math.min(1, 0.35 + offWind(b.head) / 140) : Math.sin(time * 11) * 0.22); boat.tiller.rotation.y = ease(boat.tiller.rotation.y, playing ? isle.tiller * 0.5 : 0, 6, dt); o.berth.boat.obj.visible = false;
    boat.obj.updateMatrixWorld(); for (const [a, x, y, z] of [[hero, -side * 0.42, 0.06, -1.5], [dog, side * -0.12, 0.13, 1.7]] as const) { a.at.copy(boat.obj.localToWorld(new THREE.Vector3(x, y, z))); a.heading = a.obj.rotation.y = boat.obj.rotation.y; }
    if (friend) { friend.at.copy(boat.obj.localToWorld(new THREE.Vector3(side * 0.2, 0.06, 0.1))); friend.heading = boat.obj.rotation.y; friend.update(dt, time); friend.obj.rotation.y = boat.obj.rotation.y; }
    wake.update(b.x, b.z, b.head, Math.min(1, k * 1.3)); signs.update(dt, b.x, b.z); fish.update(dt, b.x, b.z, zigzag(b, MARKS[Math.min(mark, MARKS.length - 1)], easy)); isle.ride = b.speed;
  };
  hero.hold('sit'); follow.far = 12.5; follow.pitch = 0.26;

  /* ---- the tiller ---- */
  const was = o.onTick;
  o.onTick = (dt) => {
    was(dt); if (!playing) return; since += dt; leg += dt; const m = MARKS[mark], before = b, next = sail(b, isle.tiller, dt, easy);
    if (free(next)) { b = next; shove = Math.max(0, shove - dt); } else bump(dt);
    b.x = Math.min(SEA.x1, Math.max(SEA.x0, b.x)); b.z = Math.min(SEA.z1, Math.max(SEA.z0, b.z)); if ((b.x === SEA.x1 || b.z === SEA.z0 || b.z === SEA.z1 || b.x === SEA.x0) && leg > outside) { outside = leg + 12; if (mayGo && mark < UPWIND && b.z === SEA.z1) o.think(o.by('This is the way home!', 'Straight on from here lies the harbour. Three hours, and I sit at the table.'), 3); else o.think(o.by('There is only sea. Back to the island!', 'Out here there is only more sea. Back to the island.'), 3); }
    south = mayGo && mark < UPWIND && b.z === SEA.z1 ? south + dt : 0; if (south > 4.5) home = true;
    const d = Math.hypot(b.x - before.x, b.z - before.z); if (mark === UPWIND) way += d; log.move(b); hud.turned(follow.yaw); arrow.style.transform = `rotate(${aim({ x: b.x, z: b.z }, m, follow.yaw).toFixed(0)}deg)`; const t = `${Math.round(Math.hypot(b.x - m.x, b.z - m.z))} m`; if (far.textContent !== t) far.textContent = t;
    // whoever does not look around with the finger sees what lies ahead of the bow
    follow.yaw = easeTurn(follow.yaw, -b.head * RAD, 0.7, dt);
    const against = offWind(b.head) < deadZone(easy) - 5; signs.closed = told.has('flaps') && (against || (ctx.easy && mark === UPWIND) || leg < 26) && mark === UPWIND ? (against ? 1 : 0.7) : against && told.has('flaps') ? 1 : 0; still = against && b.speed < 3.2 ? still + dt : 0;
    const off = Math.abs(wrap(zigzag(b, m, easy) - b.head)); lost = off > 38 ? lost + dt : Math.max(0, lost - dt * 2); fish.here = (ctx.easy && mark > 1) || mark > UPWIND || lost > 9 || leg > LONG / 2; if (leg > LONG) easy = true;
    if (tacked(before.head, b.head) && since > 1.2) { since = 0; tacks++; hear.rope(); hud.word(tacks % 2 ? 'ZIG!' : 'ZAG!', isle.eyes.setY(3.4), { big: true, ms: 800 }); sfx.tap(); }
  };
  /** Rocks, or sand under the keel: the boat stops, and her bow turns to where the water is deep. */
  function bump(dt: number) {
    if (shove <= 0) { hear.thud(); hear.bark(2); hud.word('BONK!', isle.eyes.setY(2.6), { big: true, ms: 800 }); if (once('bump')) o.think(o.by('Ouch, rocks! Around them!', `Rocks! ${name} saw them before I did. Next time I listen.`), 3); } shove = 1.2;
    const back = { ...b, x: b.x - Math.sin(b.head * RAD) * 1.6 * dt, z: b.z + Math.cos(b.head * RAD) * 1.6 * dt }; let turn = 0; for (let a = 15; a <= 180 && !turn; a += 15) for (const s of [1, -1]) if (!turn && [4, 8].every((d) => deep(b.x + Math.sin((b.head + a * s) * RAD) * d, b.z - Math.cos((b.head + a * s) * RAD) * d))) turn = s; b = { ...(deep(back.x, back.z) ? back : b), head: (b.head + (turn || 1) * 48 * dt + 360) % 360, speed: 0.6 };
  }
  const until = async (f: () => boolean) => { while (!f() && !o.closed) await o.wait(0.1); }, there = () => { const m = MARKS[mark]; return home || Math.hypot(b.x - m.x, b.z - m.z) < m.r; };
  /** Hands off for a word that matters; the sea waits. */
  const pause = async (say: () => Promise<unknown>) => { playing = false; o.free(false); await say(); hud.mentor.hide(); o.free(true); playing = true; };
  const goal = (n: number) => { mark = n; leg = lost = outside = 0; const m = MARKS[n]; hud.setPins([{ id: 'mark', icon: n === MARKS.length - 1 ? '⚓' : '🚩', label: 'This way', x: m.x, y: 1.6, z: m.z, next: true }]); };

  /* ---- out of the bay ---- */
  isle.hour(DAY); hud.air.set({ sea: 1, wind: 0.6 }); void film.shot(o.narrow ? { eye: [-14, 3.4, 131], look: [-21, 1.6, 122], s: 0 } : { eye: [-13.5, 2.6, 128], look: [-21.2, 1.7, 121.6], s: 0 }); void hud.dim(false, 1100); await o.wait(1.3); hear.bark(); b.speed = 1.5; for (let i = 0; i < 30; i++) { b = { ...b, z: b.z + 0.07, speed: 2 }; await o.wait(0.05); }
  if (mayGo) { hear.hiss(); await hud.mentor.say('tamo', o.by('You have everything, Captain. You can come home now.', 'You have everything we asked for, Captain. You can come home now.'), ['▸']); await o.wait(1.2); await o.say('Home is in the south. The little stars are in the north.', `He says nothing more. He only waits. South is home, ${name}. And north is... something. The tiller is mine.`); }
  else { await hud.mentor.say('cousin', o.by('I am not afraid. I am counting.', 'I am not afraid. I am counting the waves. That is something different.'), ['▸']); await o.say('Good. You guard the boat!', 'Somebody has to guard the boat, Samy. I thought of you.'); }
  hud.mentor.hide(); follow.yaw = -b.head * RAD; follow.cut(); film.release(1.5); chip.classList.add('on'); goal(0); o.free(true); playing = true;
  o.think(o.by('⬅ ➡ Steer to the flag!', 'Left and right turn the boat. First out of the bay, then around the rocks.'), 4.5); await until(there); if (home) return away(); sfx.right(); goal(1); if (wet) await pause(bail); await until(there); if (home) return away(); sfx.right(); goal(2);
  o.think(o.by('Now the wind comes from the side. So fast!', 'The wind from the side, and she runs! Faster than with the wind behind us. Strange, and wonderful.'), 4); await until(there); if (home) return away(); sfx.right(); goal(UPWIND); const from = { x: b.x, z: b.z };

  /* ---- against the wind ---- */
  o.think(o.by('And now straight to the north!', 'And now straight north, along the forest. The wind blows exactly from there. We will see.'), 3.5);
  void (async () => { while (mark === UPWIND && !o.closed) { await until(() => still > 0.9 || mark !== UPWIND); if (mark !== UPWIND) return; stalls++; still = 0; hud.word('flap flap flap', isle.eyes.setY(3.6), { ms: 1400 }); hear.paper();
    if (once('flaps')) { await pause(async () => { hear.whine(); signs.closed = 1; await o.say('The sail only flaps! She stops!', 'The sail flaps like washing on a line, and she stops. Straight into the wind no sail pulls. Not mine, and not the biggest one in the world.'); await o.say('A bit to the side, then it pulls!', `But a bit to the side it does. ${deadZone(easy)} degrees next to the wind she runs again. Then a piece that way, and a piece the other way: a zigzag. Into the red I cannot sail.`, '⛵ ▸'); }); b = { ...b, speed: Math.max(b.speed, 2.6) }; }
    else { o.think(o.by('Out of the red!', 'Too near to the wind. Away from the red.'), 2.4); await o.wait(3); } } })();
  void (async () => { await until(() => tacks >= 1 || mark !== UPWIND); if (mark === UPWIND && once('tack')) { told.add('flaps'); o.think(o.by('Zig! And then zag!', did(ctx.tale(), 'finds') && ctx.tale().pack.includes('book') ? "Zig. And then zag. Look at me, page forty, I didn't even need you." : 'Zig. And then zag. The straight way is not always the way.'), 3.2); } })();
  await until(there); sfx.badge(); hear.bark(2); dog.joy(1.5); ctx.noticed('logic', stalls <= 3 && easy === ctx.easy); goal(DOOR); signs.closed = 0; hud.side.classList.add('big'); const longer = Math.max(1.1, way / Math.hypot(b.x - from.x, b.z - from.z));
  await pause(() => o.say('We did it! Look, a zigzag on the map!', `Look at the map. My line is ${longer.toFixed(1)} times as long as the straight one. But the straight one does not exist, not in this wind. Sometimes the crooked way is the only way.`)); hud.side.classList.remove('big');
  o.think(o.by('And now to the left! Behind the island!', 'Now to the west, with the wind from the side again. Nobody has drawn this coast.'), 4); await until(there); sfx.right(); hear.bark(3);
  await pause(() => o.say('Rocks everywhere! One small door!', `Rock beside rock, like teeth, from one end of the coast to the other. And in all of it one single opening. ${name} stands at the bow and does not move an ear.`)); goal(DOOR + 1); o.think(o.by('Slowly! Between the two big rocks!', 'Between the two high ones. Slowly. There is no second door.'), 4); await until(there); playing = false; o.free(false); hud.setPins([]); chip.classList.remove('on'); sfx.right();

  /* ---- a small bay that nobody has drawn ---- */
  await hud.dim(true, 500); fish.here = false; const glide = new THREE.CatmullRomCurve3([[64.5, 0, -176], [63.5, 0, -168], [63.5, 0, -160], [68, 0, -149.5]].map(([x, y, z]) => new THREE.Vector3(x, y, z))), T = 9; hud.air.set({ sea: 0.7, wind: 0.25, birds: 0.6 }); void film.shot(o.narrow ? { eye: [74, 3.2, -130], look: [67, 1.2, -153], s: 0 } : { eye: [75, 2.7, -134], look: [65, 1.2, -154], s: 0 }); const at = (k: number) => { const p = glide.getPoint(k), d = glide.getTangent(k); b = { x: p.x, z: p.z, head: (Math.atan2(d.x, -d.z) / RAD + 360) % 360, speed: 4.4 * (1 - k * 0.8) }; }; at(0); void hud.dim(false, 700);
  for (let k = 0; k < 1; k += 0.05 / T) { at(1 - (1 - k) ** 1.25); await o.wait(0.05); } hear.drag(); hear.thud(); hear.bark(2); dog.joy(1.5);
  await o.say('A bay! Nobody has drawn it!', `A small bay behind the rocks, and not one line of it on the map. I know it by heart already. Tonight I draw it in, ${name}. Or did somebody forget to draw it on purpose?`); hud.mentor.hide(); await hud.dim(true, 900); log.el.remove(); return 'north';

  async function away(): Promise<'home'> { playing = false; o.free(false); hud.setPins([]); await o.say('First home!', `Four books, one box, and a story. First home, ${name}. The north does not run away.`); hud.mentor.hide(); await hud.dim(true, 900); log.el.remove(); return 'home'; }
  /** The boat that nobody has filled with water shows now where she is open. */
  async function bail() {
    wet = false; hear.drop('water'); hear.whine(); b = { ...b, speed: 0.8 }; await o.say('Water in the boat!', 'My feet are wet. Why are my feet wet? ... She looked tight. On the beach I could have known it.'); hud.mentor.hide();
    await o.press('bail', '🪣', o.by('Out with the water!', 'Out with the water'), async (n) => { hear.splash(); hud.word('splash', isle.eyes.setY(2.4), { cold: true, ms: 500 }); await o.wait(0.4); return n >= 6; }); await o.press('tar', '🖤', o.by('Tar on it!', 'Tar on the leak'), async () => { hear.scratch(); await o.wait(0.6); return true; });
    ctx.tell(note(ctx.tale(), 'tested')); await o.say('Tight again!', 'A rag, tar, and my whole weight on it. It holds. The next boat I fill with water BEFORE I sail.');
  }
}
