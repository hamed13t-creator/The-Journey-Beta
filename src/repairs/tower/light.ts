/** The last part: the light turns again over land and sea, and far away something answers. */
import { h } from '../../game/dom';
import { sfx } from '../../island/sfx';
import { hear } from '../../stage/sound';
import type { TowerPlay } from './climb';
import { GLASS_ROOM, SWITCH } from './lamp';
import { FLOORS } from './plan';
import { FAR_WAY } from './shaft';
import { TURNS } from './beams';

const Y = FLOORS[2];
export async function light(p: TowerPlay): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, dog = ctx.dog; mentor.hide(); s.late = 1; s.lanternOn = true; if (s.level !== 2) s.stand(2, 350, 1.4, 0); p.hud.air.set({ wind: 0.15, sea: 0.7 }); s.look(GLASS_ROOM, 1.2); await p.wait(1.6);
  await p.say('hero', p.by('It is dark. But I am not afraid.', 'Twelve years ago somebody lit a small lamp, because I was afraid of the dark. Now the lamp is big, and I am the one who lights it.')); mentor.hide(); s.look(null);
  let now: () => void = () => {}; const on = new Promise<void>((r) => { now = r; }); p.list = () => [{ id: 'light', icon: '💡', label: p.by('Light!', 'Turn the light on'), ...SWITCH, next: true }]; p.act = async () => { now(); }; p.help = () => ({ x: SWITCH.stand[0], z: SWITCH.stand[1], think: p.by('The red switch!', 'One switch, and everything I have done on this island hangs on it.'), radio: 'We are both sitting at the window, dear. One never knows.' }); p.free(true); await on; p.begin();

  /* ---- the light ---- */
  s.look({ x: 0.1, y: Y + 1.35, z: 0, dist: 4.6, yaw: 0.2, pitch: 0.06, tall: { dist: 4.2 } }, 1.3); s.hero.hold('use'); await p.wait(1.1); hear.click(); s.hero.hold(null); await p.wait(1.0); hear.hum(); s.lanternOn = false; s.lamp.angle = 0.9; s.lamp.power = 1; s.hero.face(0, 0); await p.wait(0.8); void s.over(3.2, (k) => { s.lamp.speed = TURNS * k; }); s.dog.joy(1.2); await p.wait(2.6);
  await p.hud.dim(true, 350); s.outside(true); s.dogStays = true; s.hero.put(-0.2, 2.62, -0.9, Y); s.dog.put(0.55, 2.6, -0.7, Y); s.look({ x: 0, y: 5.6, z: 0, dist: 25, yaw: 2.75, pitch: -0.02, tall: { dist: 20, y: 6.4 } }, 9); s.cut(); s.look({ x: 0, y: 6, z: 0, dist: 21, yaw: 2.15, pitch: 0.03, tall: { dist: 17, y: 6.6 } }, 0.22); void p.hud.dim(false, 500); for (const n of [0, 2, 4, 5]) { await p.wait(1.4); hear.star(n); }
  await p.say('hero', p.by('It turns! The big light turns!', 'It turns. Over the sea, over the house, over the field. Over everything that we have repaired.')); mentor.hide();

  /* ---- the answer ---- */
  await p.hud.dim(true, 350); const SIDE = { x: -0.7, y: Y + 1.55, z: 3.3, dist: 5.6, yaw: 2.12, pitch: 0.06, tall: { dist: 5.4, x: -0.9, y: Y + 2.35 } }; s.hero.put(-0.35, 2.64, FAR_WAY, Y); s.dog.put(0.25, 2.72, FAR_WAY, Y); s.watched = true; s.look(SIDE, 9); s.cut(); aim(3.6); void p.hud.dim(false, 500); let met = 0; s.onMeet = () => { met++; }; while (!met) await p.wait(0.05);
  hear.star(7); hear.star(4, 0.6); await p.wait(0.5); s.dog.heading = FAR_WAY; hear.bark(2); s.dog.joy(1); await p.wait(1.2);
  await p.say('hero', p.by('Did you see that? Something is shining!', `What was that? Over there, on the far side. Did you see it too, ${dog}?`)); mentor.hide();
  aim(2.2); s.shower = true; met = 0; while (!met) await p.wait(0.05); s.look({ x: -9, y: Y + 1.9, z: 8.5, dist: 7.5, yaw: 2.12, pitch: 0.015, tall: { x: -1.7, y: Y + 2.75, z: 3.6, dist: 5.4 } }, 0.55); for (let i = 0; i < 9; i++) { hear.star([0, 2, 4, 5, 7, 4, 5, 6, 7][i], 1 - i * 0.05); await p.wait(0.3); } hear.bark(3);
  await p.wait(1.5); await p.say('hero', p.by('Little stars! Like in our room. The star ball!', 'Little stars. Hundreds of them, exactly like on the ceiling of our room.')); if (!p.easy) await p.say('hero', '"Light it again, for the whole island, and wait for the answer."'); await p.say('hero', 'The star ball.', ['…']); mentor.hide(); await p.wait(2.4);

  /* ---- the end of part one ---- */
  sfx.badge(); await new Promise<void>((done) => p.hud.el.append(h('div.tw-end', { role: 'dialog', 'aria-label': 'End of part one' }, h('h2', 'End of part one.'), h('p', p.by('The light turns again!', 'The light turns again, and somewhere out there something has answered.')), h('button.mt-btn.go', { type: 'button', 'data-act': 'end', onclick: () => done() }, 'Back to the island ▸')))); await p.hud.dim(true, 900);

  /** Turn the lens so that a beam meets the far side in so many seconds. */
  function aim(seconds: number) { s.lamp.angle = FAR_WAY - seconds * TURNS * Math.PI * 2 - 0.09; s.far.meet(0, false); }
}
