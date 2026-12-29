/** The first part of the tower: up to the last good step, and a stair that is built until a foot can trust it. */
import * as THREE from 'three';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { choose, holdUntil, type Gauge } from '../../stage/hands';
import type { Doable } from '../../stage/play';
import { hear } from '../../stage/sound';
import { climb, follow, slip, type TowerPlay } from './climb';
import { FLOORS, LAST, STAIR, STEPS, at, spot } from './plan';
import { GAP, GOOD, POSTS, RISES, builds, feels, fitsNext, split } from './rules';

/** Through the door for the first time: so high, and it howls. */
export async function comeIn(p: TowerPlay): Promise<void> {
  const s = p.set, { mentor } = p.hud, dog = p.ctx.dog;
  s.stand(0, 340, 1.35, 2.9); s.look({ x: 0, y: 6.6, z: 0, dist: 11, yaw: 0.35, pitch: -0.12, tall: { dist: 10 } }, 9); s.cut(); p.hud.air.set({ wind: 0.6, birds: 0.25 }); void p.hud.dim(false, 900); await p.wait(0.5); s.look({ x: 0, y: 1.5, z: 0, dist: 8.2, yaw: 0.12, pitch: 0.12, tall: { dist: 6.6 } }, 0.75); await p.wait(1.6); hear.howl(0.8); p.hud.word('WHOOOOO', new THREE.Vector3(-1.2, 4.3, -1), { big: true, cold: true, ms: 2600 }); await p.wait(2.0); hear.whine();
  await p.say('hero', p.by(`So high! And it howls in here! Stay with me, ${dog}.`, `From inside it is even higher. ${RISES} steps to the landing, ${STEPS[1]} more to the lamp. And it howls. So it was you, last night! Somewhere up there the wind comes in. Stay close, ${dog}.`)); mentor.hide(); s.look(null);
}
/** Up to the last good step, and one further: the wood is rotten. The hero takes the step that fell down to the workshop. */
export async function hole(p: TowerPlay): Promise<void> {
  const s = p.set, { mentor } = p.hud, foot = spot(STAIR.from, STAIR.r), door: [number, number] = [0, 1.75], up = () => new THREE.Vector3(LAST.x, s.hero.at.y + 1.7, LAST.z); s.boards.visible = false; s.weaken(); await comeIn(p);
  const one = async (d: Doable, help: ReturnType<TowerPlay['help']>) => { let go: () => void = () => {}; const done = new Promise<void>((r) => { go = r; }); p.list = () => [{ ...d, next: true }]; p.help = () => help; p.act = async () => { go(); }; p.free(true); await done; p.begin(); };
  await one({ id: 'stairs', icon: '⬆️', label: 'Climb the stairs', x: foot[0], y: 1, z: foot[1], stand: foot }, { x: foot[0], z: foot[1], think: p.by('Up the stairs!', 'The lamp is up there. So up.'), radio: 'Always one hand on the wall, dear.' });
  s.step(0, 0); s.foldLanding(true); follow(p, 2); await climb(p, GOOD); s.look({ x: -0.95, y: 3, z: -1, dist: 4.9, yaw: 0.16, pitch: 0.12, low: 0.35, tall: { dist: 3.9, x: -0.95 } }, 1.6); await p.wait(0.8); hear.creak(1);
  await slip(p, GOOD + 0.55, 0.7); hear.crack(); p.hud.word('CRACK!', up(), { big: true, ms: 1200 }); void s.crumble().then(() => { hear.drop('wood', 1); hear.thud(); }); await slip(p, GOOD, 0.3); hear.bark(2); await p.wait(1.3);
  await p.say('hero', p.by('The step fell down! And the next ones are gone too.', `Four steps. He never told me about four steps. Number ${GOOD} is the last one that carries me, and up there is the landing.`)); await p.say('hero', p.by('Too far to jump. I need new steps!', `${GAP.up} centimetres up, over nothing. My dog looks at me: do not even think of jumping. I need boards. I need a workshop.`)); mentor.hide();
  let down = GOOD; s.step(0, GOOD, true); let t = p.clock; while (down > 0) { await p.wait(1 / 60); const by = (p.clock - t) * 5; t = p.clock; down -= by; s.climb(-by); follow(p, 1.8); } s.foldLanding(false); s.stand(0, STAIR.from - 8, STAIR.r, 0); s.look(null);
  const r = s.rotten; await one({ id: 'step', icon: '🪵', label: 'Take the old step', x: r.x, y: 0.5, z: r.z }, { x: r.x, z: r.z, think: p.by('I take the old step with me!', 'With the old step in my hand I do not have to guess how long the new ones must be.'), radio: 'Take a sample, says Adam. Always take a sample.' });
  s.hero.hold('pick'); await p.wait(0.6); s.pick(); hear.drop('wood', 0.5); s.hero.hold(null); await p.say('hero', p.by('Somebody pulled out the nails! But the board shows me how long the new ones must be.', 'No rust. The nails were pulled out one by one, and they lie here in a row. Who does such a thing? ... The board is whole. It tells me how long the new ones have to be.')); mentor.hide();
  await one({ id: 'out', icon: '🚪', label: 'Go outside', x: door[0], y: 1.2, z: door[1], stand: door }, { x: door[0], z: door[1], think: p.by('To the workshop!', 'Tools and wood are in the workshop, behind the house.'), radio: 'The workshop is behind the house, dear.' }); hear.creak(1.1); await p.hud.dim(true, 600);
}

/** With new boards: up to the last good step, and a stair that is built until a foot can trust it. */
export async function stairs(p: TowerPlay, sign: Gauge, again = false): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, up = (k = 1) => new THREE.Vector3(LAST.x, s.hero.at.y + 1.6 + k * 0.1, LAST.z), WORK = { x: -0.95, y: 3.0, z: -1.0, dist: 4.9, yaw: 0.16, pitch: 0.12, low: 0.35, tall: { dist: 3.9, x: -0.95 } };

  if (!again) await comeIn(p); else { s.stand(0, 340, 1.35, 2.9); s.look(null); s.cut(); p.hud.air.set({ wind: 0.4, birds: 0.2 }); void p.hud.dim(false, 900); await p.wait(1); }
  let ready: () => void = () => {}; const go = new Promise<void>((r) => { ready = r; }); let boards = false;
  const [bx, bz] = at('boards'), [cx, cz] = [Math.sin((STAIR.from * Math.PI) / 180) * STAIR.r, Math.cos((STAIR.from * Math.PI) / 180) * STAIR.r];
  p.list = () => [...(boards ? [] : [{ id: 'boards', icon: '🪵', label: 'Take the four boards', x: bx, y: 0.6, z: bz, next: true }]), { id: 'stairs', icon: '⬆️', label: 'Climb the stairs', x: cx, y: 1.0, z: cz, stand: [cx, cz] as [number, number], next: boards }];
  p.help = () => ({ x: boards ? cx : bx, z: boards ? cz : bz, think: boards ? p.by('Up the stairs!', 'And now up, as far as it goes.') : p.by('My boards!', 'My four boards from the workshop lie here at the door.'), radio: 'The boards first, dear, and then the stairs. Otherwise you walk everything twice.' });
  p.act = async (id) => { if (id === 'boards') { s.hero.hold('pick'); await p.wait(0.6); hear.drop('wood', 0.7); boards = true; s.took(); s.hero.hold(null); void p.think(p.by('Four boards! On my back.', 'Four boards, 60 centimetres each. Onto my back with them.')); return; } if (boards) { ready(); return; } void p.think(p.by('Steps are missing up there! I need my boards.', 'Up there four steps are missing. And my boards still lie at the door.')); };
  p.free(true); await go; p.begin(); s.step(0, 0); s.foldLanding(true); follow(p, 2);
  await climb(p, GOOD);
  s.climbing!.moving = 0; s.look(WORK, 1.6); hear.creak(0.6); await p.wait(1.3); await p.say('hero', p.by('Here is the hole. Four steps are gone!', `Step ${GOOD} is the last good one. From here to the landing there is only air: ${GAP.up} centimetres up and ${GAP.on} along the wall.`)); mentor.hide();

  /* ---- a foot tries every stair ---- */
  const tooHigh = async (words: string, again: string) => { hear.creak(0.5); await slip(p, GOOD + 0.45, 0.6); hear.thud(); p.hud.word('OOF!', up(), { big: true }); await slip(p, GOOD, 0.35); await p.say('hero', words, [again]); mentor.hide(); };
  const slides = async (words: string, again: string) => { await slip(p, GOOD + 1.7, 0.9); hear.drag(); p.hud.word('SLIP!', up(), { big: true }); hear.whine(); await slip(p, GOOD, 0.4); hear.thud(); await p.say('hero', words, [again]); mentor.hide(); };
  const stumbles = async (words: string, again: string) => { await slip(p, RISES - 1.4, 1.5); hear.thud(); p.hud.word('OOPS!', up(3), { big: true }); await p.wait(0.6); await slip(p, GOOD, 1.1); await p.say('hero', words, [again]); mentor.hide(); };
  const measured = ctx.stage === 'engineer' || ctx.stage === 'planner';
  if (p.easy) await postAfterPost(); else if (measured) await chosen(); else await counted();
  sfx.right(); mentor.hide();

  /** The youngest: four posts, from the shortest to the longest. */
  async function postAfterPost() {
    let set: number[] = []; s.posts(set); const NAMES = ['short', 'longer', 'long', 'very long'], BAR = ['▂', '▄', '▆', '█'];
    while (set.length < POSTS.length) {
      const c = await choose(p, 'hero', set.length ? 'Good! And the next post?' : 'A post for every step. Which one comes first?', POSTS.map((cm, i) => ({ id: String(cm), icon: BAR[i], name: NAMES[i], off: set.includes(cm) }))), cm = Number(c), fit = fitsNext(cm, set.length); hear.drop('wood', 0.8); s.posts([...set, cm]); await p.wait(0.6); ctx.noticed('logic', fit === 'good');
      if (fit === 'good') { set = [...set, cm]; s.hero.hold('fix'); for (const w of ['tok', 'TOK!']) { hear.thud(); hear.drop('wood', 0.9); p.hud.word(w, up(), { ms: 260 }); await p.wait(0.3); } s.hero.hold(null); } else { await tooHigh('Too high! My leg does not go up there.', 'Another one ▸'); s.posts(set); }
    }
    await p.say('hero', 'Short, longer, long, very long. That is a stair!');
  }
  /** How many boards fill the gap? */
  async function counted() {
    for (let n = 2; ; ) {
      n = await dial(mentor, 'hero', 'How many boards do I put into the gap? They always have the same distance.', { icon: '🪵', min: 1, max: 8, start: n, unit: 'boards', go: 'Try it ▸' }); mentor.hide(); s.steps(n); hear.drop('wood', 0.9); await p.wait(0.8); const f = feels(n); ctx.noticed('number', f === 'good'); if (f === 'good') break; const { rise, going } = split(n);
      if (f === 'high') await tooHigh(`My knee comes up to my chin! ${n} ${n === 1 ? 'board makes' : 'boards make'} steps of ${Math.round(rise)} centimetres. Nobody carries a lamp up here.`, 'Again ▸'); else await slides(`${n} boards, but every step is only ${Math.round(going)} centimetres deep. My heel hangs in the air.`, 'Again ▸');
    }
    await p.say('hero', `Four boards, and the landing is the fifth step. ${GAP.up} divided by 5 makes 20 centimetres each. Exactly like all the steps below.`);
  }
  /** How high (and how deep) is one step? */
  async function chosen() {
    const plan = ctx.stage === 'planner'; let rise = 30, going = 0;
    for (;;) {
      rise = await dial(mentor, 'hero', `${GAP.up} centimetres up. How high do I make one step?`, { icon: '📏', min: 8, max: 40, step: 1, start: rise, unit: 'cm', go: 'Try it ▸' }); mentor.hide(); const shown = Math.min(9, Math.max(1, Math.ceil(GAP.up / rise - 0.01) - 1)), f = builds(rise); s.steps(shown, rise, (GAP.on * rise) / GAP.up); hear.drop('wood', 0.9); await p.wait(0.8); ctx.noticed('number', f === 'good'); if (f === 'good') break;
      if (f === 'high') await tooHigh(`${rise} centimetres: that is a ladder, not a stair. With the lamp on my shoulder I would fall backwards. More than 22 is not allowed in any house, and I know why now.`, 'Again ▸'); else if (f === 'flat') await slides(`Low steps, and so many of them that each one is only ${Math.round((GAP.on * rise) / GAP.up)} centimetres deep. My heel hangs in the air.`, 'Again ▸'); else await stumbles(`The last step is only ${Math.round(GAP.up % rise)} centimetres high. All the others were ${rise}, my foot believed them, and down it came. Every step must be the same.`, 'Again ▸');
    }
    if (plan) for (going = 34; ; ) {
      going = await dial(mentor, 'hero', `20 up, five times. And along the wall I have ${GAP.on} centimetres. How deep is one step?`, { icon: '📐', min: 16, max: 36, step: 1, start: going, unit: 'cm', go: 'Try it ▸' }); mentor.hide(); const f = builds(rise, going); s.steps(4, rise, going); hear.drop('wood', 0.9); await p.wait(0.8); ctx.noticed('number', f === 'good'); if (f === 'good') break;
      if (f === 'flat') await slides(`${going} centimetres. That is shorter than my boot. Up I might get, but never down again.`, 'Again ▸'); else { hear.creak(0.6); await p.wait(0.5); await p.say('hero', f === 'far' ? `Five times ${going} makes ${5 * going}. The stair runs ${5 * going - GAP.on} centimetres past the landing.` : `Five times ${going} makes ${5 * going}. The stair ends ${GAP.on - 5 * going} centimetres before the landing, and that is exactly where I would step.`, ['Again ▸']); mentor.hide(); }
    }
    await p.say('hero', 'Four boards and the landing: five times 20 up, five times 26 along. Twice up and once along makes 66 centimetres, and that is about one stride of mine. My legs know this stair already.');
  }

  /* ---- nails, and the first step on own boards ---- */
  s.steps(4); let n = 0, tick = 0.3; s.hero.hold('fix'); await holdUntil(p, '🔨', p.by('Hammer!', 'Nail them down'), 'nail', (dt) => { if (dt && (tick += dt) > 0.3) { tick = 0; n++; hear.drop('wood', 0.9); hear.thud(); p.hud.word(['tok', 'TOK', 'tok', 'TOK!'][(n - 1) % 4], up(), { ms: 240 }); } return n >= 8; }); s.hero.hold(null); hear.star(3); s.look(null); void p.think(p.by('Now I try my own stairs!', 'My own boards, my own nails. Now my own feet.')); sign.set(null);
  await climb(p, RISES, p.by('Up!', 'Step on it')); s.foldLanding(false); s.stand(1, 300, 1.45, -0.4); s.look({ x: 0, y: FLOORS[1] + 1.2, z: 0, dist: 7, yaw: 0.05, pitch: 0.16, tall: { dist: 5.6, x: -0.7 } }, 1.6); s.dog.joy(1.6); hear.bark(); sfx.badge(); await p.wait(1.2);
  await p.say('hero', p.by('They hold! I built stairs!', 'They hold. Nothing moves, nothing creaks. In the workshop it was a board. Now it is a way up.')); mentor.hide();
}
