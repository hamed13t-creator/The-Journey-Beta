/** The island belongs to the player: days with a garden, a pier, a stream and a forest, and a boat that waits for whoever wants to know more. Everything is saved at once. */
import { boatSwims, nextPart, storyOver, type ThirdPart } from '../firstday/day';
import { h } from '../game/dom';
import { goDown } from '../house/cellarplay';
import { indoors } from '../house/indoors';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { choose } from '../stage/hands';
import { loadNature } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { did, note } from '../story/tale';
import { DOOR_AT, DOORSTEP, LIGHTHOUSE_AT, PIER, type Spot2 } from '../terrain/places';
import { freeEvening } from './evening';
import { loadFree, once, saveFree, type Free } from './free';
import { job } from './gardening';
import { hensHere } from './life';
import { ANGLER, BANK, BEDS, BERRIES, NET_AT } from './places';
import type { Aim, Wander, Zone } from './wander';
import { wish } from './wishes';
import { leave, world, type OutCtx, type Stageful } from './world';

type Out = 'home' | 'tower' | 'cellar' | 'story';
/** Where the boat lies, and where the hero steps into her. */
const BOAT: Spot2 = { x: -23.6, z: 94.6 }, ABOARD: Spot2 = { x: -25.5, z: 104.2 };

/** Day after day, for as long as somebody plays. `now` = the hero and the settings as they are today. The rest of the story waits at the boat; once she is on her way, it goes on until everybody is home again. */
export async function freeDays(now: () => OutCtx & { saveDay: (n: number) => void }, onOpen: (p: Stageful) => void): Promise<never> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts(), loadNature()]); let f = loadFree(), from: Out = 'home', play = false, fresh = false; const keep = (n: Free) => { f = n; saveFree(n); };
  for (;;) {
    const ctx = now(), part = nextPart({ day: ctx.day, tale: ctx.tale() });
    if (play || (part && part !== 'mend' && part !== 'voyage')) {
      const { thirdDay } = await import('../thirdday'); await thirdDay(ctx, onOpen, part as ThirdPart); ctx.saveDay(ctx.day + 1);
      if (part === 'mend') keep({ ...f, time: Math.max(f.time, 0.7) }); if (part === 'home') keep({ ...f, time: 0, basket: { fish: 0, green: 0 } }); from = part === 'mend' ? 'story' : 'home'; play = false; fresh = part === 'home'; continue;
    }
    const to = await oneDay(ctx, onOpen, f, from, keep, fresh); fresh = false; from = to; play = to === 'story';
    if (to === 'home') { f = await freeEvening(now(), onOpen, f, keep); keep(f); }
    else if (to === 'tower') { const { visitTower } = await import('../repairs/tower/visit'); await visitTower(ctx, onOpen, true); }
    else if (to === 'cellar') { const { p } = await indoors(ctx, onOpen, { hour: 'morning', dry: true, open: true }); await goDown(p, true, true); p.end(); }
  }
}

async function oneDay(ctx: OutCtx, onOpen: (p: Stageful) => void, start: Free, from: Out, keep: (f: Free) => void, fresh: boolean): Promise<Out> {
  const { o, things, doing, tower, y } = await world(ctx, onOpen, start, keep), { isle } = o, at = { day: ctx.day, tale: ctx.tale() }, swims = boatSwims(at), over = storyOver(at);
  if (from === 'tower') o.stand(tower, { x: LIGHTHOUSE_AT.x + 60, z: LIGHTHOUSE_AT.z }); else if (from === 'story') o.stand(BOAT, { x: PIER.x + 1, z: PIER.z + 9 }); else o.stand({ x: DOORSTEP.x + 1.8, z: DOORSTEP.z + 4.6 }, { x: PIER.x + 6, z: PIER.z + 20 }); isle.follow.cut();
  if (fresh) { const card = h('div.sc-later', o.by('Before the voyage', 'The days before the voyage')); o.hud.el.append(card); await o.wait(2.2); card.remove(); }
  hear.creak(0.9); void o.hud.dim(false, 900); await o.wait(0.8);
  if (from === 'home') await morning(o, over);

  const zones = (): Zone[] => {
    const f = o.f, w = wish(f.wish), out: Zone[] = [
      { id: 'home', icon: '🏠', label: f.time > 0.75 ? 'Home, for the night' : 'Go in', x: DOOR_AT.x, y: y(DOOR_AT, 2.5), z: DOOR_AT.z, stand: DOORSTEP, near: 1.5, next: f.time > 0.95 },
      { id: 'tower', icon: '🗼', label: 'Climb the tower', x: tower.x, y: y(tower, 2.6), z: tower.z, stand: tower, near: 2.4 }, ...things(over ? w.id : '')];
    if (!swims) out.push({ id: 'mend', icon: '⛵', label: at.tale.boat === 'safe' ? 'Push the boat into the sea' : 'Repair the boat', x: BOAT.x + 1.6, y: y(BOAT, 2.2), z: BOAT.z + 1.5, stand: BOAT, near: 2.2, far: 80, next: f.time < 0.75 });
    else if (!over) out.push({ id: 'sail', icon: '⛵', label: 'Sail', x: ABOARD.x + 1.8, y: PIER.y + 1.9, z: ABOARD.z, stand: ABOARD, near: 1.5, far: 80, next: f.time < 0.75 });
    return out;
  };
  const goal = (): Aim | null => {
    const f = o.f, w = wish(f.wish), told = over && w.is(f), ripe = f.rows.findIndex((r) => job(r) === 'harvest'), free = f.rows.findIndex((r) => job(r) === 'sow'), at = (i: number): Spot2 => ({ x: BEDS[i].x + 0.2, z: BEDS[i].z - 0.95 });
    if (f.time > 0.95 || (w.id !== 'come' && told)) return { icon: '🏠', text: told ? o.by('Tell it at home!', 'Home, and tell them') : 'Home, for the night', to: DOORSTEP, hint: told ? o.by('They must hear that!', 'That is something for the radio tonight.') : o.by('It is getting dark.', 'The sun goes down. Supper, and the radio.') };
    if (!swims) return { icon: '⛵', text: 'The boat', to: BOAT, hint: o.by('The little stars are in the north. I need the boat!', 'Something answered the light, behind the mountains. On foot I do not get there. By sea I do.') };
    if (!over) return f.time < 0.75 ? { icon: '⛵', text: 'The sea waits', to: ABOARD, hint: o.by('The boat is ready!', 'The boat is ready. I only have to want it.') } : { icon: '🌅', text: 'Tomorrow, with the sun', to: null, hint: o.by('Soon it is dark. Tomorrow we sail!', 'Nobody sails around an island in the dark. Tomorrow. There is still time for a fish.') };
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
    if (id === 'home') { const early = o.f.time < 0.75, a = early ? await choose(o, 'hero', o.by('Is the day over already?', 'It is still light outside. Do I stay in?'), [{ id: 'home' as const, icon: '🌙', name: 'Supper and bed' }, { id: 'cellar' as const, icon: '🪜', name: 'Down into the basement' }, { id: 'out' as const, icon: '☀️', name: 'Out again' }]) : 'home'; o.hud.mentor.hide(); if (a === 'out') continue; o.save({}); hear.creak(1); await leave(o); return a; }
    if (id === 'sail' && o.f.time >= 0.75) { o.think(o.by('Soon it is dark. Tomorrow!', 'Nobody sails around an island in the dark. Tomorrow.'), 3); continue; }
    if (id === 'tower' || id === 'mend' || id === 'sail') { o.save({}); hear.creak(1); await leave(o); return id === 'tower' ? 'tower' : 'story'; }
    await doing(id);
  }
}

/** What one sees and thinks when the door opens. */
async function morning(o: Wander, over: boolean) {
  const f = o.f, t = o.ctx.tale(), ripe = f.rows.some((r) => job(r) === 'harvest'); hear.bark();
  if (!f.seen.includes('free')) { o.save(once(f, 'free')); o.think(o.by(`Today is our day, ${o.ctx.dog}! Where do we go?`, `The light burns, and nobody waits for me. The whole island, and a whole day. Where to, ${o.ctx.dog}?`), 4.5); return; }
  if (did(t, 'adamtold') && !did(t, 'cap')) { o.ctx.tell(note(t, 'cap')); o.isle.pal.dog.joy(1.4); await o.say('My cap! It is clean and folded.', 'On the doorstep lies my cap. The one that the great wave took. Washed, dried, and folded.'); await o.say('A thief who brings things back?', 'A thief who brings things back. I don\'t like it. ... Nice folding, though.'); o.hud.mentor.hide(); return; }
  if (hensHere(f) && !f.seen.includes('hens')) { o.save(once(f, 'hens')); hear.cluck(5); o.think(o.by('Hens! They came over my bridge!', 'Hens! They must have lived in the forest all these years. And who has shown them the way over the stream? I have.'), 5); return; }
  o.think(ripe ? o.by('Something is ripe in the garden!', 'I can smell it from here: something is ripe in the garden.') : f.rows.some((r) => r.crop && r.wet > 0.4) ? o.by('It has rained. The plants like that!', 'It has rained. Everything shines, and somebody has watered my garden for me.') : o.by('A new day!', `${over ? 'Two weeks' : 'Some days'} of sun and wind. What has grown, and who has come?`), 4);
}
