/** The first part of the tower: up to the last good step, and a stair that is built until a foot can trust it. */
import * as THREE from 'three';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { choose, holdUntil, type Gauge } from '../../stage/hands';
import type { Doable } from '../../stage/play';
import { hear } from '../../stage/sound';
import { climb, follow, slip, type TowerPlay } from './climb';
import { FLOORS, LAST, STAIR, at, spot } from './plan';
import { GAP, GOOD, POSTS, RISES, builds, feels, fitsNext, split } from './rules';

/** Through the door for the first time: so high, and it howls. */
async function comeIn(p: TowerPlay): Promise<void> {
  const s = p.set, { mentor } = p.hud;
  s.stand(0, 340, 1.35, 2.9); s.look({ x: 0, y: 6.6, z: 0, dist: 11, yaw: 0.35, pitch: -0.12, tall: { dist: 10 } }, 9); s.cut(); p.hud.air.set({ wind: 0.6, birds: 0.25 }); void p.hud.dim(false, 900); await p.wait(0.5); s.look({ x: 0, y: 1.5, z: 0, dist: 8.2, yaw: 0.12, pitch: 0.12, tall: { dist: 6.6 } }, 0.75); await p.wait(1.6); hear.howl(); p.hud.word('WHOOOOO', new THREE.Vector3(-1.2, 4.3, -1), { big: true, cold: true, ms: 2600 }); await p.wait(2.0); hear.whine();
  mentor.hide(); s.look(null);
}
/** Up to the last good step: four are missing, and the nails lie in a row. The hero takes the old step at the foot down to the workshop. */
export async function hole(p: TowerPlay): Promise<void> {
  const s = p.set, foot = spot(STAIR.from, STAIR.r), door: [number, number] = [0, 1.75]; s.boards.visible = false; s.weaken(); await comeIn(p);
  const one = async (d: Doable, help: ReturnType<TowerPlay['help']>) => { let go: () => void = () => {}; const done = new Promise<void>((r) => { go = r; }); p.list = () => [{ ...d, next: true }]; p.help = () => help; p.act = async () => { go(); }; p.free(true); await done; p.begin(); };
  await one({ id: 'stairs', icon: '⬆️', label: 'Climb the stairs', x: foot[0], y: 1, z: foot[1], stand: foot }, { x: foot[0], z: foot[1], hint: 'Up the stairs!' });
  s.step(0, 0); s.foldLanding(true); follow(p, 2); await climb(p, GOOD); s.look({ x: -0.95, y: 3, z: -1, dist: 4.9, yaw: 0.16, pitch: 0.12, low: 0.35, tall: { dist: 3.9, x: -0.95 } }, 1.6); await p.wait(1.4); hear.whine(); await p.wait(0.8); await p.talk('steps');
  let down = GOOD; s.step(0, GOOD, true); let t = p.clock; while (down > 0) { await p.wait(1 / 60); const by = (p.clock - t) * 5; t = p.clock; down -= by; s.climb(-by); follow(p, 1.8); } s.foldLanding(false); s.stand(0, STAIR.from - 8, STAIR.r, 0); s.look(null);
  const r = s.rotten; await one({ id: 'step', icon: '🪵', label: 'Take the old step', x: r.x, y: 0.5, z: r.z }, { x: r.x, z: r.z, hint: 'I take the old step with me!' });
  s.hero.hold('pick'); await p.wait(0.6); s.pick(); hear.drop('wood', 0.5); s.hero.hold(null);
  await one({ id: 'out', icon: '🚪', label: 'Go outside', x: door[0], y: 1.2, z: door[1], stand: door }, { x: door[0], z: door[1], hint: 'To the workshop!' }); hear.creak(1.1); await p.hud.dim(true, 600);
}

/** With new boards: up to the last good step, and a stair that is built until a foot can trust it. */
export async function stairs(p: TowerPlay, sign: Gauge): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, up = (k = 1) => new THREE.Vector3(LAST.x, s.hero.at.y + 1.6 + k * 0.1, LAST.z), WORK = { x: -0.95, y: 3.0, z: -1.0, dist: 4.9, yaw: 0.16, pitch: 0.12, low: 0.35, tall: { dist: 3.9, x: -0.95 } };

  s.stand(0, 340, 1.35, 2.9); s.look(null); s.cut(); p.hud.air.set({ wind: 0.4, birds: 0.2 }); void p.hud.dim(false, 900); await p.wait(1);
  let ready: () => void = () => {}; const go = new Promise<void>((r) => { ready = r; }); let boards = false;
  const [bx, bz] = at('boards'), [cx, cz] = [Math.sin((STAIR.from * Math.PI) / 180) * STAIR.r, Math.cos((STAIR.from * Math.PI) / 180) * STAIR.r];
  p.list = () => [...(boards ? [] : [{ id: 'boards', icon: '🪵', label: 'Take the four boards', x: bx, y: 0.6, z: bz, next: true }]), { id: 'stairs', icon: '⬆️', label: 'Climb the stairs', x: cx, y: 1.0, z: cz, stand: [cx, cz] as [number, number], next: boards }];
  p.help = () => ({ x: boards ? cx : bx, z: boards ? cz : bz, hint: boards ? 'Up the stairs!' : 'My boards!' });
  p.act = async (id) => { if (id === 'boards') { s.hero.hold('pick'); await p.wait(0.6); hear.drop('wood', 0.7); boards = true; s.took(); s.hero.hold(null); return; } if (boards) { ready(); return; } void p.hint('Steps are missing up there! I need my boards.'); };
  p.free(true); await go; p.begin(); s.step(0, 0); s.foldLanding(true); follow(p, 2);
  await climb(p, GOOD);
  s.climbing!.moving = 0; s.look(WORK, 1.6); hear.creak(0.6); await p.wait(1.3); mentor.hide();

  /* ---- a foot tries every stair ---- */
  const tooHigh = async (words: string) => { hear.creak(0.5); await slip(p, GOOD + 0.45, 0.6); hear.thud(); p.hud.word('OOF!', up(), { big: true }); await slip(p, GOOD, 0.35); await p.hint(words); mentor.hide(); };
  const slides = async (words: string) => { await slip(p, GOOD + 1.7, 0.9); hear.drag(); p.hud.word('SLIP!', up(), { big: true }); hear.whine(); await slip(p, GOOD, 0.4); hear.thud(); await p.hint(words); mentor.hide(); };
  const stumbles = async (words: string) => { await slip(p, RISES - 1.4, 1.5); hear.thud(); p.hud.word('OOPS!', up(3), { big: true }); await p.wait(0.6); await slip(p, GOOD, 1.1); await p.hint(words); mentor.hide(); };
  const measured = ctx.stage === 'engineer' || ctx.stage === 'planner';
  if (p.easy) await postAfterPost(); else if (measured) await chosen(); else await counted();
  sfx.right(); mentor.hide();

  /** The youngest: four posts, from the shortest to the longest. */
  async function postAfterPost() {
    let set: number[] = []; s.posts(set); const NAMES = ['short', 'longer', 'long', 'very long'], BAR = ['▂', '▄', '▆', '█'];
    while (set.length < POSTS.length) {
      const c = await choose(p, set.length ? 'Good! And the next post?' : 'A post for every step. Which one comes first?', POSTS.map((cm, i) => ({ id: String(cm), icon: BAR[i], name: NAMES[i], off: set.includes(cm) }))), cm = Number(c), fit = fitsNext(cm, set.length); hear.drop('wood', 0.8); s.posts([...set, cm]); await p.wait(0.6); ctx.noticed('logic', fit === 'good');
      if (fit === 'good') { set = [...set, cm]; s.hero.hold('fix'); for (const w of ['tok', 'TOK!']) { hear.thud(); hear.drop('wood', 0.9); p.hud.word(w, up(), { ms: 260 }); await p.wait(0.3); } s.hero.hold(null); } else { await tooHigh('Too high! My leg does not go up there.'); s.posts(set); }
    }
  }
  /** How many boards fill the gap? */
  async function counted() {
    for (let n = 2; ; ) {
      n = await dial(mentor, 'How many boards for the gap?', { icon: '🪵', min: 1, max: 8, start: n, unit: 'boards', go: 'Try it ▸' }); mentor.hide(); s.steps(n); hear.drop('wood', 0.9); await p.wait(0.8); const f = feels(n); ctx.noticed('number', f === 'good'); if (f === 'good') break; const { rise, going } = split(n);
      if (f === 'high') await tooHigh(`${Math.round(rise)} cm! Much too high.`); else await slides(`Only ${Math.round(going)} cm deep! My foot slips off.`);
    }
  }
  /** How high (and how deep) is one step? */
  async function chosen() {
    const plan = ctx.stage === 'planner'; let rise = 30, going = 0;
    for (;;) {
      rise = await dial(mentor, `${GAP.up} cm up. How high is one step?`, { icon: '📏', min: 8, max: 40, step: 1, start: rise, unit: 'cm', go: 'Try it ▸' }); mentor.hide(); const shown = Math.min(9, Math.max(1, Math.ceil(GAP.up / rise - 0.01) - 1)), f = builds(rise); s.steps(shown, rise, (GAP.on * rise) / GAP.up); hear.drop('wood', 0.9); await p.wait(0.8); ctx.noticed('number', f === 'good'); if (f === 'good') break;
      if (f === 'high') await tooHigh(`${rise} cm! That is a ladder, not a stair.`); else if (f === 'flat') await slides(`Only ${Math.round((GAP.on * rise) / GAP.up)} cm deep! My foot slips off.`); else await stumbles(`The last step is only ${Math.round(GAP.up % rise)} cm high! All must be the same.`);
    }
    if (plan) for (going = 34; ; ) {
      going = await dial(mentor, `${GAP.on} cm along the wall. Five steps. How deep is one step?`, { icon: '📐', min: 16, max: 36, step: 1, start: going, unit: 'cm', go: 'Try it ▸' }); mentor.hide(); const f = builds(rise, going); s.steps(4, rise, going); hear.drop('wood', 0.9); await p.wait(0.8); ctx.noticed('number', f === 'good'); if (f === 'good') break;
      if (f === 'flat') await slides(`${going} cm! That is shorter than my boot.`); else { hear.creak(0.6); await p.wait(0.5); await p.hint(f === 'far' ? `${5 * going - GAP.on} cm too far!` : `${GAP.on - 5 * going} cm too short!`); mentor.hide(); }
    }
  }

  /* ---- nails, and the first step on own boards ---- */
  s.steps(4); let n = 0, tick = 0.3; s.hero.hold('fix'); await holdUntil(p, '🔨', 'Hammer!', 'nail', (dt) => { if (dt && (tick += dt) > 0.3) { tick = 0; n++; hear.drop('wood', 0.9); hear.thud(); p.hud.word(['tok', 'TOK', 'tok', 'TOK!'][(n - 1) % 4], up(), { ms: 240 }); } return n >= 8; }); s.hero.hold(null); hear.star(3); s.look(null); sign.set(null);
  await climb(p, RISES, 'Up!'); s.foldLanding(false); s.stand(1, 300, 1.45, -0.4); s.look({ x: 0, y: FLOORS[1] + 1.2, z: 0, dist: 7, yaw: 0.05, pitch: 0.16, tall: { dist: 5.6, x: -0.7 } }, 1.6); s.dog.joy(1.6); hear.bark(); sfx.badge(); await p.wait(1.2);
  mentor.hide();
}
