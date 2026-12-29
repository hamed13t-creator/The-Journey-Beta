/**
 * A night long ago, played as the child of six that the hero was: the dark, the howl, a cousin who cries, and then
 * Grandma's small lamp and the ball of stars. The player turns the lamp and pushes the ball with their own hands.
 */
import { h } from '../game/dom';
import { loadPeople } from '../island/people';
import { Play, type PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { Vector3 } from 'three';
import { COUSIN_BED, DOOR, OldRoom, WINDOW } from './room';

export type MemoryPlay = Play<OldRoom>;
const UP = { x: 2.75, y: 2.3, z: -2.35, dist: 2.5, pitch: -0.5, yaw: 0.12 }, SIDE = { x: 3.0, y: 1.45, z: -1.7, dist: 4.4, pitch: 0.13, yaw: 0.1, tall: { x: 3.45, dist: 4.7 } };

export async function remember(ctx: PlayCtx, onOpen: (p: MemoryPlay) => void = () => {}): Promise<void> {
  await Promise.all([loadVillage(), loadPeople()]);
  const s = new OldRoom(ctx.look), p: MemoryPlay = new Play(ctx, s), { mentor } = p.hud; mentor.radio = false; p.helpAfter = [5, 11, 20]; onOpen(p);
  const howl = async (loud: number) => { hear.howl(loud); s.lightning(); p.hud.word('WHOOOOO', new Vector3(WINDOW.x - 0.7, 2.15, WINDOW.z + 0.2), { big: true, cold: true, ms: 3000 }); await p.wait(1.6); };
  /** Wait until something is true, looked at on every picture of the scene. */
  const until = async (ok: () => boolean) => { while (!ok()) await p.wait(0.1); };

  /* ---- the dark ---- */
  await p.hud.dim(true, 0); const card = h('div.sc-later', 'Twelve years ago'); p.hud.el.append(card); p.hud.air.set({ rain: 0.5, wind: 1 }); await p.wait(2.4); card.remove();
  void p.hud.dim(false, 2200); await p.wait(1.6); await howl(0.9); hear.sob(); await p.wait(1.4);
  await p.say('cousin', p.by('Something is howling!', 'Do you hear that? Something is howling!')); await p.say('hero', p.by('It is so dark.', 'I am six, and the dark is very big tonight.')); mentor.hide();
  let sat: () => void = () => {}; const bySide = new Promise<void>((r) => { sat = r; }); const crying = window.setInterval(() => hear.sob(), 5200);
  p.list = () => [
    { id: 'cousin', icon: '😢', label: 'Go to Samy', x: COUSIN_BED.x, y: 1.25, z: COUSIN_BED.z, stand: [COUSIN_BED.x - 0.5, COUSIN_BED.z + 0.1], next: true },
    { id: 'window', icon: '🪟', label: 'Look out of the window', x: WINDOW.x + 0.3, y: 1.6, z: WINDOW.z + 0.3, stand: [3.45, -3.35] },
    { id: 'ball', icon: '✨', label: 'Look up', x: s.ball.nail[0], y: 1.95, z: s.ball.nail[2], stand: [s.ball.nail[0], s.ball.nail[2] + 0.5] },
  ];
  p.act = async (id) => {
    if (id === 'window') {
      s.look({ x: WINDOW.x - 0.17, y: 1.6, z: WINDOW.z, dist: 1.5, pitch: -0.17, yaw: 0.17 }, 1.6); s.lightSoon(2.6); await p.wait(3.6); s.lightSoon(1.6); await p.wait(1.8);
      await p.say('hero', p.by("Grandpa's big light goes round and round.", "There is Grandpa's big light. It goes round and round, all night. But it is so far away.")); s.look(null);
    } else if (id === 'ball') { s.look({ ...UP, dist: 2 }, 1.8); await p.wait(1.4); await p.say('hero', p.by('The star ball. Now it is only black.', 'Our star ball. In the dark it is only a black ball.')); s.look(null); }
    else if (id === 'cousin') sat();
  };
  p.help = () => ({ x: COUSIN_BED.x, z: COUSIN_BED.z, think: 'Somebody is crying.', radio: 'Go to Samy, little one.' });
  p.free(true); await bySide; clearInterval(crying); p.begin();

  /* ---- two small children, and Grandma ---- */
  s.look({ x: COUSIN_BED.x - 0.4, y: 0.7, z: COUSIN_BED.z, dist: 3.1, yaw: 0.25, pitch: 0.28, low: 0.4 }, 1.7); s.hero.face(COUSIN_BED.x, COUSIN_BED.z); await p.wait(1); await p.say('cousin', p.by("It's not outside! It's in the floor!", "It's not outside! It's in the floor!"), ['Hold my hand ▸']); mentor.hide();
  s.hero.hold('use'); await p.wait(0.5); await howl(1.15); await p.wait(0.8); hear.creak(1.2); s.miraCarries(); s.mira.hold('carry'); s.look({ x: DOOR.x + 0.9, y: 0.95, z: DOOR.z - 0.3, dist: 4.2, yaw: 0.7, pitch: 0.25 }, 1.8);
  void s.mira.go([[DOOR.x + 0.5, DOOR.z]]).then(() => s.mira.hold('carry')); s.hero.hold(null); s.hero.face(DOOR.x, DOOR.z); s.cousin.face(DOOR.x, DOOR.z); await p.wait(1.5);
  await p.say('mira', p.by('Shh, my little ones. It is only the wind.', 'Shh, my little ones. That is only the wind, and a door that Grandpa has forgotten in his tower. And the dark is only a place where no light has been yet.')); mentor.hide();
  s.look({ x: 3.1, y: 0.8, z: -1.2, dist: 4.6, yaw: 0.2, pitch: 0.3 }, 1.6); const w = s.mira.go([[1.4, -0.9], [2.6, -0.45], [s.stool.x - 0.15, s.stool.z + 0.42]]); s.mira.hold('carry'); await w; s.mira.face(s.stool.x, s.stool.z); s.mira.hold('pick'); await p.wait(0.5); s.lampDown(); hear.thud(); s.mira.hold(null);
  await s.walk(s.stool.x - 0.62, s.stool.z + 0.12, [s.stool.x, s.stool.z]); s.mira.face(s.hero.at.x, s.hero.at.z);
  await p.say('mira', p.by('You do it. Give it some light!', `Come, ${ctx.name}. You do it. Our ball has been waiting in the dark too.`)); mentor.hide();
  await s.mira.go([[4.3, -0.28], [4.72, -0.5], [4.68, -1.2]]); s.mira.face(3.4, -1.4);

  /* ---- the lamp: light goes straight ---- */
  s.ease = ctx.easy ? 0.24 : ctx.age < 11 ? 0.17 : 0.13; hear.creak(0.4); await s.over(0.7, (k) => { s.open = k; }); s.look(SIDE, 1.7); s.hero.hold('use'); await p.wait(0.8);
  void p.think(p.by('Slide the light to the ball!', 'One little door, one beam of light. Where do I send it?')); s.hands('lamp'); p.help = () => ({ x: 0, z: 0, think: p.by('Up, up to the ball!', 'The ball hangs under the beam. The light goes straight, so I must point right at it.'), radio: 'Slide it with your finger, up to the ball.' }); p.free(true);
  for (let good = 0; good < 6;) { await p.wait(0.1); good = s.bright > 0.55 ? good + 1 : 0; }
  s.hands('none'); p.begin(); for (let i = 0; i < 6; i++) { hear.star(i); await p.wait(0.09); }
  s.hero.hold(null); s.look(UP, 1.3); await p.wait(2.2); await p.say('cousin', p.by('Oh! Stars!', 'Oh... There are stars. In our room!')); mentor.hide();

  /* ---- the ball: every star travels ---- */
  let turns = 0, told = 0, last = 0; const ring = () => { const step = Math.floor(s.ball.angle * 2.5); if (step !== last) { last = step; hear.star(step, 0.5 + Math.min(0.5, Math.abs(s.ball.speed) * 2)); } };
  void p.think(p.by('Push the ball! Slide left or right.', 'They stand still. What if I give the ball a push? Slide to the left or right.')); s.hands('ball'); p.help = () => ({ x: 0, z: 0, think: 'It needs a push.', radio: 'Give it a little push, dear.' }); p.free(true);
  let sleep: () => void = () => {}; const night = new Promise<void>((r) => { sleep = r; }); let on = true;
  void (async () => { let from = s.ball.angle; while (on) { await p.wait(0.05); ring(); turns += Math.abs(s.ball.angle - from) / (Math.PI * 2); from = s.ball.angle; } })();
  await until(() => turns > 0.9); told = turns; s.cousin.hold(null); s.cousin.put(COUSIN_BED.x - 0.48, COUSIN_BED.z + 0.2, -Math.PI / 2); hear.howl(0.35); await until(() => turns > told + 0.5);
  hear.laugh(); void mentor.note('cousin', 'Again! Faster!'); await until(() => Math.abs(s.ball.speed) > 0.22 || turns > told + 3); hear.laugh(); await p.wait(2.6); told = turns; await until(() => turns > told + 0.5);
  s.hero.put(2.75, -0.95, 2.6); s.cousin.put(3.35, -1.5, -2.2); s.hero.hold('dance'); s.cousin.hold('dance'); s.look({ x: 2.7, y: 1.15, z: -1.9, dist: 5.4, yaw: 0.3, pitch: 0.2, tall: { x: 3.2 } }, 1.2);
  p.put = { label: '🌙 Good night ▸', go: async () => sleep() }; p.refresh(); await night; on = false; s.hands('none'); p.begin();
  s.hero.hold(null); s.cousin.hold(null); s.hero.face(s.mira.at.x, s.mira.at.z); s.cousin.face(s.mira.at.x, s.mira.at.z);
  await p.say('mira', p.by('Such a small lamp! And the dark ran away.', 'Look at that. Such a small lamp, and the dark has run away.')); await p.say('cousin', p.by('Tomorrow again?', 'And tomorrow? When it is dark again?')); await p.say('mira', p.by('Tomorrow we light it again.', 'Then we light it again. Every night, for everybody who is afraid.')); mentor.hide();
  s.look(UP, 0.8); await p.wait(2.2); await p.hud.dim(true, 1800); p.end();
}
