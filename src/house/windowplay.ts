/** Coming in from the storm through the broken door, and the kitchen window that does not stay shut: what can hold it? */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { GALE, GLASS, holds, leaning, type Hold } from './gale';
import type { HousePlay } from './houseplay';
import { BY_PANE, DOORSTEP, HOUSE, PANE } from './plan';

const V = THREE.Vector3, CLOSE = { x: PANE.x, y: 1.15, z: PANE.z + 0.3, dist: 4.1, yaw: 0.42, pitch: 0.2, tall: { x: PANE.x - 0.27, dist: 4.5 } }, AT = BY_PANE;

/** Somebody was here before them. What that means, the player sees for themselves. */
export async function comeIn(p: HousePlay): Promise<void> {
  const s = p.inside; s.hero.put(-3.08, 3.6, Math.PI); s.dog.put(-2.75, 3.72, Math.PI); s.look({ x: 0, y: 0.4, z: 0, dist: 14.5 }); s.cut(); await p.hud.dim(true, 10); void p.hud.dim(false, 1600); hear.creak(1.4); await p.wait(1.2);
  s.look({ x: -2.6, y: 0.7, z: 1.6, dist: 7.2 }, 1.1); void s.dogTo(-2.35, 1.7); await s.walk(-3.0, 2.3); await p.wait(0.5);
  await p.say('hero', p.by('Hello? ... All the books are on the floor!', 'Hello? ... Nobody. And every single book lies on the floor.')); p.hud.mentor.hide();
}
/** The wind runs through the broken door and throws the window open. */
export async function arrive(p: HousePlay): Promise<void> {
  const s = p.inside; p.words = false; s.blow(1); s.look({ x: -1.15, y: 1.5, z: -4.6, dist: 3.3, yaw: 0.1, pitch: -0.05, tall: { dist: 2.6 } }, 1.5); await p.wait(0.7); hear.thud(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z), { big: true }); gust(p); await p.wait(1.0); hear.thunder(); s.lightning(); void s.dogTo(s.hero.at.x + 0.35, s.hero.at.z + 0.45, true); await p.wait(1.4);
  s.look({ x: DOORSTEP.x, y: 0.7, z: DOORSTEP.z, dist: 4.6 }, 1.6); await p.wait(0.8); hear.creak(1.2); hear.thud(); p.hud.word('CLAP', new V(DOORSTEP.x, 1, HOUSE.d / 2 - 0.3), { big: true, cold: true }); await p.wait(1.3); s.look(null); p.words = true; s.blow(0.6);
}
/** Cold wet air that comes in. */
function gust(p: HousePlay, n = 9) { for (let i = 0; i < n; i++) p.inside.steam.puff(new V(PANE.x + (i / n - 0.5) * 1.2, 1.2, PANE.z + 0.2), 0.2, 0.05, 0.5); }
/** The storm has it again. */
async function bang(p: HousePlay) { const s = p.inside; hear.creak(1.1); s.blow(1.25); s.hold(null); await p.wait(0.35); hear.thud(); p.hud.word('BANG!', new V(PANE.x, 1.6, PANE.z + 0.2), { big: true }); gust(p, 14); }
/** The stool goes under the handle of the front door: the wind loses its way through the house. */
export async function wedge(p: HousePlay): Promise<void> {
  const s = p.inside; s.look({ x: DOORSTEP.x, y: 0.7, z: DOORSTEP.z, dist: 4.2 }, 2); s.carry(null); s.wedgeDoor(true); hear.creak(0.8); await p.wait(0.5); hear.thud(); p.hud.word('CLACK', new V(DOORSTEP.x, 0.9, HOUSE.d / 2 - 0.3), { big: true }); await p.wait(0.9); hear.thunder(); s.blow(0.35); sfx.right();
  await p.say('hero', p.by('The door stays shut! Less wind.', 'It holds. And listen: with the door shut, the wind has no way through the house any more.')); p.hud.mentor.hide(); s.look(null);
}
/** Try one of the things that lie around. True when the window stays shut. */
export async function tryIt(p: HousePlay, id: Hold, door: boolean, first: boolean): Promise<boolean> {
  const s = p.inside, ok = holds(id, door); s.look(CLOSE, 2.2); void s.dogTo(AT[0] - 0.85, AT[1] + 0.95, true, [PANE.x, PANE.z]); await s.walk(...AT, [PANE.x, PANE.z]); s.hold(0.06); s.hero.hold('use'); hear.creak(0.7); await p.wait(0.9); if (ok && first) p.ctx.noticed('logic', true);   // trying is free: a wrong thing never counts against the player
  if (id === 'rope') { s.carry(null); s.hero.hold('use'); for (let i = 0; i < 3; i++) { hear.rope(); await p.wait(0.4); } }
  else if (id === 'nails') { s.hero.hold('fix'); for (let i = 0; i < 6; i++) { hear.thud(); p.hud.word('TOK', new V(PANE.x - 0.6 + (i % 3) * 0.6, 0.9 + (i > 2 ? 0.6 : 0), PANE.z + 0.2), { ms: 500 }); await p.wait(0.35); } }
  else if (id === 'table') { hear.drag(); await p.wait(0.5); hear.drag(); await p.wait(0.5); }
  if (ok) {
    s.carry(null); s.holdBy(id); await p.wait(0.4); s.hero.hold(null); await s.walk(...s.nearFree(AT[0] - 0.3, AT[1] + 0.5), [PANE.x, PANE.z]);
    s.blow(1.3); hear.creak(1.1); await p.wait(0.6); if (id === 'rope') hear.rope(); p.hud.word('KRRR...', new V(PANE.x, 1.65, PANE.z + 0.2), { cold: true }); await p.wait(1.3); s.blow(door ? 0.2 : 0.6); sfx.right(); s.dog.joy(); hear.bark(); await p.wait(0.6);
    await p.say('hero', id === 'rope' ? p.by('It holds! The two halves want to go apart. The rope says no.', 'It holds! To open, the two halves have to move apart, and the rope does not let them.')
      : id === 'table' ? p.by('It holds! No table tonight.', 'It is not beautiful. But if it works, it is not stupid.') : id === 'nails' ? p.by('Nothing opens this window now!', 'Nailed shut. Tomorrow I have to take them all out again. Tonight I do not care.') : p.by('Now the broom is strong enough!', 'Without the wind from the door, even a broom is strong enough.'));
    if (id === 'rope' && p.ctx.stage !== 'helper' && !p.easy) await p.say('hero', `No wonder I could not hold it. A storm of ${GALE} metres a second leans on this window like ${Math.round(leaning(GALE, GLASS))} kilograms.`);
    p.hud.mentor.hide(); s.look(null); return true;
  }
  const m = s.things[id as 'stool' | 'broom']; s.carry(null); s.scene.attach(m); s.hero.hold(null);
  if (id === 'stool') {
    m.rotation.set(0, 0.5, 0); m.position.set(PANE.x, 0, PANE.z + 0.36); hear.thud(); await s.walk(AT[0] - 0.25, AT[1] + 0.35, [PANE.x, PANE.z]); void bang(p); void s.over(1.1, (k) => { m.position.z = PANE.z + 0.36 + k * 0.95; m.rotation.y = 0.5 + k * 1.1; }); hear.drag(); await p.wait(1.5);
    await p.say('hero', p.by('The wind pushes the stool away! Too light.', 'It pushes the stool across the floor like a toy. Too light for this.'));
  } else {
    m.rotation.set(0, 0, Math.PI / 2); m.position.set(PANE.x + 0.65, 0.57 + 1.36 * 0.46, PANE.z + 0.17); hear.drop('wood', 1); await s.walk(AT[0] - 0.25, AT[1] + 0.35, [PANE.x, PANE.z]); void bang(p); const y = m.position.y;
    await s.over(0.5, (k) => { m.position.z = PANE.z + 0.17 + k * 0.4; }); await s.over(0.4, (k) => { m.position.y = y * (1 - k * k) + 0.02; m.position.z = PANE.z + 0.57 + k * 0.2; }); hear.drop('wood', 1); p.hud.word('CLACK', new V(PANE.x, 0.4, PANE.z + 0.8)); await p.wait(0.8);
    await p.say('hero', p.by('Out it falls! The whole wind of the door pushes here.', 'The broom jumps out. The whole wind that comes in at the door wants out right here.'));
  }
  p.hud.mentor.hide(); s.thingHome(id as 'stool' | 'broom'); s.look(null); s.blow(0.6); return false;
}
