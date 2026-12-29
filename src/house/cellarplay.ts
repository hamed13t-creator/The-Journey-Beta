/** Down in the room under the kitchen: the books, a box, half a map, new bulbs, and a door behind which something breathes. */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { Cellar } from './cellar';
import { BOARD, DOOR, FINDS, FOOT } from './cellarplan';
import type { HousePlay } from './houseplay';

/** `again`: the hero knows this room already. Resolves when the hero goes up. */
export async function goDown(p: HousePlay, again: boolean, day: boolean): Promise<void> {
  const s = new Cellar(p.ctx.look, day), was = { list: p.list, act: p.act, help: p.help }; let heard = again, bulb = again;
  let up: () => void = () => {}; const over = new Promise<void>((r) => { up = r; });
  await p.hud.dim(true, 600); p.begin(); p.enter(s, 'sand'); p.hud.air.set({ rain: 0, wind: 0.1, fire: 0 }); s.look({ x: 0, y: 0.7, z: -0.2, dist: 7 }); s.cut(); void p.hud.dim(false, 900);
  p.list = () => [...FINDS.map((f) => ({ ...f, ...(f.id === 'bulbs' && heard && !bulb ? { label: 'Take a new bulb' } : {}), next: f.id === 'door' ? !heard : f.id === 'bulbs' && heard && !bulb })),
    ...(bulb ? [{ id: 'up', icon: '🪜', label: 'Go up again', x: FOOT.x - 0.3, y: 1.0, z: FOOT.z, stand: [FOOT.x, FOOT.z] as [number, number], next: !again }] : [])];
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list()[0]; return { x: d.stand![0], z: d.stand![1], hint: d.id === 'up' ? 'Up, to the lamp!' : d.id === 'door' ? 'What is behind the black door?' : d.id === 'bulbs' ? 'A new bulb for the big lamp!' : 'What did they keep down here?' }; };
  p.act = async (id) => {
    const f = FINDS.find((q) => q.id === id); if (!f) { hear.step('wood'); up(); await p.wait(2); return; } if (id === 'door') { await listen(); return; }
    s.look(id === 'board' ? { x: BOARD.x, y: BOARD.y, z: -1.6, dist: 2.7, yaw: 0, pitch: 0.06, tall: { dist: 3.2 } } : { x: f.x, y: f.y - 0.1, z: f.z + 0.3, dist: 3, yaw: 0.2, pitch: 0.3 }, 2); s.hero.hold('use'); await p.wait(0.8);
    if (id === 'bulbs') { hear.drop('tin', 0.3); if (heard && !bulb) { bulb = true; sfx.badge(); p.hud.word('💡', p.over(s.hero.at, 1.9)); } } await p.wait(1.4); s.hero.hold(null); s.look(null);
  };
  if (!again) { await p.wait(2.2); hear.whine(); await s.dogTo(DOOR.x - 0.9, DOOR.z + 0.6, true, [DOOR.x, DOOR.z]); s.look(null); }
  p.free(true); await over; await p.hud.dim(true, 600); p.begin(); p.back(); Object.assign(p, was);

  async function listen() {
    s.look({ x: DOOR.x - 0.02, y: 1.08, z: DOOR.z + 0.1, dist: 3.7, yaw: -0.3, pitch: 0.16, tall: { x: DOOR.x + 0.3, dist: 4.1 } }, 1.7); await p.wait(1.6);
    s.hero.hold('use'); const at = new THREE.Vector3(DOOR.x - 0.1, 1.3, DOOR.z + 0.2); hear.breath(false); await p.wait(1.8);
    s.breathe(); hear.under(); p.hud.word('WHOOOOO', at, { big: true, cold: true, ms: 3400 }); await p.wait(4.8); s.hero.hold(null); if (heard) { s.look(null); return; }
    hear.hiss(); await p.talk('scratches'); for (let i = 0; i < 3; i++) { hear.breath(i % 2 === 0); await p.wait(1.7); } await p.talk('scratches-by');
    const books = FINDS[0]; s.hero.face(books.x, books.z); s.look({ x: books.x, y: books.y - 0.2, z: books.z + 0.3, dist: 3.2, yaw: 0.2, pitch: 0.2 }, 1.4); await p.wait(2.6); heard = true; s.look(null);
  }
}
