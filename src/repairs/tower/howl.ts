/** The second part: a ribbon finds the wind, a bottle sings the same song, and mortar ends it. */
import * as THREE from 'three';
import { sfx } from '../../island/sfx';
import { choose, holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import { climb, toStairs, type TowerPlay } from './climb';
import { FLOORS, R, STAIR, at, spot } from './plan';
import { CRACK, NEAR, RISES, draught, holds, tone, type Filler } from './rules';

const Y = FLOORS[1], ROOM = { x: 0, y: Y + 1.2, z: 0, dist: 7, yaw: 0.05, pitch: 0.17, tall: { dist: 5.8 } };
export async function howl(p: TowerPlay): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, dog = ctx.dog, [cx, cz] = spot(CRACK, R), hole = new THREE.Vector3(cx + 0.5, Y + 2.3, cz), WALL = { x: cx + 0.75, y: Y + 1.35, z: cz + 0.1, dist: 3.9, yaw: 0.75, pitch: 0.08, low: 0.2, tall: { dist: 3.7 } },
    FLIES = { x: cx + 0.95, y: Y + 0.8, z: cz + 0.1, dist: 3.9, yaw: 0.12, pitch: 0.1, low: 0.2, tall: { dist: 4.2 } };                          // from the side of the hand that holds the ribbon
  p.hud.air.set({ wind: 0.8 }); s.look(ROOM, 1.6); await p.wait(0.8);
  const gust = async (loud: number) => { s.gust = 1; hear.howl(loud); p.hud.word('WHOOOOO', hole, { big: true, cold: true, ms: 2600 }); await p.wait(2.6); s.gust = 0.5; };
  s.dog.dogRest('idle'); void gust(1); await p.wait(1.4); hear.whine(); await p.wait(1.1);
  await p.say('hero', p.by('Here it is, very loud! Is it a ghost? My ribbon can feel the wind. I look for it!', `Here it is, right next to me. So many nights I have listened to it. A ghost? Then it blows, because my hair moves. A ribbon in my hand will tell me from where.`)); mentor.hide();

  /* ---- where does it blow? ---- */
  s.ribbonOn = true; s.look(null); let found: () => void = () => {}; const here = new Promise<void>((r) => { found = r; }); let told = 0;
  p.list = () => []; p.help = () => ({ x: s.hero.at.x + (cx - s.hero.at.x) * 0.6, z: s.hero.at.z + (cz - s.hero.at.z) * 0.6, think: p.by('Where does the ribbon fly? Go there!', 'In still air the ribbon hangs down. Where it flies, there is wind.'), radio: 'Slowly along the wall, dear. The ribbon is cleverer than our ears.' });
  p.put = { label: p.by('👆 Here!', '👆 It comes from here!'), go: async () => {
    if (s.toCrack < NEAR + 0.35) { found(); return; } ctx.noticed('logic', false); const a = s.hero.at, l = Math.hypot(a.x, a.z) || 1; s.hero.face((a.x / l) * 3, (a.z / l) * 3); s.hero.hold('use'); await p.wait(0.7); s.hero.hold(null); const k = draught(s.toCrack);
    void p.think(k > 0.12 ? p.by('A little wind. More that way!', 'The ribbon moves, but it points past me. The wind only comes by here.') : p.by('No wind here. Cold stone.', told++ ? 'Nothing. The ribbon hangs like washing without wind.' : 'Cold stone, and the ribbon hangs straight down. Not here.'));
  } }; void p.think(p.by('Walk! Look at the ribbon.', 'I walk around and watch the ribbon.')); p.free(true); const again = window.setInterval(() => { hear.howl(0.55); }, 7600); await here; clearInterval(again); p.begin(); ctx.noticed('logic', true); await s.walk(cx + 0.62, cz + 0.15, [cx, cz]); s.look(FLIES, 1.4); await p.wait(1.6);
  await p.say('hero', p.by('It flies! Behind this old map!', 'It stands straight out from the wall. And the wall here is an old sea chart that breathes.'), [p.by('Look behind it ▸', 'Take it down ▸')]); mentor.hide(); s.look(WALL, 1.2); s.hero.hold('use'); await p.wait(0.4); hear.paper(); s.uncover(); await p.wait(1.0); s.hero.hold(null); s.ribbonOn = false; hear.hiss(); p.hud.word('PFFFFF', hole, { cold: true, ms: 1400 }); await p.wait(1.1);
  await p.say('hero', p.by('A crack! The wind comes in here.', 'A crack, as long as my leg and as thin as a finger. The wind squeezes through it. But since when does wind sing?')); mentor.hide();

  /* ---- the same song from a bottle ---- */
  const [tx, tz] = at('trunk'); s.look(null); let went: () => void = () => {}; const there = new Promise<void>((r) => { went = r; }); p.list = () => [{ id: 'bottles', icon: '🍾', label: 'Blow over a bottle', x: tx, y: Y + 1.1, z: tz, stand: [tx - 0.62, tz + 0.12], next: true }]; p.act = async () => { went(); }; p.help = () => ({ x: tx - 0.6, z: tz, think: p.by('The bottles can sing too!', 'Old bottles on the trunk. They can sing too, when somebody blows over them.'), radio: 'Your cousin once played a whole song on those bottles, dear.' }); p.free(true); await there; p.begin(); s.look({ x: tx - 0.2, y: Y + 1.25, z: tz + 0.1, dist: 4.1, yaw: -0.35, pitch: 0.14, low: 0.35, tall: { dist: 3.3 } }, 1.7); await p.wait(0.7);
  const AIR = { small: 0.28, half: 0.5, big: 1 }, WORD = { small: 'hiiii', half: 'huuuu', big: 'HOOOOO' }; const off = new Set<keyof typeof AIR>(); for (;;) {
    const b = await choose(p, 'hero', off.size ? p.by('And another one?', 'Which one sings as deep as the tower?') : p.by('Which bottle sings like the tower?', 'If I blow over a bottle, it sings. Which one has the voice of the tower?'), [{ id: 'small' as const, icon: '🧪', name: 'Small', off: off.has('small') }, { id: 'half' as const, icon: '🍾', name: 'Half full', off: off.has('half') }, { id: 'big' as const, icon: '🏺', name: 'Big, empty', off: off.has('big') }]);
    s.hero.hold('use'); await p.wait(0.4); hear.bottle(tone(AIR[b])); p.hud.word(WORD[b], new THREE.Vector3(tx, Y + 1.25, tz), { big: b === 'big', ms: 1700 }); await p.wait(2.0); s.hero.hold(null); if (b === 'big') break; off.add(b); ctx.noticed('logic', false); await p.say('hero', b === 'small' ? p.by('Too high! Like a bird.', 'Like a little bird. The tower is no bird.') : p.by('Too high! The tower sings deeper.', 'Deeper, but not deep enough. The water takes the room away from the air.'), ['Another one ▸']); mentor.hide();
  }
  await p.wait(0.3); void gust(0.8); await p.wait(2.2); s.look(ROOM, 1.6); sfx.right();
  await p.say('hero', p.by('The same song! The tower is a big, big bottle!', `The same song. I blow over the bottle, and the air inside begins to swing. The wind blows over the crack, and the whole tower swings.${ctx.age >= 11 ? ' Much room, deep voice. Little room, high voice.' : ''} It is a bottle, and we stand in it, ${dog}.`)); await p.say('hero', p.by('No ghost! Only wind.', 'So that is what my cousin was afraid of, all these years. A bottle.')); mentor.hide();

  /* ---- what stays in the crack? ---- */
  await s.walk(cx + 0.62, cz + 0.15, [cx, cz]); s.look(WALL, 1.6); const tried = new Set<Filler>(); for (;;) {
    const f = await choose(p, 'hero', p.by('What do I put in?', 'And now I close its mouth. With what?'), [{ id: 'cloth' as const, icon: '🧣', name: 'A cloth', off: tried.has('cloth') }, { id: 'sand' as const, icon: '⏳', name: 'Dry sand', off: tried.has('sand') }, { id: 'mortar' as const, icon: '🪣', name: 'Lime, sand, water', off: false }]); s.hero.hold('fix'); if (holds(f)) break; tried.add(f); ctx.noticed('logic', false);
    await s.over(0.9, (k) => s.close(k * 0.75)); s.hero.hold(null); await p.wait(0.4); hear.howl(0.7); await p.wait(0.6); s.close(0); hear.hiss(); p.hud.word(f === 'cloth' ? 'FLUPP!' : 'TSSSS', hole, { big: true }); if (f === 'cloth') s.dog.joy(0.8); await p.wait(0.8);
    await p.say('hero', f === 'cloth' ? p.by('It flew away!', `The next gust has blown it right over ${dog}'s ears. Cloth only fills a crack until the wind means it.`) : p.by('The sand runs out!', 'It runs out at the bottom as fast as I fill it in at the top. Nothing holds one grain to the next.'), ['Again ▸']); mentor.hide();
  }
  let k = 0, tick = 0; await holdUntil(p, '🪣', p.by('Press it in!', 'Press the mortar in'), 'mortar', (dt) => { k = Math.min(1, k + dt / 2.8); if (dt && (tick += dt) > 0.42) { tick = 0; hear.scratch(); if (k < 0.85) hear.bottle(1 + k * 0.9); } s.close(k); p.hud.air.set({ wind: 0.8 * (1 - k) + 0.1 }); return k >= 1; }); s.hero.hold(null); s.gust = 0; hear.star(2); await p.wait(1.6);
  await p.say('hero', p.by('It is quiet. Good night, ghost!', `Lime holds the sand, and the sand holds the wall. Listen, ${dog}. No, there is nothing any more. Almost a pity.`)); mentor.hide(); sfx.badge(); s.dog.joy(1.4); hear.bark(); s.look(null);

  /* ---- and up ---- */
  let up: () => void = () => {}; const go = new Promise<void>((r) => { up = r; }); const [ux, uz] = spot(STAIR.from, STAIR.r); p.list = () => [{ id: 'stairs', icon: '⬆️', label: 'Climb to the lamp', x: ux, y: Y + 1, z: uz, stand: [ux, uz], next: true }]; p.act = async () => { up(); }; p.help = () => ({ x: ux - 0.3, z: uz, think: p.by('Up to the lamp!', `${RISES} more steps, and these are all good.`), radio: 'The lamp is waiting, dear.' }); p.free(true); await go; p.begin(); await toStairs(p, 1); await climb(p, RISES);
}
