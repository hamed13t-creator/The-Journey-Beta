/** What is done with both hands in the glass room: a ring of wires, and clean windows. */
import * as THREE from 'three';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { Doable, Nudge } from '../../stage/play';
import type { Shot } from '../../stage/place';
import type { TowerPlay } from './climb';
import { FLOORS, at, spot } from './plan';
import { board, type Flow, type Part, type Wire } from './rules';
import { Board } from './wires';

const Y = FLOORS[2], [BX, BZ] = at('battery');
/** The red switch on the side of the cabinet, and its doors. */
export const SWITCH = { x: BX - 0.05, y: Y + 1.25, z: BZ + 0.55, stand: [1.02, 0.72] as [number, number] }, CABINET = { x: BX - 0.2, y: Y + 1.4, z: BZ, stand: [1.12, 0.9] as [number, number] };
export const GLASS_ROOM = { x: 0, y: Y + 1.25, z: 0, dist: 7.4, yaw: 0.12, pitch: 0.18, tall: { dist: 5.9 } };
export const BOARD = { x: BX - 0.15, y: Y + 1.15, z: BZ, dist: 2.1, yaw: -0.92, pitch: 0.08, low: 0.22, tall: { dist: 1.9, y: Y + 0.75 } };

/** The player lays wires until the electricity finds its way home. `from` = how the wires lie at first. */
export async function ring(p: TowerPlay, from: (parts: Part[]) => Wire[] = () => []): Promise<void> {
  const s = p.set, { ctx } = p, { mentor } = p.hud, up = new THREE.Vector3(0, Y + 2.0, 0);
  await s.walk(...CABINET.stand, [CABINET.x, CABINET.z]); s.look(BOARD, 1.7); await p.wait(0.7); const parts = board(p.easy ? 'helper' : ctx.stage), w = new Board(parts, p.easy, '⚡ Switch on', from(parts));
  const TELL: Record<Exclude<Flow['is'], 'ring'>, string> = {
    open: 'It stops there! The way is not finished.',
    short: 'Bang! It ran home without the lamp.',
    always: 'It shines! But I cannot turn it off.',
    bare: 'It shines. But where is the fuse?',
  };
  for (let first = true; ; first = false) {
    void mentor.ask(first ? 'First all wires off. Then do it like his hands.' : 'Once more! What did his hands do?', [], w.el); const f = await w.ask(); ctx.noticed('logic', f.is === 'ring'); w.show(f); hear.click(); const shines = f.is === 'ring' || f.is === 'always' || f.is === 'bare'; if (f.is === 'short') { hear.zap(); p.hud.word('BANG!', up, { big: true }); } s.lamp.power = shines ? 0.7 : 0; if (shines) hear.star(6); await p.wait(2.1); if (f.is === 'ring') break;
    mentor.hide(); await p.hint(TELL[f.is]); s.lamp.power = 0;
  }
  sfx.right(); mentor.hide(); s.look(GLASS_ROOM, 1.6); await p.wait(0.8); mentor.hide(); s.lamp.power = 0; hear.click();
}

/** Two sides of blind windows, one after the other. */
export async function cleanGlass(p: TowerPlay, also?: { list: () => Doable[]; act: (id: string) => Promise<void>; help: () => Nudge | null; /** What the camera looks at in between; without it, it follows the hero. */ shot?: Shot }): Promise<void> {
  const s = p.set;
  const side = { east: [0, 1, 2, 3], west: [6, 5, 4] }, dirty = new Set<keyof typeof side>(['east', 'west']); let clear: () => void = () => {}; const all = new Promise<void>((r) => { clear = r; }); s.look(also?.shot ?? null);
  const where = (q: keyof typeof side) => { const [x, z] = spot(q === 'east' ? 62 : 298, 1.72), [ix, iz] = spot(q === 'east' ? 58 : 302, 1.45); return { x, z, stand: [ix, iz] as [number, number] }; };
  p.list = () => [...[...dirty].map((q) => ({ id: q, icon: '🧽', label: 'Clean the glass', y: Y + 1.7, next: true, ...where(q) })), ...(also?.list() ?? [])]; p.help = () => { const q = [...dirty][0], other = also?.help(); if (other || !q) return other ?? null; const [x, z] = where(q).stand; return { x, z, hint: 'The glass is dirty!' }; };
  p.act = async (id) => {
    if (id !== 'east' && id !== 'west') { await also!.act(id); if (!dirty.size && !also!.list().length) clear(); return; }
    const q = id, list = side[q]; s.look({ x: q === 'east' ? 0.5 : -0.5, y: Y + 1.3, z: 0.3, dist: 5.4, yaw: q === 'east' ? -0.25 : 0.4, pitch: 0.1, tall: { dist: 4.7 } }, 1.6); s.hero.hold('use'); let g = 0, t2 = 0; await holdUntil(p, '🧽', 'Rub!', 'wipe', (dt) => { g += dt / 2.6; if (dt && (t2 += dt) > 0.3) { t2 = 0; hear.scratch(); } list.forEach((i, n) => { s.dirt[i] = Math.min(s.dirt[i], Math.max(0, 1 - Math.max(0, g * list.length - n))); }); return g >= 1; }); s.hero.hold(null); hear.star(q === 'east' ? 5 : 7); dirty.delete(q); s.look(also?.shot ?? null); await p.wait(0.4); if (!dirty.size && !also?.list().length) clear();
  }; p.free(true); await all; p.begin();
}
