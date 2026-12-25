/** Coming in from the storm, the howl of the tower, and the kitchen window that does not stay shut: what can hold it? */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { GALE, GLASS, TRY, leaning, type Hold } from './gale';
import type { HousePlay } from './houseplay';
import { BY_PANE, PANE } from './plan';

const V = THREE.Vector3, CLOSE = { x: PANE.x, y: 1.15, z: PANE.z + 0.3, dist: 4.1, yaw: 0.42, pitch: 0.2, tall: { x: PANE.x - 0.27, dist: 4.5 } }, AT = BY_PANE;

export async function comeIn(p: HousePlay): Promise<void> {
  const s = p.inside; s.hero.put(-3.08, 3.6, Math.PI); s.dog.put(-2.75, 3.72, Math.PI); s.look({ x: 0, y: 0.4, z: 0, dist: 14.5 }); s.cut(); await p.hud.dim(true, 10); void p.hud.dim(false, 1600); hear.creak(1.4); await p.wait(1.2);
  s.look({ x: -2.6, y: 0.7, z: 1.6, dist: 7.2 }, 1.1); void s.dogTo(-2.35, 1.7); await s.walk(-3.0, 2.3); await p.wait(0.5);
  await p.say('hero', p.by('Hello? Nobody is here.', 'Hello? ... Nobody. But everything is still here, as if they only went out for a walk.')); p.hud.mentor.hide();
}
/** The wind throws the window open, and behind it the old tower howls. */
export async function arrive(p: HousePlay): Promise<void> {
  const s = p.inside; p.words = false; s.blow(1); s.look({ x: -1.15, y: 1.5, z: -4.6, dist: 3.3, yaw: 0.1, pitch: -0.19, tall: { dist: 2.32 } }, 1.5); await p.wait(0.7); hear.thud(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z), { big: true }); gust(p); await p.wait(1.3); hear.thunder(); s.lightning(); await p.wait(1.6);
  hear.howl(); s.lightning(); p.hud.word('WHOOOOOO', new V(-1.2, 1.8, -4.2), { big: true, cold: true, ms: 3600 }); await p.wait(1.6); hear.bark(3); void s.dogTo(s.hero.at.x + 0.35, s.hero.at.z + 0.45, true); await p.wait(2.4);
  await p.say('hero', p.by('What was that?', 'What was that? It came from over there. From the old tower.')); hear.howl(0.6); s.lightning(); await p.wait(1.2);
  await p.say('hero', p.by('A sound is made by something. We will find out.', 'My cousin would be back in the boat by now. But every sound is made by something. We will find out what. Not tonight.')); p.hud.mentor.hide(); s.look(null); p.words = true; s.blow(0.6);
}
/** Cold wet air that comes in. */
function gust(p: HousePlay, n = 9) { for (let i = 0; i < n; i++) p.inside.steam.puff(new V(PANE.x + (i / n - 0.5) * 1.2, 1.2, PANE.z + 0.2), 0.2, 0.05, 0.5); }
/** The storm opens it again. */
async function bang(p: HousePlay) {
  const s = p.inside; hear.creak(1.2); await p.wait(0.5); s.hold(null); s.blow(1.25); await p.wait(0.35); hear.thud(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z + 0.2), { big: true }); gust(p, 14); await p.wait(0.7);
}
/** The first try, with bare hands. */
export async function closeWindow(p: HousePlay): Promise<void> {
  const s = p.inside; s.look(CLOSE, 2.2); s.hero.hold('use'); await p.wait(0.5); s.hold(0.1); hear.creak(0.8); await p.wait(1.3); hear.thud(); p.hud.word('KRRK', new V(PANE.x + 0.2, 0.75, PANE.z + 0.15)); await p.wait(0.5);
  await p.say('hero', p.by('It sticks! It does not shut.', 'It sticks at the bottom, the wood is swollen. A finger wide, and no more. Good enough?')); p.hud.mentor.hide(); s.hero.hold(null); await bang(p);
  await p.say('hero', p.by('No! The wind opens it again. What can hold it?', 'Not good enough. As soon as I let go, the storm has it back. Something has to hold it, and that is not me, all night long.')); p.hud.mentor.hide(); s.look(null); s.blow(0.6);
}
/** Try one of the things that lie around. True when the window stays shut. */
export async function tryIt(p: HousePlay, id: Hold, first: boolean): Promise<boolean> {
  const s = p.inside, m = s.things[id], r = TRY[id]; s.look(CLOSE, 2.2); void s.dogTo(AT[0] - 0.85, AT[1] + 0.95, true, [PANE.x, PANE.z]); await s.walk(...AT, [PANE.x, PANE.z]); s.hold(0.06); s.hero.hold('use'); hear.creak(0.7); await p.wait(0.9); if (r === 'holds' && first) p.ctx.noticed('logic', true);   // trying is free: a wrong thing never counts against the player
  if (id === 'rope') {
    s.carry(null); s.hero.hold('use'); for (let i = 0; i < 3; i++) { hear.rope(); await p.wait(0.4); } s.tieWindow(true); await p.wait(0.5); s.hero.hold(null); await s.walk(AT[0] - 0.15, AT[1] + 0.3, [PANE.x, PANE.z]);
    s.blow(1.3); hear.creak(1.1); await p.wait(0.6); hear.rope(); p.hud.word('KRRR...', new V(PANE.x, 1.65, PANE.z + 0.2), { cold: true }); await p.wait(1.3); s.blow(0.35); sfx.right(); p.hud.air.set({ rain: 0.8, wind: 0.3, fire: 0 }); s.dog.joy(); hear.bark(); await p.wait(0.6);
    await p.say('hero', p.by('It holds! The two halves want to go apart. The rope says no.', 'It holds! To open, the two halves have to move apart, and the rope does not let them.'));
    if (p.ctx.stage !== 'helper' && !p.easy) await p.say('hero', `No wonder I could not hold it. A storm of ${GALE} metres a second leans on this window like ${Math.round(leaning(GALE, GLASS))} kilograms.`);
    p.hud.mentor.hide(); s.look(null); return true;
  }
  s.carry(null); s.scene.attach(m); s.hero.hold(null);
  if (id === 'stool') {
    m.rotation.set(0, 0.5, 0); m.position.set(PANE.x, 0, PANE.z + 0.36); hear.thud(); await s.walk(AT[0] - 0.25, AT[1] + 0.35, [PANE.x, PANE.z]); hear.creak(1.1); s.blow(1.25); s.hold(null); void s.over(1.1, (k) => { m.position.z = PANE.z + 0.36 + k * 0.95; m.rotation.y = 0.5 + k * 1.1; }); hear.drag(); p.hud.word('SKRRR', new V(PANE.x, 0.7, PANE.z + 0.7)); await p.wait(0.6); hear.drag(); hear.thud(); gust(p, 14); await p.wait(0.9);
    await p.say('hero', p.by('The wind pushes the stool away! Too light.', 'It pushes the stool across the floor like a toy. Too light. Something that does not have to be heavy?'));
  } else {
    m.rotation.set(0, 0, Math.PI / 2); m.position.set(PANE.x + 0.65, 0.57 + 1.36 * 0.46, PANE.z + 0.17); hear.drop('wood', 1); await s.walk(AT[0] - 0.25, AT[1] + 0.35, [PANE.x, PANE.z]); hear.creak(1.1); s.blow(1.25); s.hold(null); const y = m.position.y;
    await s.over(0.5, (k) => { m.position.z = PANE.z + 0.17 + k * 0.4; }); await s.over(0.4, (k) => { m.position.y = y * (1 - k * k) + 0.02; m.position.z = PANE.z + 0.57 + k * 0.2; }); hear.drop('wood', 1); p.hud.word('CLACK', new V(PANE.x, 0.4, PANE.z + 0.8)); gust(p, 14); await p.wait(0.8);
    await p.say('hero', p.by('The broom goes with the window! It holds on to nothing.', 'The broom swings along with both halves and falls out. It holds on to the window, but nothing holds on to the broom.'));
  }
  p.hud.mentor.hide(); s.look(null); s.blow(0.6); return false;
}
