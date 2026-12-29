/** The new island with everything one can do on it, for the days of the story and for the free days after it. */
import * as THREE from 'three';
import { finished, litTheLamp } from '../firstday/day';
import { FRONT, GATE, SILL, BENCH, out as outside } from '../firstday/places';
import type { HouseCtx } from '../house/houseplay';
import { loadBeasts } from '../island/beasts';
import { BOX, CYL, M, add, bake, grp } from '../island/kit';
import { backpack } from '../island/gear';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { THINGS, did, note } from '../story/tale';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import type { Armful } from '../firstday/things';
import type { Hour } from '../terrain/mood';
import { DOORSTEP, PIER, type Spot2 } from '../terrain/places';
import type { RoamCtx } from '../terrain/roam';
import { Beds, wildBerries } from './beds';
import { buildBridge } from './bridging';
import { goFishing } from './fishing';
import { loadFree, saveFree, type Free } from './free';
import { ROWS } from './garden';
import { JOBS, job, workOn } from './gardening';
import { Life } from './life';
import { ANGLER, BANK, BEDS, BERRIES, BOAT, HOME_IN, NET_AT, SEAL, SHOP_IN } from './places';
import { Nets, Seal, takeNet } from './seal';
import { visitHouse, visitWorkshop } from './visits';
import { Wander, type Zone } from './wander';

export type OutCtx = RoamCtx & HouseCtx & { day: number };
export interface Stageful { hud: Wander['hud']; end(): void }
/** What was in the bag, where the waves have left it. */
const LOST: Spot2 = { x: -31.5, z: 94.2 };
function washedUp(): THREE.Group { const g = grp(), p = backpack(); p.position.y = 0.16; p.rotation.set(Math.PI / 2 - 0.15, 0, 0.7); g.add(p); const l = grp(); add(CYL(0.02, 0.02, 0.9, 6), M('#C9B283'), -0.5, 0.04, 0.3, l).rotation.set(0, 0.8, Math.PI / 2); add(BOX(0.2, 0.05, 0.28), M('#3E6E8E'), 0.15, 0.04, 0.6, l).rotation.y = 0.4; g.add(bake(l)); return g; }

/** `still`: the hour of the story (null = the day goes by). Until somebody has forced the door of the tower, the stone lies in front of it. */
export async function world(ctx: OutCtx, onOpen: (p: Stageful) => void, start: Free, keep: (f: Free) => void, still: Hour | null = null) {
  const at = { day: ctx.day, tale: ctx.tale() }, lit = litTheLamp(at), isle = new OpenIsland(await loadIsland(), ctx.look, { lit, dry: finished(at, 'roof'), wet: finished(at, 'water') }), o = new Wander(ctx, isle, start, keep, still, finished(at, 'way')), g = isle.ground, beds = new Beds(g), nets = new Nets(g, start.nets), seal = new Seal(), life = new Life(g, start), S = isle.scene, tick = o.onTick; onOpen(o); await o.hud.dim(true, 0);
  if (start.bridge) isle.buildings.addBridge(); S.add(beds.group, nets.group, seal.obj, life.group, wildBerries(g, BERRIES.x, BERRIES.z)); start.rows.forEach((r, i) => beds.show(i, r)); if (lit) isle.buildings.light.renew(); isle.buildings.push(1); seal.obj.visible = start.seen.includes('seal'); seal.obj.position.set(SEAL.x, g.land(SEAL.x, SEAL.z), SEAL.z); seal.obj.rotation.y = 0.9;
  o.onTick = (dt) => { tick(dt); life.update(dt, o.clock, isle.body.x, isle.body.z); if (seal.obj.visible) { const b = isle.body, a = Math.atan2(b.x - seal.obj.position.x, b.z - seal.obj.position.z) - seal.obj.rotation.y; seal.look = Math.hypot(b.x - seal.obj.position.x, b.z - seal.obj.position.z) < 16 ? Math.atan2(Math.sin(a), Math.cos(a)) : 0; seal.update(o.clock); } };
  const y = (p: Spot2, up: number) => g.land(p.x, p.z) + up, lost = () => at.tale.boat !== 'safe' && ctx.tale().pack.length > 0 && !did(ctx.tale(), 'finds'), bag = washedUp(); bag.position.set(LOST.x, y(LOST, 0), LOST.z); bag.visible = lost(); S.add(bag); const T = o.at(0, 0, FRONT + 6), tower: Spot2 = { x: T.x, z: T.z };
  /** Everything that can be done on any day; the thing that somebody wishes for has a brighter sign. */
  const things = (wished = ''): Zone[] => {
    const f = o.f, out: Zone[] = [{ id: 'fish', icon: '🎣', label: 'Fish from the pier', x: ANGLER.x, y: PIER.y + 1.7, z: ANGLER.z + 0.7, stand: ANGLER, near: 1.6, far: 45, next: wished === 'fish' },
      ...BEDS.map((b, i) => { const j = JOBS[job(f.rows[i])]; return { id: `row${i}`, ...j, x: b.x, y: beds.mid(i).y + (f.rows[i].crop ? 1.05 : 0.6), z: b.z, stand: { x: b.x + 0.2, z: b.z - 0.95 }, near: 1.4, far: job(f.rows[i]) === 'look' ? 4 : 22, next: wished === 'sow' && !i }; })];
    if (lost()) out.push({ id: 'lost', icon: '🎒', label: 'My things!', x: LOST.x, y: y(LOST, 0.9), z: LOST.z, stand: { x: LOST.x + 0.4, z: LOST.z - 1.1 }, near: 1.7, far: 60 });
    if (!f.bridge) out.push({ id: 'bridge', icon: '🌉', label: 'Look at the stream', x: BANK.x + 1.6, y: y(BANK, 1.7), z: BANK.z - 1.6, stand: BANK, near: 2.6, far: 40, next: wished === 'over' });
    if (!f.berries && f.bridge) out.push({ id: 'berries', icon: '🍓', label: 'Red berries!', x: BERRIES.x, y: y(BERRIES, 0.8), z: BERRIES.z, stand: { x: BERRIES.x - 1.4, z: BERRIES.z + 1.4 }, near: 2.4, far: 22, next: wished === 'berries' });
    NET_AT.forEach((p, i) => { if (!f.nets.includes(i)) out.push({ id: `net${i}`, icon: '🕸️', label: 'Pull out the old net', x: p.x, y: y(p, 0.75), z: p.z, stand: p, near: 1.6, far: 16, next: wished === 'nets' && i === [0, 1, 2, 3, 4].find((k) => !f.nets.includes(k)) }); });
    return out;
  };
  /** The open doors of the island. `shut`: why the hero does not go in just now. */
  const doors = (shut?: [string, string]): Zone[] => { const door = (id: string, label: string, p: Spot2, walk: number, no?: [string, string]): Zone => ({ id, icon: '🚪', label, x: p.x, y: y(p, 1.5), z: p.z, stand: p, near: walk + 0.7, walk, shut: shut ?? no });
    return [door('home', 'Go in', HOME_IN, 0.7), door('shop', 'Into the workshop', SHOP_IN, 1.4), door('tower', 'Into the tower', SILL, 0.9, finished(at, 'stairs') ? undefined : ['The stairs are broken. First the workshop!', 'Four steps are missing in there. First the workshop.'])]; };
  const doing = async (id: string) => { if (id === 'fish') await goFishing(o); else if (id === 'lost') await finds(o, bag); else if (id === 'bridge') await buildBridge(o); else if (id.startsWith('row')) await workOn(o, beds, Math.min(ROWS - 1, +id.slice(3))); else if (id.startsWith('net')) await takeNet(o, nets, seal, +id.slice(3)); else if (id === 'berries') await berries(o); };
  return { o, things, doors, doing, tower, y };
}

/** Something that the story wants out there. Until the player does it, the rest of the island is open as on every other day. */
export interface Errand { id: string; icon: string; /** The sign over the place, and the words at the top of the screen. */ label: string; text: string; hint: [string, string]; to: Spot2; /** So high over the ground floats the sign. */ up: number; near?: number; /** Walking there is enough, so near (metres). */ walk?: number; hour: Hour; from: Spot2; look: Spot2; /** Words when the picture opens. */ says?: [string, string]; carry?: Armful; /** The old wheel has fallen into the well, and no new one hangs there yet. */ bare?: boolean; /** Another place where the story can go on today. */ or?: Pick<Errand, 'id' | 'icon' | 'label' | 'to' | 'up' | 'near' | 'walk'>; /** Nobody goes in anywhere else meanwhile: why. */ shut?: [string, string]; air?: Parameters<Wander['hud']['air']['set']>[0]; begin?: (o: Wander) => unknown }
/** Into one of the houses and out again, and where the hero stands then: the place, and what lies ahead. */
export async function visit(id: string, ctx: OutCtx, onOpen: (p: Stageful) => void): Promise<[Spot2, Spot2]> {
  if (id === 'shop') { await visitWorkshop(ctx, onOpen); return [BENCH, { x: BENCH.x + 4, z: BENCH.z + 20 }]; }
  if (id === 'tower') { const { visitTower } = await import('../repairs/tower/visit'); await visitTower(ctx, onOpen, litTheLamp({ day: ctx.day, tale: ctx.tale() })); return [GATE, outside(0, FRONT + 60)]; }
  await visitHouse(ctx, onOpen, false); return [DOORSTEP, { x: PIER.x, z: PIER.z }];
}
export async function errand(ctx: OutCtx, onOpen: (p: Stageful) => void, e: Errand): Promise<Wander & { took: string }> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); const shut: [string, string] | undefined = e.shut ?? (e.carry ? ['My arms are full!', 'Not with my arms full of wood.'] : undefined);
  for (let first = true, from = e.from, ahead = e.look; ; first = false) {
    const { o, things, doors, doing, y } = await world(ctx, onOpen, loadFree(), saveFree, e.hour), { boat } = ctx.tale();
    o.stand(from, ahead); o.isle.follow.cut(); o.hud.air.set(e.air ?? { birds: 0.7, wind: 0.15, sea: 0.35 }); if (e.carry) o.carry(e.carry); if (e.bare) o.isle.buildings.hang(null); if (first && e.begin) await e.begin(o); void o.hud.dim(false, 900); if (first && e.says) o.think(o.by(...e.says), 4);
    const place = (q: NonNullable<Errand['or']>): Zone => ({ id: q.id, icon: q.icon, label: q.label, x: q.to.x, y: y(q.to, q.up), z: q.to.z, stand: q.to, near: q.near ?? 1.8, walk: q.walk }), goals = [{ ...place(e), next: true }, ...(e.or ? [place(e.or)] : [])];
    const wreck: Zone = { id: 'boat', icon: '⛵', label: 'My boat', x: BOAT.x, y: y(BOAT, 1.5), z: BOAT.z, stand: BOAT, walk: 1.8, shut: boat === 'safe' ? ['Sleep, little boat! I come back.', 'She sleeps on the sand. Not today.'] : ['My poor boat!', 'My poor boat. She needs wood, tools and a whole day. First the light.'] };
    const open = [...doors(shut).filter((d) => !goals.some((q) => q.walk && Math.hypot(q.stand.x - d.stand.x, q.stand.z - d.stand.z) < 4)), wreck];
    let id = ''; while (!open.some((d) => d.id === id)) { id = await o.choose(() => (e.carry ? [...goals, ...open] : [...goals, ...open, ...things()]), () => ({ icon: e.icon, text: e.text, to: e.to, hint: o.by(...e.hint) })); if (goals.some((q) => q.id === id)) { o.hud.mentor.hide(); return Object.assign(o, { took: id }); } if (!open.some((d) => d.id === id)) await doing(id); }
    await leave(o); [from, ahead] = await visit(id, ctx, onOpen);
  }
}
/** The picture goes dark, and the next one may begin. */
export async function leave(o: Wander) { o.hud.mentor.hide(); await o.hud.dim(true, 600); o.end(); }

async function finds(o: Wander, bag: THREE.Object3D) {
  const { isle, hud, ctx } = o, pack = ctx.tale().pack, names = THINGS.filter((t) => pack.includes(t.id)); isle.hero.face(LOST.x, LOST.z); isle.pose = 'pick'; await o.wait(0.8); hear.splash(); bag.visible = false; isle.hero.pack(true); for (const t of names) { hud.word(t.icon, isle.eyes.setY(isle.eyes.y + 0.4), { ms: 500 }); hear.drop('wood', 0.4); await o.wait(0.3); } isle.pose = null; isle.pal.dog.joy();
  ctx.tell(note(ctx.tale(), 'finds')); await o.say('My things! The sea gives them back.', `The sea has taken my bag, and now it gives it back. ${names.map((t) => t.name).join(', ')}. All of it a little salty.`); if (pack.includes('book')) await o.say('My book is wet. "Safe sailing"! Haha.', '"Safe Sailing for Beginners." Very funny, sea.'); hud.mentor.hide();
}
async function berries(o: Wander) {
  const { isle, hud } = o; isle.hero.face(BERRIES.x, BERRIES.z); const b = isle.body; void isle.film.shot({ eye: [b.x - 1.6, b.y + 1.7, b.z + 2.4], look: [BERRIES.x, isle.ground.land(BERRIES.x, BERRIES.z) + 0.15, BERRIES.z], s: 1.2 }); isle.pose = 'pick'; await o.wait(1.1); hear.munch(); hud.word('mmmh!', isle.eyes, { big: true }); isle.pose = null; isle.pal.dog.joy(0.8); await o.wait(0.6);
  await o.say('Strawberries! So sweet!', 'Strawberries. Small, warm from the sun, and sweeter than any I have ever bought.'); await o.say('Look, it makes baby plants! I take some home.', 'And look: long arms creep over the ground, and at every end sits a small new plant with its own roots. If I take a few of these, the forest will not even notice.'); hud.mentor.hide(); hear.scratch(); o.save({ berries: true }); o.spend(0.03); isle.film.release(1.1);
  o.think(o.by('Strawberries for my garden!', 'From today strawberries can grow in the garden too.'), 3);
}
