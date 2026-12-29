/** The first night, played: the broken door, the broken window, the drops, a fire, water, supper and a dry bed. The player decides what comes when. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import type { HousePlay } from './houseplay';
import { boil, buildFire } from './fire';
import { cook } from './supper';
import { arrive, comeIn, shut, tryIt, wedge } from './windowplay';
import { COLD_AT, doings, isPot, nudge } from './doings';
import { blocks, type Hold, type Light } from './gale';
import { did, note } from '../story/tale';
import { choose } from '../stage/hands';
import { bedAt, calm, FOODS, met, NEEDS, type Food, type Need, type Night } from './night';
import { DRIPS, allCaught, drip, type DripId, type PotId } from './leaks';
import { FURNITURE, HOUSE, roomAt, SEEN } from './plan';
import { lay } from '../stage/walk';

const MATTRESS = { w: 0.95, d: 1.75 };

export async function playNight(p: HousePlay): Promise<void> {
  const s = p.inside, n: Night = structuredClone(p.ctx.night), save = () => { p.ctx.night = structuredClone(n); p.ctx.saveNight(p.ctx.night); }, fresh = n.window === 'loose' && !n.door && !n.seen && !n.fire && !Object.keys(n.pots).length;
  const clock = () => did(p.ctx.tale(), 'clock');
  let done: () => void = () => {}; const slept = new Promise<void>((r) => { done = r; });

  /* ---- what has to be done, at the top ---- */
  let had = met(n);
  const chips = Object.fromEntries(NEEDS.map((q) => [q.id, h('button.sc-need', { type: 'button', 'data-need': q.id, 'aria-label': q.name, onclick: () => p.tell(had[q.id] ? `${q.name}: done.` : `${q.name}...`) }, h('span', q.icon), h('small', q.name))])) as Record<Need, HTMLElement>;
  const show = (loud = true) => { const m = met(n); for (const q of NEEDS) { chips[q.id].classList.toggle('done', m[q.id]); if (loud && m[q.id] && !had[q.id]) { chips[q.id].classList.add('pop'); sfx.badge(); } } had = m; };
  p.needs.replaceChildren(...NEEDS.map((q) => chips[q.id])); show(false);
  const changed = () => { save(); show(); };

  /* ---- put the rooms the way the night was left ---- */
  let stormy = !fresh; const weather = () => p.hud.air.set({ rain: fresh && !stormy ? 0 : calm(n) ? 0.8 : 1, wind: calm(n) ? 0.3 : 1, fire: n.fire ? 1 : 0 });
  s.setHour('night'); s.looseDoor(); s.storm(stormy); weather(); s.blow(calm(n) ? 0.2 : stormy ? 0.6 : 0.1); if (fresh) s.hold(0.06); s.packHere(); if (n.block) s.wedge(n.block); if (n.by) s.holdBy(n.by, true); s.rollCarpet(0, true); if (n.jug) s.jugTo('cold');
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

  let warm = false; p.list = () => doings(n, clock()).filter((d) => !warm || d.id !== 'cool:stove'); p.help = () => nudge(n, clock());
  p.act = async (id) => {
    const [what, which] = id.split(':');
    if (what === 'hold') { const m = s.things[which as Light]; s.hero.hold('pick'); await p.wait(0.5); s.carry(m, which === 'wood' ? [0, -0.05, 0.05] : which === 'broom' ? [0.14, -0.86, 0.02] : which === 'stool' ? [0, -0.4, 0.1] : [0, 0.02, 0.05]); hear.drag(); n.hand = which as Light; }
    else if (what === 'back') { s.thingHome(n.hand as Light); n.hand = null; hear.drag(); }
    else if (what === 'door') { n.hand = null; if (await wedge(p, which as Hold) && blocks(which as Hold)) { n.door = true; n.block = which as typeof n.block; await wind(); } save(); }
    else if (what === 'shut') { if (await shut(p, n.door)) { n.seen = true; n.cut = 'open'; save(); void p.hint('No catch. What can hold it?'); } }
    else if (what === 'try') { n.hand = null; if (await tryIt(p, which as Hold, !n.tried.length)) { n.window = 'held'; n.by = which as Hold; await wind(); } else { n.tried.push(which as Hold); save(); } }
    else if (what === 'clock') { s.hero.hold('use'); await p.wait(0.6); s.hero.hold(null); p.ctx.tell(note(p.ctx.tale(), 'clock')); hear.tick(); }
    else if (what === 'pot') await takePot(which as PotId);
    else if (what === 'drip') await putPot(which as DripId);
    else if (what === 'stove') { if (await buildFire(p, n)) { changed(); weather(); } }
    else if (what === 'mattress') await takeMattress();
    else if (what === 'kettle') await kettle(which === 'back');
    else if (what === 'fill') { hear.pour(); s.hero.hold('use'); await p.wait(0.9); s.hero.hold('carry'); n.kettle = 'rain'; save(); }
    else if (what === 'boil') { await boil(p); n.kettle = 'safe'; changed(); }
    else if (what === 'pour') { s.hero.hold('use'); hear.pour(); await p.wait(1); s.jugTo('hands'); n.hand = 'jug'; save(); void p.hint('This is for drinking. Where does it get cold?'); }
    else if (what === 'cool') await cool(which === 'window');
    else if (what === 'rinse') { s.hero.hold('use'); hear.pour(); await p.wait(1.2); hear.paper(); await p.wait(0.8); s.hero.hold(null); n.cut = 'clean'; save(); p.hud.mentor.hide(); }
    else if (what === 'drink') await drink();
    else if (what === 'shelf') await shelf();
    else if (what === 'cook') { n.cups = await cook(p); colder(); await eat(); }
    else if (what === 'sleep') { await sleep(); done(); return; }
  };

  /* ---- pots ---- */
  async function takePot(id: PotId) { delete n.pots[id]; s.hero.hold('pick'); await p.wait(0.5); s.setWater(id, 0); s.carry(s.pots[id].obj); hear.drop('tin', 0.4); n.hand = id; save(); }
  async function putPot(d: DripId) {
    const id = n.hand; if (!isPot(id)) return;
    s.carry(null); s.setPot(id, d); hear.drop('tin', 0.8); p.level[d] = 0; n.pots[id] = d; n.hand = null; changed(); const q = drip(d);
    await p.wait(1.1); p.hud.word('PING!', new THREE.Vector3(q.x, 0.8, q.z), { big: true, cold: true });
    if (allCaught(n.pots) && !n.fire) hear.whine();
  }

  /* ---- the mattress ---- */
  async function takeMattress() { s.hero.hold('pick'); await p.wait(0.5); s.rollUp(); hear.drag(); n.hand = 'mattress'; n.left = null; save(); p.put = { label: '🛏️ Put it down here', go: putMattress }; void p.hint('Where is it dry and warm?'); }
  async function putMattress() {
    const at = floorFor(s.hero.at.x, s.hero.at.z); p.put = null; n.hand = null; s.hero.hold(null);
    if (!at) { s.bedAt(null); hear.thud(); save(); await p.hint('It does not fit here. I put it back on the bed.'); p.hud.mentor.hide(); return; }
    const bad = bedAt(at.x, at.z, roomAt(at.x, at.z), () => true);
    if (bad) {                                                     // it lies there now, and the hero feels why it cannot stay
      s.bedAt(at); hear.thud(); n.left = [at.x, at.z]; save(); if (bad === 'wet') p.ctx.noticed('logic', false); await s.walk(at.x, at.z); s.lieDown(); await p.wait(1.5);
      if (bad === 'wet') { hear.drop('wood'); p.hud.word('PLOC', p.over(s.hero.at, 1.75), { cold: true }); await p.hint('A drop on my nose! Not here.'); }
      else { hear.whine(); await p.hint(n.fire ? 'Brrr! Too far from the fire.' : 'Brrr! Cold here. Near the stove is better.'); }
      s.getUp(); p.hud.mentor.hide(); return;
    }
    s.bedAt(at); hear.thud(); n.bed = [at.x, at.z]; colder(); p.ctx.noticed('logic', true); await s.walk(at.x + 0.75, at.z + 0.2, [at.x, at.z]); changed();
    await s.dogTo(at.x + 0.2, at.z + 0.2, true, [s.hero.at.x, s.hero.at.z]); s.dog.joy(); hear.bark(); p.hud.mentor.hide();
  }

  /* ---- water and food ---- */
  async function kettle(back: boolean) { if (!back) { s.hero.hold('pick'); await p.wait(0.4); s.kettleTo('hands'); n.hand = 'kettle'; save(); return; } s.kettleTo('stove'); hear.drop('tin', 1); n.hand = null; save(); if (!n.fire) await p.hint('The stove is cold. First a fire!'); }
  /** Time goes by, and the water in the cold place is good to drink. */
  function colder() { if (n.jug) n.jug = 'cool'; }
  /** Half of the boiled water is for drinking. It gets cold in the draught of the window, and never beside the stove. */
  async function cool(cold: boolean) {
    if (!cold) { warm = true; hear.drop('tin', 0.3); s.hero.hold('use'); await p.wait(0.9); s.hero.hold(null); s.jugTo('hands'); p.hud.mentor.hide(); return; }
    s.jugTo('cold'); hear.drop('tin', 0.3); n.hand = null; n.jug = 'hot'; changed(); for (let i = 0; i < 4; i++) { s.steam.puff(new THREE.Vector3(COLD_AT.x, 0.25, COLD_AT.z), 0.04, 0.3, 0.1); await p.wait(0.25); }
    p.hud.mentor.hide();
  }
  async function drink() {
    if (n.jug === 'hot') {
      s.hero.hold('use'); await p.wait(0.6); hear.hiss(); await p.hint('Ow! Too hot. I wait.'); p.hud.mentor.hide(); s.hero.hold('sit'); await p.hud.dim(true, 600); const clock = h('div.sc-later', '🕐 20 minutes later'); p.hud.el.append(clock); await p.wait(1.5); clock.remove(); colder(); save(); void p.hud.dim(false, 600);
    }
    s.look({ x: s.hero.at.x + 0.3, y: 0.8, z: s.hero.at.z, dist: 3.4 }); s.hero.hold('use'); hear.pour(); void s.dogTo(s.hero.at.x + 0.75, s.hero.at.z + 0.2, false, [s.hero.at.x, s.hero.at.z]).then(() => s.dog.dogRest('eat')); await p.wait(2.4); s.hero.hold(null); n.drunk = true; changed();
    p.hud.mentor.hide(); s.look(null);
  }
  /** Eleven years on this shelf: what is still good? */
  async function shelf() {
    const at = FURNITURE.shelf; s.look({ x: at.x + 0.2, y: 1.2, z: at.z + 0.3, dist: 3.4, pitch: 0.25 }, 2); s.hero.hold('use');
    const f: Food = await choose(p, 'What is still good?', FOODS.map((q) => ({ ...q, off: n.bad.includes(q.id) }))); p.ctx.noticed('logic', f === 'lentils');
    if (f === 'lentils') { sfx.right(); hear.drop('tin', 0.4); n.lentils = true; }
    else {
      sfx.hmm(); void s.dogTo(at.x + 1.9, at.z + 2.4, false); hear.whine(); await p.wait(0.6); n.bad.push(f);
    }
    p.hud.mentor.hide(); s.hero.hold(null); s.look(null); save();
  }
  /** On the bench, at the table where the family always ate. */
  async function eat() {
    const b = FURNITURE.bench, back = s.nearFree(b.x + 0.2, b.z + 0.5); await s.walk(...back, [b.x, b.z]); s.serve(true); hear.drop('tin', 0.4); s.hero.put(b.x, b.z - 0.28, Math.PI); s.hero.hold('sit'); s.look({ x: b.x + 0.2, y: 0.85, z: b.z - 0.2, dist: 4.3, yaw: 0.8, pitch: 0.36, tall: { x: b.x - 0.25, y: 0.75 } }, 2);
    void s.dogTo(FURNITURE.table.x - 1.15, FURNITURE.table.z + 1.1, true, [FURNITURE.table.x - 1.15, FURNITURE.table.z + 0.6]).then(() => s.dog.dogRest('eat')); await p.wait(3); n.eaten = true; changed();
    p.hud.mentor.hide(); s.serve(false); s.hero.hold(null); s.hero.put(...back, Math.PI); s.look(null);
  }

  /** Five smiles on the kitchen wall. And then the storm takes a breath, and something keeps time. */
  async function sleep() {
    const [x, z] = n.bed!, q = SEEN.picture, w = FURNITURE.woodbox, count = (t: string) => p.hud.word(t, p.over(s.hero.at, 1.1), { big: true, ms: 1300 });
    s.look({ x: q.x, y: q.y, z: q.z + 0.3, dist: 2.8, pitch: 0.1 }, 1.4); await p.wait(3); s.look(null);
    await s.walk(...s.nearFree(x + 0.75, z + 0.2), [x, z]); s.lieDown(); s.look({ x: x + 0.3, y: 0.4, z, dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(x + 0.75, z + 0.5, false, [x, z]); p.hud.air.set({ rain: 0.5, wind: 0.2, fire: 0.6 }); await p.wait(2.4);
    p.hud.air.set({ rain: 0.25, fire: 0.4 }); await p.wait(1.2); void s.dogTo(x + 0.8, z - 0.1, true, [w.x, w.z]);
    for (const t of ['1 ... 2 ... 3', '1 ... 2 ... 3 !']) { hear.howl(); p.hud.word('WHOOOOOO', p.over(new THREE.Vector3(w.x + 0.5, 0, w.z), 1), { big: true, cold: true, ms: 3600 }); await p.wait(4.8); count(t); await p.wait(2); }
    hear.whine(); s.look({ x: w.x + 0.7, y: 0.45, z: w.z, dist: 3.4 }, 1.4); await p.wait(2.6); n.beat = 'asleep'; save(); await p.hud.dim(true, 2600);
  }
  /** The door or the window was shut. With both, it is quiet, and now they can hear the drops. */
  async function wind() { weather(); changed(); if (calm(n) && !Object.keys(n.pots).length) await itRains(); }

  async function itRains() {
    for (const d of DRIPS) { s.look({ x: d.x, y: 0.5, z: d.z, dist: 4.4 }, 2.6); await p.wait(1.15); p.hud.word(d.id === 'fast' ? 'plic plic plic' : d.id === 'steady' ? 'PLOC' : 'plic', new THREE.Vector3(d.x, 0.7, d.z), { big: true, cold: true, ms: 1100 }); await p.wait(0.9); }
    s.look(null, 2); await p.hint('It rains inside! What can catch the drops?'); p.hud.mentor.hide();
  }

  /* ---- arriving ---- */
  if (fresh) { p.free(false); await comeIn(p); await arrive(p); stormy = true; weather(); save(); p.needs.classList.add('come'); sfx.right(); }
  else { s.cut(); void p.hud.dim(false, 900); p.needs.classList.add('come'); }
  p.free(true);
  await slept;
}
