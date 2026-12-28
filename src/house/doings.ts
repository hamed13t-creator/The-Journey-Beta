/** What the hero can do in the house right now, and where. Pure: from the state of the night to a list of places. */
import { DOORSTEP, FURNITURE, HOUSE, PANE, BY_PANE, SEEN } from './plan';
import { nextTask, type Night, type Task } from './night';
import { blocks, THINGS, thing, type Light } from './gale';
import type { Thing } from '../story/tale';
import { DRIPS, POTS, drip, pot, type DripId, type PotId } from './leaks';

export interface Doing {
  id: string; icon: string; label: string;
  x: number; y: number; z: number;
  /** Where to stand (left out: next to the thing). */
  stand?: [number, number];
  /** This is what the story waits for: shown bigger when the player is quiet. */
  next?: boolean;
}
const BY_STOVE: [number, number] = [FURNITURE.stove.x + 1.0, FURNITURE.stove.z - 0.72], BY_BED: [number, number] = [FURNITURE.bedA.x - 0.8, FURNITURE.bedA.z + 0.2];
const TOP = FURNITURE.stove;
export const isHold = (h: Night['hand']): h is Light => h === 'stool' || h === 'broom' || h === 'rope' || h === 'wood';
export const isPot = (h: Night['hand']): h is PotId => h === 'saucepan' || h === 'stewpot' || h === 'bucket';
const where = (n: Night, p: PotId) => { const d = n.pots[p]; return d ? { x: drip(d).x, z: drip(d).z, y: 0.45 } : { x: pot(p).x, z: pot(p).z, y: p === 'saucepan' ? 1.05 : 0.5 }; };
const PLACE: Record<DripId, string> = { steady: 'in the kitchen', fast: "in the children's room", slow: "in the grandparents' room" };

/** Where the bag lies in the house, and where the boiled water gets cold: on the floor beside the window. */
export const BAG_AT = { x: -1.7, z: 3.12 }, COLD_AT = { x: -2.2, z: -3.62 };
/** `has`: what is in the bag tonight (nothing, when the sea has it). */
export interface Bag { has: Thing[]; clock: boolean }
export function doings(n: Night, bag: Bag): Doing[] {
  const out: Doing[] = [], task = nextTask(n), is = (...t: Task[]) => !!task && t.includes(task); if (n.beat !== 'needs') return out;
  const win = { x: PANE.x, y: 1.25, z: PANE.z, stand: BY_PANE, next: true }, handle = { x: DOORSTEP.x + 0.1, y: 1.1, z: HOUSE.d / 2 - 0.2, stand: [DOORSTEP.x + 0.1, DOORSTEP.z - 0.25] as [number, number], next: true };
  const own = bag.has.includes('rope'), sack = { x: BAG_AT.x, y: 0.75, z: BAG_AT.z, stand: [BAG_AT.x, BAG_AT.z - 0.6] as [number, number] };
  if (isHold(n.hand)) {
    const id = n.hand, t = thing(id), home = id === 'rope' && own ? sack : { x: t.x, y: t.y, z: t.z };
    if (!n.door) out.push({ id: `door:${id}`, icon: '🚪', label: id === 'rope' ? 'Tie the door shut' : id === 'wood' ? 'Push it under the door' : 'Push it under the handle of the door', ...handle, next: blocks(id) });
    if (n.window !== 'held' && n.seen) out.push({ id: `try:${id}`, icon: t.icon, label: id === 'rope' ? 'Tie the two handles together' : id === 'stool' ? 'Put it against the window' : 'Push it through both handles', ...win });
    out.push({ id: 'back', icon: '↩️', label: `Put ${id === 'rope' && own ? 'the rope' : t.name} back`, ...home }); return out;
  }
  if (isPot(n.hand)) {
    const under = new Set(Object.values(n.pots));
    for (const d of DRIPS) if (!under.has(d.id)) out.push({ id: `drip:${d.id}`, icon: '💧', label: 'Put it under this drip', x: d.x, y: 0.5, z: d.z, next: true });
    return out;
  }
  if (n.hand === 'mattress') return out;                          // it goes down wherever the hero stands
  if (n.hand === 'jug') return [{ id: 'cool:window', icon: '🏺', label: 'Put it on the floor beside the window', x: COLD_AT.x, y: 0.5, z: COLD_AT.z, stand: [COLD_AT.x, COLD_AT.z + 0.55], next: true }, { id: 'cool:stove', icon: '🏺', label: 'Put it beside the stove', x: TOP.x + 0.3, y: 1.1, z: TOP.z - 0.75, stand: BY_STOVE, next: true }];
  if (n.hand === 'kettle') {
    if (n.kettle === 'empty') { for (const p of POTS) if (n.pots[p.id]) { const w = where(n, p.id); out.push({ id: `fill:${p.id}`, icon: '🫖', label: 'Fill it with rain water', ...w, next: true }); } }
    else out.push({ id: 'kettle:back', icon: '♨️', label: 'Put the kettle on the stove', x: TOP.x, y: 1.35, z: TOP.z, stand: BY_STOVE, next: true });
    return out;
  }
  if (n.bed) out.push({ id: 'sleep', icon: '🌙', label: 'Go to sleep', x: n.bed[0], y: 0.6, z: n.bed[1], next: !task });
  const table = { x: FURNITURE.table.x, y: 0.95, z: FURNITURE.table.z, stand: [FURNITURE.table.x + 0.4, FURNITURE.table.z - 0.8] as [number, number], next: true };
  if (n.window !== 'held' && !n.seen) out.push({ id: 'shut', icon: '🪟', label: 'Shut the window', ...win, next: n.door });
  if (!n.door || (n.window !== 'held' && n.seen)) for (const t of THINGS) if (t.id !== n.block && !(t.id === 'rope' && own)) out.push({ id: `hold:${t.id}`, icon: t.icon, label: `Take ${t.name}`, x: t.x, y: t.y, z: t.z, next: !n.tried.includes(t.id) });
  if (!n.door && n.by !== 'table') out.push({ id: 'door:table', icon: '🍽️', label: 'Push the table against the door', ...table });
  else if (n.window !== 'held' && n.seen) { if (n.block !== 'table') out.push({ id: 'try:table', icon: '🍽️', label: 'Push the table against the window', ...table }); if (bag.has.includes('hammer')) out.push({ id: 'try:nails', icon: '🔨', label: 'Nail boards over the window', ...win }); }
  if (bag.has.length) out.push({ id: 'bag', icon: '🎒', label: 'Look into the bag', ...sack });
  for (const p of POTS) { const placed = !!n.pots[p.id]; out.push({ id: `pot:${p.id}`, icon: '🪣', label: placed ? `Move the ${p.name}` : `Take the ${p.name}`, ...where(n, p.id), next: !placed && is('pots') }); }
  if (!bag.clock) out.push({ id: 'clock', icon: '🕰️', label: 'Look at the clock', ...SEEN.clock });
  if (is('fire')) out.push({ id: 'stove', icon: '🔥', label: 'Make a fire', x: TOP.x + 0.4, y: 1.0, z: TOP.z, stand: BY_STOVE, next: true });
  if (is('fill')) out.push({ id: 'kettle', icon: '🫖', label: 'Take the kettle', x: TOP.x, y: 1.35, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('boil')) out.push({ id: 'boil', icon: '♨️', label: 'Boil the water', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('pour')) out.push({ id: 'pour', icon: '🏺', label: 'Pour water into the jug', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (n.jug && !n.drunk) out.push({ id: 'drink', icon: '🥛', label: 'Drink, and share it', x: COLD_AT.x, y: 0.6, z: COLD_AT.z, stand: [COLD_AT.x, COLD_AT.z + 0.55], next: is('drink') });
  if (n.jug && n.cut === 'open') out.push({ id: 'rinse', icon: '🩸', label: 'Wash the cut finger', x: COLD_AT.x + 0.5, y: 0.6, z: COLD_AT.z, stand: [COLD_AT.x + 0.4, COLD_AT.z + 0.55] });
  if (!n.eaten && !n.lentils) out.push({ id: 'shelf', icon: '🫙', label: 'Look for food on the shelf', x: FURNITURE.shelf.x + 0.3, y: 1.3, z: FURNITURE.shelf.z + 0.15, stand: [FURNITURE.shelf.x + 0.2, -2.95], next: is('shelf') });
  if (is('cook')) out.push({ id: 'cook', icon: '🍲', label: 'Cook the lentils in the hot water', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (!n.bed) out.push({ id: 'mattress', icon: '🛏️', label: 'Take the mattress', ...(n.left ? { x: n.left[0], y: 0.5, z: n.left[1] } : { x: FURNITURE.bedA.x, y: 0.85, z: FURNITURE.bedA.z, stand: BY_BED }), next: is('mattress') });
  return out;
}

/** What the hero thinks when nobody does anything for a while. The radio only crackles in this storm. */
export function nudge(n: Night, dog: string, bag: Bag): { x: number; z: number; think: string; radio: string } | null {
  const next = doings(n, bag).find((d) => d.next); if (!next && n.hand !== 'mattress') return null;
  const at = next ? { x: next.stand?.[0] ?? next.x, z: next.stand?.[1] ?? next.z } : { x: -3.1, z: 0.9 };
  const T: Record<string, string> = {
    hold: n.door ? 'It opens when its two halves move apart. What keeps two things together?' : 'The lock is gone. What can stand in the way of a door?', shut: 'And now the window.', try: 'Will this hold it? Trying costs nothing.', door: 'The door has no lock any more. What can hold it?',
    pot: 'It rains into the house. What can catch the water?', drip: 'Where do the drops fall? I can hear them.', stove: `${dog} is shaking. We need a fire. Thin things burn first.`, mattress: 'I need something soft to sleep on.', kettle: 'I am thirsty. But is rain from an old roof clean?', fill: 'The pots catch rain water. I can use that.',
    boil: 'Hot is not enough. It has to boil.', pour: 'The water is safe now. And much too hot to drink.', cool: 'Where in this house does water get cold?', drink: 'Water. Clean water.', shelf: 'They lived here all winter. There must be food.', cook: 'Lentils, and a hot stove. I can do that.', sleep: 'My eyes are closing.',
  };
  return { ...at, think: bag.has.includes('book') ? `The book says: ${BOOK[nextTask(n) ?? 'sleep']}` : next ? T[next.id.split(':')[0]] : 'Where is it dry, and near the fire?', radio: 'Krrrr... krrrrrr...' };
}
/** Who packed a book does not have to guess. */
export const BOOK: Record<Task | 'sleep', string> = {
  door: '"In a storm, shut the doors first. Put something heavy in front, or a wedge under it."', window: '"Two halves of a window need something strong through both handles, or something heavy before them."', pots: '"Count the drops. The quickest one needs the biggest pot."',
  fire: '"Grass lights sticks, and sticks light a dry log. Never a wet one."', fill: '"Rain water is not clean yet. Fill the kettle and boil it."', boil: '"Big bubbles, one whole minute. Then it is safe."', pour: '"Put the drinking water in a cold place. Cook with the rest while it is hot."', drink: '"Drink before you are thirsty."',
  shelf: '"Dry food in a closed jar keeps for years. A round lid means: keep away."', cook: '"One cup of lentils, three cups of water."', mattress: '"Sleep dry, and near the fire."', sleep: '"A good night is half of the next day."',
};
export const placeName = (d: DripId) => PLACE[d];
