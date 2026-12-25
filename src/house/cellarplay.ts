/** Down in the store: what is still good to eat after all these years, and a door that nobody spoke about. */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { Cellar } from './cellar';
import { DOOR, FOODS, FOOT, food, type Food } from './cellarplan';
import type { Doable, HousePlay } from './houseplay';

export interface Below { /** The door was tried before. */ door: boolean; /** The hero comes for supper. */ hungry: boolean; /** The lentils were found before. */ tin?: boolean; day?: boolean }
const AT_DOOR: [number, number] = [DOOR.x + 0.5, DOOR.z + 0.6];
/** Walk about in the store. Resolves when the hero goes up again (with the lentils, if they came for food). */
export async function goDown(p: HousePlay, o: Below, saved: (what: 'door' | 'food') => void): Promise<void> {
  const s = new Cellar(p.ctx.look, o.day), dog = p.ctx.dog, gone = new Set<Food>(), was = { list: p.list, act: p.act, help: p.help }; let door = o.door, tin = !!o.tin, first = true;
  let up: () => void = () => {}; const over = new Promise<void>((r) => { up = r; });
  await p.hud.dim(true, 600); p.begin(); p.enter(s, 'sand'); p.hud.air.set({ rain: o.day ? 0 : 0.12, wind: 0.1, fire: 0 }); s.look({ x: 0, y: 0.7, z: -0.2, dist: 7 }); s.cut(); void p.hud.dim(false, 900);

  p.list = () => {
    const out: Doable[] = [];
    if (o.hungry && !tin) for (const f of FOODS) if (!gone.has(f.id)) out.push({ id: `food:${f.id}`, icon: f.icon, label: `Take ${f.name}`, x: f.x, y: f.y, z: f.z, stand: f.stand, next: door });
    if (!door || !o.hungry) out.push({ id: 'door', icon: door ? '🔒' : '🐾', label: door ? 'Try the door' : `See what ${dog} found`, x: DOOR.x, y: 1.3, z: DOOR.z + 0.2, stand: AT_DOOR, next: !door });
    if (door && (tin || !o.hungry)) out.push({ id: 'up', icon: '🪜', label: tin ? 'Up, and cook it' : 'Go up again', x: FOOT.x - 0.3, y: 1.0, z: FOOT.z, stand: [FOOT.x, FOOT.z], next: tin });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list()[0]; return { x: d.stand![0], z: d.stand![1], think: d.id === 'door' ? `What does ${dog} smell there?` : d.id === 'up' ? 'Up to the warm stove.' : 'It waited here for years. What is still good?', radio: d.id === 'door' ? 'Krrr... I hear you very badly down there...' : d.id === 'up' ? 'The stove is hot, dear.' : 'Look at the lids, look at the colour. Dry things wait the longest.' }; };
  p.act = async (id) => {
    if (id === 'door') await lock(); else if (id === 'up') { hear.step('wood'); up(); await p.wait(2); } else await taste(id.split(':')[1] as Food);
  };

  s.foods.lentils.visible = !tin;
  if (!door) {
    await p.wait(1.0); await p.say('hero', p.by('So much food was here!', 'So this is where the winters came from. Shelves, barrels, onions. Now most of it is dust.')); p.hud.mentor.hide();
    s.look({ x: DOOR.x - 0.2, y: 0.8, z: DOOR.z + 0.5, dist: 4.4, yaw: 0.22, pitch: 0.36 }, 1.7); await s.dogTo(DOOR.x + 0.15, DOOR.z + 0.5, true, [DOOR.x + 0.1, DOOR.z]); s.dog.dogRest('eat');
    for (let i = 0; i < 3; i++) { hear.scratch(); p.hud.word('SKRT', new THREE.Vector3(DOOR.x - 0.2 + i * 0.22, 0.6 + i * 0.13, DOOR.z + 0.2)); await p.wait(0.75); } hear.whine(); s.dogStays = true; s.look(null);
  }
  p.free(true); await over;
  await p.hud.dim(true, 600); p.begin(); p.back(); Object.assign(p, was);

  async function taste(id: Food) {
    const f = food(id), m = s.foods[id]; s.look({ x: f.x + 0.1, y: 1.0, z: f.z + 0.4, dist: 3.1, yaw: 0.25, pitch: 0.3 }, 2.2); s.hero.hold('pick'); await p.wait(0.5); if (id !== 'potatoes') s.carry(m); else s.hero.hold('use'); hear.drop('tin', 0.4); await p.wait(0.5); if (f.good) p.ctx.noticed('logic', first); first = false;
    if (f.good) {
      sfx.right(); await p.say('hero', p.by('Dry and shut. Good!', 'Lentils. Dry, dark, and shut tight without air: they can wait ten years and more.')); tin = true; saved('food'); s.look(null);
      if (!door) { hear.bark(2); void p.think(p.by(`${dog} is still there. What is it?`, `Supper! But ${dog} does not come. What is over there?`)); } return;
    }
    sfx.hmm(); hear.whine(); await p.wait(0.4);
    await p.say('hero', id === 'jar' ? p.by('The lid is round like a ball. Something grew inside! Away with it.', 'The lid is round like a ball. Something is alive in there, and it makes gas. We never taste that. Away.') : p.by('They are green, with long legs! Green potatoes make you ill.', 'Green, soft, with shoots as long as my finger. The green ones are poisonous, and cooking does not help. No.'));
    gone.add(id); if (id === 'jar') s.carry(null); s.hero.hold(null); s.look(null);
  }
  async function lock() {
    const again = door, tinned = s.putDown(DOOR.x + 0.85, DOOR.z + 0.35); s.look({ x: DOOR.x - 0.02, y: 1.08, z: DOOR.z + 0.1, dist: 3.7, yaw: -0.3, pitch: 0.16, tall: { x: DOOR.x + 0.3, dist: 4.1 } }, 1.7); s.dogStays = false; if (!again) { void s.dogTo(DOOR.x - 0.75, DOOR.z + 0.6, false, [DOOR.x, DOOR.z]); await p.wait(1.3); await p.say('hero', p.by('A door! And a sign.', 'A door, down here? And a sign, cut into the wood. A ring, three waves, a star. I have never seen it before.')); p.hud.mentor.hide(); }
    s.hero.hold('use'); await p.wait(0.4); for (let i = 0; i < 2; i++) { s.shakeDoor(); hear.lock(); p.hud.word('CLACK', new THREE.Vector3(DOOR.x + 0.1 + i * 0.35, 1.0 + i * 0.25, DOOR.z + 0.2), { ms: 700 }); await p.wait(0.95); } s.hero.hold(null);
    if (again) await p.say('hero', p.by('Still locked.', 'Still locked. It does not open for a strong arm.'));
    else { door = true; saved('door'); await p.say('hero', p.by('Locked. No key. We look tomorrow!', 'Locked, and no key. My grandparents never said a word about this. Tomorrow we ask them. Tonight we eat.')); }
    if (tinned) { s.hero.hold('pick'); await p.wait(0.5); s.carry(tinned); } p.hud.mentor.hide(); s.look(null);
  }
}
