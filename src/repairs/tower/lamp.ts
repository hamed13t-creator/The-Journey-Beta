/** The third part, in the glass room: the power goes off first, then a ring of wires, dark nights for the battery, and clean glass. */
import * as THREE from 'three';
import { h } from '../../game/dom';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { TowerPlay } from './climb';
import { FLOORS, STAIR, TOP, at, spot } from './plan';
import { AMP_H, FULL, HALF, LAMP_W, NIGHT_H, PER_NIGHT, SAFE_NIGHTS, VOLT, board, lasts, left, type Flow } from './rules';
import { Board, Nights } from './wires';

const Y = FLOORS[2], [BX, BZ] = at('battery');
export const SWITCH = { x: BX * 1.12 + 0.05, y: Y + 1.5, z: BZ * 1.12, stand: [BX * 0.72, BZ * 0.72 + 0.32] as [number, number] };
export const GLASS_ROOM = { x: 0, y: Y + 1.25, z: 0, dist: 7.4, yaw: 0.12, pitch: 0.12, tall: { dist: 5.9 } };
const BOARD = { x: BX - 0.25, y: Y + 1.4, z: BZ + 0.2, dist: 3.35, yaw: -0.42, pitch: 0.1, low: 0.4, tall: { dist: 2.3, y: Y + 0.75 } };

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
    if (off) { out(); return; } ctx.noticed('logic', false); s.hero.hold('fix'); await p.wait(0.6); hear.zap(); s.lamp.power = 0.7; p.hud.word('BZZZT!', up, { big: true }); await p.wait(0.16); s.lamp.power = 0; s.hero.hold(null); hear.whine(); await p.wait(0.8);
    await p.say('hero', p.by('Ouch! A spark! There is still power.', 'A spark as long as my finger! My screwdriver has touched both wires at once, and the old battery was not as dead as it looks.')); await p.say('tamo', p.by('First the switch. Always!', 'Power off first. Always. Then look. Then touch. In this order you can grow as old as me.')); mentor.hide();
  }; p.free(true); await old; p.begin();
  s.look({ x: 0, y: Y + 1.45, z: 0, dist: 4.4, yaw: 0.15, pitch: 0.1, low: 0.2, tall: { dist: 4 } }, 1.6); let k = 0, tick = 0; s.hero.hold('fix'); await holdUntil(p, '🔧', p.by('Turn!', 'Unscrew it'), 'unscrew', (dt) => { k += dt / 2; if (dt && (tick += dt) > 0.3) { tick = 0; hear.creak(0.35); s.lamp.old.rotation.y += 0.7; } return k >= 1; }); s.hero.hold(null); s.lamp.old.visible = false; hear.thud(); await p.wait(0.4);
  await p.say('hero', p.by('The new lamp comes up, piece by piece.', 'And now the new one: lens, lamp, battery, the panel for the sun, the box with the wires. 120 kilograms do not go up in one go. But they do in six.')); mentor.hide();
  await p.hud.dim(true, 700); const card = h('div.sc-later', '🥾 Six times up, six times down'); p.hud.el.append(card); for (let i = 0; i < 6; i++) { hear.step('wood'); await p.wait(0.3); } s.mount(); s.power.visible = true; await p.wait(0.5); card.remove(); s.look(GLASS_ROOM, 9); s.cut(); void p.hud.dim(false, 800); for (const n of [0, 2, 4]) { hear.star(n); await p.wait(0.22); } await p.wait(0.9);

  /* ---- a ring for the electricity ---- */
  await s.walk(...SWITCH.stand, [SWITCH.x, SWITCH.z]); s.look(BOARD, 1.7); await p.wait(0.7); const parts = board(p.easy ? 'helper' : ctx.stage), w = new Board(parts, p.easy, p.by('⚡ Switch on', '⚡ Close the switch'));
  const TELL: Record<Exclude<Flow['is'], 'ring'>, [string, string]> = {
    open: ['It stops there! The way is not finished.', 'The electricity runs as far as the red circle, and there is no way on. It only moves when it can get home again.'],
    short: ['Bang! It ran home without the lamp.', 'A short way home, past the lamp! Everything rushes through at once, the wire gets hot, and the fuse gives its life for the tower.'],
    always: ['It shines! But I cannot turn it off.', 'It shines, but the switch does nothing. The electricity walks past it. By day the lamp would eat the whole battery.'],
    bare: ['It shines. But where is the fuse?', 'It shines, but the fuse hangs there without work. If two wires ever touch, nothing will save the lamp. It belongs into the ring.'],
  };
  for (let first = true; ; first = false) {
    void mentor.say('hero', first ? p.by('Join the same colours. Tap one end, then the other.', 'The battery has two ends. The electricity leaves at one and wants to get home at the other. I lay the wires: tap one end, then the other.') : p.by('Once more!', 'Once more. Two taps on a wire that is there take it away.'), [], w.el); const f = await w.ask(); ctx.noticed('logic', f.is === 'ring'); w.show(f); hear.click(); const shines = f.is === 'ring' || f.is === 'always' || f.is === 'bare'; if (f.is === 'short') { hear.zap(); p.hud.word('BANG!', up, { big: true }); } s.lamp.power = shines ? 0.7 : 0; if (shines) hear.star(6); await p.wait(2.1); if (f.is === 'ring') break;
    mentor.hide(); await p.say('hero', p.by(...TELL[f.is]), ['Again ▸']); s.lamp.power = 0;
  }
  sfx.right(); mentor.hide(); s.look(GLASS_ROOM, 1.6); await p.wait(0.8); await p.say('hero', p.by('It shines! The way is a ring.', `Out of the battery, through the switch, ${parts.includes('fuse') ? 'through the fuse, ' : ''}through the lamp, and home again. A ring. One gap anywhere, and it is dark.`)); mentor.hide(); s.lamp.power = 0; hear.click();

  /* ---- nights without sun ---- */
  if (!p.easy && (ctx.stage === 'engineer' || ctx.stage === 'planner')) await nights();
  async function nights() {
    const strip = new Nights(p.hud.el); s.look(BOARD, 1.7);
    await p.say('hero', `By day the panel fills the battery. But what if the clouds stay? The battery says ${VOLT} volts and ${AMP_H} amp hours, the lamp says ${LAMP_W} watts, and a winter night has ${NIGHT_H} hours.`);
    for (let n = 5; ; ) {
      n = await dial(mentor, 'hero', 'How many nights without any sun do I promise to the boats?', { icon: '🌙', min: 1, max: 7, start: n, unit: 'nights', go: 'Let us see ▸' }); mentor.hide(); strip.show(true); const r = lasts(n); ctx.noticed('number', r === 'good'); s.lamp.power = 0.7;
      for (let i = 0; i <= n * 8; i++) { const l = left(i / 8); strip.set(l, Math.ceil(i / 8), l > 0); s.lamp.power = l > 0 ? 0.7 : 0; if (i % 8 === 0) hear.star(l > 0.5 ? 4 : 0, 0.7); await p.wait(l > 0 ? 0.11 : 0.05); } await p.wait(0.6); s.lamp.power = 0; if (r === 'good') break;
      await p.say(r === 'few' ? 'hero' : 'tamo', r === 'dark' ? `${VOLT} times ${AMP_H} is ${FULL} watt hours, and every night takes ${PER_NIGHT}. On the last night the lamp is dark, and out there somebody looks for the light that you have promised.` : r === 'tired' ? `It still shines, but look at the battery: far below its half. Do that often, and it lives only half as long. Take ${HALF} of its ${FULL} watt hours and not more.` : 'There is still so much in it! One more night, and it stays above its half.', ['Again ▸']); mentor.hide();
    }
    sfx.right(); await p.say('hero', `${SAFE_NIGHTS} nights. ${SAFE_NIGHTS} times ${PER_NIGHT} watt hours, and the battery is still more than half full. After that I have to save, or to pray for sun. It is good to know a promise before somebody needs it.`); mentor.hide(); strip.el.remove();
  }

  /* ---- glass ---- */
  const side = { east: [0, 1, 2, 3], west: [6, 5, 4] }, dirty = new Set<keyof typeof side>(['east', 'west']); let clear: () => void = () => {}; const all = new Promise<void>((r) => { clear = r; }); s.look(null);
  const where = (q: keyof typeof side) => { const [x, z] = spot(q === 'east' ? 62 : 298, 1.72), [ix, iz] = spot(q === 'east' ? 58 : 302, 1.45); return { x, z, stand: [ix, iz] as [number, number] }; };
  p.list = () => [...dirty].map((q) => ({ id: q, icon: '🧽', label: 'Clean the glass', y: Y + 1.7, next: true, ...where(q) })); p.help = () => { const q = [...dirty][0]; const [x, z] = where(q).stand; return { x, z, think: p.by('The glass is dirty!', 'The best lamp is worth nothing behind a blind window.'), radio: 'With water and a little vinegar, dear. And with your elbow.' }; };
  p.act = async (id) => {
    const q = id as keyof typeof side, list = side[q]; s.look({ x: q === 'east' ? 0.5 : -0.5, y: Y + 1.3, z: 0.3, dist: 5.4, yaw: q === 'east' ? -0.25 : 0.4, pitch: 0.1, tall: { dist: 4.7 } }, 1.6); s.hero.hold('use'); let g = 0, t2 = 0; await holdUntil(p, '🧽', p.by('Rub!', 'Rub'), 'wipe', (dt) => { g += dt / 2.6; if (dt && (t2 += dt) > 0.3) { t2 = 0; hear.scratch(); } list.forEach((i, n) => { s.dirt[i] = Math.max(0, 1 - Math.max(0, g * list.length - n)); }); return g >= 1; }); s.hero.hold(null); hear.star(q === 'east' ? 5 : 7); dirty.delete(q); s.look(null); await p.wait(0.4); if (!dirty.size) clear(); else void p.think(p.by('I can see the sea!', 'There is the sea again. And there was a feather on it, by the way.'));
  }; p.free(true); await all; p.begin(); sfx.badge();

  /* ---- waiting for the dark ---- */
  await s.walk(-0.35, 2.62, [-3, 5]); void s.dogTo(0.45, 2.62, false, [3, 6]); s.look({ x: 0, y: Y + 1.2, z: 1.4, dist: 7.6, yaw: 0.42, pitch: 0.08, low: 0.2, tall: { dist: 6 } }, 1.1); await p.wait(0.9);
  await p.say('hero', p.by('All clean! Now we wait for the night.', `Everything is done, ${dog}. For the first time in my life I am waiting for the dark.`)); mentor.hide(); p.hud.air.set({ wind: 0.2, sea: 0.7 }); await s.over(6.5, (q) => { s.late = q; });
}
