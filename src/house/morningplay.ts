/** The morning after, played: what the rain did, the list of the grandparents, and the letter in the first book. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { Doable, HousePlay } from './houseplay';
import { BOOKS, NAIL } from './inside';
import type { BookId } from './props';
import { DOORSTEP } from './plan';
import { openLetter } from './letter';
import { LIST, listDone, take, type Morning } from './morning';
import { byMorning, drip, holdsAllNight, pot, say as amount, type DripId, type PotId } from './leaks';
import { placeName } from './doings';
import { lay } from '../stage/walk';

const STAND: Record<BookId, [number, number]> = { recipes: [-3.9, -2.95], plants: [1.55, 1.3], engine: [1.4, 2.95], photos: [2.75, -2.95] };
const LINE: Record<BookId, [string, string]> = {
  recipes: ["Grandma's recipes. It smells of cinnamon!", 'The recipe book. Page forty still smells of cinnamon.'],
  plants: ['Plants and drawings. Beautiful!', "Mira's plant notebook. Every leaf is drawn by hand, with the date and the weather."],
  engine: ['So many machines!', "Tamo's engineering book. In the margin of every page: \"Try it first.\""],
  photos: ['Look, that is me! I was so small.', 'The photo album. There I am, six years old, with a tooth missing.'],
};
const IN_BOOK: Record<BookId, string> = { recipes: 'the recipe book', plants: 'the plant notebook', engine: 'the engineering book', photos: 'the photo album' };

/** How the player leaves the rooms: through the door, or into a memory that hangs on an empty nail. */
export type Exit = 'out' | 'nail';

export async function playMorning(p: HousePlay): Promise<Exit> {
  const s = p.inside, dog = p.ctx.dog; let m: Morning = structuredClone(p.ctx.morning); const save = () => p.ctx.saveMorning(structuredClone(m));
  let done: (e: Exit) => void = () => {}; const over = new Promise<Exit>((r) => { done = r; });
  const letter = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.15, 6, 2), new THREE.MeshStandardMaterial({ color: '#F4E8C8', side: THREE.DoubleSide, roughness: 0.9 })); letter.geometry.userData.own = true; letter.visible = false; s.scene.add(letter);

  /* ---- the rooms in the morning ---- */
  p.begin();
  const n = p.ctx.night, bed = n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null;
  s.setHour('morning'); s.tieWindow(true, true); s.rollCarpet(true, true); s.bedAt(bed); s.setStove([]); p.words = false;
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d);
  s.morningWater(n.pots); for (const b of m.taken) s.books[b].visible = false;
  if (bed) { s.hero.put(...s.nearFree(bed.x + 0.8, bed.z + 0.2), Math.PI / 2); s.dog.put(bed.x + 1.2, bed.z + 0.8, Math.PI); }
  p.hud.air.set({ birds: 1, wind: 0.12 });
  const fallen = () => { const b = BOOKS[m.dropped!], [x, z] = STAND[m.dropped!]; return new THREE.Vector3(x + (x < b.x ? 0.32 : -0.32), 0.03, z + (z > b.z ? 0.3 : -0.3)); };
  if (m.dropped && !m.read) { letter.visible = true; letter.position.copy(fallen()); letter.rotation.set(-Math.PI / 2, 0, 0.4); }

  /* ---- the list ---- */
  const chips = Object.fromEntries(LIST.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-list': q.id, 'aria-label': q.name, onclick: () => p.tell(`${q.name}.`) }, h('span', q.icon), h('small', q.name.replace(/^The /, '').replace(/^\w+'s /, '')))]));
  const show = () => { for (const q of LIST) chips[q.id].classList.toggle('done', q.id === 'ball' ? false : m.taken.includes(q.id)); chips.ball.classList.toggle('gone', m.looked); };
  p.needs.classList.add('come'); p.needs.replaceChildren(...LIST.map((q) => chips[q.id])); show();

  p.list = () => {
    const out: Doable[] = [];
    if (m.called) return [{ id: 'nail', icon: '✨', label: 'Touch the empty nail', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5], next: true }, { id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z] }];
    if (m.dropped && !m.read) { const f = fallen(); out.push({ id: 'letter', icon: '✉️', label: 'Pick up the letter', x: f.x, y: 0.4, z: f.z, next: true }); return out; }
    for (const q of LIST) if (q.id !== 'ball' && !m.taken.includes(q.id)) { const b = BOOKS[q.id]; out.push({ id: `book:${q.id}`, icon: q.icon, label: `Take ${q.name.replace(/^The/, 'the')}`, x: b.x, y: b.y + 0.4, z: b.z, stand: STAND[q.id], next: true }); }
    if (!m.looked) out.push({ id: 'ball', icon: '✨', label: 'Look for the star ball', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5], next: m.taken.length > 1 });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list()[0]; return d ? { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: d.id === 'nail' ? 'When I was six... What hung here, over our beds?' : d.id === 'letter' ? 'Something fell out of the book.' : 'Five things are on the list. I walk through every room.', radio: 'We cannot tell you where everything is. It was such a long time ago!' } : null; };
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (id === 'out') { hear.creak(1.2); await p.hud.dim(true, 900); done('out'); }
    else if (id === 'nail') { await reachUp(p); done('nail'); }
    else if (what === 'book') await book(which as BookId); else if (what === 'letter') await read(); else if (what === 'ball') await nail();
    if (listDone(m) && !m.called) await radio();
  };

  async function book(id: BookId) {
    const first = !m.dropped; s.look({ x: BOOKS[id].x, y: BOOKS[id].y, z: BOOKS[id].z + 0.2, dist: 3.4 }, 2.2); s.hero.hold('pick'); await p.wait(0.6); const b = s.books[id]; s.scene.attach(b); s.carry(b); b.position.set(0, 0.95, 0.32); b.rotation.set(-0.5, 0, 0); hear.paper(); s.hero.hold('use'); m = take(m, id); save(); show(); sfx.right(); await p.wait(0.5);
    await p.say('hero', p.by(...LINE[id]));
    if (first) await flutter(id);
    s.hero.hold('pick'); await p.wait(0.35); b.visible = false; s.carry(null); s.look(null); p.hud.mentor.hide();
  }
  /** The letter slides out of the pages and sails to the floor. */
  async function flutter(id: BookId) {
    p.hud.mentor.hide(); const from = new THREE.Vector3(s.hero.at.x, 1.0, s.hero.at.z).lerp(new THREE.Vector3(BOOKS[id].x, 1.0, BOOKS[id].z), 0.3), to = fallen(); letter.visible = true; hear.paper();
    s.look({ x: to.x, y: 0.5, z: to.z, dist: 2.9 }, 2);
    await s.over(2.7, (k) => { const sway = Math.sin(k * Math.PI * 4.5) * (1 - k) * 0.28; letter.position.set(THREE.MathUtils.lerp(from.x, to.x, k) + sway, from.y + (to.y - from.y) * (k * 0.75 + k * k * 0.25), THREE.MathUtils.lerp(from.z, to.z, k) + sway * 0.4); letter.rotation.set(-Math.PI / 2 + sway * 1.6, sway * 1.9, 0.4 * k); });
    hear.paper(); void s.dogTo(to.x + 0.35, to.z + 0.3, true, [to.x, to.z]); await p.wait(0.9); await p.say('hero', p.by('Something fell out!', `Something was between the pages of ${IN_BOOK[id]}.`));
  }
  async function read() { s.hero.hold('pick'); await p.wait(0.6); letter.visible = false; s.hero.hold('use'); await openLetter(p.hud.el, p.hud.mentor); m = { ...m, read: true }; save(); s.hero.hold(null); await p.say('hero', p.by('When I was six... What was it?', 'What chased the dark away when I was six? ... I should know this. Why don\'t I know this?')); p.hud.mentor.hide(); }
  async function nail() {
    s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1.8); s.hero.face(NAIL.x, NAIL.z); await p.wait(1.4); p.hud.word('?', new THREE.Vector3(NAIL.x, 2.25, NAIL.z), { big: true, ms: 1500 }); await p.wait(0.6);
    await p.say('hero', p.by('It hung here! Only the nail is left.', 'It hung here, over our beds. Only its nail is left in the beam. Who took it?')); m = { ...m, looked: true }; save(); show(); s.look(null); p.hud.mentor.hide();
  }
  async function radio() {
    await p.wait(0.6); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.7);
    await p.say('tamo', p.by('Hello! Did you find everything?', 'Hello, hello? Can you hear us? Did you find our things?'), ['Everything but the star ball ▸']);
    await p.say('hero', p.by('And a letter! What does it mean?', 'And a letter. Grandma, what chased the dark away?'), ['Ask them ▸']); await p.wait(0.4);
    await p.say('mira', '... Keep looking.', ['...']); m = { ...m, called: true }; save(); p.hud.mentor.hide(); await p.wait(0.4);
    await p.say('hero', p.by('They laughed! Hm. When I was six...', 'They laughed, both of them. This was never about books. When I was six... I slept in that room, under that nail.')); p.hud.mentor.hide(); p.needs.classList.remove('come');
  }

  /* ---- waking up ---- */
  if (!m.woke) {
    s.hero.hold('sit'); s.look({ x: s.hero.at.x, y: 0.5, z: s.hero.at.z, dist: 4.4 }); s.cut(); void p.hud.dim(false, 2200); await p.wait(2.4); hear.bark(); s.dog.joy(); await p.wait(0.6);
    await p.say('hero', p.by('Good morning! The rain is gone.', `Morning, ${dog}. The rain has stopped, and the sun comes through the same holes.`)); p.hud.mentor.hide(); s.hero.hold(null);
    const over1 = (Object.entries(n.pots) as [PotId, DripId][]).map(([a, d]) => ({ a, d, ...byMorning(pot(a), drip(d)) })).filter((w) => w.over > 0), dry = holdsAllNight(n.pots); p.ctx.noticed('number', dry);
    const w = over1[0] ?? { d: 'fast' as DripId, a: (Object.entries(n.pots) as [PotId, DripId][]).find(([, d]) => d === 'fast')?.[0] ?? 'bucket', water: 2.88, over: 0 }, q = drip(w.d); s.look({ x: q.x, y: 0.3, z: q.z, dist: 3.8 }, 1.8); await p.wait(1.6);
    if (dry) await p.say('hero', p.by('No pot ran over. Dry floor!', `Nothing ran over. The quick drip gave ${amount(w.water)} in one night. Only the big bucket could hold that.`));
    else await p.say('hero', p.by('Oh! The pot was too small. The floor is wet.', `The ${pot(w.a).name} ${placeName(w.d)} ran over: ${amount(w.over)} on the floor. ${q.perMin} drops a minute, all night long, is more than it looks.`));
    p.hud.mentor.hide(); s.look(null); m.woke = true; save(); void p.think(p.by('Now the list! Five things.', 'Now the list. Four books and the star ball. Where did they keep them?'));
  } else { s.cut(); void p.hud.dim(false, 900); }
  p.free(true); if (listDone(m) && !m.called) await p.run(radio); if (m.called) p.needs.classList.remove('come');
  return over;
}

/** The hand goes up to the empty nail, and the room becomes dark. */
export async function reachUp(p: HousePlay): Promise<void> {
  const s = p.inside; s.look({ x: NAIL.x, y: 1.95, z: NAIL.z, dist: 2.6, pitch: 0.2, yaw: 0.45 }, 1.4); s.hero.face(NAIL.x, NAIL.z); s.hero.hold('use'); await p.wait(1.5); hear.star(0, 0.6); await p.wait(0.4); hear.star(4, 0.4); s.look({ x: NAIL.x, y: 2.3, z: NAIL.z, dist: 1.1, pitch: 0.1, yaw: 0.45 }, 0.9); await p.wait(0.9); await p.hud.dim(true, 1300);
}
