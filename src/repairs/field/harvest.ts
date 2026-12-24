/** Weeks without rain (for older players), and then the first morning with eggs and milk. */
import { h } from '../../game/dom';
import { sfx } from '../../island/sfx';
import { holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { Field } from '.';
import { BED_M2, LITRES_M2_WEEK, MILK, weekBuckets, weekLitres } from './rules';
import { BED, BEHIND, DOG, ROW } from './sow';
import { BUCKET, HEAP, PEN } from './yard';

export async function dryWeeks(f: Field): Promise<void> {
  const { p, s } = f, { ctx } = p, { mentor } = p.hud; let covered = false, first = true, saved: () => void = () => {}; const well = new Promise<void>((r) => { saved = r; });
  await p.hud.dim(true, 800); const card = h('div.sc-later', '☀️ Three weeks later. Not one cloud.'); p.hud.el.append(card); p.hud.air.set({ birds: 0.25, wind: 0.05 }); s.grow(f.beans, 0.42, { eaten: f.eaten, droop: 0.75 }); s.earth({ wet: 0, rich: 0.75 }); s.pail.visible = true; s.hero.put(-0.5, 2.6, Math.PI); s.dog.put(0.4, 2.8, Math.PI); s.look(BED, 9); s.cut(); await p.wait(1.6); card.remove(); void p.hud.dim(false, 900); await p.wait(1.3);
  await p.say('hero', 'The earth has cracks, and the beans hang their heads. The well is lower too. I cannot carry water from morning to evening.'); mentor.hide(); s.look(null);
  p.list = () => [{ id: 'water', icon: '🪣', label: 'Water the beans', x: BUCKET.x, y: 0.7, z: BUCKET.z, stand: [BUCKET.x + 0.5, BUCKET.z + 0.2], next: covered }, ...(covered ? [] : [{ id: 'cover', icon: '🌾', label: 'Take the dry weeds', x: HEAP.x, y: 0.7, z: HEAP.z, stand: [HEAP.x + 0.6, HEAP.z + 0.3] as [number, number], next: !first }])];
  p.act = async (id) => {
    if (id === 'cover') { s.hero.hold('pick'); await p.wait(0.6); hear.drag(); s.hero.hold(null); void s.dogTo(...DOG); await s.walk(...BEHIND, ROW); s.look(BED, 1.8); s.hero.hold('pick'); await p.wait(0.6); hear.paper(); covered = true; s.cover(true); hear.drag(); await p.wait(0.5); s.hero.hold(null); await p.say('hero', 'A blanket for the earth, from the weeds that I pulled out. Now the sun cannot look at it any more.'); mentor.hide(); s.look(null); return; }
    s.pail.visible = false; void s.dogTo(...DOG); await s.walk(...BEHIND, ROW); s.look(BED, 1.8); s.hero.hold('use'); await p.wait(0.6); for (let i = 0; i < 3; i++) { hear.pour(); await s.over(0.5, (k) => s.earth({ wet: ((i + k) / 3) * 0.9 })); } s.hero.hold(null); await s.over(1.3, (k) => s.grow(f.beans, 0.42, { eaten: f.eaten, droop: 0.75 * (1 - k) })); hear.star(2); await p.wait(0.4);
    const sun = (to: number) => s.over(3.4, (k) => { s.day(0.02 + k * 0.96); s.earth({ wet: 0.9 - k * (0.9 - to) }); if (!covered) s.grow(f.beans, 0.42, { eaten: f.eaten, droop: Math.max(0, k - 0.55) * 1.65 }); }); await sun(covered ? 0.7 : 0); s.day(0); s.pail.visible = true;
    if (first) ctx.noticed('logic', covered); if (covered) { saved(); return; } first = false; hear.hiss(); await p.say('hero', 'By evening it is all gone. I carried that water up from six metres, and the sun drank it, not my beans.'); mentor.hide(); s.look(null);
  };
  p.help = () => (covered ? { x: BUCKET.x, z: BUCKET.z, think: 'Now water, under the blanket.', radio: 'Now it pays to carry a bucket, dear.' } : { x: HEAP.x + 0.4, z: HEAP.z, think: 'The sun burns on the bare earth. Something should lie over it.', radio: 'In the forest nobody waters, dear. Look at what lies on the ground there.' });
  p.free(true); await well; p.begin(); sfx.right(); await p.say('hero', ctx.stage === 'planner' ? `Evening, and it is still damp under the weeds. A garden wants about ${LITRES_M2_WEEK} litres a week on every square metre. My bed has ${BED_M2} square metres: ${weekLitres()} litres, ${weekBuckets()} buckets a week. With the blanket I will not lose half of them to the sky.` : `Evening, and it is still damp under the weeds. A garden wants about ${LITRES_M2_WEEK} litres a week on every square metre. For my bed that is ${weekBuckets()} buckets, not ${weekBuckets()} buckets a day.`); mentor.hide();
}

export async function firstMorning(f: Field): Promise<void> {
  const { p, s, sign } = f, { ctx } = p, { mentor } = p.hud;
  await p.hud.dim(true, 800); s.day(0.03); p.hud.air.set({ birds: 1, wind: 0.15 }); s.eggs.forEach((e) => { e.visible = true; }); s.goat.put(PEN.x - 0.45, PEN.z + 0.7, 1.5); s.goat.dogRest('eat'); s.kid.put(PEN.x - 0.95, PEN.z + 1.0, 1.2); s.hens.forEach((n, i) => { n.put(PEN.x + 0.1 + i * 0.4, PEN.z - 0.25 + (i % 2) * 0.25, i); n.dogRest('eat'); }); s.grow(f.beans, 0.5, { eaten: f.eaten }); s.close(true); s.hero.put(PEN.x - 0.9, PEN.z + 0.1, 1.6); s.dog.put(PEN.x - 2.3, PEN.gate + 0.7, 1.5); s.dogStays = true; s.look(null); s.cut(); s.pail.visible = true; s.pail.position.set(PEN.x - 0.55, 0, PEN.z + 1.05); void p.hud.dim(false, 1000); await p.wait(1.1); hear.cluck(5); void p.think(p.by('Something lies in the straw!', 'The hens are very proud of something this morning.'));

  /* ---- eggs ---- */
  let eggs = 0, all: () => void = () => {}; const found = new Promise<void>((r) => { all = r; });
  p.list = () => s.eggs.flatMap((e, i) => (e.visible ? [{ id: `egg${i}`, icon: '🥚', label: 'Take the egg', x: e.position.x, y: 0.35, z: e.position.z, stand: [5.35 + i * 0.12, 1.75] as [number, number], next: true }] : [])); p.act = async (id) => { s.hero.hold('pick'); await p.wait(0.5); s.eggs[+id.slice(3)].visible = false; hear.star(++eggs); p.hud.word(`${eggs}!`, p.over(s.hero.at, 1.8), { ms: 700 }); s.hero.hold(null); if (eggs === 3) all(); }; p.help = () => ({ x: 5.4, z: 1.8, think: 'Look in the straw.', radio: 'Good morning! Is there breakfast?' });
  p.free(true); await found; p.begin();

  /* ---- milk, but not all of it ---- */
  await s.walk(PEN.x - 0.5, PEN.z + 0.12, [PEN.x - 0.5, PEN.z + 0.9]); s.look({ x: PEN.x - 0.45, y: 0.6, z: PEN.z + 0.6, dist: 4, yaw: 0.2, pitch: 0.5, low: 0.4 }, 1.7); await p.say('hero', p.by('Now the milk. Her kid needs milk too!', 'And now the milk. She only has some because of her kid, so not all of it is mine.')); mentor.hide();
  for (let tries = 0; ; tries++) {
    let litres = 0, begun = false, off = 0, tick = 0, cried = false; s.hero.hold('pick'); s.goat.dogRest('eat'); if (tries) void p.think('This time I share.');
    await holdUntil(p, '🥛', p.by('Milk her', 'Milk the goat'), 'milk', (dt) => { if (dt) { begun = true; off = 0; litres += dt * 0.26; if ((tick += dt) > 0.36) { tick = 0; hear.milk(); p.hud.word('tsshh', s.pail.position.clone().setY(0.5), { ms: 350 }); } if (litres > MILK.fair * 0.92 && !cried) { cried = true; hear.bleat(true); s.kid.face(s.hero.at.x, s.hero.at.z); s.kid.dogRest('idle'); p.hud.word('meeh?', p.over(s.kid.at, 0.75), { ms: 1300 }); } sign.set(ctx.easy ? '🥛'.repeat(Math.min(4, 1 + Math.floor(litres / 0.27))) : `${litres.toFixed(1)} l`); } else off++; return (begun && off > 12) || litres > MILK.over; }); s.hero.hold(null);
    if (litres > MILK.over) { sign.set(null); hear.thud(); hear.splash(); hear.drop('tin', 0.9); hear.bleat(); p.hud.word('CLONK!', s.pail.position.clone().setY(0.6), { big: true }); s.pail.rotation.z = 1.5; await p.wait(0.9); await p.say('hero', p.by('She kicked the bucket! We must share with the kid.', 'She let me have more than half, and then she was very clear. The kid was hungry, and I did not listen.'), ['Again ▸']); mentor.hide(); s.pail.rotation.z = 0; ctx.noticed('logic', false); continue; }
    if (litres < 0.3) { sign.set(null); void p.think(p.by('Only a drop. A little more!', 'That is one sip. A little more.')); await p.wait(1); continue; } sign.set(null); break;
  }
  void s.lead(s.kid, s.goat.at.x + 0.25, s.goat.at.z + 0.5).then(() => { s.kid.face(s.goat.at.x, s.goat.at.z); s.kid.dogRest('eat'); }); s.hero.hold('dance'); sfx.badge(); s.dog.joy(2); hear.bark(); await p.wait(1.2); s.hero.hold(null);
  await p.say('hero', p.by('Eggs and milk! We are not hungry any more.', 'Three eggs, a bucket with milk, and two green rows. Nobody has to count lentils any more. Now I have the time to build something.')); mentor.hide(); s.look({ x: 1.6, y: 0.8, z: 0.8, dist: 10.5, yaw: 0.15, pitch: 0.34 }, 0.9); await p.wait(2); await p.hud.dim(true, 900);
}
