/** The island belongs to the player: days without a story, with a garden, a pier, a stream and a forest. Everything is saved at once. */
import type { HouseCtx } from '../house/houseplay';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { choose } from '../stage/hands';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import { DOOR_AT, DOORSTEP, LIGHTHOUSE_AT, PIER, type Spot2 } from '../terrain/places';
import type { RoamCtx } from '../terrain/roam';
import { FRONT } from '../firstday/places';
import { Beds, wildBerries } from './beds';
import { buildBridge } from './bridging';
import { freeEvening } from './evening';
import { goFishing } from './fishing';
import { loadFree, once, saveFree, type Free } from './free';
import { ROWS } from './garden';
import { JOBS, job, workOn } from './gardening';
import { ANGLER, BANK, BEDS, BERRIES, NET_AT, SEAL } from './places';
import { Life, hensHere } from './life';
import { Nets, Seal, takeNet } from './seal';
import { Wander, type Aim, type Zone } from './wander';
import { wish } from './wishes';

export type FreeCtx = RoamCtx & HouseCtx;
interface Stageful { hud: Wander['hud']; end(): void }
type Out = 'home' | 'tower';

/** Day after day, for as long as somebody plays. `now` = the hero and the settings as they are today. */
export async function freeDays(now: () => FreeCtx, onOpen: (p: Stageful) => void): Promise<never> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); let f = loadFree(), from: Out = 'home'; const keep = (n: Free) => { f = n; saveFree(n); };
  for (;;) {
    const ctx = now(), to = await oneDay(ctx, onOpen, f, from, keep); from = to;
    if (to === 'home') { f = await freeEvening(now(), onOpen, f, keep); keep(f); }
    else { const { visitTower } = await import('../repairs/tower/visit'); await visitTower(ctx, onOpen, true); }
  }
}

async function oneDay(ctx: FreeCtx, onOpen: (p: Stageful) => void, start: Free, from: Out, keep: (f: Free) => void): Promise<Out> {
  const data = await loadIsland(), isle = new OpenIsland(data, ctx.look, { lit: true, dry: true }), o = new Wander(ctx, isle, start, keep), g = isle.ground, beds = new Beds(g), nets = new Nets(g, start.nets), seal = new Seal(), life = new Life(g, start), S = isle.scene, tick = o.onTick; onOpen(o); await o.hud.dim(true, 0);
  if (start.bridge) isle.buildings.addBridge(); S.add(beds.group, nets.group, seal.obj, life.group, wildBerries(g, BERRIES.x, BERRIES.z)); start.rows.forEach((r, i) => beds.show(i, r)); isle.buildings.light.renew(); isle.buildings.push(1); seal.obj.visible = start.seen.includes('seal'); seal.obj.position.set(SEAL.x, g.land(SEAL.x, SEAL.z), SEAL.z); seal.obj.rotation.y = 0.9;
  o.onTick = (dt) => { tick(dt); life.update(dt, o.clock, isle.body.x, isle.body.z); if (seal.obj.visible) { const b = isle.body, a = Math.atan2(b.x - seal.obj.position.x, b.z - seal.obj.position.z) - seal.obj.rotation.y; seal.look = Math.hypot(b.x - seal.obj.position.x, b.z - seal.obj.position.z) < 16 ? Math.atan2(Math.sin(a), Math.cos(a)) : 0; seal.update(o.clock); } };
  const GATE_OF_TOWER = o.at(0, 0, FRONT + 6), tower: Spot2 = { x: GATE_OF_TOWER.x, z: GATE_OF_TOWER.z }, y = (p: Spot2, up: number) => g.land(p.x, p.z) + up;
  if (from === 'tower') o.stand(tower, { x: LIGHTHOUSE_AT.x + 60, z: LIGHTHOUSE_AT.z }); else o.stand({ x: DOORSTEP.x + 1.8, z: DOORSTEP.z + 4.6 }, { x: PIER.x + 6, z: PIER.z + 20 }); isle.follow.cut(); hear.creak(0.9); void o.hud.dim(false, 900); await o.wait(0.8);
  if (from === 'home') await morning(o);

  const zones = (): Zone[] => {
    const f = o.f, w = wish(f.wish), out: Zone[] = [
      { id: 'home', icon: '🏠', label: f.time > 0.75 ? 'Home, for the night' : 'Go in', x: DOOR_AT.x, y: y(DOOR_AT, 2.5), z: DOOR_AT.z, stand: DOORSTEP, near: 1.5, next: f.time > 0.95 },
      { id: 'tower', icon: '🗼', label: 'Climb the tower', x: tower.x, y: y(tower, 2.6), z: tower.z, stand: tower, near: 2.4 },
      { id: 'fish', icon: '🎣', label: 'Fish from the pier', x: ANGLER.x, y: PIER.y + 1.7, z: ANGLER.z + 0.7, stand: ANGLER, near: 1.6, far: 45, next: w.id === 'fish' },
      ...BEDS.map((b, i) => { const j = JOBS[job(f.rows[i])]; return { id: `row${i}`, ...j, x: b.x, y: beds.mid(i).y + (f.rows[i].crop ? 1.05 : 0.6), z: b.z, stand: { x: b.x + 0.2, z: b.z - 0.95 }, near: 1.4, far: job(f.rows[i]) === 'look' ? 4 : 22, next: w.id === 'sow' && !i }; })];
    if (!f.bridge) out.push({ id: 'bridge', icon: '🌉', label: 'Look at the stream', x: BANK.x + 1.6, y: y(BANK, 1.7), z: BANK.z - 1.6, stand: BANK, near: 2.6, far: 40, next: w.id === 'over' });
    if (!f.berries && f.bridge) out.push({ id: 'berries', icon: '🍓', label: 'Red berries!', x: BERRIES.x, y: y(BERRIES, 0.8), z: BERRIES.z, stand: { x: BERRIES.x - 1.4, z: BERRIES.z + 1.4 }, near: 2.4, far: 22, next: w.id === 'berries' });
    NET_AT.forEach((p, i) => { if (!f.nets.includes(i)) out.push({ id: `net${i}`, icon: '🕸️', label: 'Pull out the old net', x: p.x, y: y(p, 0.75), z: p.z, stand: p, near: 1.6, far: 16, next: w.id === 'nets' && i === [0, 1, 2, 3, 4].find((k) => !f.nets.includes(k)) }); });
    return out;
  };
  const goal = (): Aim | null => {
    const f = o.f, w = wish(f.wish), ripe = f.rows.findIndex((r) => job(r) === 'harvest'), free = f.rows.findIndex((r) => job(r) === 'sow'), at = (i: number): Spot2 => ({ x: BEDS[i].x + 0.2, z: BEDS[i].z - 0.95 });
    if (f.time > 0.95 || (w.id !== 'come' && w.is(f))) return { icon: '🏠', text: w.is(f) ? o.by('Tell it at home!', 'Home, and tell them') : 'Home, for the night', to: DOORSTEP, hint: w.is(f) ? o.by('They must hear that!', 'That is something for the radio tonight.') : o.by('It is getting dark.', 'The sun goes down. Supper, and the radio.') };
    if (w.id === 'fish') return { icon: w.icon, text: w.short, to: ANGLER, hint: o.by('On the pier there are fish!', 'At the end of the pier, where the water is deep.') };
    if (w.id === 'sow') return { icon: w.icon, text: w.short, to: at(Math.max(0, free)), hint: o.by('The old field is behind the fence!', 'The old field lies on the way to the stream, behind a fence.') };
    if (w.id === 'over') return { icon: w.icon, text: w.short, to: BANK, hint: o.by('The old bridge is broken!', 'The bridge is gone. But in the workshop there are boards, and in the grass there are stones.') };
    if (w.id === 'berries') return { icon: w.icon, text: w.short, to: { x: BERRIES.x - 1.4, z: BERRIES.z + 1.4 }, hint: o.by('Over my bridge, into the forest!', 'Something red, in the forest. Over my bridge, and then along the path.') };
    if (w.id === 'nets') { const i = NET_AT.findIndex((_, k) => !f.nets.includes(k)); return { icon: w.icon, text: w.short, to: i < 0 ? null : NET_AT[i], hint: o.by('There are old nets on the beach!', 'Old nets lie on the beach of our bay, left and right of the pier.') }; }
    if (w.id === 'basket') { const i = ripe >= 0 ? ripe : free >= 0 ? free : 0; return { icon: w.icon, text: w.short, to: at(i), hint: ripe >= 0 ? o.by('Something is ripe!', 'In the field something is ripe.') : o.by('Plants need time. And water!', 'Everything in the field needs its weeks, and its water.') }; }
    return { icon: w.icon, text: w.short, to: null, hint: o.by('What do I do today?', 'No wish, no plan. The whole island, and a day.') };
  };

  for (;;) {
    const id = await o.choose(zones, goal);
    if (id === 'home') { if (o.f.time < 0.75) { const a = await choose(o, 'hero', o.by('Is the day over already?', 'It is still light outside. Do I stay in?'), [{ id: 'stay', icon: '🌙', name: 'Supper and bed' }, { id: 'out', icon: '☀️', name: 'Out again' }]); o.hud.mentor.hide(); if (a === 'out') continue; } await leave(); return 'home'; }
    if (id === 'tower') { await leave(); return 'tower'; }
    if (id === 'fish') await goFishing(o); else if (id === 'bridge') await buildBridge(o); else if (id.startsWith('row')) await workOn(o, beds, Math.min(ROWS - 1, +id.slice(3))); else if (id.startsWith('net')) await takeNet(o, nets, seal, +id.slice(3)); else if (id === 'berries') await berries(o);
  }
  async function leave() { o.save({}); hear.creak(1); await o.hud.dim(true, 600); o.end(); }
}

/** What one sees and thinks when the door opens. */
async function morning(o: Wander) {
  const f = o.f, w = wish(f.wish), ripe = f.rows.some((r) => job(r) === 'harvest'); hear.bark();
  if (!f.seen.includes('free')) { o.save(once(f, 'free')); o.think(o.by(`Today is our day, ${o.ctx.dog}! Where do we go?`, `No storm, no riddle, no plan. The whole island, and a whole day. Where to, ${o.ctx.dog}?`), 4.5); return; }
  if (hensHere(f) && !f.seen.includes('hens')) { o.save(once(f, 'hens')); hear.cluck(5); o.think(o.by('Hens! They came over my bridge!', 'Hens! They must have lived in the forest all these years. And who has shown them the way over the stream? I have.'), 5); return; }
  o.think(ripe ? o.by('Something is ripe in the garden!', 'I can smell it from here: something is ripe in the garden.') : f.rows.some((r) => r.crop && r.wet > 0.4) ? o.by('It has rained. The plants like that!', 'It has rained. Everything shines, and somebody has watered my garden for me.') : w.id === 'come' ? o.by('A new day!', 'A new day. And in the boat, in the middle, a place is free.') : o.by('A new day!', 'Two weeks of sun and wind. What has grown, and who has come?'), 4);
}

async function berries(o: Wander) {
  const { isle, hud } = o; isle.hero.face(BERRIES.x, BERRIES.z); const b = isle.body; void isle.film.shot({ eye: [b.x - 1.6, b.y + 1.7, b.z + 2.4], look: [BERRIES.x, isle.ground.land(BERRIES.x, BERRIES.z) + 0.15, BERRIES.z], s: 1.2 }); isle.pose = 'pick'; await o.wait(1.1); hear.munch(); hud.word('mmmh!', isle.eyes, { big: true }); isle.pose = null; isle.pal.dog.joy(0.8); await o.wait(0.6);
  await o.say('Strawberries! So sweet!', 'Strawberries. Small, warm from the sun, and sweeter than any I have ever bought.'); await o.say('Look, it makes baby plants! I take some home.', 'And look: long arms creep over the ground, and at every end sits a small new plant with its own roots. If I take a few of these, the forest will not even notice.'); hud.mentor.hide(); hear.scratch(); o.save({ berries: true }); o.spend(0.03); isle.film.release(1.1);
  o.think(o.by('Strawberries for my garden!', 'From today strawberries can grow in the garden too.'), 3);
}
