/** The first night, played: the broken door, the broken window, the drops, a fire, water, supper, a dry bed, and what the bag is good for. The player decides what comes when, and what is left undone. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { boil, buildFire } from './fire';
import { cook } from './supper';
import { arrive, comeIn, shut, tryIt, wedge } from './windowplay';
import { BOOK, COLD_AT, doings, isPot, nudge } from './doings';
import { blocks, type Hold, type Light } from './gale';
import { carries, did, note, THINGS, type Thing } from '../story/tale';
import { choose } from '../stage/hands';
import { allMet, badNight, bedAt, calm, FOODS, met, NEEDS, nextTask, WRAPPED, COSY, type Food, type Need, type Night } from './night';
import { DRIPS, NIGHT_HOURS, allCaught, drip, litres, say as amount, type DripId, type PotId } from './leaks';
import { FURNITURE, HOUSE, roomAt } from './plan';
import { lay } from '../stage/walk';

const MATTRESS = { w: 0.95, d: 1.75 };

export async function playNight(p: HousePlay): Promise<void> {
  const s = p.inside, n: Night = structuredClone(p.ctx.night), dog = p.ctx.dog, save = () => { p.ctx.night = structuredClone(n); p.ctx.saveNight(p.ctx.night); }, fresh = n.window === 'loose' && !n.door && !n.seen && !n.fire && !Object.keys(n.pots).length;
  const has = (t: Thing) => carries(p.ctx.tale(), t), mine = THINGS.map((t) => t.id).filter(has), bag = () => ({ has: THINGS.map((t) => t.id).filter(has), clock: did(p.ctx.tale(), 'clock') });
  let done: () => void = () => {}; const slept = new Promise<void>((r) => { done = r; });

  /* ---- what has to be done, at the top ---- */
  let had = met(n);
  const chips = Object.fromEntries(NEEDS.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-need': q.id, 'aria-label': q.name, onclick: () => p.tell(had[q.id] ? `${q.name}: done.` : `${q.name}...`) }, h('span', q.icon), h('small', q.name))])) as Record<Need, HTMLElement>;
  const show = (loud = true) => { const m = met(n); for (const q of NEEDS) { chips[q.id].classList.toggle('done', m[q.id]); if (loud && m[q.id] && !had[q.id]) { chips[q.id].classList.add('pop'); sfx.badge(); } } had = m; };
  p.needs.replaceChildren(...NEEDS.map((q) => chips[q.id])); show(false);
  const changed = () => { save(); show(); };

  /* ---- put the rooms the way the night was left ---- */
  let stormy = !fresh; const weather = () => p.hud.air.set({ rain: fresh && !stormy ? 0 : calm(n) ? 0.8 : 1, wind: calm(n) ? 0.3 : 1, fire: n.fire ? 1 : 0 });
  s.setHour('night'); s.looseDoor(); s.storm(stormy); weather(); s.blow(calm(n) ? 0.2 : stormy ? 0.6 : 0.1); if (fresh) s.hold(0.06); s.packHere(mine.length > 0, has('rope')); s.lantern(has('lantern')); if (n.block) s.wedge(n.block); if (n.by) s.holdBy(n.by, true); s.rollCarpet(0, true); if (n.jug) s.jugTo('cold');
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) { s.setPot(id, d); p.level[d] = 0.12; }
  if (n.fire) { s.setStove(n.stove); s.flames.power = 1; }
  if (n.bed) { const at = place(n.bed[0], n.bed[1]); if (at) s.bedAt(at); else n.bed = null; }
  if (n.left) { const at = place(n.left[0], n.left[1]); if (at) s.bedAt(at); else n.left = null; }

  function place(x: number, z: number) { return lay(x, z, MATTRESS.w, MATTRESS.d, s.solidNow().concat([{ x: 0, z: HOUSE.d / 2, w: HOUSE.w, d: 0.3 }])); }
  /** The mattress can always be put down: where the hero stands, or on the nearest floor of this room that is big enough. */
  function floorFor(x: number, z: number) {
    const room = roomAt(x, z);
    for (let r = 0; r <= 4; r += 0.4) for (let i = 0, k = r ? 12 : 1; i < k; i++) { const a = (i / k) * Math.PI * 2, at = place(x + Math.cos(a) * r, z + Math.sin(a) * r); if (at && roomAt(at.x, at.z) === room) return at; }
    return null;
  }

  let warm = false; p.list = () => doings(n, bag()).filter((d) => !warm || d.id !== 'cool:stove'); p.help = () => nudge(n, dog, bag());
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (what === 'hold') { const m = s.things[which as Light]; s.hero.hold('pick'); await p.wait(0.5); s.carry(m, which === 'wood' ? [0, -0.05, 0.05] : which === 'broom' ? [0.14, -0.86, 0.02] : which === 'stool' ? [0, -0.4, 0.1] : [0, 0.02, 0.05]); hear.drag(); n.hand = which as Light; }
    else if (what === 'back') { s.thingHome(n.hand as Light); n.hand = null; hear.drag(); }
    else if (what === 'door') { n.hand = null; if (await wedge(p, which as Hold) && blocks(which as Hold)) { n.door = true; n.block = which as typeof n.block; if (n.window !== 'held') void p.think(p.by('And now the window!', 'One hole less. Now the window.')); await wind(); } save(); }
    else if (what === 'shut') { if (await shut(p, n.door)) { n.seen = true; n.cut = 'open'; save(); void p.think(p.by('No catch. What can hold it?', 'No catch, two handles, and a storm. Think.')); } }
    else if (what === 'try') { n.hand = null; if (await tryIt(p, which as Hold, has('rope'), !n.tried.length)) { n.window = 'held'; n.by = which as Hold; await wind(); } else { n.tried.push(which as Hold); save(); } }
    else if (what === 'bag') await openBag();
    else if (what === 'clock') { s.hero.hold('use'); await p.wait(0.6); await p.say('hero', p.by('Real silver! And nobody took it?', 'Real silver. What kind of thief leaves the silver and opens the books?')); s.hero.hold(null); p.ctx.tell(note(p.ctx.tale(), 'clock')); }
    else if (what === 'pot') await takePot(which as PotId);
    else if (what === 'drip') await putPot(which as DripId);
    else if (what === 'stove') { if (await buildFire(p, n, has)) { changed(); weather(); void p.think(p.by('Warm! Now something to drink.', 'Better. Much better. And now I am thirsty.')); } }
    else if (what === 'mattress') await takeMattress();
    else if (what === 'kettle') await kettle(which === 'back');
    else if (what === 'fill') { hear.pour(); s.hero.hold('use'); await p.wait(0.9); s.hero.hold('carry'); n.kettle = 'rain'; save(); }
    else if (what === 'boil') { await boil(p); n.kettle = 'safe'; changed(); void p.think(p.by('Safe! But so hot.', 'Safe. And hot enough to burn my tongue off.')); }
    else if (what === 'pour') { s.hero.hold('use'); hear.pour(); await p.wait(1); s.jugTo('hands'); n.hand = 'jug'; save(); void p.think(p.by('This is for drinking. Where does it get cold?', 'This half is for drinking, and the hot half stays for the supper. Now, where in this house does water get cold?')); }
    else if (what === 'cool') await cool(which === 'window');
    else if (what === 'rinse') { s.hero.hold('use'); hear.pour(); await p.wait(1.2); s.hero.hold(null); n.cut = 'clean'; save(); await p.say('hero', p.by('Clean water for my finger. Ow! Good.', 'Clean water over the cut. It burns, and then it does not.')); p.hud.mentor.hide(); }
    else if (what === 'drink') await drink();
    else if (what === 'shelf') await shelf();
    else if (what === 'cook') { n.cups = await cook(p); colder(); await eat(); }
    else if (what === 'sleep') { await sleep(); done(); return; }
  };

  /* ---- the bag: every thing in it is good for something tonight, and none of them has to be used ---- */
  async function openBag() {
    s.hero.hold('pick'); await p.wait(0.4); hear.paper(); const icon = (t: Thing) => THINGS.find((q) => q.id === t)!, id = await choose<Thing | 'close'>(p, 'hero', p.by('What is in my bag?', 'My bag. What do I need now?'), [...bag().has.map((t) => ({ id: t, icon: icon(t).icon, name: icon(t).name })), { id: 'close' as const, icon: '🎒', name: 'Close it' }]); s.hero.hold(null);
    const words = (a: string, b: string) => p.say('hero', p.by(a, b)).then(() => p.hud.mentor.hide());
    if (id === 'rope') { if (n.window === 'held' || (n.door && !n.seen)) await words('A good strong rope.', 'A good rope. I have the feeling that I will need it on this island.'); else { s.carry(s.things.rope, [0, 0.02, 0.05]); n.hand = 'rope'; } }
    else if (id === 'hammer') { if (n.window === 'held' || !n.seen) await words('Hammer and nails. Not now.', 'A hammer and a fist full of nails. Nothing to nail yet.'); else if (await tryIt(p, 'nails', true, !n.tried.length)) { n.window = 'held'; n.by = 'nails'; await wind(); } }
    else if (id === 'bread') { if (n.eaten) await words('I am full.', 'The bread is for tomorrow.'); else await bread(); }
    else if (id === 'matches') await words('Dry matches! For the stove.', n.fire ? 'One match was enough. The others stay dry.' : 'Dry matches, in their tin. The stove will be glad.');
    else if (id === 'knife') await words('My knife. It cuts thin wood for the fire.', n.fire ? 'My knife. It has done its work for tonight.' : 'My knife. Dry wood, thin curls, and every fire starts.');
    else if (id === 'lantern') await words('My lantern! It shines on everything.', 'My lantern hangs on my belt, and I see where I put my feet. Good idea of mine.');
    else if (id === 'blanket') await words('My own blanket. Dry and warm!', 'My own blanket, dry, and it smells of home. With this one I can sleep a bit farther from the stove.');
    else if (id === 'aid') { if (n.cut !== 'open') await words('First aid. I hope I do not need it.', 'Plasters and a bandage. I hope they stay in there.'); else { s.hero.hold('use'); hear.paper(); await p.wait(1); s.hero.hold(null); n.cut = 'clean'; save(); await words('A plaster on my finger. Good!', 'A clean plaster around the finger. Ten seconds, and I can use both hands again.'); } }
    else if (id === 'book') await words(BOOK[nextTask(n) ?? 'sleep'], BOOK[nextTask(n) ?? 'sleep']);
    else if (id === 'ball') await ball();
    p.hud.mentor.hide(); save();
  }
  /** A dog with a ball is not afraid of thunder, and it knows where a house is dry. */
  async function ball() {
    const spot = floorFor(-3.0, 0.6) ?? { x: -3, z: 0.6 }; hear.bark(); s.dog.joy(1.5); p.hud.word('WOOF!', p.over(s.dog.at, 0.8), { big: true }); await p.wait(0.8); if (n.bed) { await s.dogTo(n.bed[0] + 0.7, n.bed[1] + 0.3, true); } else await s.dogTo(spot.x, spot.z, true); s.dog.dogRest('eat'); await p.wait(1.2); n.ball = true;
    await p.say('hero', n.bed ? p.by(`${dog} is happy. No more fear!`, `${dog} chews, and the thunder can go home.`) : p.by(`${dog} takes the ball to a dry, warm place. Clever!`, `${dog} takes the ball to the one place where it is dry and near the stove, and lies down with it. Interesting.`)); p.hud.mentor.hide();
  }

  /* ---- pots ---- */
  async function takePot(id: PotId) { delete n.pots[id]; s.hero.hold('pick'); await p.wait(0.5); s.setWater(id, 0); s.carry(s.pots[id].obj); hear.drop('tin', 0.4); n.hand = id; save(); }
  async function putPot(d: DripId) {
    const id = n.hand; if (!isPot(id)) return;
    s.carry(null); s.setPot(id, d); hear.drop('tin', 0.8); p.level[d] = 0; n.pots[id] = d; n.hand = null; changed(); const q = drip(d);
    await p.wait(1.1); p.hud.word('PING!', new THREE.Vector3(q.x, 0.8, q.z), { big: true, cold: true });
    if (!allCaught(n.pots)) { if (Object.keys(n.pots).length === 1) void p.think(p.by('Ping! It works. More drops!', 'One. I can hear two more, and they do not drip at the same speed.')); return; }
    if (p.ctx.stage === 'helper') { await p.say('hero', 'All the drops are in the pots! I hope no pot is too small.'); cold(); return; }
    // the numbers come after the pots stand; whether they are big enough is for the player to judge
    const fast = DRIPS.map((q2) => ({ q: q2, pot: (Object.entries(n.pots) as [PotId, DripId][]).find(([, v]) => v === q2.id)![0] }));
    const say = p.ctx.stage === 'builder' ? 'One drip is slow, one is quick, and one is very quick. It will rain all night. I hope every pot is big enough...'
      : `I count the drops: ${fast.map((f) => f.q.perMin).sort((a, b) => a - b).join(', ')} in a minute, and 20 drops are 1 millilitre. The kitchen drip alone gives ${amount(litres(drip('steady').perMin, 1))} in an hour. Our pots hold 1, 2 and 10 litres. ${NIGHT_HOURS} hours of rain...`;
    await p.say('hero', say); p.hud.mentor.hide(); cold();
  }
  function cold() { if (!n.fire) { hear.whine(); void p.think(p.by(`${dog} is cold. We need a fire!`, `${dog} is shaking. So am I. A fire, before anything else.`)); } }

  /* ---- the mattress ---- */
  async function takeMattress() { s.hero.hold('pick'); await p.wait(0.5); s.rollUp(); hear.drag(); n.hand = 'mattress'; n.left = null; save(); p.put = { label: '🛏️ Put it down here', go: putMattress }; void p.think(p.by('Where is it dry and warm?', 'Heavy! Now a place that is dry, and close to the stove.')); }
  async function putMattress() {
    const at = floorFor(s.hero.at.x, s.hero.at.z); p.put = null; n.hand = null; s.hero.hold(null);
    if (!at) { s.bedAt(null); hear.thud(); save(); await p.say('hero', 'It does not fit here. I put it back on the bed.'); p.hud.mentor.hide(); return; }
    const bad = bedAt(at.x, at.z, roomAt(at.x, at.z), () => true, has('blanket') ? WRAPPED : COSY);
    if (bad) {                                                     // it lies there now, and the hero feels why it cannot stay
      s.bedAt(at); hear.thud(); n.left = [at.x, at.z]; save(); if (bad === 'wet') p.ctx.noticed('logic', false); await s.walk(at.x, at.z); s.lieDown(); await p.wait(1.5);
      if (bad === 'wet') { hear.drop('wood'); p.hud.word('PLOC', p.over(s.hero.at, 1.75), { cold: true }); await p.say('hero', p.by('A drop on my nose! Not here.', 'I lie down, and a drop lands on my nose. Not here.')); }
      else { hear.whine(); await p.say('hero', n.fire ? p.by('Brrr! Too far from the fire.', 'The wind comes in through every crack here. Closer to the stove.') : p.by('Brrr! Cold here. Near the stove is better.', 'It is cold here. The only warm place will be near the stove.')); }
      s.getUp(); p.hud.mentor.hide(); return;
    }
    s.bedAt(at); hear.thud(); n.bed = [at.x, at.z]; colder(); p.ctx.noticed('logic', true); await s.walk(at.x + 0.75, at.z + 0.2, [at.x, at.z]); changed();
    await s.dogTo(at.x + 0.2, at.z + 0.2, true, [s.hero.at.x, s.hero.at.z]); s.dog.joy(); hear.bark(); await p.say('hero', p.by(`${dog} was first!`, `${dog} is already on it. So it is a good place.`)); p.hud.mentor.hide();
  }

  /* ---- water and food ---- */
  async function kettle(back: boolean) { if (!back) { s.hero.hold('pick'); await p.wait(0.4); s.kettleTo('hands'); n.hand = 'kettle'; save(); return; } s.kettleTo('stove'); hear.drop('tin', 1); n.hand = null; save(); if (!n.fire) await p.think(p.by('The stove is cold. First a fire!', 'Water on a cold stove stays rain water. First I need a fire.')); }
  /** Time goes by, and the water in the cold place is good to drink. */
  function colder() { if (n.jug) n.jug = 'cool'; }
  /** Half of the boiled water is for drinking. It gets cold in the draught of the window, and never beside the stove. */
  async function cool(cold: boolean) {
    if (!cold) { warm = true; hear.drop('tin', 0.3); s.hero.hold('use'); await p.wait(0.9); s.hero.hold(null); s.jugTo('hands'); await p.say('hero', p.by('It is warm here! It stays hot.', 'The stone is as warm as a cat. Here it stays hot until tomorrow. Somewhere colder.')); p.hud.mentor.hide(); return; }
    s.jugTo('cold'); hear.drop('tin', 0.3); n.hand = null; n.jug = 'hot'; changed(); for (let i = 0; i < 4; i++) { s.steam.puff(new THREE.Vector3(COLD_AT.x, 0.25, COLD_AT.z), 0.04, 0.3, 0.1); await p.wait(0.25); }
    await p.say('hero', p.by('Cold wind on the floor. Good! The hot water is for the supper.', 'The coldest corner of the house, and tonight that is a good thing. Meanwhile the hot half can cook something.')); p.hud.mentor.hide();
  }
  async function drink() {
    if (n.jug === 'hot') {
      s.hero.hold('use'); await p.wait(0.6); hear.hiss(); await p.say('hero', p.by('Ow! Too hot. I wait.', 'Ow. Still too hot. I sit down beside it, and we listen to the rain.')); p.hud.mentor.hide(); s.hero.hold('sit'); await p.hud.dim(true, 600); const clock = h('div.sc-later', '🕐 20 minutes later'); p.hud.el.append(clock); await p.wait(1.5); clock.remove(); colder(); save(); void p.hud.dim(false, 600);
    }
    s.look({ x: s.hero.at.x + 0.3, y: 0.8, z: s.hero.at.z, dist: 3.4 }); s.hero.hold('use'); hear.pour(); void s.dogTo(s.hero.at.x + 0.75, s.hero.at.z + 0.2, false, [s.hero.at.x, s.hero.at.z]).then(() => s.dog.dogRest('eat')); await p.wait(2.4); s.hero.hold(null); n.drunk = true; changed();
    await p.say('hero', p.by('Cool and clean. So good!', `Half for me, half for ${dog}. An hour ago this was a hole in the roof.`)); p.hud.mentor.hide(); s.look(null);
  }
  /** Eleven years on this shelf: what is still good? */
  async function shelf() {
    const at = FURNITURE.shelf; s.look({ x: at.x + 0.2, y: 1.2, z: at.z + 0.3, dist: 3.4, pitch: 0.25 }, 2); s.hero.hold('use'); 
    const f: Food = await choose(p, 'hero', p.by('What is still good?', 'Eleven years on this shelf. What of this can we still eat?'), FOODS.map((q) => ({ ...q, off: n.bad.includes(q.id) || (q.id === 'beans' && did(p.ctx.tale(), 'beans')) }))); if (f !== 'beans') p.ctx.noticed('logic', f === 'lentils');
    if (f === 'lentils') { sfx.right(); hear.drop('tin', 0.4); await p.say('hero', p.by('Dry and shut. Good!', 'Lentils. Dry, dark, and shut tight without air. They can wait ten years and more.')); n.lentils = true; }
    else if (f === 'beans') { hear.pour(); await p.say('hero', p.by('Beans need a night in water. For tomorrow!', 'Beans are hard as stones. They need a whole night in water first. So: water tonight, beans tomorrow.')); p.ctx.tell(note(p.ctx.tale(), 'beans')); }
    else {
      sfx.hmm(); void s.dogTo(at.x + 1.9, at.z + 2.4, false); hear.whine(); await p.wait(0.6); n.bad.push(f);
      await p.say('hero', f === 'jar' ? p.by(`${dog} runs away from it. The lid is round like a ball!`, `${dog} smells it and walks away. The lid is round like a ball: something in there is alive and makes gas. We never taste that.`) : p.by('The flour moves! Bah!', `The flour moves by itself. ${dog} walks away. A clever dog.`));
    }
    p.hud.mentor.hide(); s.hero.hold(null); s.look(null); save();
  }
  /** Who packed bread needs no fire for supper. */
  async function bread() { p.ctx.tell({ pack: p.ctx.tale().pack.filter((t) => t !== 'bread') }); s.hero.hold('pick'); hear.paper(); await p.wait(0.8); s.hero.hold(null); n.eaten = true; changed(); await p.say('hero', p.by(`Bread and cheese. Half for you, ${dog}!`, 'Bread and cheese, a bit wet from the sea. Half for you. We are a crew.')); p.hud.mentor.hide(); }
  /** On the bench, at the table where the family always ate. */
  async function eat() {
    const b = FURNITURE.bench, back = s.nearFree(b.x + 0.2, b.z + 0.5); await s.walk(...back, [b.x, b.z]); s.serve(true); hear.drop('tin', 0.4); s.hero.put(b.x, b.z - 0.28, Math.PI); s.hero.hold('sit'); s.look({ x: b.x + 0.2, y: 0.85, z: b.z - 0.2, dist: 4.3, yaw: 0.8, pitch: 0.36, tall: { x: b.x - 0.25, y: 0.75 } }, 2);
    void s.dogTo(FURNITURE.table.x - 1.15, FURNITURE.table.z + 1.1, true, [FURNITURE.table.x - 1.15, FURNITURE.table.z + 0.6]).then(() => s.dog.dogRest('eat')); await p.wait(3); n.eaten = true; changed();
    await p.say('hero', p.by('Our first supper!', 'Four years of school. And nobody told me that soup can feel like winning.')); await p.say('hero', p.by(`Half for you, ${dog}.`, 'Half for you. We are a crew.')); p.hud.mentor.hide(); s.serve(false); s.hero.hold(null); s.hero.put(...back, Math.PI); s.look(null);
  }

  async function sleep() {
    const [x, z] = n.bed!; await s.walk(...s.nearFree(x + 0.75, z + 0.2), [x, z]); s.lieDown(false, has('blanket')); s.look({ x: x + 0.3, y: 0.4, z, dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(x + 0.75, z + 0.5, false, [x, z]); p.hud.air.set({ rain: 0.5, wind: 0.2, fire: 0.6 }); await p.wait(2.2);
    // for a moment the wind is quiet, and there it is again
    p.hud.air.set({ rain: 0.25, wind: 0.05, fire: 0.4 }); await p.wait(1.2); hear.howl(1.2); p.hud.word('WHOOOOOO', p.over(new THREE.Vector3(FURNITURE.woodbox.x + 0.5, 0, FURNITURE.woodbox.z), 1), { big: true, cold: true, ms: 3600 }); const w = FURNITURE.woodbox; await s.dogTo(x + 0.8, z - 0.1, true, [w.x, w.z]); hear.whine(); await p.wait(1.4);
    await p.say('hero', p.by(`Only the wind. ... Say something, ${dog}.`, `It is only the wind. ... Say something, ${dog}.`)); s.look({ x: w.x + 0.7, y: 0.45, z: w.z, dist: 3.4 }, 1.4); await p.wait(2);
    await p.say('hero', p.by('There is only wood in there. Good night.', 'There is only wood in there. Good night.'), ['🌙']); p.hud.mentor.hide(); if (badNight(n)) p.ctx.tell(note(p.ctx.tale(), 'badnight')); n.beat = 'asleep'; save(); await p.wait(1); await p.hud.dim(true, 2600);
  }
  /** The door or the window was shut. With both, it is quiet, and now they can hear the drops. */
  async function wind() { weather(); changed(); if (calm(n) && !Object.keys(n.pots).length) await itRains(); }

  async function itRains() {
    for (const d of DRIPS) { s.look({ x: d.x, y: 0.5, z: d.z, dist: 4.4 }, 2.6); await p.wait(1.15); p.hud.word(d.id === 'fast' ? 'plic plic plic' : d.id === 'steady' ? 'PLOC' : 'plic', new THREE.Vector3(d.x, 0.7, d.z), { big: true, cold: true, ms: 1100 }); await p.wait(0.9); }
    s.look(null, 2); await p.say('hero', p.by('It rains inside! What can catch the drops?', 'Quiet at last. And now I hear it: it rains inside the house. In every room.')); p.hud.mentor.hide();
  }

  /* ---- arriving ---- */
  if (fresh) { p.free(false); await comeIn(p); await arrive(p); stormy = true; weather(); save(); p.needs.classList.add('come'); sfx.right(); }
  else { s.cut(); void p.hud.dim(false, 900); p.needs.classList.add('come'); }
  p.free(true); if (allMet(n)) void p.think(p.by('Time to sleep.', 'Everything is done. Now sleep.'));
  await slept;
}
