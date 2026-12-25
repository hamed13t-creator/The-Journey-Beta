/** The morning after, played: what the rain did, the list of the grandparents, one letter, and a call on the radio. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { hear } from '../stage/sound';
import type { Doable, HousePlay } from './houseplay';
import { NAIL } from './inside';
import { DOORSTEP, LETTER_AT, PLACES } from './plan';
import { openLetter } from './letter';
import { LIST, allLooked, lookAt, type BookId, type ListId, type Morning } from './morning';
import { byMorning, drip, holdsAllNight, pot, say as amount, type DripId, type PotId } from './leaks';
import { placeName } from './doings';
import { lay } from '../stage/walk';

const BED = LETTER_AT.stand;
/** What is found where a book should be: words for small players, and for the others. */
const LINE: Record<BookId, [string, string]> = {
  recipes: ['No book! Only a clean spot in the dust.', 'Here it stood. A clean shape in the dust, as big as a book, and a stick of cinnamon.'],
  plants: ['Not here. Only a dry leaf.', 'One dry leaf, and the same clean shape in the dust. Her plant notebook is gone.'],
  engine: ['Not here. Only a pencil.', "Grandpa's pencil. And beside it a clean shape, where the big book always lay."],
  photos: ['No photos. Oh, my blue marble!', 'My blue marble! And a button. But no photo album.'],
};

/** How the player leaves the rooms: through the door, or into a memory that hangs on an empty nail. */
export type Exit = 'out' | 'nail';

export async function playMorning(p: HousePlay): Promise<void> {
  const s = p.inside, dog = p.ctx.dog; let m: Morning = structuredClone(p.ctx.morning); const save = () => p.ctx.saveMorning(structuredClone(m));
  let done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });

  /* ---- the rooms in the morning ---- */
  p.begin();
  const n = p.ctx.night, bed = n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null;
  s.setHour('morning'); s.tieWindow(true, true); s.rollCarpet(true, true); s.bedAt(bed); s.setStove([]); p.words = false;
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d);
  s.morningWater(n.pots); s.letter.visible = !m.read;
  if (bed) { s.hero.put(...s.nearFree(bed.x + 0.8, bed.z + 0.2), Math.PI / 2); s.dog.put(bed.x + 1.2, bed.z + 0.8, Math.PI); }
  p.hud.air.set({ birds: 1, wind: 0.12 });

  /* ---- the list ---- */
  const chips = Object.fromEntries(LIST.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-list': q.id, 'aria-label': q.name, onclick: () => p.tell(`${q.name}.`) }, h('span', q.icon), h('small', q.name.replace(/^The /, '').replace(/^\w+'s /, '')))]));
  const show = () => { for (const q of LIST) chips[q.id].classList.toggle('gone', m.looked.includes(q.id)); };
  p.needs.classList.add('come'); p.needs.replaceChildren(...LIST.map((q) => chips[q.id])); show();

  p.list = () => {
    if (m.called) return [{ id: 'nail', icon: '✨', label: 'Touch the empty nail', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5], next: true }, { id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z] }];
    if (allLooked(m)) return m.read ? [] : [{ id: 'letter', icon: '🐾', label: `See what ${dog} found`, x: LETTER_AT.x, y: 0.75, z: LETTER_AT.z, stand: BED, next: true }];
    return LIST.filter((q) => !m.looked.includes(q.id)).map((q): Doable => q.id === 'ball'
      ? { id: 'look:ball', icon: q.icon, label: 'Look for the star ball', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5], next: true }
      : { id: `look:${q.id}`, icon: q.icon, label: `Look for ${q.name.replace(/^The/, 'the')}`, x: PLACES[q.id].x, y: PLACES[q.id].y + 0.4, z: PLACES[q.id].z, stand: PLACES[q.id].stand, next: true });
  };
  p.help = () => { const d = p.list().find((q) => q.next) ?? p.list()[0]; return d ? { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: d.id === 'nail' ? 'When I was six... What hung here, over our beds?' : d.id === 'letter' ? `${dog} does not leave my old bed.` : 'Five things are on the list. I walk through every room.', radio: d.id === 'letter' ? 'Listen to your dog, dear.' : 'We cannot tell you where everything is. It was such a long time ago!' } : null; };
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (id === 'out') await p.say('hero', p.by('Not yet! First the nail.', 'Not yet. Under that nail I almost remembered something.'));
    else if (id === 'nail') { await reachUp(p); done(); }
    else if (id === 'letter') { await read(); await radio(); }
    else if (what === 'look') { if (which === 'ball') await nail(); else await place(which as BookId); if (allLooked(m)) await nothing(); }
  };
  const seen = (id: ListId) => { m = lookAt(m, id); save(); show(); s.look(null); s.hero.hold(null); p.hud.mentor.hide(); };

  /** A place on the list: the dust still shows what lay there. */
  async function place(id: BookId) {
    const q = PLACES[id], dust = new THREE.Vector3(q.x, q.y + 0.06, q.z); s.look({ x: q.x, y: q.y + 0.12, z: q.z + 0.1, dist: 2.7, pitch: 0.62 }, 2.2); s.hero.hold('use'); await p.wait(0.7); for (let i = 0; i < 3; i++) s.steam.puff(dust, 0.07, 0.04, 0.25); hear.paper(); await p.wait(0.8); s.hero.hold(null);
    if (m.looked.length === 1) { hear.whine(); p.hud.word('HATCHOO!', p.over(s.dog.at, 0.8), { big: true }); s.dog.joy(0.5); await p.wait(0.8); }
    await p.say('hero', p.by(...LINE[id])); seen(id);
  }
  async function nail() {
    s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1.8); s.hero.face(NAIL.x, NAIL.z); await p.wait(1.4); p.hud.word('?', new THREE.Vector3(NAIL.x, 2.25, NAIL.z), { big: true, ms: 1500 }); await p.wait(0.6);
    await p.say('hero', p.by('It hung here! Only the nail is left.', 'It hung here, over our beds. Only its nail is left in the beam.')); seen('ball');
  }
  /** Everything is gone. Then the dog barks in the other room. */
  async function nothing() {
    await p.wait(0.3); await p.say('hero', p.by('Nothing! Who took it all?', 'Five things on the list, and not one is here. But the other books still stand in their row, and nothing is broken. That was no thief.')); p.hud.mentor.hide();
    await toBed(); hear.bark(3); p.hud.word('WOOF!', new THREE.Vector3(LETTER_AT.x - 0.4, 1.0, LETTER_AT.z), { big: true }); s.look({ x: LETTER_AT.x - 0.3, y: 0.5, z: LETTER_AT.z + 0.6, dist: 4, pitch: 0.4, tall: { x: LETTER_AT.x - 0.6 } }, 1.6); await p.wait(1.8);
    await p.say('hero', p.by(`What is it, ${dog}?`, `My old bed. I pulled the mattress away last night, in the dark. What is under it, ${dog}?`)); p.hud.mentor.hide(); s.look(null);
  }
  async function toBed() { s.dogStays = true; await s.dogTo(LETTER_AT.x - 0.1, LETTER_AT.z + 1.05, true, [LETTER_AT.x, LETTER_AT.z]); s.dog.dogRest('eat'); }
  async function read() {
    s.look({ x: LETTER_AT.x - 0.3, y: 0.95, z: LETTER_AT.z + 0.4, dist: 4.1, pitch: 0.3, tall: { x: LETTER_AT.x - 0.6 } }, 2); s.hero.hold('pick'); hear.scratch(); await s.over(0.9, (k) => { s.letter.position.x = LETTER_AT.x - 0.42 * k; }); await p.wait(0.3); s.letter.visible = false; hear.paper(); s.dogStays = false; s.dog.dogRest('idle'); s.dog.joy(); s.hero.hold('use'); await p.say('hero', p.by('A letter!', "A letter! It was under the mattress, and in the dark I never saw it fall. That is Grandma's handwriting.")); p.hud.mentor.hide();
    await openLetter(p.hud.el, p.hud.mentor); m = { ...m, read: true }; save(); s.hero.hold(null); s.look(null);
    await p.say('hero', p.by('When I was six... What was it?', 'What chased the dark away? ... I should know this. Why don\'t I know this?')); p.hud.mentor.hide();
  }
  /** Two questions, and no answer to either of them. */
  async function radio() {
    await p.wait(0.5); s.hero.hold('use'); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); s.look({ x: s.hero.at.x, y: 1.0, z: s.hero.at.z, dist: 4.2 }, 2); await p.wait(0.8);
    await p.say('tamo', p.by('Good morning! Did you find our things?', 'Good morning, good morning! Dry feet? Did you find our things?')); await p.say('hero', p.by('No! Everything is gone. Only a letter.', 'Not one of them. Only clean spots in the dust, a letter, and a door under the house that does not open.'), ['▸']);
    const six = p.by('🧒 What happened when I was six?', '🧒 Grandma, what happened when I was six?'), door = '🔒 What is behind the locked door?';
    const first = await p.say('hero', p.by('I ask them!', 'What do I ask first?'), [six, door]);
    for (const q of first === 0 ? [six, door] : [door, six]) {
      if (q !== (first === 0 ? six : door)) await p.say('hero', q.slice(q.indexOf(' ') + 1), ['▸']);
      hear.laugh();
      if (q === six) await p.say('mira', p.by('Oh, that night! Hihi!', 'Oh, that night! Tamo, do you remember that night? ... They were so small!')); else await p.say('tamo', p.by('A door? What door? Haha!', 'A door? Mira, do we have a door in the cellar? ... No, no idea what you mean. Ha!'));
    }
    hear.laugh(); await p.wait(0.5); await p.say('mira', p.by('Just follow the big light!', 'You do not need us for that, dear. Just follow the big light.')); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); p.hud.mentor.hide(); await p.wait(0.8); m = { ...m, called: true }; save(); s.hero.hold(null);
    await p.say('hero', p.by('What big light? Everything is dark here!', `They laughed, both of them. What big light, ${dog}? There is no light on this whole island.`)); await p.say('hero', p.by('When I was six I slept here, under that nail.', 'When I was six... I slept in this room. Right here, under that nail.')); p.hud.mentor.hide(); s.look(null); p.needs.classList.remove('come');
  }

  /* ---- waking up ---- */
  if (!m.woke) {
    if (bed) s.sitDown(bed.x, bed.z); else s.hero.hold('sit'); s.look({ x: s.hero.at.x, y: 0.5, z: s.hero.at.z, dist: 4.4 }); s.cut(); void p.hud.dim(false, 2200); await p.wait(2.4); hear.bark(); s.dog.joy(); await p.wait(0.6);
    await p.say('hero', p.by('Good morning! The rain is gone.', `Morning, ${dog}. The rain has stopped, and the sun comes through the same holes.`)); p.hud.mentor.hide(); if (bed) s.hero.put(...s.nearFree(bed.x + 0.8, bed.z + 0.2), Math.PI / 2); s.hero.hold(null);
    const over1 = (Object.entries(n.pots) as [PotId, DripId][]).map(([a, d]) => ({ a, d, ...byMorning(pot(a), drip(d)) })).filter((w) => w.over > 0), dry = holdsAllNight(n.pots); p.ctx.noticed('number', dry);
    const w = over1[0] ?? { d: 'fast' as DripId, a: (Object.entries(n.pots) as [PotId, DripId][]).find(([, d]) => d === 'fast')?.[0] ?? 'bucket', water: 2.88, over: 0 }, q = drip(w.d); s.look({ x: q.x, y: 0.3, z: q.z, dist: 3.8 }, 1.8); await p.wait(1.6);
    if (dry) await p.say('hero', p.by('No pot ran over. Dry floor!', `Nothing ran over. The quick drip gave ${amount(w.water)} in one night. Only the big bucket could hold that.`));
    else await p.say('hero', p.by('Oh! The pot was too small. The floor is wet.', `The ${pot(w.a).name} ${placeName(w.d)} ran over: ${amount(w.over)} on the floor. ${q.perMin} drops a minute, all night long, is more than it looks.`));
    p.hud.mentor.hide(); s.look(null); m.woke = true; save(); void p.think(p.by('Now the list! Five things.', 'Now the list, by daylight. Four books and the star ball. I know where they always were.'));
  } else { s.cut(); void p.hud.dim(false, 900); }
  if (allLooked(m) && !m.read) void toBed();
  p.free(true); if (m.read && !m.called) await p.run(radio); if (m.called) p.needs.classList.remove('come');
  return over;
}

/** The hand goes up to the empty nail, and the room becomes dark. */
export async function reachUp(p: HousePlay): Promise<void> {
  const s = p.inside; s.look({ x: NAIL.x, y: 1.95, z: NAIL.z, dist: 2.6, pitch: 0.2, yaw: 0.45 }, 1.4); s.hero.face(NAIL.x, NAIL.z); s.hero.hold('use'); await p.wait(1.5); hear.star(0, 0.6); await p.wait(0.4); hear.star(4, 0.4); s.look({ x: NAIL.x, y: 2.3, z: NAIL.z, dist: 1.1, pitch: 0.1, yaw: 0.45 }, 0.9); await p.wait(0.9); await p.hud.dim(true, 1300);
}
