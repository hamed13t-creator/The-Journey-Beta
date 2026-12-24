/** Weeds out, old manure in, and a bean at the right depth, with room for itself and water that really reaches it. */
import { h } from '../../game/dom';
import { dial } from '../../island/act';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import { Cut } from './cut';
import type { Field } from '.';
import { DEEPEST, apart, room, soaked, sown } from './rules';
import { BUCKET, MUCK, WEEDS } from './yard';

export const BED = { x: 0, y: 0.25, z: 0.85, dist: 4.6, yaw: 0.12, pitch: 0.62, low: 0.3 };
/** Behind the bed: whoever works there does not hide it. */
export const DOG: [number, number, boolean, [number, number]] = [1.75, -0.35, true, [0.6, 0.6]];
export const BEHIND: [number, number] = [0.62, -0.12], ROW: [number, number] = [0.45, 0.9];

export async function sow(f: Field): Promise<void> {
  const { p, s, sign } = f, { ctx } = p, { mentor } = p.hud, dog = ctx.dog;
  await p.say('hero', p.by('This was the field. Now it is a jungle!', 'The field of Mira. "Beans go in the shade of the fig tree", says the notebook. The fig tree had other plans.')); mentor.hide();

  /* ---- what grows here, and what lies here ---- */
  let left = WEEDS.length, tree = false, clean: () => void = () => {}; const bare = new Promise<void>((r) => { clean = r; });
  p.list = () => [...WEEDS.flatMap((w, i) => (s.weeds[i] ? [{ id: `weed${i}`, icon: '🌿', label: 'Pull out the weeds', x: w.x, y: 0.55, z: w.z, next: i === s.weeds.findIndex((q) => q) }] : [])), ...(tree ? [] : [{ id: 'tree', icon: '🌳', label: 'Push the old fig tree', x: -1.5, y: 1.2, z: -1.6, stand: [-1.5, -0.85] as [number, number] }])];
  p.act = async (id) => {
    if (id === 'tree') { tree = true; await push(); return; }
    const i = +id.slice(4); s.hero.hold('pick'); await p.wait(0.35); hear.drag(); await p.wait(0.35); s.pull(i, (WEEDS.length - --left) / WEEDS.length); hear.scratch(); p.hud.word(['rrrip', 'RUPP', 'rrrip', 'krrk', 'RUPP!'][i], p.over(s.hero.at, 0.7)); s.hero.hold(null); await p.wait(0.3);
    if (left === 3) { s.hens.forEach((n, k) => void s.lead(n, -1.75 + k * 0.45, 2.1 + (k % 2) * 0.4)); hear.cluck(4); void p.think(p.by('Hens! They want the worms!', 'Hens! Wild ones. They are not here for me, they are here for the worms.')); }
    if (!left) clean();
  };
  async function push() {
    s.look({ x: -0.6, y: 0.7, z: -0.8, dist: 5.6, yaw: 0.3, pitch: 0.24, low: 0.5 }, 1.8); s.hero.face(-1.5, -2); s.hero.hold('fix'); void s.dogTo(-2.3, -0.8, true, [-2.2, -2]); for (let i = 0; i < 3; i++) { hear.creak(0.5 + i * 0.2); p.hud.word(['Hnng', 'HNNNG', 'HNNNNNG!'][i], p.over(s.hero.at, 1.9), { big: i === 2 }); s.push(1); await p.wait(0.55); s.push(0); await p.wait(0.3); } hear.bark(); s.hero.hold(null);
    await p.say('hero', p.by('It does not move. Too heavy for one person!', `Not even ${dog} and I together. Too heavy for one person. Good, then you stay where you are, old tree, and I take the half that is free. It is in the sun now, and beans like the sun.`)); mentor.hide(); s.look(null);
  }
  p.help = () => { const w = WEEDS[s.weeds.findIndex((q) => q)] ?? WEEDS[0]; return { x: w.x, z: w.z + 0.6, think: 'First the weeds must go.', radio: 'With the roots, dear, or they are back on Sunday.' }; };
  p.free(true); await bare; p.begin();

  /* ---- food for the earth ---- */
  s.hero.hold('pick'); s.look(BED, 1.6); await p.wait(1.1); hear.scratch(); await p.say('hero', p.by('The earth is grey and hungry.', 'Empty now. But look at this earth: grey, and it runs through my fingers like dust. It is as hungry as we are.')); s.hero.hold(null); mentor.hide(); s.look(null);
  let full: () => void = () => {}; const muck = new Promise<void>((r) => { full = r; });
  p.list = () => (s.carries ? [{ id: 'bed', icon: '🌱', label: 'Spread it on the field', x: 0.9, y: 0.6, z: 1.6, stand: [0.9, 1.75], next: true }] : [{ id: 'muck', icon: '💩', label: 'Fill the basket', x: MUCK.x, y: 0.9, z: MUCK.z, stand: [5.35, 2.5], next: true }]);
  p.act = async (id) => { if (id === 'muck') { s.hero.hold('pick'); await p.wait(0.7); hear.drag(); s.carries = true; s.hero.hold(null); p.hud.word(p.by('Pooh!', 'phew...'), p.over(s.hero.at, 1.9)); void p.think(p.by('Old goat droppings. Beans love them!', 'Years of goat droppings, dry and black. It hardly smells any more. For the earth this is a feast.')); } else full(); };
  p.help = () => (s.carries ? { x: 0.9, z: 1.75, think: 'Onto the field with it.', radio: 'All over the bed, and then dig it in, dear.' } : { x: 5.3, z: 2.3, think: p.by('What do plants eat? Look in the pen!', 'Goats lived in that pen for years. Something must be left of them.'), radio: 'Behind the rails lies the best thing that a goat gives, after the milk.' });
  p.free(true); await muck; p.begin(); s.carries = false; hear.drag(); s.earth({ rich: 0.35 }); s.look(BED, 1.8); s.hero.face(0, 0.9); s.hero.hold('fix'); let k = 0, tick = 0;
  await holdUntil(p, '⛏️', p.by('Dig!', 'Dig it in'), 'dig', (dt) => { k = Math.min(1, k + dt / 2.8); if (dt && (tick += dt) > 0.4) { tick = 0; hear.scratch(); } s.bed(k); s.earth({ rich: 0.35 + k * 0.65 }); return k >= 1; }); s.hero.hold(null); hear.thud(); p.hud.word('Ahhh', p.over(s.hero.at, 1.8)); await p.wait(0.5);

  /* ---- one bean ---- */
  void s.dogTo(...DOG); await s.hero.go([[1.75, 1.6], [1.7, 0.1], BEHIND]); s.hero.face(...ROW);
  const cut = new Cut(p.hud.el, !ctx.easy); cut.set({ hand: true }); cut.show(true); s.hero.hold('pick'); let cm = 0, tries = 0;
  for (;;) {
    cm = 0; let begun = false, off = 0; cut.set({ bean: 0, hand: true, sprout: 0 }); void p.think(p.by('Push the bean in. How deep?', 'The first bean. I push it into the earth with my finger. How deep does it want to sleep?')); tries++;
    await holdUntil(p, '👇', p.by('Push', 'Push it in'), 'bean', (dt) => { if (dt) { begun = true; off = 0; cm = Math.min(DEEPEST - 1, cm + dt * 3.4); cut.set({ bean: cm }); if (!ctx.easy) sign.set(`${cm.toFixed(1)} cm`); } else off++; return begun && off > 2; });
    mentor.close(); sign.set(null); cut.set({ hand: false }); hear.scratch(); const how = sown(cm); if (tries === 1) ctx.noticed('logic', how === 'good'); await p.wait(0.5); if (how === 'good') break;
    if (how === 'shallow') { const n = s.hens[0], c = s.place(0, 2, 5); s.lay(5); void s.lead(n, c.x, c.z + 0.25, 'run').then(() => { n.face(c.x, c.z); n.dogRest('eat'); }); hear.cluck(2); await p.wait(1.5); hear.munch(); p.hud.word('POK!', s.place(0, 2, 5).clone(), { big: true }); s.lay(0); cut.set({ bean: 0 }); await p.wait(0.6); await p.say('hero', p.by('Hey! The hen ate my bean! It must go deeper.', 'Hey! That was dinner for three months from now. Whatever lies so near to the light is found by the next beak.'), ['Again ▸']); void s.lead(n, -1.75, 2.1); n.dogRest('eat'); }
    else { await s.over(2.2, (q) => cut.set({ sprout: 0.1 + Math.min(1, q * 1.2) * (cm - 2.2) })); hear.whine(); await p.wait(0.5); await p.say('mira', p.by('Too deep! It cannot reach the light.', 'I know that arm, up to the elbow in the earth! A bean carries food for one short journey only. From so far down it never sees the light.'), ['Again ▸']); }
    mentor.hide();
  }
  sfx.right(); await p.say('hero', p.by('As deep as my finger. Good night, bean!', `${cm.toFixed(1)} centimetres, about one finger. Deep enough for the hens not to find it, and near enough to the light.`)); mentor.hide();

  /* ---- and all the others ---- */
  s.look({ ...BED, pitch: 0.85 }, 1.8); f.beans = await dial(mentor, 'hero', p.by('How many beans in one row?', 'One row is two metres long. How many beans do I lay into it?'), { icon: '🫘', min: 4, max: 24, start: 4, unit: 'beans', pictures: false, live: (n) => { s.lay(n); return ctx.easy ? '' : `one every ${Math.round(apart(n))} cm`; }, go: 'Cover them ▸' }); mentor.hide();
  const space = room(f.beans); ctx.noticed('number', space === 'good'); s.hero.hold('pick'); s.lay(f.beans, 2); for (let i = 0; i < 3; i++) { hear.scratch(); await p.wait(0.25); } await s.over(0.8, (q) => s.lay(f.beans, 2, q)); s.lay(0); s.hero.hold(null);

  /* ---- water that arrives ---- */
  let wet = 0; s.look(null); let take: () => void = () => {}; const pail = new Promise<void>((r) => { take = r; }); cut.show(false);
  p.list = () => [{ id: 'pail', icon: '🪣', label: 'Take the bucket from the well', x: BUCKET.x, y: 0.7, z: BUCKET.z, stand: [BUCKET.x + 0.5, BUCKET.z + 0.2], next: true }]; p.act = async () => { s.hero.hold('pick'); await p.wait(0.5); hear.drop('water', 0.5, 0.5); s.pail.visible = false; s.hero.hold(null); take(); }; p.help = () => ({ x: BUCKET.x, z: BUCKET.z, think: 'Now they are thirsty.', radio: 'A bean only wakes up when it is wet, dear.' });
  p.free(true); await pail; p.begin(); void s.dogTo(...DOG); await s.walk(...BEHIND, ROW); s.look(BED, 1.8); cut.set({ bean: cm, wet: 0, hand: false, sprout: 0 }); cut.show(true); s.hero.hold('use');
  for (let first = true; ; first = false) {
    let begun = false, off = 0, drip = 0; void p.think(first ? p.by('Pour! Does the water find the bean?', 'I pour slowly. How much is enough?') : 'A little more.');
    await holdUntil(p, '💧', p.by('Pour', 'Pour water'), 'pour', (dt) => { if (dt) { begun = true; off = 0; wet = Math.min(DEEPEST, wet + dt * 2.6); if ((drip += dt) > 0.35) { drip = 0; hear.pour(); } cut.set({ wet }); s.earth({ wet: Math.min(1, 0.35 + wet / 12) }); } else off++; return begun && off > 2; }); mentor.close(); await p.wait(0.7);
    const how = soaked(wet, cm); if (first) ctx.noticed('logic', how === 'good'); if (how === 'good') break;
    if (how === 'dry') { s.hero.hold('pick'); await p.wait(0.5); await p.say('hero', p.by('Only the top is wet. The bean is still dry!', `The top is dark and looks perfect. I push my finger in: dry, after ${Math.max(1, Math.floor(wet))} centimetres. The bean down there has not had one drop.`), ['More ▸']); s.hero.hold('use'); }
    else { s.lay(f.beans, 2, 0.1); hear.bubble(); hear.splash(); p.hud.word('BLUB', s.place(1, 2, 5), { big: true, cold: true }); await p.wait(0.7); await p.say('hero', p.by('Oh no, a lake! The beans can swim.', 'I made a lake. A seed needs air too, and mine are swimming. Now the earth has to drink, and I have to wait.'), ['Wait ▸']); mentor.hide(); await p.hud.dim(true, 500); s.lay(0); wet = 2; cut.set({ wet }); s.earth({ wet: 0.3 }); await p.hud.dim(false, 500); }
    mentor.hide();
  }
  sfx.right(); s.hero.hold(null); await p.say('hero', p.by('The water is with the bean. Now we wait.', 'Down to the bean and a little further. And now comes the part that I am bad at: waiting.')); mentor.hide();

  /* ---- two weeks ---- */
  const days = h('div.sc-later', ''); p.hud.el.append(days); s.look({ x: 0.2, y: 0.3, z: 0.7, dist: 5.2, yaw: 0.12, pitch: 0.4 }, 1.4); let d0 = 0;
  await s.over(5.5, (q) => { const d = Math.max(1, Math.ceil(q * 14)); if (d !== d0) { d0 = d; days.textContent = `Day ${d}`; if (d % 3 === 1) hear.drop('water', 0.3, 0.6, 0.4); } s.day(((q * 4) % 1) * 0.98 + 0.01); s.earth({ wet: 0.35 + 0.35 * Math.abs(Math.sin(q * 9)) }); cut.set({ wet: cm + 2, sprout: Math.max(0.01, q * (cm + 1.6)) }); s.grow(f.beans, Math.max(0, q - 0.72) * 0.75); }); s.day(0); days.remove();
  hear.star(2); hear.star(4); p.hud.word('Oh!', p.over(s.hero.at, 1.9), { big: true }); s.hero.hold('dance'); await p.wait(1.3); s.hero.hold(null); cut.show(false);
  if (space === 'crowded') { const n = f.beans; f.beans = Math.floor(n / 2); await p.say('hero', p.by('They push each other! Every second one must go.', `They stand on each other's feet, thin and pale: one every ${Math.round(apart(n))} centimetres was too close. Every second one has to go. Sorry, little ones.`), ['Pull them out ▸']); hear.drag(); s.grow(f.beans, 0.24); }
  else await p.say('hero', space === 'empty' ? p.by('They grow! There is room for more.', `They are up! But between them I could lie down and sleep. One every ${Math.round(apart(f.beans))} centimetres is a lot of empty earth.`) : p.by('They grow! They really grow!', 'They are up. All of them, in two rows. I have passed exams with less joy than this.'));
  mentor.hide(); cut.el.remove(); s.look(null);
}
