/** What is done with both hands in the glass room: a ring of wires, a promise for dark nights, and clean windows. */
import * as THREE from 'three';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { Doable, Nudge } from '../../stage/play';
import type { Shot } from '../../stage/place';
import type { TowerPlay } from './climb';
import { FLOORS, at, spot } from './plan';
import { AMP_H, FULL, HALF, LAMP_W, NIGHT_H, PER_NIGHT, SAFE_NIGHTS, VOLT, board, lasts, left, type Flow, type Part, type Wire } from './rules';
import { Board, Nights } from './wires';

const Y = FLOORS[2], [BX, BZ] = at('battery');
/** The red switch on the side of the cabinet, and its doors. */
export const SWITCH = { x: BX - 0.05, y: Y + 1.25, z: BZ + 0.55, stand: [1.02, 0.72] as [number, number] }, CABINET = { x: BX - 0.2, y: Y + 1.4, z: BZ, stand: [1.12, 0.9] as [number, number] };
export const GLASS_ROOM = { x: 0, y: Y + 1.25, z: 0, dist: 7.4, yaw: 0.12, pitch: 0.18, tall: { dist: 5.9 } };
export const BOARD = { x: BX - 0.15, y: Y + 1.15, z: BZ, dist: 2.1, yaw: -0.92, pitch: 0.08, low: 0.22, tall: { dist: 1.9, y: Y + 0.75 } };

/** The player lays wires until the electricity finds its way home. `beside` puts something next to the board, `from` = how the wires lie at first. */
export async function ring(p: TowerPlay, beside?: (el: HTMLElement) => void, from: (parts: Part[]) => Wire[] = () => []): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, up = new THREE.Vector3(0, Y + 2.0, 0);
  await s.walk(...CABINET.stand, [CABINET.x, CABINET.z]); s.look(BOARD, 1.7); await p.wait(0.7); const parts = board(p.easy ? 'helper' : ctx.stage), w = new Board(parts, p.easy, p.by('⚡ Switch on', '⚡ Close the switch'), from(parts)); beside?.(w.el);
  const TELL: Record<Exclude<Flow['is'], 'ring'>, [string, string]> = {
    open: ['It stops there! The way is not finished.', 'The electricity runs as far as the red circle, and there is no way on. It only moves when it can get home again.'],
    short: ['Bang! It ran home without the lamp.', 'A short way home, past the lamp! Everything rushes through at once, the wire gets hot, and the fuse gives its life for the tower.'],
    always: ['It shines! But I cannot turn it off.', 'It shines, but the switch does nothing. The electricity walks past it. By day the lamp would eat the whole battery.'],
    bare: ['It shines. But where is the fuse?', 'It shines, but the fuse hangs there without work. If two wires ever touch, nothing will save the lamp. It belongs into the ring.'],
  };
  for (let first = true; ; first = false) {
    void mentor.say('hero', first ? p.by('First all wires off. Then join the same colours.', 'First everything off, so that I can see. Then one wire at a time: tap one end, then the other. Out at plus, and home at minus.') : p.by('Once more!', 'Once more. Two taps on a wire that is there take it away.'), [], w.el); const f = await w.ask(); ctx.noticed('logic', f.is === 'ring'); w.show(f); hear.click(); const shines = f.is === 'ring' || f.is === 'always' || f.is === 'bare'; if (f.is === 'short') { hear.zap(); p.hud.word('BANG!', up, { big: true }); } s.lamp.power = shines ? 0.7 : 0; if (shines) hear.star(6); await p.wait(2.1); if (f.is === 'ring') break;
    mentor.hide(); await p.say('hero', p.by(...TELL[f.is]), ['Again ▸']); s.lamp.power = 0;
  }
  sfx.right(); mentor.hide(); s.look(GLASS_ROOM, 1.6); await p.wait(0.8); await p.say('hero', p.by('It shines! The way is a ring.', `Out of the battery, through the switch, ${parts.includes('fuse') ? 'through the fuse, ' : ''}through the lamp, and home again. A ring. One gap anywhere, and it is dark.`)); mentor.hide(); s.lamp.power = 0; hear.click();
}

/** How many nights without any wind can somebody promise? Only for those who already count with watts. */
export async function nights(p: TowerPlay): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud; if (p.easy || (ctx.stage !== 'engineer' && ctx.stage !== 'planner')) return;
  const strip = new Nights(p.hud.el); s.look(BOARD, 1.7);
  await p.say('hero', `The wind wheel fills the battery. But what if the wind sleeps? The battery says ${VOLT} volts and ${AMP_H} amp hours, the lamp says ${LAMP_W} watts, and a winter night has ${NIGHT_H} hours.`);
  for (let n = 5; ; ) {
    n = await dial(mentor, 'hero', 'How many nights without any wind do I promise to the boats?', { icon: '🌙', min: 1, max: 7, start: n, unit: 'nights', go: 'Let us see ▸' }); mentor.hide(); strip.show(true); const r = lasts(n); ctx.noticed('number', r === 'good'); s.lamp.power = 0.7;
    for (let i = 0; i <= n * 8; i++) { const l = left(i / 8); strip.set(l, Math.ceil(i / 8), l > 0); s.lamp.power = l > 0 ? 0.7 : 0; if (i % 8 === 0) hear.star(l > 0.5 ? 4 : 0, 0.7); await p.wait(l > 0 ? 0.11 : 0.05); } await p.wait(0.6); s.lamp.power = 0; if (r === 'good') break;
    await p.say(r === 'few' ? 'hero' : 'tamo', r === 'dark' ? `${VOLT} times ${AMP_H} is ${FULL} watt hours, and every night takes ${PER_NIGHT}. On the last night the lamp is dark, and out there somebody looks for the light that you have promised.` : r === 'tired' ? `It still shines, but look at the battery: far below its half. Do that often, and it lives only half as long. Take ${HALF} of its ${FULL} watt hours and not more.` : 'There is still so much in it! One more night, and it stays above its half.', ['Again ▸']); mentor.hide();
  }
  sfx.right(); await p.say('hero', `${SAFE_NIGHTS} nights. ${SAFE_NIGHTS} times ${PER_NIGHT} watt hours, and the battery is still more than half full. After that I have to save, or to whistle for the wind. It is good to know a promise before somebody needs it.`); mentor.hide(); strip.el.remove();
}

/** Two sides of blind windows, one after the other. */
export async function cleanGlass(p: TowerPlay, also?: { list: () => Doable[]; act: (id: string) => Promise<void>; help: () => Nudge | null; /** What the camera looks at in between; without it, it follows the hero. */ shot?: Shot }): Promise<void> {
  const s = p.set;
  const side = { east: [0, 1, 2, 3], west: [6, 5, 4] }, dirty = new Set<keyof typeof side>(['east', 'west']); let clear: () => void = () => {}; const all = new Promise<void>((r) => { clear = r; }); s.look(also?.shot ?? null);
  const where = (q: keyof typeof side) => { const [x, z] = spot(q === 'east' ? 62 : 298, 1.72), [ix, iz] = spot(q === 'east' ? 58 : 302, 1.45); return { x, z, stand: [ix, iz] as [number, number] }; };
  p.list = () => [...[...dirty].map((q) => ({ id: q, icon: '🧽', label: 'Clean the glass', y: Y + 1.7, next: true, ...where(q) })), ...(also?.list() ?? [])]; p.help = () => { const q = [...dirty][0], other = also?.help(); if (other || !q) return other ?? null; const [x, z] = where(q).stand; return { x, z, think: p.by('The glass is dirty!', 'The best lamp is worth nothing behind a blind window.'), radio: 'With water and a little vinegar, dear. And with your elbow.' }; };
  p.act = async (id) => {
    if (id !== 'east' && id !== 'west') { await also!.act(id); if (!dirty.size && !also!.list().length) clear(); return; }
    const q = id, list = side[q]; s.look({ x: q === 'east' ? 0.5 : -0.5, y: Y + 1.3, z: 0.3, dist: 5.4, yaw: q === 'east' ? -0.25 : 0.4, pitch: 0.1, tall: { dist: 4.7 } }, 1.6); s.hero.hold('use'); let g = 0, t2 = 0; await holdUntil(p, '🧽', p.by('Rub!', 'Rub'), 'wipe', (dt) => { g += dt / 2.6; if (dt && (t2 += dt) > 0.3) { t2 = 0; hear.scratch(); } list.forEach((i, n) => { s.dirt[i] = Math.min(s.dirt[i], Math.max(0, 1 - Math.max(0, g * list.length - n))); }); return g >= 1; }); s.hero.hold(null); hear.star(q === 'east' ? 5 : 7); dirty.delete(q); s.look(also?.shot ?? null); await p.wait(0.4); if (!dirty.size && !also?.list().length) clear(); else if (dirty.size) void p.think(p.by('I can see the sea!', 'There is the sea again. And there was a feather on it, by the way.'));
  }; p.free(true); await all; p.begin();
}
