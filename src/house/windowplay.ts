/** Coming in before the storm through the broken door. Then the storm throws the window open, and it rains in: what can hold the door, and what the window? */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { blocks, GALE, GLASS, holds, leaning, type Block, type Hold } from './gale';
import type { HousePlay } from './houseplay';
import { BY_PANE, DOORSTEP, HOUSE, PANE } from './plan';

const V = THREE.Vector3, CLOSE = { x: PANE.x, y: 1.15, z: PANE.z + 0.3, dist: 4.1, yaw: 0.42, pitch: 0.2, tall: { x: PANE.x - 0.27, dist: 4.5 } }, AT = BY_PANE;

/** Somebody was here before them. What that means, the player sees for themselves. */
export async function comeIn(p: HousePlay): Promise<void> {
  const s = p.inside; s.hero.put(-3.08, 3.6, Math.PI); s.dog.put(-2.75, 3.72, Math.PI); s.look({ x: 0, y: 0.4, z: 0, dist: 14.5 }); s.cut(); await p.hud.dim(true, 10); void p.hud.dim(false, 1600); hear.creak(1.4); await p.wait(1.2);
  s.look({ x: -2.6, y: 0.7, z: 1.6, dist: 7.2 }, 1.1); void s.dogTo(-2.35, 1.7); await s.walk(-3.0, 2.3); await p.wait(0.5);
  await p.say('hero', p.by('Hello? ... All the books are on the floor!', 'Hello? ... Nobody. And every single book lies on the floor.')); p.hud.mentor.hide();
}
/** Thunder first. Then the wind runs through the broken door and throws the window open. And only then the rain. */
export async function arrive(p: HousePlay): Promise<void> {
  const s = p.inside, dog = s.dog; p.words = false; s.lightning(); await p.wait(0.5); hear.thunder(); hear.thud(); p.hud.word('BROOOOM', p.over(s.hero.at, 2.1), { big: true, ms: 1700 }); hear.whine(); void s.dogTo(s.hero.at.x + 0.35, s.hero.at.z + 0.45, true); await p.wait(1.7);
  p.hud.air.set({ wind: 1 }); s.look({ x: DOORSTEP.x, y: 0.7, z: DOORSTEP.z, dist: 4.6 }, 1.6); s.blow(1); await p.wait(0.8); hear.creak(1.2); hear.thud(); p.hud.word('CLAP', new V(DOORSTEP.x, 1, HOUSE.d / 2 - 0.3), { big: true, cold: true }); await p.wait(0.9);
  s.look({ x: -1.15, y: 1.5, z: -4.6, dist: 3.3, yaw: 0.1, pitch: -0.05, tall: { dist: 2.6 } }, 1.9); await p.wait(0.8); s.hold(null); hear.thud(); hear.crack(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z), { big: true }); gust(p); s.lightning(); await p.wait(0.7); hear.thunder(); await p.wait(0.8);
  s.storm(true); p.hud.air.set({ rain: 1, wind: 1 }); p.hud.word('SHHHHHHH', new V(PANE.x, 1.9, PANE.z), { big: true, cold: true, ms: 2200 }); gust(p, 14); await p.wait(2.2); s.look(null); dog.joy(0.6); hear.bark(); p.words = true; s.blow(0.6);
  await p.say('hero', p.by('The door! First the door. Or the window never stays shut!', 'And now the rain. It comes in at the window, and the wind comes in at the door. First the door, or that window will never stay shut.')); p.hud.mentor.hide();
}
/** Cold wet air that comes in. */
function gust(p: HousePlay, n = 9) { for (let i = 0; i < n; i++) p.inside.steam.puff(new V(PANE.x + (i / n - 0.5) * 1.2, 1.2, PANE.z + 0.2), 0.2, 0.05, 0.5); }
/** The storm has it again. */
async function bang(p: HousePlay) { const s = p.inside; hear.creak(1.1); s.blow(1.25); s.hold(null); await p.wait(0.35); hear.thud(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z + 0.2), { big: true }); gust(p, 14); }
/** Something goes in front of the door, or under it. True when the wind has lost its way through the house. */
export async function wedge(p: HousePlay, id: Hold): Promise<boolean> {
  const s = p.inside, clack = (t: string) => p.hud.word(t, new V(DOORSTEP.x, 0.9, HOUSE.d / 2 - 0.3), { big: true }); s.look({ x: DOORSTEP.x, y: 0.7, z: DOORSTEP.z, dist: 4.2 }, 2);
  if (!blocks(id)) {
    s.hero.hold('use'); await p.wait(0.8); hear.creak(1); await p.wait(0.4); hear.drop('wood', 1); clack('CLAP'); s.thingHome(id as 'broom' | 'rope'); s.hero.hold(null); await p.wait(0.5);
    await p.say('hero', id === 'broom' ? p.by('It slips away! Too thin.', 'It bends, it slips, and the door laughs at me. Too thin.') : p.by('I cannot tie it to anything!', 'A rope needs two ends to hold on to. A handle, yes. And then? There is only a wall.')); p.hud.mentor.hide(); s.look(null); return false;
  }
  if (id === 'table') { await table(p, DOORSTEP.x, DOORSTEP.z); s.wedge(id); await s.walk(...s.nearFree(DOORSTEP.x + 0.4, DOORSTEP.z - 0.9), [DOORSTEP.x, HOUSE.d / 2]); } else { s.hero.hold('pick'); await p.wait(0.4); s.wedge(id as Block); s.hero.hold(null); }
  hear.creak(0.8); await p.wait(0.5); hear.thud(); clack('CLACK'); await p.wait(0.9); hear.thunder(); s.blow(0.35); sfx.right();
  await p.say('hero', id === 'stool' ? p.by('The stool holds the door!', 'The stool sits under the handle, and the wind can push as long as it likes.') : id === 'wood' ? p.by('The wood holds the door!', 'One piece of firewood under the door. The harder the wind pushes, the harder it sits.') : p.by('Nobody pushes that table away!', 'Four legs, one heavy table, one shut door. We eat somewhere else tonight.')); p.hud.mentor.hide(); s.look(null); return true;
}
/** The heavy table goes across the floor, step by step. */
async function table(p: HousePlay, x: number, z: number) { p.inside.hero.hold('use'); hear.drag(); await p.wait(0.5); hear.drag(); p.hud.word('SKRRR', new V(x, 0.8, z), { big: true, ms: 900 }); await p.wait(0.6); p.inside.hero.hold(null); }
/** Shut it with the hands. While the door is open, the wind wins; and later the catch comes off. True when the hero knows what is wrong with it. */
export async function shut(p: HousePlay, door: boolean): Promise<boolean> {
  const s = p.inside; s.look(CLOSE, 2.2); void s.dogTo(AT[0] - 0.85, AT[1] + 0.95, true, [PANE.x, PANE.z]); await s.walk(...AT, [PANE.x, PANE.z]); s.hero.hold('use'); s.hold(0.05); hear.creak(0.9); await p.wait(1.2);
  if (!door) {
    hear.creak(1.2); await p.wait(0.3); void bang(p); s.hero.hold(null); await p.wait(1.1);
    await p.say('hero', p.by('It flies open again! I feel wind on my back. From the door!', 'Shut. And open again. I push from the front, and the wind pushes me in the back. It comes in at the door.')); p.hud.mentor.hide(); s.look(null); s.blow(0.6); return false;
  }
  hear.drop('tin', 0.2); p.hud.word('KNACK', new V(PANE.x, 1.3, PANE.z + 0.2), { big: true, ms: 900 }); await p.wait(0.5); s.hold(null); s.blow(0.7); hear.creak(1.1); s.hero.hold('pick'); gust(p); await p.wait(0.9); s.hero.hold(null);
  await p.say('hero', p.by('Ow! The catch broke off, and it cut my finger. The window is broken too!', 'Ow. The catch comes off in my hand, and it bites my finger. So the window is broken too.')); await p.say('hero', p.by('That is a good start. Tss.', "Well. That's a good start. Tss.")); p.hud.mentor.hide(); s.look(null); s.blow(0.35); return true;
}
/** Try one of the things that lie around. True when the window stays shut. */
export async function tryIt(p: HousePlay, id: Hold, strong: boolean, first: boolean): Promise<boolean> {
  const s = p.inside, ok = holds(id, true, strong); s.look(CLOSE, 2.2); void s.dogTo(AT[0] - 0.85, AT[1] + 0.95, true, [PANE.x, PANE.z]); await s.walk(...AT, [PANE.x, PANE.z]); s.hold(0.06); s.hero.hold('use'); hear.creak(0.7); await p.wait(0.9); if (ok && first) p.ctx.noticed('logic', true);   // trying is free: a wrong thing never counts against the player
  if (id === 'rope') { s.carry(null); s.hero.hold('use'); for (let i = 0; i < 3; i++) { hear.rope(); await p.wait(0.4); } }
  else if (id === 'nails') { s.hero.hold('fix'); for (let i = 0; i < 6; i++) { hear.thud(); p.hud.word('TOK', new V(PANE.x - 0.6 + (i % 3) * 0.6, 0.9 + (i > 2 ? 0.6 : 0), PANE.z + 0.2), { ms: 500 }); await p.wait(0.35); } }
  else if (id === 'table') await table(p, PANE.x, PANE.z + 1);
  if (ok) {
    s.carry(null); s.holdBy(id); await p.wait(0.4); s.hero.hold(null); await s.walk(...s.nearFree(AT[0] - 0.3, AT[1] + 0.5), [PANE.x, PANE.z]);
    s.blow(1.3); hear.creak(1.1); await p.wait(0.6); if (id === 'rope') hear.rope(); p.hud.word('KRRR...', new V(PANE.x, 1.65, PANE.z + 0.2), { cold: true }); await p.wait(1.3); s.blow(0.2); sfx.right(); s.dog.joy(); hear.bark(); await p.wait(0.6);
    await p.say('hero', id === 'rope' ? p.by('It holds! The two halves want to go apart. The rope says no.', 'It holds! To open, the two halves have to move apart, and the rope does not let them.')
      : id === 'table' ? p.by('It holds! No table tonight.', 'It is not beautiful. But if it works, it is not stupid.') : id === 'nails' ? p.by('Nothing opens this window now!', 'Nailed shut. Tomorrow I have to take them all out again. Tonight I do not care.') : p.by('Now the broom is strong enough!', 'Without the wind from the door, even a broom is strong enough.'));
    if (id === 'rope' && p.ctx.stage !== 'helper' && !p.easy) await p.say('hero', `No wonder I could not hold it. A storm of ${GALE} metres a second leans on this window like ${Math.round(leaning(GALE, GLASS))} kilograms.`);
    p.hud.mentor.hide(); s.look(null); return true;
  }
  if (id === 'rope') {
    hear.crack(); p.hud.word('RRRATSCH', new V(PANE.x, 1.4, PANE.z + 0.2), { big: true, ms: 1100 }); s.hero.hold(null); void bang(p); await p.wait(1.2); s.thingHome('rope');
    await p.say('hero', p.by('The old rope tears! It is rotten.', 'It tears like bread. This rope has hung on that nail for eleven years. I should have brought my own.')); p.hud.mentor.hide(); s.look(null); s.blow(0.35); return false;
  }
  const m = s.things[id as 'stool' | 'wood']; s.carry(null); s.scene.attach(m); s.hero.hold(null);
  if (id === 'stool') {
    m.rotation.set(0, 0.5, 0); m.position.set(PANE.x, 0, PANE.z + 0.36); hear.thud(); await s.walk(AT[0] - 0.25, AT[1] + 0.35, [PANE.x, PANE.z]); void bang(p); void s.over(1.1, (k) => { m.position.z = PANE.z + 0.36 + k * 0.95; m.rotation.y = 0.5 + k * 1.1; }); hear.drag(); await p.wait(1.5);
    await p.say('hero', p.by('The wind pushes the stool away! Too light.', 'It pushes the stool across the floor like a toy. Too light for this.'));
  } else {
    m.rotation.set(0, 0, 0); m.position.set(PANE.x, 1.1, PANE.z + 0.24); hear.drop('wood', 0.6); await p.wait(0.5); void bang(p); const y = m.position.y; await s.over(0.45, (k) => { m.position.y = y * (1 - k * k); m.position.z = PANE.z + 0.24 + k * 0.5; m.rotation.x = k * 2; }); hear.drop('wood', 1); p.hud.word('TOCK', new V(PANE.x, 0.4, PANE.z + 0.8)); await p.wait(0.8);
    await p.say('hero', p.by('Too thick! It does not fit through the handles.', 'Too thick. It does not go through the handles, and the wind throws it at my feet.'));
  }
  p.hud.mentor.hide(); s.thingHome(id as 'stool' | 'wood'); s.look(null); s.blow(0.35); return false;
}
