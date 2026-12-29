/** The morning after, played: what the rain did, the list of the grandparents, and a call on the radio about a basement that nobody can find. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { avatarPage } from '../island/avatarpage';
import { hear } from '../stage/sound';
import { carries, did, note, THINGS, type BoatIs, type Fact } from '../story/tale';
import type { Doable, HousePlay } from './houseplay';
import { NAIL } from './inside';
import { call, RADIO } from './indoors';
import { CARPET, CHALK, CLOTHES, DOORSTEP, FURNITURE, PLACES, SEEN } from './plan';
import { openDrawing, openPicture } from './photo';
import { LIST, allLooked, lookAt, type ListId, type Morning } from './morning';
import { byMorning, drip, holdsAllNight, pot, say as amount, type DripId, type PotId } from './leaks';
import { placeName } from './doings';
import { lay } from '../stage/walk';

/** Why nobody can sail home today. */
const HOLE: [string, string] = ['The boat has a hole! First the key, then the boat.', 'The boat has a hole, Grandma. First the key, then the boat.'];
const BOAT: Record<BoatIs, [string, string]> = { safe: ['Not without your books!', 'Not without your books.'], pier: HOLE, leak: HOLE, turned: ['The boat lies on its back! First the key, then the boat.', 'The boat lies on its back in the sand, Grandma. First the key, then the boat.'], sunk: ['The boat is under water! First the key, then the boat.', 'The boat lies on the ground of the bay, Grandma. First the key, then the boat.'] };
/** What is found where a thing should be: words for small players, and for the others. */
const LINE: Record<ListId, [string, string]> = {
  recipes: ['No recipe book! Only a stick of cinnamon.', 'Her recipe book always stood here, between the jars. Now there is a gap, and a stick of cinnamon.'],
  plants: ['Not here. Only a dry leaf.', 'Her plant notebook lay up here every summer. One dry leaf is all that it left behind.'],
  engine: ['Not here. Only a pencil.', "Grandpa's pencil. And beside it the wood is a bit paler, just as big as a book."],
  photos: ['No photos! Only a button.', 'A button. The album always lay on this chest, and now it does not.'],
  box: ['No iron box! Only old scratches.', 'Scratches on the boards, grey with age. Something heavy stood here, and somebody pulled it away. A long time ago.'],
};
/** Things that nobody asks for, for those who look around. */
export function curious(p: HousePlay): Doable[] {
  const t = p.ctx.tale(), out: Doable[] = [{ id: 'see:picture', icon: '🖼️', label: 'Look at the picture', ...SEEN.picture }, { id: 'see:drawing', icon: '🖍️', label: 'Look at the drawing', ...SEEN.drawing }, { id: 'see:nail', icon: '📌', label: 'Look at the nail', x: NAIL.x, y: 1.3, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5] }, { id: 'see:clothes', icon: '👕', label: 'Change clothes', ...CLOTHES }];
  if (!did(t, 'clock')) out.push({ id: 'see:clock', icon: '🕰️', label: 'Look at the clock', ...SEEN.clock }); if (!did(t, 'marble')) out.push({ id: 'see:marble', icon: '🔵', label: 'Something blue under the bed', ...SEEN.marble });
  return out;
}
export async function seeIt(p: HousePlay, id: string): Promise<void> {
  const s = p.inside, what = id.split(':')[1], tick = (f: Fact) => p.ctx.tell(note(p.ctx.tale(), f)); s.hero.hold('use');
  if (what === 'picture') { await openPicture(p.hud.el); await p.say('hero', p.by('All of us in the kitchen!', 'That was the last summer here. Everybody is smiling, even the old dog.')); }
  else if (what === 'drawing') { await openDrawing(p.hud.el); tick('drawing'); await p.say('hero', p.by('I drew that! I was six.', 'I drew that. I was six, and I drew everything that did not run away. Grandpa said it was the best fishing morning of his life. Mostly because of the boot.')); }
  else if (what === 'nail') { s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1.8); await p.wait(1.2); await p.say('hero', p.by('What hung here?', "What hung here? ... I know this. Why don't I know this?")); }
  else if (what === 'clothes') {
    hear.creak(0.6); await p.say('hero', p.by('Clothes for sun and for rain! They fit me!', 'Grandma never threw anything away. Eleven years between lavender, and it all fits me. Sun, rain, work. What does this day need?'));
    const look = await avatarPage(p.ctx.pages, p.ctx.look, { title: 'The wardrobe', done: 'Wear this ▸', back: '◂ Leave it', clothes: true }); if (look) { p.ctx.look = look; p.ctx.wear(look); s.hero.dress(look); }
  }
  else if (what === 'clock') { tick('clock'); await p.say('hero', p.by('Real silver! And nobody took it?', 'Real silver. What kind of thief leaves the silver and opens the books?')); }
  else { s.hero.hold('pick'); await p.wait(0.5); hear.star(3); tick('marble'); await p.say('hero', p.by("Samy's blue marble!", "Samy's blue marble. It waited twelve years under a bed. He will not believe it.")); }
  s.hero.hold(null); p.hud.mentor.hide(); s.look(null);
}

/** Resolves when the hero opens the door and goes out. */
export async function playMorning(p: HousePlay): Promise<void> {
  const s = p.inside, dog = p.ctx.dog; let m: Morning = structuredClone(p.ctx.morning); const save = () => p.ctx.saveMorning(structuredClone(m));
  let done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });

  /* ---- the rooms in the morning ---- */
  p.begin();
  const n = p.ctx.night, bed = n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null, bad = did(p.ctx.tale(), 'badnight');
  s.setHour('morning'); s.holdBy(null); s.wedge(null); s.packHere(THINGS.some((t) => carries(p.ctx.tale(), t.id)), carries(p.ctx.tale(), 'rope')); s.closeWindow(true, true); s.rollCarpet(did(p.ctx.tale(), 'chalk') || m.called ? 1 : 0, true); s.bedAt(bed); s.setStove([]); p.words = false;
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d);
  s.morningWater(n.pots);
  if (bed) { s.hero.put(...s.nearFree(bed.x + 0.8, bed.z + 0.2), Math.PI / 2); s.dog.put(bed.x + 1.2, bed.z + 0.8, Math.PI); }
  p.hud.air.set({ birds: 1, wind: 0.12 });

  /* ---- the list ---- */
  const chips = Object.fromEntries(LIST.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-list': q.id, 'aria-label': q.name, onclick: () => p.tell(`${q.name}.`) }, h('span', q.icon), h('small', q.name.replace(/^The /, '').replace(/^\w+'s /, '')))]));
  const show = () => { for (const q of LIST) chips[q.id].classList.toggle('gone', m.looked.includes(q.id)); };
  p.needs.classList.toggle('come', !m.called); p.needs.replaceChildren(...LIST.map((q) => chips[q.id])); show();

  let asked = false; const searched = new Set<string>();                    // the call stays open while the hero looks for a basement
  p.list = () => {
    const out: Doable[] = [...curious(p), { id: 'wood', icon: '🪵', label: 'Look into the wood box', x: FURNITURE.woodbox.x + 0.2, y: 0.8, z: FURNITURE.woodbox.z, stand: [FURNITURE.woodbox.x + 0.9, FURNITURE.woodbox.z] }];
    if (!did(p.ctx.tale(), 'tea')) out.push({ id: 'tea', icon: '🫖', label: 'Wash, and make tea', x: FURNITURE.stove.x, y: 1.35, z: FURNITURE.stove.z, stand: [FURNITURE.stove.x + 1, FURNITURE.stove.z - 0.72] });
    if (asked) { for (const [id, icon, label, x, z, stand] of [['chalk', '✖️', 'Look at the chalk crosses again', CHALK[7][0], CHALK[7][1], [CHALK[7][0] + 0.3, CHALK[7][1] + 0.5]], ['behind', '🧱', 'Look behind the shelf', FURNITURE.shelf.x + 0.75, FURNITURE.shelf.z, [FURNITURE.shelf.x + 1.05, -3.1]]] as [string, string, string, number, number, [number, number]][]) if (!searched.has(id)) out.push({ id: `hunt:${id}`, icon, label, x, y: 0.6, z, stand, next: !searched.size }); out.push({ ...RADIO, id: 'answer', label: 'Answer Grandpa', next: searched.size > 0 }); }
    else if (allLooked(m) && !m.called) out.push({ ...RADIO, label: 'Answer the radio' });
    for (const q of LIST) if (!m.looked.includes(q.id)) out.push({ id: `look:${q.id}`, icon: q.icon, label: `Look for ${q.name.replace(/^The/, 'the')}`, x: PLACES[q.id].x, y: PLACES[q.id].y + 0.4, z: PLACES[q.id].z, stand: PLACES[q.id].stand, next: true });
    if (m.called) out.push({ id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z], next: true });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next); return d ? { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, think: d.id === 'out' ? 'Out into the sun!' : d.id === 'radio' ? 'The radio makes a noise!' : asked ? 'A basement? Where could there be a basement?' : 'Five things are on the list. I walk through every room.', radio: asked ? 'Take your time, dear. We are not going anywhere.' : 'Krrr... hear us?... krrr...' } : null; };
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (what === 'see') await seeIt(p, id);
    else if (what === 'look') { await place(which as ListId); if (allLooked(m)) { if (!did(p.ctx.tale(), 'chalk')) await stumble(); await p.say('hero', p.by('All five are gone! But nothing else.', 'Four books and one box, and not one of them is here. The silver is still on its shelf.')); p.hud.mentor.hide(); hear.hiss(); p.hud.word('KRRRR', new THREE.Vector3(RADIO.x, 1.3, RADIO.z), { big: true }); } }
    else if (what === 'radio') await radio();
    else if (what === 'hunt') { searched.add(which); s.hero.hold('pick'); hear.drag(); await p.wait(0.9); s.hero.hold(null); await p.say('hero', which === 'chalk' ? p.by('Under the crosses there is only floor!', 'I knock on every cross. Wood, and under the wood the ground. Whoever counted here, counted in the wrong place.') : p.by('Only a wall!', 'Behind the shelf there is a wall, and a spider who does not like visitors.')); p.hud.mentor.hide(); }
    else if (what === 'answer') await answer();
    else if (what === 'wood') { s.look({ x: FURNITURE.woodbox.x + 0.4, y: 0.5, z: FURNITURE.woodbox.z, dist: 3.6 }, 2); s.hero.hold('pick'); hear.drop('wood', 0.5); void s.dogTo(FURNITURE.woodbox.x + 1.2, FURNITURE.woodbox.z + 0.9, true, [FURNITURE.woodbox.x, FURNITURE.woodbox.z]); await p.wait(0.9); s.hero.hold(null); await p.say('hero', p.by('Only wood.', `Wood. And under the wood more wood. Why do you look at me like that, ${dog}?`)); p.hud.mentor.hide(); s.look(null); }
    else if (what === 'tea') { s.hero.hold('use'); for (let i = 0; i < 3; i++) { hear.pour(); s.steam.puff(s.kettleSpout, 0.05, 0.3, 0.2); await p.wait(0.4); } p.ctx.tell(note(p.ctx.tale(), 'tea')); s.hero.hold(null); await p.say('hero', p.by('Warm water for my face, and tea!', 'Warm water in my face, and tea from a tin that is older than my shoes. Now I can walk to the end of the world.')); p.hud.mentor.hide(); }
    else if (what === 'out') { hear.creak(1.2); await p.hud.dim(true, 600); done(); }
  };

  /** A place on the list: the dust still shows what lay there. */
  async function place(id: ListId) {
    const q = PLACES[id], dust = new THREE.Vector3(q.x, q.y + 0.06, q.z); s.look({ x: q.x, y: q.y + 0.12, z: q.z + 0.1, dist: 2.7, pitch: 0.62, low: 0.22 }, 2.2); s.hero.hold('use'); await p.wait(0.7); for (let i = 0; i < 3; i++) s.steam.puff(dust, 0.07, 0.04, 0.25); hear.paper(); await p.wait(0.8); s.hero.hold(null);
    if (m.looked.length === 1) { hear.whine(); p.hud.word('HATCHOO!', p.over(s.dog.at, 0.8), { big: true }); s.dog.joy(0.5); await p.wait(0.8); }
    await p.say('hero', p.by(...LINE[id])); m = lookAt(m, id); save(); show(); s.look(null); p.hud.mentor.hide();
  }
  /** Five things are gone. On the way to the table a foot catches the carpet, and under it somebody has been counting. */
  async function stumble() {
    const edge = CARPET.x + CARPET.w / 2; s.look({ x: CARPET.x + 0.5, y: 0.4, z: CARPET.z, dist: 5.4, pitch: 0.75 }, 1.6); await s.walk(edge + 0.55, CARPET.z + 0.1); await s.walk(edge - 0.05, CARPET.z);
    s.rollCarpet(0.36); s.hero.hold('jump'); hear.drag(); hear.thud(); p.hud.word('WHOOPS!', p.over(s.hero.at, 1.9), { big: true, ms: 1100 }); for (let i = 0; i < 6; i++) s.steam.puff(new THREE.Vector3(edge - i * 0.15, 0.08, CARPET.z + (i % 3 - 1) * 0.4), 0.2, 0.15, 0.3); await p.wait(0.6); s.hero.hold(null); hear.bark(); await p.wait(1);
    await p.say('hero', p.by('Oops! My foot. ... Oh. What is that?', 'Ow! That carpet has it in for me. ... Wait. What is that?')); s.look({ x: CARPET.x, y: 0.05, z: CARPET.z, dist: 4.4, pitch: 1.0 }, 1.5); s.hero.hold('pick'); void s.dogTo(edge + 0.2, CARPET.z + 0.75, false, [CARPET.x, CARPET.z]); await p.wait(0.7); s.rollCarpet(1); hear.drag(); await p.wait(1.2); s.hero.hold(null);
    await p.say('hero', p.by('White crosses on the floor! The carpet was on top of them.', 'Chalk. A cross on every second floorboard, and the carpet lay on top of them, straight as a ruler. Somebody throws every book on the floor, and then puts the carpet back?')); p.ctx.tell(note(p.ctx.tale(), 'chalk')); p.hud.mentor.hide(); s.look(null);
  }
  async function radio() {
    await call(p, async () => {
      await p.say('mira', 'There you are! Are you well? Are you dry? Did you eat?'); await p.say('hero', n.cups ? 'Lentils. I cooked them myself.' : 'Bread and cheese.');
      await p.say('hero', p.by('Grandma, somebody was here! The door was forced, and nothing from your list is left.', "Grandma, somebody has been here. The door was forced, and I couldn't find a single thing from your list.")); await p.wait(1.2);
      await p.say('tamo', p.by('Are you alone now, Captain? Look around!', 'Are you alone now, Captain? Look around you before you answer.')); await p.say('hero', p.by('Only me and the dog. It was yesterday! But there was no other boat in the bay.', 'Just me and the dog. It was yesterday. The broken wood is still pale, and the chalk comes off on my finger. But there was no other boat in the bay.')); await p.say('tamo', '... Did they get into the basement?'); await p.say('hero', 'What basement?');
    }); asked = true;
  }
  /** Nobody has found it, and that is the best news of the morning. */
  async function answer() {
    await call(p, async () => {
      await p.say('hero', p.by('This house has no basement!', 'I have looked everywhere. This house has no basement.')); p.hud.word('pffffff', p.over(s.hero.at, 1.9), { big: true }); await p.wait(0.8); await p.say('mira', 'Oh, thank heaven.'); await p.say('hero', 'So there is one!');
      await p.say('tamo', p.by('Yes! The key is where the ships looked for me at night. Not a word more on the radio!', "If you can't find it, the thief couldn't either. The key is where the ships used to look for me at night. And no more on the radio. Everybody with a radio can hear us."));
      await p.say('hero', p.by('The lighthouse!', `(quietly, to ${dog}) The lighthouse.`)); await p.say('mira', 'And then come home.'); await p.say('hero', p.by(...BOAT[p.ctx.tale().boat]));
      await p.say('mira', p.by('We will call every evening. Call us if you are afraid!', 'We will call every evening. If anything frightens you, you call us first. Promise.')); await p.say('hero', 'I promise.');
    }); asked = false; m = { ...m, called: true }; save(); p.needs.classList.remove('come');
  }

  /* ---- waking up ---- */
  if (!m.woke) {
    s.lieDown(true, carries(p.ctx.tale(), 'blanket')); s.look({ x: s.hero.at.x, y: 0.5, z: s.hero.at.z, dist: 4.4 }); s.cut(); void p.hud.dim(false, 2200); await p.wait(2.4); hear.bark(); s.dog.joy(); await p.wait(0.6);
    await p.say('hero', bad ? p.by('Brrr! I did not sleep at all.', `Morning, ${dog}. That was the worst night of my life. Everything is wet, and I heard every single gust.`) : p.by('Good morning! The rain is gone.', `Morning, ${dog}. The rain has stopped, and the sun comes through the same holes.`)); s.getUp(); if (n.cut === 'open') await p.say('hero', p.by('My finger hurts. I forgot to wash it.', 'And my finger is hot and thick. I should have washed that cut last night.')); p.hud.mentor.hide();
    const pots = Object.entries(n.pots) as [PotId, DripId][], over1 = pots.map(([a, d]) => ({ a, d, ...byMorning(pot(a), drip(d)) })).filter((w) => w.over > 0), dry = holdsAllNight(n.pots); p.ctx.noticed('number', dry);
    if (pots.length) {
      const w = over1[0] ?? { d: pots[0][1], a: pots[0][0], water: 0, over: 0 }, q = drip(w.d); s.look({ x: q.x, y: 0.3, z: q.z, dist: 3.8 }, 1.8); await p.wait(1.6);
      if (over1.length) await p.say('hero', p.by('Oh! The pot was too small. The floor is wet.', `The ${pot(w.a).name} ${placeName(w.d)} ran over: ${amount(w.over)} on the floor. ${q.perMin} drops a minute, all night long, is more than it looks.`)); else if (dry) await p.say('hero', p.by('No pot ran over. Dry floor!', 'Nothing ran over. Only the big bucket could hold the quick drip.'));
    }
    p.hud.mentor.hide(); s.look(null); m.woke = true; save(); void p.think(p.by('Now the list! Five things.', 'Now the list, by daylight. Four books and the iron box. I know where they always were.'));
  } else { s.cut(); void p.hud.dim(false, 900); }
  p.free(true); return over;
}
