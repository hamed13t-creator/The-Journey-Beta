/** The third part, in the glass room: the power goes off first, then a ring of wires, dark nights for the battery, and clean glass. */
import * as THREE from 'three';
import { h } from '../../game/dom';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { TowerPlay } from './climb';
import { FLOORS, STAIR, TOP } from './plan';
import { GLASS_ROOM, SWITCH, cleanGlass, nights, ring } from './handwork';

const Y = FLOORS[2];

export async function lamp(p: TowerPlay): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, dog = ctx.dog, up = new THREE.Vector3(0, Y + 2.0, 0);
  s.stand(2, TOP + 8, STAIR.r, -0.6); p.hud.air.set({ wind: 0.35, sea: 0.5, birds: 0.2 }); s.look(GLASS_ROOM, 1.3); await s.walk(-0.62, 1.25, [0, 0]); await p.wait(0.6);
  await p.say('hero', p.by('The lamp! It is black and dead. And the glass is so dirty.', 'The lamp room. The lamp burnt out long ago, and on the glass sit eleven years of salt and seagulls. In front of it lies the whole sea.')); mentor.hide(); s.look(null);

  /* ---- power off, always first ---- */
  let off = false, out: () => void = () => {}; const old = new Promise<void>((r) => { out = r; });
  p.list = () => [...(off ? [] : [{ id: 'main', icon: '🔌', label: 'Turn the main switch off', ...SWITCH }]), { id: 'old', icon: '💡', label: 'Take out the old lamp', x: 0, y: Y + 1.9, z: 0, stand: [0.1, 0.82] as [number, number], next: true }];
  p.help = () => ({ x: off ? 0.2 : SWITCH.stand[0], z: off ? 0.9 : SWITCH.stand[1], think: off ? p.by('Now the old lamp.', 'No power any more. Now the old lamp comes out.') : p.by('First the red switch!', 'The red switch on the board. Is there still power on the wires?'), radio: 'Power off first, always. Even when you are sure. Above all when you are sure.' });
  p.act = async (id) => {
    if (id === 'main') { s.hero.hold('use'); await p.wait(0.4); hear.click(); off = true; s.hero.hold(null); p.hud.word('CLICK', new THREE.Vector3(SWITCH.x, Y + 1.4, SWITCH.z)); void p.think(p.by('Off! Now it is safe.', 'Off. Now nothing can bite me.')); return; }
    if (off) { out(); return; } ctx.noticed('logic', false); s.hero.hold('fix'); await p.wait(0.6); hear.zap(); s.lamp.power = 3; p.hud.word('BZZZT!', up, { big: true }); await p.wait(0.16); s.lamp.power = 0; s.hero.hold(null); hear.whine(); await p.wait(0.8);
    await p.say('hero', p.by('Ouch! A spark! There is still power.', 'A spark as long as my finger! My screwdriver has touched both wires at once, and the old battery was not as dead as it looks.')); await p.say('tamo', p.by('First the switch. Always!', 'Power off first. Always. Then look. Then touch. In this order you can grow as old as me.')); mentor.hide();
  }; p.free(true); await old; p.begin();
  s.look({ x: 0, y: Y + 1.45, z: 0, dist: 4.4, yaw: 0.15, pitch: 0.1, low: 0.2, tall: { dist: 4 } }, 1.6); let k = 0, tick = 0; s.hero.hold('fix'); await holdUntil(p, '🔧', p.by('Turn!', 'Unscrew it'), 'unscrew', (dt) => { k += dt / 2; if (dt && (tick += dt) > 0.3) { tick = 0; hear.creak(0.35); s.lamp.old.rotation.y += 0.7; } return k >= 1; }); s.hero.hold(null); s.lamp.old.visible = false; hear.thud(); await p.wait(0.4);
  await p.say('hero', p.by('The new lamp comes up, piece by piece.', 'And now the new one: lens, lamp, battery, the panel for the sun, the box with the wires. 120 kilograms do not go up in one go. But they do in six.')); mentor.hide();
  await p.hud.dim(true, 700); const card = h('div.sc-later', '🥾 Six times up, six times down'); p.hud.el.append(card); for (let i = 0; i < 6; i++) { hear.step('wood'); await p.wait(0.3); } s.mount(); s.power.visible = true; await p.wait(0.5); card.remove(); s.look(GLASS_ROOM, 9); s.cut(); void p.hud.dim(false, 800); for (const n of [0, 2, 4]) { hear.star(n); await p.wait(0.22); } await p.wait(0.9);

  await ring(p); await nights(p); await cleanGlass(p); sfx.badge();

  /* ---- waiting for the dark ---- */
  await s.walk(-0.35, 2.62, [-3, 5]); void s.dogTo(0.45, 2.62, false, [3, 6]); s.look({ x: 0, y: Y + 1.2, z: 1.4, dist: 7.6, yaw: 0.42, pitch: 0.08, low: 0.2, tall: { dist: 6 } }, 1.1); await p.wait(0.9);
  await p.say('hero', p.by('All clean! Now we wait for the night.', `Everything is done, ${dog}. For the first time in my life I am waiting for the dark.`)); mentor.hide(); p.hud.air.set({ wind: 0.2, sea: 0.7 }); await s.over(9, (q) => { s.late = q; });
}
