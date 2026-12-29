/** The door to the roof of the long house: it hangs on one hinge, the wind blows over the gap, and the whole tower howls. The hero hangs it straight, and steps out over the island. */
import * as THREE from 'three';
import { sfx } from '../../island/sfx';
import { choose, holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { TowerPlay } from './climb';
import { FLOORS, GATE } from './plan';

const Y = FLOORS[1], NEAR: [number, number] = [-1.42, 0.12], OUT: [number, number] = [-4.4, 0.4], RAIL: [number, number] = [-6.2, 1.45];
export async function howlingDoor(p: TowerPlay): Promise<void> {
  const s = p.set, { mentor } = p.hud, dog = p.ctx.dog, gap = new THREE.Vector3(-GATE.out + 0.3, Y + 1.7, 0); let go: () => void = () => {}; const step = () => new Promise<void>((r) => { go = r; });
  const howl = async (k = 1) => { s.door.gust = 1; hear.howl(k); p.hud.word('WHOOOOO', gap, { big: true, cold: true, ms: 2600 }); await p.wait(2.2); s.door.gust = 0.4; };
  p.hud.air.set({ wind: 0.6, birds: 0.15 }); void howl(); await p.wait(1.4); hear.whine(); await s.dogTo(-0.5, 0.7, true, [-2.2, 0]); s.look({ x: -1.5, y: Y + 1.05, z: 0, dist: 4.6, yaw: 0.75, pitch: 0.12, low: 0.3, tall: { dist: 3.9 } }, 1.6); await p.wait(0.8);
  await p.say('hero', p.by('It howls! It comes from that door!', 'There it is again. And this time I stand right next to it. It comes from that door.')); mentor.hide(); s.look(null);
  let wait = step(); p.list = () => [{ id: 'gate', icon: '🚪', label: 'Look at the door', x: -2.2, y: Y + 1.2, z: 0, stand: NEAR, next: true }]; p.help = () => ({ x: NEAR[0], z: NEAR[1], think: p.by('The door makes that noise!', 'A door that howls. I want to see how it does that.'), radio: 'Is that wind in your radio, dear?' }); p.act = async () => { go(); }; p.free(true); await wait; p.begin();

  /* ---- what is wrong with it ---- */
  const CLOSE = { x: -2.0, y: Y + 1.05, z: 0, dist: 3.3, yaw: 1.0, pitch: 0.1, low: 0.25, tall: { dist: 3 } }; s.look(CLOSE, 1.6); await s.walk(-1.42, -0.92, [-2.3, 0]); s.hero.hold('use'); await p.wait(0.7); hear.creak(0.8); await p.wait(0.6); s.hero.hold(null);
  await p.say('hero', p.by('The door is broken! The wind blows through the gap.', 'It hangs on one hinge, a board is broken, and it does not close any more. The wind blows over the gap, like somebody who blows over a bottle. Only that this bottle is a tower.'));
  for (const gone = new Set<string>(); ;) {
    const c = await choose(p, 'hero', gone.size ? p.by('And now?', 'So what does help?') : p.by('How do I make it quiet?', 'How do I make it quiet, so that it stays quiet?'), [{ id: 'cloth', icon: '🧣', name: 'Push cloth into the gap', off: gone.has('cloth') }, { id: 'tie', icon: '🪢', name: 'Tie it shut with a rope', off: gone.has('tie') }, { id: 'mend', icon: '🔨', name: 'Hang it straight again', off: false }]); p.ctx.noticed('logic', c === 'mend'); if (c === 'mend') break; gone.add(c);
    s.hero.hold('pick'); hear[c === 'tie' ? 'rope' : 'drag'](); await p.wait(1); s.hero.hold(null);
    if (c === 'cloth') { await p.say('hero', p.by('Quiet!', 'Quiet. For as long as the wind breathes in.'), ['...']); mentor.hide(); await howl(1.1); await p.say('hero', p.by('The cloth flew away!', 'And there it goes, out over the roof. The wind is stronger than a piece of cloth.')); }
    else { await howl(0.7); await p.say('hero', p.by('It still howls. And now I cannot get out!', 'Now it howls a little lower. And nobody can get out on the roof any more. That is not repaired, that is hidden.')); } mentor.hide();
  }
  let n = 0, tick = 0.3; s.hero.hold('fix'); await holdUntil(p, '🔨', p.by('Hammer!', 'Hang it straight'), 'hang', (dt) => { if (dt && (tick += dt) > 0.3) { tick = 0; n++; hear.drop('wood', 0.9); hear.thud(); p.hud.word(['tok', 'TOK', 'tok', 'TOK!'][(n - 1) % 4], gap, { ms: 240 }); s.door.straighten(Math.min(1, n / 9)); } return n >= 9; });
  s.hero.hold(null); s.door.mend(); hear.creak(0.5); await p.wait(0.9); hear.thud(); p.hud.air.set({ wind: 0.12, birds: 0.3 }); await p.wait(1.6);
  await p.say('hero', p.by('Quiet! I made the monster quiet.', `A new board, the nails from the old steps, and a hinge that sits. ... Do you hear that, ${dog}? Nothing. That was the monster: a door.`)); sfx.badge(); s.dog.joy(1.2); mentor.hide(); s.look(null);

  /* ---- out on the roof, over the island ---- */
  wait = step(); p.list = () => [{ id: 'roof', icon: '👀', label: 'Go out on the roof', x: OUT[0], y: Y + 1.4, z: OUT[1], stand: OUT, next: true }]; p.help = () => ({ x: OUT[0], z: OUT[1], think: p.by('What is behind the door?', 'I have repaired a door. Now I want to know where it goes.'), radio: 'Go and look, dear. It is a good door now.' }); p.act = async () => { go(); }; p.free(true); await wait; p.begin();
  void s.dogTo(OUT[0] - 0.6, OUT[1] - 0.8, false); await s.walk(...RAIL, [RAIL[0] - 1, 30]); p.hud.air.set({ wind: 0.3, sea: 0.45, birds: 0.4 }); s.look({ x: RAIL[0], y: Y + 1.5, z: RAIL[1], dist: 3.4, yaw: Math.PI + 0.35, pitch: 0.08, tall: { dist: 3.2 } }, 1.5); await p.wait(2.4);
  await p.say('hero', p.by('A balcony! I can see the whole bay!', 'The roof of the long house. A balcony as long as two buses, and in front of it the whole bay.'));
  s.hero.hold('use'); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.7); await p.say('hero', p.by('Grandpa, the tower howled! It was the door to the roof.', 'Grandpa, I know what howls. The door to the roof hung on one hinge. I have repaired it.'));
  await p.say('tamo', p.by('That door! I forgot to shut it once, and it howled the whole night.', 'That door! I forgot it once, on a night with a storm. I sat up at the lamp, and the whole island howled, and you two were so small. I never told anybody that it was my fault.')); await p.say('hero', p.by('So it was only a door?', 'So that was all? Samy has been afraid of a door for twelve years?'));
  hear.hiss(); await p.wait(1.6); await p.say('mira', p.by('... Yes, dear. Only a door. And now go on, up to the lamp!', '... Yes, dear. A door. ... And now go up to the lamp, before it gets late.')); hear.hiss(); s.hero.hold(null); await p.say('hero', p.by('Why was she so quiet?', `She waited a little too long, ${dog}. Did you hear that too?`)); mentor.hide(); s.look(null);
}
