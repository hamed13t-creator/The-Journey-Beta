/** Down in the room under the kitchen: everything on the list, a board with half a map, and a door behind which something breathes. */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { Cellar } from './cellar';
import { BOARD, DOOR, FINDS, FOOT } from './cellarplan';
import type { HousePlay } from './houseplay';
import { openSketch } from './photo';

/** `again`: the hero knows this room already, and the books are upstairs. Resolves when the hero goes up. */
export async function goDown(p: HousePlay, again: boolean, day: boolean): Promise<void> {
  const s = new Cellar(p.ctx.look, day), was = { list: p.list, act: p.act, help: p.help }, seen = new Set<string>(again ? ['books', 'box'] : []);
  let up: () => void = () => {}; const over = new Promise<void>((r) => { up = r; });
  await p.hud.dim(true, 600); p.begin(); p.enter(s, 'sand'); p.hud.air.set({ rain: 0, wind: 0.1, fire: 0 }); s.books.visible = s.box.visible = !again; s.look({ x: 0, y: 0.7, z: -0.2, dist: 7 }); s.cut(); void p.hud.dim(false, 900);
  const ready = () => again || ['books', 'box', 'door'].every((k) => seen.has(k));
  p.list = () => [...FINDS.filter((f) => f.id === 'board' || f.id === 'door' || !seen.has(f.id)).map((f) => ({ ...f, next: !again && !seen.has(f.id) && f.id !== 'bulbs' && (f.id !== 'door' || (seen.has('books') && seen.has('box'))) })),
    ...(ready() ? [{ id: 'up', icon: '🪜', label: 'Go up again', x: FOOT.x - 0.3, y: 1.0, z: FOOT.z, stand: [FOOT.x, FOOT.z] as [number, number], next: seen.has('board') }] : [])];
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list()[0]; return { x: d.stand![0], z: d.stand![1], think: d.id === 'up' ? 'Up, into the light.' : d.id === 'door' ? 'A door, in a room under a house. Where can it lead?' : 'So this is where they put everything.', radio: 'Krrr... I hear you very badly down there... krrr...' }; };
  p.act = async (id) => {
    const f = FINDS.find((q) => q.id === id); if (!f) { hear.step('wood'); up(); await p.wait(2); return; } const first = !seen.has(id); seen.add(id);
    if (id === 'door') { await listen(first); return; }
    s.look(id === 'board' ? { x: BOARD.x, y: BOARD.y, z: -1.6, dist: 2.7, yaw: 0, pitch: 0.06, tall: { dist: 3.2 } } : { x: f.x, y: f.y - 0.1, z: f.z + 0.3, dist: 3, yaw: 0.2, pitch: 0.3 }, 2); s.hero.hold('use'); await p.wait(0.8);
    if (id === 'board') await p.say('hero', p.by('Half a map! Where is the other half?', 'Strings, dates, drawings. "20 years." And in the middle half a map: the house, the well, the forest. Where the north should be there is only a torn edge.'));
    else if (id === 'bulbs') { hear.drop('tin', 0.3); await p.say('hero', p.by('Old bulbs! We can need them.', '"Bulbs. Some good, some not. Look!" That is Grandpa\'s writing. I put them into my bag.')); }
    else {
      sfx.badge(); (id === 'books' ? s.books : s.box).visible = false; hear.drop('wood', 0.4);
      if (id === 'box') await p.say('hero', p.by('The iron box! It has a sign.', 'The iron box, and it is closed. On its lid is a sign: a ring, three waves, a star.')); else await p.say('hero', p.by('All four books!', 'The recipes, the plants, the engineering book, the album. All four, and dry as bread.'));
      if (first && seen.has('books') && seen.has('box')) { await p.say('hero', p.by('We have everything! We could go home.', "Four books, one box. That's it. I'm done. I could go home.")); await p.wait(0.5); s.look({ x: 0.6, y: 1, z: -1.4, dist: 5 }, 1.2); hear.whine(); await s.dogTo(DOOR.x - 0.3, DOOR.z + 0.6, true, [DOOR.x, DOOR.z]); await p.wait(0.8); }
    }
    s.hero.hold(null); p.hud.mentor.hide(); s.look(null);
  };
  if (!again) { await p.wait(0.8); await p.say('hero', p.by('A room! With a desk.', 'Dry air, a desk, an oil lamp. Somebody has worked here. For a long time.')); p.hud.mentor.hide(); s.look(null); }
  p.free(true); await over; await p.hud.dim(true, 600); p.begin(); p.back(); Object.assign(p, was);

  async function listen(first: boolean) {
    s.look({ x: DOOR.x - 0.02, y: 1.08, z: DOOR.z + 0.1, dist: 3.7, yaw: -0.3, pitch: 0.16, tall: { x: DOOR.x + 0.3, dist: 4.1 } }, 1.7); if (first) { await p.say('hero', p.by('A black door without a handle! And the same sign!', 'No handle, no lock. And a sign cut into it: a ring, three waves, a star. The same as on the box.')); await p.say('hero', p.by('I draw it in my book. Then I never forget it!', 'Other people take a photo. I take a pencil. What my hand has drawn once, my head keeps.')); p.hud.mentor.hide(); hear.scratch(); await openSketch(p.hud.el); }
    s.hero.hold('use'); const at = new THREE.Vector3(DOOR.x - 0.1, 1.3, DOOR.z + 0.2); for (const w of ['hhhhhh...', '...hhhhhh', 'hhhhhh...']) { hear.breath(w.startsWith('h')); p.hud.word(w, at, { cold: true, ms: 1300 }); await p.wait(1.5); }
    s.breathe(); hear.howl(1.1); p.hud.word('WHOOOOO', at, { big: true, cold: true, ms: 2600 }); hear.bark(); await p.wait(2.2); s.hero.hold(null);
    if (first) await p.say('hero', p.by('Samy! It was in the floor. You were right!', 'Samy. ... It was in the floor. You were right.')); p.hud.mentor.hide(); s.look(null);
  }
}
