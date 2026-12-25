/** What the hero can do in the house right now, and where. Pure: from the state of the night to a list of places. */
import { CARPET, FURNITURE, HATCH, PANE, BY_PANE } from './plan';
import { allMet, nextTask, type Night, type Task } from './night';
import { THINGS, thing, type Hold } from './gale';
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
export const isHold = (h: Night['hand']): h is Hold => h === 'stool' || h === 'broom' || h === 'rope';
export const isPot = (h: Night['hand']): h is PotId => h === 'saucepan' || h === 'stewpot' || h === 'bucket';
const where = (n: Night, p: PotId) => { const d = n.pots[p]; return d ? { x: drip(d).x, z: drip(d).z, y: 0.45 } : { x: pot(p).x, z: pot(p).z, y: p === 'saucepan' ? 1.05 : 0.5 }; };
const PLACE: Record<DripId, string> = { steady: 'in the kitchen', fast: "in the children's room", slow: "in the grandparents' room" };

/** `young`: fewer things to choose from. */
export function doings(n: Night, young = false): Doing[] {
  const out: Doing[] = [], task = nextTask(n), is = (...t: Task[]) => !!task && t.includes(task); if (n.beat !== 'needs') return out;
  const win = { x: PANE.x, y: 1.25, z: PANE.z, stand: BY_PANE, next: true };
  if (isHold(n.hand)) return [{ id: `try:${n.hand}`, icon: thing(n.hand).icon, label: n.hand === 'rope' ? 'Tie the two handles together' : n.hand === 'broom' ? 'Push it through both handles' : 'Put it against the window', ...win }];
  if (isPot(n.hand)) {
    const under = new Set(Object.values(n.pots));
    for (const d of DRIPS) if (!under.has(d.id)) out.push({ id: `drip:${d.id}`, icon: '💧', label: 'Put it under this drip', x: d.x, y: 0.5, z: d.z, next: true });
    return out;
  }
  if (n.hand === 'mattress') return out;                          // it goes down wherever the hero stands
  if (n.hand === 'kettle') {
    if (n.kettle === 'empty') { for (const p of POTS) if (n.pots[p.id]) { const w = where(n, p.id); out.push({ id: `fill:${p.id}`, icon: '🫖', label: 'Fill it with rain water', ...w, next: true }); } }
    else out.push({ id: 'kettle:back', icon: '♨️', label: 'Put the kettle on the stove', x: TOP.x, y: 1.35, z: TOP.z, stand: BY_STOVE, next: true });
    return out;
  }
  if (allMet(n)) return n.bed ? [{ id: 'sleep', icon: '🌙', label: 'Go to sleep', x: n.bed[0], y: 0.6, z: n.bed[1], next: true }] : out;
  if (is('window')) {
    if (n.window === 'loose') return [{ id: 'window', icon: '🪟', label: 'Close the window', ...win }];
    return THINGS.filter((t) => !n.tried.includes(t.id) && !(young && t.older)).map((t) => ({ id: `hold:${t.id}`, icon: t.icon, label: `Take ${t.name}`, x: t.x, y: t.y, z: t.z, next: true }));
  }
  for (const p of POTS) { const placed = !!n.pots[p.id]; out.push({ id: `pot:${p.id}`, icon: '🪣', label: placed ? `Move the ${p.name}` : `Take the ${p.name}`, ...where(n, p.id), next: !placed && is('pots') }); }
  if (is('fire')) out.push({ id: 'stove', icon: '🔥', label: 'Make a fire', x: TOP.x + 0.4, y: 1.0, z: TOP.z, stand: BY_STOVE, next: true });
  if (is('fill')) out.push({ id: 'kettle', icon: '🫖', label: 'Take the kettle', x: TOP.x, y: 1.35, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('boil')) out.push({ id: 'boil', icon: '♨️', label: 'Boil the water', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('drink')) out.push({ id: 'drink', icon: '🥛', label: 'Drink, and share it', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('store')) out.push(n.below === 'carpet' ? { id: 'carpet', icon: '🐾', label: 'Look under the carpet', x: CARPET.x + CARPET.w / 2 - 0.15, y: 0.35, z: CARPET.z, stand: [CARPET.x + CARPET.w / 2 + 0.25, CARPET.z], next: true }
    : { id: 'hatch', icon: '🪜', label: n.below === 'open' ? 'Go down to the store' : 'Pull the ring', x: HATCH.x + 0.3, y: 0.35, z: HATCH.z, stand: [HATCH.x + 0.85, HATCH.z], next: true });
  if (is('cook')) out.push({ id: 'cook', icon: '🍲', label: 'Cook the lentils', x: TOP.x, y: 1.4, z: TOP.z - 0.1, stand: BY_STOVE, next: true });
  if (is('mattress')) out.push({ id: 'mattress', icon: '🛏️', label: 'Take the mattress', ...(n.left ? { x: n.left[0], y: 0.5, z: n.left[1] } : { x: FURNITURE.bedA.x, y: 0.85, z: FURNITURE.bedA.z, stand: BY_BED }), next: true });
  return out;
}

/** What the hero thinks when nobody does anything for a while, and what Mira says on the radio after that. */
export function nudge(n: Night, dog: string, young = false): { x: number; z: number; think: string; radio: string } | null {
  const next = doings(n, young).find((d) => d.next); if (!next && n.hand !== 'mattress') return null;
  const at = next ? { x: next.stand?.[0] ?? next.x, z: next.stand?.[1] ?? next.z } : { x: -3.1, z: 0.9 };
  const T: Record<string, [string, string]> = {
    window: ['The whole storm comes in through that window.', 'Shut the window first, dear. No fire burns in the wind.'],
    hold: ['Something has to hold the window. What lies around here?', 'It opens when its two halves move apart. What keeps two things together?'],
    try: ['Will this hold it? I try.', 'Try it! Trying costs nothing.'],
    pot: ['It rains into the house. What can catch the water?', 'Our pots are still somewhere in the kitchen. Look around!'],
    drip: ['Where do the drops fall? I can hear them.', 'Put it right under the drops, dear.'],
    stove: [`${dog} is shaking. We need a fire.`, 'Thin things burn first. Big logs come later.'],
    mattress: ['I need something soft to sleep on.', "There is an old mattress in the children's room."],
    kettle: ['I am thirsty. But is rain from an old roof clean?', 'Never drink it before it has boiled, dear. The kettle is on the stove.'],
    fill: ['The pots catch rain water. I can use that.', 'Hold the kettle over one of the pots.'],
    boil: ['Hot is not enough. It has to boil.', 'Wait for the big bubbles. Then one whole minute.'],
    drink: ['The water is safe now.', 'Drink. And do not forget your friend!'],
    cook: ['Lentils, and a hot stove. I can do that.', 'One pot, lentils and water. The stove does the rest.'],
    carpet: [`What does ${dog} smell there?`, 'Listen to the dog. Dogs notice more than we do.'], hatch: ['A door in the floor!', 'Did I tell you about our winter store? No? Look under your feet, dear.'], sleep: ['My eyes are closing.', 'Go to sleep, dear. Tomorrow is a new day.'],
  };
  const t = next ? T[next.id.split(':')[0]] : ['Where is it dry, and near the fire?', 'Put it down next to the stove, but not under the rain.'];
  return { ...at, think: t[0], radio: t[1] };
}
export const placeName = (d: DripId) => PLACE[d];
