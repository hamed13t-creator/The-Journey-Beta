/** The island belongs to the player: days with a garden, a pier, a stream and a forest, and a boat that waits for whoever wants to know more. Everything is saved at once. */
import { boatSwims, finished, nextPart, storyOver, type ThirdPart } from '../firstday/day';
import * as THREE from 'three';
import { h } from '../game/dom';
import { loadBeasts } from '../island/beasts';
import { capModel } from '../island/gear';
import { loadPeople } from '../island/people';
import { sfx } from '../island/sfx';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { did, note } from '../story/tale';
import { DOORSTEP, PIER, type Spot2 } from '../terrain/places';
import { freeEvening } from './evening';
import { loadFree, once, saveFree, type Free } from './free';
import { job } from './gardening';
import { hensHere } from './life';
import { ABOARD, ANGLER, BANK, BEDS, BERRIES, BOAT, HOME_IN, NET_AT } from './places';
import { sitInBoat, visitHouse } from './visits';
import type { Aim, Wander, Zone } from './wander';
import { wish } from './wishes';
import { leave, visit, world, type OutCtx, type Stageful } from './world';

type Out = 'home' | 'shop' | 'tower' | 'story';
/** From this part of the day on, going in means supper and bed. */
const LATE = 0.75;
const BAY = { x: PIER.x + 1, z: PIER.z + 9 };

/** Day after day, for as long as somebody plays. `now` = the hero and the settings as they are today. The rest of the story waits at the boat; once she is on her way, it goes on until everybody is home again. */
export async function freeDays(now: () => OutCtx & { saveDay: (n: number) => void }, onOpen: (p: Stageful) => void): Promise<never> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); let f = loadFree(), from: [Spot2, Spot2] | null = null, play = false, fresh = false; const keep = (n: Free) => { f = n; saveFree(n); };
  for (;;) {
    const ctx = now(), part = nextPart(ctx);
    if (play || (part && part !== 'mend' && part !== 'mast' && part !== 'voyage')) {
      const { thirdDay } = await import('../thirdday'); await thirdDay(ctx, onOpen, part as ThirdPart); ctx.saveDay(ctx.day + 1);
      if (part === 'mend') keep({ ...f, time: Math.max(f.time, 0.7) }); if (part === 'home') keep({ ...f, time: 0, basket: { fish: 0, green: 0 } }); if (part === 'mast') keep({ ...f, time: Math.min(f.time, 0.5) }); from = part === 'mend' || part === 'mast' ? [BOAT, BAY] : null; play = false; fresh = part === 'home'; continue;
    }
    const to = await oneDay(ctx, onOpen, f, from, keep, fresh); fresh = false; from = null; play = to === 'story'; if (play) continue;
    if (to === 'shop' || to === 'tower') from = await visit(to, ctx, onOpen);
    else if (f.time < LATE && (await visitHouse(ctx, onOpen, true)) === 'out') from = [DOORSTEP, BAY];
    else { f = await freeEvening(now(), onOpen, f, keep); keep(f); }
  }
}

async function oneDay(ctx: OutCtx, onOpen: (p: Stageful) => void, start: Free, from: [Spot2, Spot2] | null, keep: (f: Free) => void, fresh: boolean): Promise<Out> {
  const { o, things, doors, doing, y } = await world(ctx, onOpen, start, keep), { isle } = o, patched = nextPart(ctx) === 'mast' && !did(ctx.tale(), 'letter'), swims = boatSwims(ctx), over = storyOver(ctx);
  if (from) o.stand(...from); else o.stand({ x: DOORSTEP.x + 1.8, z: DOORSTEP.z + 4.6 }, { x: PIER.x + 6, z: PIER.z + 20 }); isle.follow.cut();
  if (fresh) { const card = h('div.sc-later', 'Before the voyage'); o.hud.el.append(card); await o.wait(2.2); card.remove(); }
  hear.creak(0.9); if (from || did(ctx.tale(), 'cap')) { void o.hud.dim(false, 900); await o.wait(0.8); }
  if (!from) await morning(o, ctx);

  const zones = (): Zone[] => {
    const f = o.f, w = wish(f.wish), out: Zone[] = [...doors().map((d) => (d.id === 'home' && f.time > 0.95 ? { ...d, icon: '🏠', label: 'Home, for the night', y: d.y + 1, next: true } : d)), ...things(over ? w.id : '')];
    if (!swims) out.push({ id: 'mend', icon: '⛵', label: finished(ctx, 'mend') ? 'A new mast' : 'Repair the boat', shut: patched ? 'The tar must dry. Tomorrow the mast!' : undefined, x: BOAT.x + 1.6, y: y(BOAT, 2.2), z: BOAT.z + 1.5, stand: BOAT, near: 2.2, walk: 1.5, next: f.time < LATE && !patched });
    else out.push({ id: 'sail', icon: '⛵', label: over ? 'Into the boat' : 'Sail', x: ABOARD.x + 1.8, y: PIER.y + 1.9, z: ABOARD.z, stand: ABOARD, near: 1.2, walk: 0.5, next: !over && f.time < LATE });
    return out;
  };
  const goal = (): Aim | null => {
    const f = o.f, w = wish(f.wish), told = over && w.is(f), ripe = f.rows.findIndex((r) => job(r) === 'harvest'), free = f.rows.findIndex((r) => job(r) === 'sow'), at = (i: number): Spot2 => ({ x: BEDS[i].x + 0.2, z: BEDS[i].z - 0.95 });
    if (f.time > 0.95 || patched || (w.id !== 'come' && told)) return { icon: '🏠', text: 'Home, for the night', to: HOME_IN, hint: patched ? 'The tar must dry. Tomorrow the mast!' : 'Enough for today!' };
    if (!swims) return { icon: '⛵', text: finished(ctx, 'mend') ? 'A new mast' : 'The boat', to: BOAT, hint: 'The small lights are in the north. I need the boat!' };
    if (!over) return f.time < LATE ? { icon: '⛵', text: 'The sea waits', to: ABOARD, hint: 'The boat is ready!' } : { icon: '🌅', text: 'Tomorrow, with the sun', to: null, hint: 'Soon it is dark. Tomorrow we sail!' };
    if (w.id === 'fish') return { icon: w.icon, text: w.short, to: ANGLER, hint: 'On the pier there are fish!' };
    if (w.id === 'sow') return { icon: w.icon, text: w.short, to: at(Math.max(0, free)), hint: 'The old field is behind the fence!' };
    if (w.id === 'over') return { icon: w.icon, text: w.short, to: BANK, hint: 'The old bridge is broken!' };
    if (w.id === 'berries') return { icon: w.icon, text: w.short, to: { x: BERRIES.x - 1.4, z: BERRIES.z + 1.4 }, hint: 'Over my bridge, into the forest!' };
    if (w.id === 'nets') { const i = NET_AT.findIndex((_, k) => !f.nets.includes(k)); return { icon: w.icon, text: w.short, to: i < 0 ? null : NET_AT[i], hint: 'There are old nets on the beach!' }; }
    if (w.id === 'basket') { const i = ripe >= 0 ? ripe : free >= 0 ? free : 0; return { icon: w.icon, text: w.short, to: at(i), hint: ripe >= 0 ? 'Something is ripe!' : 'Plants need time. And water!' }; }
    return { icon: w.icon, text: w.short, to: null, hint: 'What do I do today?' };
  };

  for (;;) {
    const id = await o.choose(zones, goal);
    if (id === 'sail' && over) { await sitInBoat(o, { x: PIER.x - 0.4, z: ABOARD.z }); continue; }
    if (id === 'sail' && o.f.time >= LATE) { o.hint('Soon it is dark. Tomorrow!', 3); continue; }
    if (id === 'home' || id === 'shop' || id === 'tower' || id === 'mend' || id === 'sail') { o.save({}); hear.creak(1); await leave(o); return id === 'mend' || id === 'sail' ? 'story' : id; }
    await doing(id);
  }
}

/** Something lies on the doorstep: the cap that the sea took. Washed, dry, folded in a white cloth. */
async function theCap(o: Wander, ctx: OutCtx) {
  const { isle } = o, y = isle.ground.land(DOORSTEP.x, DOORSTEP.z) + 0.1, gift = new THREE.Group(), cloth = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.035, 0.34), new THREE.MeshStandardMaterial({ color: '#F1ECDD', roughness: 0.9 })), cap = capModel(); cloth.geometry.userData.own = true; cap.position.y = 0.09; gift.add(cloth, cap); gift.position.set(DOORSTEP.x + 0.5, y, DOORSTEP.z + 1.1); gift.rotation.y = 0.35; isle.scene.add(gift);
  o.stand({ x: DOORSTEP.x + 0.1, z: DOORSTEP.z + 0.3 }, gift.position); isle.pal.free = false; isle.pal.dog.put(gift.position.x + 0.8, gift.position.z + 0.6, -2, y - 0.1); void isle.film.shot({ eye: [gift.position.x + 1.7, y + 1.5, gift.position.z + 2.3], look: [gift.position.x - 0.3, y + 0.35, gift.position.z - 0.3], s: 0 }); void o.hud.dim(false, 900); await o.wait(1.6); hear.whine();
  await o.press('cap', '🧢', 'My cap!', async () => { isle.pose = 'pick'; hear.paper(); await o.wait(0.8); isle.pose = null; return true; }); gift.removeFromParent(); const look = { ...ctx.look, hat: ctx.look.hat === 'none' ? 'cap' : ctx.look.hat }; ctx.tell(note(ctx.tale(), 'cap')); ctx.wear(look); isle.hero.dress(look); sfx.badge();
  for (const a of [6, -6, 2]) { isle.hero.face(DOORSTEP.x + a, DOORSTEP.z + 7); await o.wait(1.1); } isle.pal.dog.joy(1.2); isle.pal.free = true; isle.film.release(1.2);
}
/** What one sees when the door opens. */
async function morning(o: Wander, ctx: OutCtx) {
  const f = o.f; if (!did(ctx.tale(), 'cap')) await theCap(o, ctx); hear.bark();
  if (!f.seen.includes('free')) { o.save(once(f, 'free')); return; }
  if (hensHere(f) && !f.seen.includes('hens')) { o.save(once(f, 'hens')); hear.cluck(5); }
}
