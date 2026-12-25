/** The first night, played: arriving in the rain, the four needs in any order, the howl, the carpet, the hatch, sleep. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { boil, buildFire } from './fire';
import { chooseFood, cook } from './supper';
import { doings, isPot, nudge } from './doings';
import { bedAt, met, NEEDS, type Need, type Night } from './night';
import { DRIPS, NIGHT_HOURS, allCaught, drip, litres, say as amount, type DripId, type PotId } from './leaks';
import { CARPET, HATCH, HOUSE, roomAt } from './plan';
import { lay } from '../stage/walk';

const MATTRESS = { w: 0.95, d: 1.75 };

export async function playNight(p: HousePlay): Promise<void> {
  const s = p.inside, n: Night = structuredClone(p.ctx.night), dog = p.ctx.dog, save = () => { p.ctx.night = structuredClone(n); p.ctx.saveNight(p.ctx.night); }, fresh = n.beat === 'needs' && !Object.keys(n.pots).length && !n.fire;
  let done: () => void = () => {}; const slept = new Promise<void>((r) => { done = r; });

  /* ---- the four needs at the top ---- */
  let had = met(n);
  const chips = Object.fromEntries(NEEDS.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-need': q.id, 'aria-label': q.name, onclick: () => p.tell(had[q.id] ? `${q.name}: done.` : `${q.name}...`) }, h('span', q.icon), h('small', q.name))])) as Record<Need, HTMLElement>;
  const show = (loud = true) => { const m = met(n); for (const q of NEEDS) { chips[q.id].classList.toggle('done', m[q.id]); if (loud && m[q.id] && !had[q.id]) { chips[q.id].classList.add('pop'); sfx.badge(); } } had = m; };
  p.needs.replaceChildren(...NEEDS.map((q) => chips[q.id])); show(false);
  const changed = () => { save(); show(); };

  /* ---- put the rooms the way the night was left ---- */
  s.setHour('night'); p.hud.air.set({ rain: 1, wind: 0.45, fire: n.fire ? 1 : 0 });
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) { s.setPot(id, d); p.level[d] = 0.12; }
  if (n.fire) { s.setStove(n.stove); s.flames.power = 1; }
  if (n.bed) { const at = place(n.bed[0], n.bed[1]); if (at) s.bedAt(at); else n.bed = null; }
  if (n.left) { const at = place(n.left[0], n.left[1]); if (at) s.bedAt(at); else n.left = null; }
  if (['hatch', 'bed', 'asleep'].includes(n.beat)) s.rollCarpet(true, true);
  if (n.beat === 'howl') n.beat = 'needs';                          // the howl plays again: it is a moment, not a place

  function place(x: number, z: number) { return lay(x, z, MATTRESS.w, MATTRESS.d, s.solidNow().concat([{ x: 0, z: HOUSE.d / 2, w: HOUSE.w, d: 0.3 }])); }
  /** The mattress can always be put down: where the hero stands, or on the nearest floor of this room that is big enough. */
  function floorFor(x: number, z: number) {
    const room = roomAt(x, z);
    for (let r = 0; r <= 4; r += 0.4) for (let i = 0, k = r ? 12 : 1; i < k; i++) { const a = (i / k) * Math.PI * 2, at = place(x + Math.cos(a) * r, z + Math.sin(a) * r); if (at && roomAt(at.x, at.z) === room) return at; }
    return null;
  }

  p.list = () => doings(n); p.help = () => nudge(n, dog);
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (what === 'pot') await takePot(which as PotId);
    else if (what === 'drip') await putPot(which as DripId);
    else if (what === 'stove') { if (await buildFire(p, n)) changed(); }
    else if (what === 'mattress') await takeMattress();
    else if (what === 'kettle') await kettle(which === 'back');
    else if (what === 'fill') { hear.pour(); s.hero.hold('use'); await p.wait(0.9); s.hero.hold('carry'); n.kettle = 'rain'; save(); }
    else if (what === 'boil') { await boil(p); n.kettle = 'safe'; changed(); }
    else if (what === 'drink') await drink();
    else if (what === 'pantry') { if (!n.lentils) { await chooseFood(p); n.lentils = true; } n.cups = await cook(p); await eat(); }
    else if (what === 'carpet') await carpet();
    else if (what === 'hatch') await hatch();
    else if (what === 'sleep') { await sleep(); done(); return; }
    await evening();
  };

  /* ---- pots ---- */
  async function takePot(id: PotId) { delete n.pots[id]; s.hero.hold('pick'); await p.wait(0.5); s.setWater(id, 0); s.carry(s.pots[id].obj); hear.drop('tin', 0.4); n.hand = id; save(); }
  async function putPot(d: DripId) {
    const id = n.hand; if (!isPot(id)) return;
    s.carry(null); s.setPot(id, d); hear.drop('tin', 0.8); p.level[d] = 0; n.pots[id] = d; n.hand = null; changed(); const q = drip(d);
    await p.wait(1.1); p.hud.word('PING!', new THREE.Vector3(q.x, 0.8, q.z), { big: true, cold: true });
    if (!allCaught(n.pots)) { if (Object.keys(n.pots).length === 1) void p.think(p.by('Ping! It works. More drops!', 'One. I can hear two more, and they do not drip at the same speed.')); return; }
    if (p.ctx.stage === 'helper') { await p.say('hero', 'All the drops are in the pots! I hope no pot is too small.'); return; }
    // the numbers come after the pots stand; whether they are big enough is for the player to judge
    const fast = DRIPS.map((q2) => ({ q: q2, pot: (Object.entries(n.pots) as [PotId, DripId][]).find(([, v]) => v === q2.id)![0] }));
    const say = p.ctx.stage === 'builder' ? 'One drip is slow, one is quick, and one is very quick. It will rain all night. I hope every pot is big enough...'
      : `I count the drops: ${fast.map((f) => f.q.perMin).sort((a, b) => a - b).join(', ')} in a minute, and 20 drops are 1 millilitre. The kitchen drip alone gives ${amount(litres(drip('steady').perMin, 1))} in an hour. Our pots hold 1, 2 and 10 litres. ${NIGHT_HOURS} hours of rain...`;
    await p.say('hero', say); p.hud.mentor.hide();
  }

  /* ---- the mattress ---- */
  async function takeMattress() { s.hero.hold('pick'); await p.wait(0.5); s.drag(); hear.drag(); n.hand = 'mattress'; n.left = null; save(); p.put = { label: '🛏️ Put it down here', go: putMattress }; void p.think(p.by('Where is it dry and warm?', 'Heavy! Now a place that is dry, and close to the stove.')); }
  async function putMattress() {
    const at = floorFor(s.hero.at.x, s.hero.at.z); p.put = null; n.hand = null; s.hero.hold(null);
    if (!at) { s.bedAt(null); hear.thud(); save(); await p.say('hero', 'It does not fit here. I put it back on the bed.'); p.hud.mentor.hide(); return; }
    const bad = bedAt(at.x, at.z, roomAt(at.x, at.z), () => true);
    if (bad) {                                                     // it lies there now, and the hero feels why it cannot stay
      s.bedAt(at); hear.thud(); n.left = [at.x, at.z]; save(); if (bad === 'wet') p.ctx.noticed('logic', false); await s.walk(at.x, at.z); s.hero.hold('sit'); await p.wait(0.7);
      if (bad === 'wet') { hear.drop('wood'); p.hud.word('PLOC', p.over(s.hero.at, 1.75), { cold: true }); await p.say('hero', p.by('A drop on my nose! Not here.', 'I lie down, and a drop lands on my nose. Not here.')); }
      else { hear.whine(); await p.say('hero', n.fire ? p.by('Brrr! Too far from the fire.', 'I can see my own breath here. Closer to the stove.') : p.by('Brrr! Cold here. Near the stove is better.', 'It is cold here. The only warm place will be near the stove.')); }
      s.hero.hold(null); p.hud.mentor.hide(); return;
    }
    s.bedAt(at); hear.thud(); n.bed = [at.x, at.z]; p.ctx.noticed('logic', true); await s.walk(at.x + 0.75, at.z + 0.2, [at.x, at.z]); changed();
    await s.dogTo(at.x + 0.2, at.z + 0.2, true, [s.hero.at.x, s.hero.at.z]); s.dog.joy(); hear.bark(); await p.say('hero', p.by(`${dog} was first!`, `${dog} is already on it. So it is a good place.`)); p.hud.mentor.hide(); await evening();
  }

  /* ---- water and food ---- */
  async function kettle(back: boolean) { if (!back) { s.hero.hold('pick'); await p.wait(0.4); s.kettleTo('hands'); n.hand = 'kettle'; save(); return; } s.kettleTo('stove'); hear.drop('tin', 1); n.hand = null; save(); if (!n.fire) await p.think(p.by('The stove is cold. First a fire!', 'Water on a cold stove stays rain water. First I need a fire.')); }
  async function drink() {
    s.look({ x: s.hero.at.x + 0.3, y: 0.8, z: s.hero.at.z, dist: 3.4 }); s.hero.hold('use'); hear.pour(); void s.dogTo(s.hero.at.x + 0.75, s.hero.at.z + 0.2, false, [s.hero.at.x, s.hero.at.z]).then(() => s.dog.dogRest('eat')); await p.wait(2.4); s.hero.hold(null); n.drunk = true; changed();
    await p.say('hero', p.by('Warm water. So good!', `Half for me, half for ${dog}. Warm water never tasted so good.`)); p.hud.mentor.hide(); s.look(null);
  }
  async function eat() {
    s.look({ x: s.hero.at.x + 0.3, y: 0.8, z: s.hero.at.z, dist: 3.6 }); s.hero.hold('sit'); void s.dogTo(s.hero.at.x + 0.75, s.hero.at.z + 0.35, true, [s.hero.at.x, s.hero.at.z]).then(() => s.dog.dogRest('eat')); await p.wait(2.6); n.eaten = true; changed();
    await p.say('hero', p.by('Our first supper!', 'In four years of school nobody told me that one bowl of soup can feel like a victory.')); p.hud.mentor.hide(); s.hero.hold(null); s.look(null);
  }

  /* ---- after supper ---- */
  /** The four needs can be met in any order; after the last one the tower howls. */
  async function evening() { if (n.beat === 'needs' && Object.values(met(n)).every(Boolean)) await howl(); }
  async function howl() {
    n.beat = 'howl'; save(); await p.wait(0.8); await p.say('hero', p.by('Dry. Warm. Not hungry. We did it!', 'Dry, warm, and a full stomach. A few hours ago I only knew the word "survive" from books.')); p.hud.mentor.hide();
    p.words = false; p.hud.air.set({ rain: 0.35, wind: 1, fire: 0.5 }); s.blow(1); await p.wait(1.4); hear.thunder(); s.lightning(); s.look({ x: -1.15, y: 1.5, z: -4.6, dist: 3.3, yaw: 0.1, pitch: -0.19 }, 1.3); await p.wait(2.2);
    hear.howl(); s.lightning(); p.hud.word('WHOOOOOO', new THREE.Vector3(-1.2, 2.12, -4.2), { big: true, cold: true, ms: 3600 }); await p.wait(1.6); hear.bark(3); await p.wait(2.6);
    await p.say('hero', p.by('What was that?', 'What was that? It came from over there. From the old tower.')); hear.howl(0.6); s.lightning(); await p.wait(1.4);
    await p.say('hero', p.by('A sound is made by something. We will find out.', 'My cousin would be in the boat by now. But every sound is made by something. We will find out what.')); p.hud.mentor.hide();
    s.blow(0.25); p.hud.air.set({ rain: 0.8, wind: 0.55, fire: 1 }); n.beat = 'carpet'; save(); await dogDigs(); p.words = true;
  }
  async function dogDigs() {
    s.look({ x: CARPET.x + 0.4, y: 0.3, z: CARPET.z, dist: 4.6 }, 1.8); await s.dogTo(CARPET.x + 0.25, CARPET.z + 0.1, true, [CARPET.x - 1, CARPET.z]); s.dog.dogRest('eat');
    for (let i = 0; i < 3; i++) { hear.scratch(); p.hud.word('SKRT', new THREE.Vector3(CARPET.x - 0.1 + i * 0.25, 0.55 + i * 0.12, CARPET.z)); await p.wait(0.75); }
    void p.think(p.by(`${dog}? What is there?`, `${dog}? There is nothing but a carpet... or is there?`)); await p.wait(0.6); s.look(null);
  }
  async function carpet() {
    s.look({ x: CARPET.x, y: 0.2, z: CARPET.z, dist: 4.4 }, 2); s.hero.hold('pick'); void s.dogTo(CARPET.x + 1.3, CARPET.z - 1.05, true, [CARPET.x, CARPET.z]); await p.wait(0.5); hear.drag(); s.rollCarpet(true); for (let i = 0; i < 10; i++) { s.smoke.puff(new THREE.Vector3(CARPET.x + 1 - i * 0.2, 0.1, CARPET.z + (i % 3) * 0.3 - 0.3), 0.2, 0.25, 0.3); await p.wait(0.12); }
    s.hero.hold(null); n.beat = 'hatch'; save(); await p.wait(0.5); await p.say('hero', p.by('A door in the floor!', 'A hatch. Under the kitchen of my own grandparents, and they never said a word.')); p.hud.mentor.hide(); s.look(null);
  }
  async function hatch() {
    s.look({ x: HATCH.x, y: 0.1, z: HATCH.z, dist: 3.1, pitch: 0.95 }, 2); s.hero.hold('pick'); for (let i = 0; i < 2; i++) { s.shakeHatch(); hear.lock(); p.hud.word('CLACK', new THREE.Vector3(HATCH.x - 0.2 + i * 0.5, 0.5, HATCH.z - 0.2), { ms: 700 }); await p.wait(0.95); }
    s.hero.hold(null); n.beat = 'bed'; save(); await p.say('hero', p.by('Locked. No key. Not now.', 'A good lock, well oiled, and no key. Not now.')); await p.say('hero', p.by('I am so tired. Bed!', `Come, ${dog}. The night has been long enough.`)); p.hud.mentor.hide(); s.look(null);
  }
  async function sleep() {
    const [x, z] = n.bed!; s.hero.hold('sit'); s.look({ x: x + 0.3, y: 0.4, z, dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(x + 0.75, z + 0.5, false, [x, z]); p.hud.air.set({ rain: 0.5, wind: 0.2, fire: 0.6 }); await p.wait(1.6);
    await p.say('hero', p.by(`Good night, ${dog}.`, `The perfect course. The perfect plan. And here we are, wet, late, and in the right place. Good night, ${dog}.`), ['🌙']); p.hud.mentor.hide(); n.beat = 'asleep'; save(); await p.hud.dim(true, 2200);
  }

  /* ---- arriving ---- */
  if (fresh) {
    s.hero.put(-3.08, 3.6, Math.PI); s.dog.put(-2.75, 3.72, Math.PI); s.look({ x: 0, y: 0.4, z: 0, dist: 14.5 }); s.cut(); await p.hud.dim(true, 10); void p.hud.dim(false, 1600); hear.creak(1.4); await p.wait(1.2);
    s.look({ x: -2.6, y: 0.7, z: 1.6, dist: 7.2 }, 1.1); void s.dogTo(-2.35, 1.7); await s.walk(-3.0, 2.3); await p.wait(0.5);
    await p.say('hero', p.by('Hello? Nobody is here.', 'Hello? ... Nobody. But everything is still here, as if they only went out for a walk.')); p.hud.mentor.hide();
    for (const d of DRIPS) { s.look({ x: d.x, y: 0.5, z: d.z, dist: 4.4 }, 2.6); await p.wait(1.15); p.hud.word(d.id === 'fast' ? 'plic plic plic' : d.id === 'steady' ? 'PLOC' : 'plic', new THREE.Vector3(d.x, 0.7, d.z), { big: true, cold: true, ms: 1100 }); await p.wait(0.9); }
    s.look(null, 2); await p.say('hero', p.by('It rains inside! We are cold, thirsty and hungry.', 'It rains inside the house. We are cold, thirsty and hungry, and it is getting dark. School first: what do we need to get through one night?')); p.hud.mentor.hide();
    p.needs.classList.add('come'); sfx.right(); void p.think(p.by('Walk around. What can help us?', 'Four things. Let me see what this house still has.'));
  } else { s.cut(); void p.hud.dim(false, 900); if (n.beat === 'carpet') await dogDigs(); }
  p.free(true);
  if (Object.values(met(n)).every(Boolean) && n.beat === 'needs') await p.run(howl);
  await slept;
}
