/**
 * Story beta S1: arriving and exploring, as pure rules (no 3D) so they can be tested.
 * - Fog of war: the island starts hidden; every step the child walks clears the fog around them.
 * - Walking: tap a tile, the explorer walks the shortest path on land. The river can be crossed only on the
 *   stepping stones (the ford) or by going round the spring on the hill.
 * - Finds: places to discover (wood, water, food, stone, soil, ruins, pages of Noor's journal).
 *   Each find helps a goal of the survival board.
 * - Map questions from the child's real map (distances, scale, compass), by age stage.
 * 1 tile = 1 m, as in phase 1. North is the top of the map (smaller z).
 */
import type { House } from './shelter';
import type { Piece } from './interior';
import type { Res } from './resources';
import { N, OLD_N, RESERVED, idx, inside, footprint, decorAt, shelterSpot, LIGHT, type Terrain, type Placed } from './world';
import type { Stage } from './placement';
import type { Problem } from './problems';
import { SeededRandom } from '../core/rng';

export type Goal = 'shelter' | 'water' | 'food' | 'fire' | 'tools';
export const GOALS: Goal[] = ['shelter', 'water', 'food', 'fire', 'tools'];
export const GOAL_INFO: Record<Goal, { emoji: string; name: string }> = {
  shelter: { emoji: '🛖', name: 'Shelter' }, water: { emoji: '💧', name: 'Water' }, food: { emoji: '🍇', name: 'Food' },
  fire: { emoji: '🔥', name: 'Fire' }, tools: { emoji: '🪓', name: 'Tools' },
};

/** The stepping stones across the river (west of the shelter): its east and west sides are land. */
export const FORD = idx(7, 14);

/** What can be gathered in the far parts of the island (rules in resources.ts). */
export type SiteId = 'bamboo' | 'olives' | 'quarry' | 'clay' | 'salt' | 'bees' | 'dates' | 'wreck';
export type FindId = SiteId | 'lookout' | 'woods' | 'stream' | 'figs' | 'rocks' | 'fishing' | 'soil' | 'spring' | 'oldwell' | 'windmill'
  | 'page1' | 'page2' | 'page3' | 'page4' | 'page5';
export interface Find {
  id: FindId;
  x: number; z: number;
  emoji: string;
  name: string;
  goal?: Goal;
  /** What the mentor says when it is found (true, short). */
  say: string;
  page?: number;          // a page of Noor's journal (1..5)
}

/**
 * Real-life notes behind the finds (checked 2026-12-09):
 * - Stream water must be made safe: a rolling boil for 1 minute (3 minutes above about 2,000 m). CDC,
 *   https://cdc.gov/drinking-water/prevention/water-treatment-hiking-camping-traveling.html
 * - Figs are a Mediterranean fruit tree; the main crop ripens in late summer.
 * - Never eat a plant or mushroom you do not know: the beta's safety rule (plan "Safety rules").
 * - Fire needs heat, fuel and oxygen; remove one and it goes out. US National Park Service,
 *   https://www.nps.gov/articles/wildlandfire-facts-fuel-heat-oxygen.htm
 * - Tides: high tides come about 12 h 25 min apart (NOAA, https://oceanservice.noaa.gov/education/tutorial_tides/tides05_lunarday.html);
 *   in most of the Mediterranean the range is only about 20 to 40 cm.
 * - A suction hand pump lifts water about 7 m at sea level (Akvopedia, https://akvopedia.org/wiki/Suction_plunger_handpump).
 */
export const FINDS: Find[] = [
  { id: 'page1', x: 15, z: 21, emoji: '📜', name: 'A journal page', page: 1,
    say: 'A page from a notebook, half buried in the sand! Somebody wrote to us.' },
  { id: 'woods', x: 17, z: 15, emoji: '🌳', name: 'The woods', goal: 'shelter',
    say: 'Trees and fallen branches: wood for a shelter and for a fire.' },
  { id: 'stream', x: 8, z: 13, emoji: '🏞️', name: 'The stream', goal: 'water',
    say: 'Fresh running water! But we must boil it before we drink it: a rolling boil for 1 minute.' },
  { id: 'figs', x: 8, z: 18, emoji: '🍈', name: 'Fig trees', goal: 'food',
    say: 'Their fruit is ripe at the end of summer. We only eat plants we know for sure.' },
  { id: 'rocks', x: 19, z: 13, emoji: '🪨', name: 'Rocky ground', goal: 'tools',
    say: 'Hard, sharp stones. With a stick and a cord they can become a stone axe.' },
  { id: 'fishing', x: 20, z: 18, emoji: '🎣', name: 'Fishing rocks', goal: 'food',
    say: 'Fish swim between these rocks. The sea goes up and down a little twice a day: the tide.' },
  { id: 'soil', x: 10, z: 14, emoji: '🟫', name: 'Dark soil', goal: 'food',
    say: 'Dark, soft soil near the stream. Plants would grow well here one day.' },
  { id: 'spring', x: 15, z: 9, emoji: '⛲', name: 'The spring', goal: 'water',
    say: 'This is where the stream begins: the water comes out of the hill. Still, we boil it to be safe.' },
  { id: 'page2', x: 16, z: 17, emoji: '📜', name: 'A journal page', page: 2, say: 'Another page, stuck in a bush.' },
  { id: 'page3', x: 19, z: 19, emoji: '📜', name: 'A journal page', page: 3, say: 'A tin box on a high ledge in the cave, still dry. Inside: a page, and a blue scarf.' },
  { id: 'oldwell', x: 8, z: 7, emoji: '🕳️', name: 'An old well', goal: 'water',
    say: 'Dry and broken. Did Noor dig it?' },
  { id: 'page4', x: 9, z: 7, emoji: '📜', name: 'A journal page', page: 4, say: 'A page tucked between the well stones.' },
  { id: 'windmill', x: 17, z: 11, emoji: '🌬️', name: 'A broken windmill', goal: 'tools',
    say: 'The storm tore off a sail. Maybe one day we can fix it.' },
  { id: 'page5', x: 16, z: 10, emoji: '📜', name: 'A journal page', page: 5, say: 'The last page, pinned under a rock by the windmill. And a key!' },
  { id: 'bamboo', x: 23, z: 14, emoji: '🎋', name: 'Bamboo grove', say: 'Bamboo! It is a grass, not a tree, and some kinds grow taller than a hand is long in one single day.' },
  { id: 'olives', x: 28, z: 8, emoji: '🫒', name: 'Old olive trees', say: 'Somebody planted these long ago, in rows. Olives give oil for food, and for lamps.' },
  { id: 'lookout', x: 33, z: 8, emoji: '🔭', name: 'The high lookout', say: 'You can see everything from here! The whole Highlands, and far away in the south a coast full of palms.' },
  { id: 'quarry', x: 36, z: 11, emoji: '⛏️', name: 'White stone quarry', say: 'Limestone, in flat pieces. It is made of tiny sea shells, pressed together for millions of years. Good for building.' },
  { id: 'clay', x: 31, z: 20, emoji: '🟠', name: 'Clay bank', say: 'Sticky red clay. It keeps the shape you give it, and fire makes it hard for good.' },
  { id: 'salt', x: 22, z: 30, emoji: '🧂', name: 'Salt pans', say: 'The sea comes in, the sun dries the water, and the salt stays. Salt keeps food from going bad.' },
  { id: 'bees', x: 30, z: 26, emoji: '🐝', name: 'Wild bees', say: 'Hear them? We stay calm and only take a little from the empty side. Bees need their honey for the winter. In real life, only a beekeeper does this.' },
  { id: 'dates', x: 27, z: 33, emoji: '🌴', name: 'Date palms', say: 'Dates! Sweet, full of energy, and when they are dry they keep for months.' },
  { id: 'wreck', x: 33, z: 33, emoji: '🚢', name: 'An old shipwreck', say: 'An old ship, asleep in the sand. No light guided this one. Its sails and ropes can still help us.' },
];
export const FIND = Object.fromEntries(FINDS.map((f) => [f.id, f])) as Record<FindId, Find>;

/** Noor's journal, written "for whoever comes next" (the first book of the Library; the story is in noor.ts). */
export const PAGES: { title: string; text: string; src?: string }[] = [
  { title: 'For whoever comes next', text: 'My name is Noor. I keep the light on Hope Island. If you are reading this, you stand where I once stood: wet, tired and alive. So first things first: shelter, water, fire, food, tools. I write down what I learn, so you do not have to start from nothing.' },
  { title: 'Safe water', text: 'The stream looks clean. It still made me ill for three days. Now I boil it: a rolling boil for 1 minute kills the germs (3 minutes high up in the mountains). I keep my best things in the cave by the sea. Look at my little map.', src: 'CDC' },
  { title: 'The night of the red light', text: 'A ship is calling out on the reef: a red light, up and down. Nobody else can hear them. I must go. The lamp has oil for two nights. If I am not back by then, please, whoever you are: do not let it stay dark. Without it I cannot find the way through the rocks.' },
  { title: 'The well', text: 'I dug this well 6 m deep and put a hand pump on top. A pump that sucks from above can only lift water about 7 m, so I did not dig deeper. Digging wells is dangerous: the walls can fall in. Only grown-ups with the right tools do it. The wind can do the pumping: I hung the tower key at the mill.', src: 'Akvopedia' },
  { title: 'The star that never moves', text: 'The wind on this hill is strong. My mill pumps water and presses olives into oil for the lamp. When I come home at night I look for the one star that never moves. It always stands in the north, and so does my tower.', src: 'NASA' },
];

/* ---------------------------------------------------------------- the fog */
/** The fog as a string of '0' (hidden) and '1' (seen), one per tile. Easy to save, easy to read. */
export const fogAll = (seen: boolean) => (seen ? '1' : '0').repeat(N * N);
export const isSeen = (fog: string, i: number) => fog.charCodeAt(i) === 49;
/** Clear the fog in a circle around (x, z). Returns the new fog and the tiles that were just revealed. */
export function reveal(fog: string, x: number, z: number, r = 2.6): { fog: string; fresh: number[] } {
  const a = fog.split(''), fresh: number[] = [];
  const R = Math.ceil(r);
  for (let dz = -R; dz <= R; dz++) for (let dx = -R; dx <= R; dx++) {
    const tx = x + dx, tz = z + dz;
    if (!inside(tx, tz) || Math.hypot(dx, dz) > r) continue;
    const i = idx(tx, tz);
    if (a[i] !== '1') { a[i] = '1'; fresh.push(i); }
  }
  return { fog: fresh.length ? a.join('') : fog, fresh };
}
/** How much of the land the child has seen (0..1), for the map and the board. */
export function seenShare(t: Terrain, fog: string): number {
  let land = 0, seen = 0;
  for (let i = 0; i < N * N; i++) if (t.h[i] > 0) { land++; if (isSeen(fog, i)) seen++; }
  return land ? seen / land : 0;
}

/* ---------------------------------------------------------------- walking */
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
/** Tiles the explorer can stand on: land, not the river (except the stepping stones), not inside a building. */
/** Tiles kept free of trees: the finds (not the woods), the stepping stones and their banks, the first shelter. */
for (const f of FINDS) if (!f.page && !['woods', 'stream', 'soil', 'spring'].includes(f.id)) RESERVED.add(idx(f.x, f.z));
RESERVED.add(idx(FIND.page3.x, FIND.page3.z)); RESERVED.add(idx(14, 19));
export function clearTiles(t: Terrain): Set<number> {
  const c = new Set<number>(FINDS.filter((f) => f.id !== 'woods').map((f) => idx(f.x, f.z)));
  for (const d of [-1, 0, 1]) c.add(FORD + d);
  const s = shelterSpot(t);
  for (let z = s.z - 1; z <= s.z + 3; z++) for (let x = s.x - 1; x <= s.x + 3; x++) if (inside(x, z)) c.add(idx(x, z));
  return c;
}
export function blockedSet(t: Terrain, items: Placed[]): Set<number> {
  const b = new Set<number>(), used = new Set<number>(), keep = clearTiles(t);
  for (const p of items) for (const [x, z] of footprint(p.kind, p.x, p.z, p.r, p)) used.add(idx(x, z));
  for (let i = 0; i < N * N; i++) { const d = used.has(i) ? null : decorAt(t, i, keep); if (d && d !== 'rock') b.add(i); }
  for (const p of items) if (p.kind !== 'pipe' && p.kind !== 'channel') for (const [x, z] of footprint(p.kind, p.x, p.z, p.r, p)) b.add(idx(x, z));
  b.add(t.boat); b.add(idx(LIGHT.x, LIGHT.z));
  return b;
}
export const canStand = (t: Terrain, blocked: Set<number>, i: number) => t.h[i] > 0 && (!t.river[i] || i === FORD) && !blocked.has(i);

/**
 * Shortest walk from tile `from` to tile `to` (4 directions). If `to` cannot be stood on (a tree trunk is fine,
 * a building or the river is not), the walk ends on the nearest free tile next to it. Returns the tiles after
 * `from`, or null when there is no way (the other side of the river with no ford).
 */
export function findPath(t: Terrain, blocked: Set<number>, from: number, to: number): number[] | null {
  if (from === to) return [];
  const goals = new Set<number>();
  if (canStand(t, blocked, to)) goals.add(to);
  else {
    const tx = to % N, tz = (to / N) | 0;
    for (let r = 1; r <= 3 && !goals.size; r++)
      for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dz)) !== r || !inside(tx + dx, tz + dz)) continue;
        const j = idx(tx + dx, tz + dz);
        if (canStand(t, blocked, j)) goals.add(j);
      }
    if (goals.has(from)) return [];
  }
  if (!goals.size) return null;
  const prev = new Map<number, number>([[from, -1]]), todo = [from];
  for (let k = 0; k < todo.length; k++) {
    const i = todo[k], x = i % N, z = (i / N) | 0;
    if (goals.has(i)) {
      const out: number[] = [];
      for (let c = i; c !== from; c = prev.get(c)!) out.push(c);
      return out.reverse();
    }
    for (const [ax, az] of DIRS) {
      const nx = x + ax, nz = z + az;
      if (!inside(nx, nz)) continue;
      const j = idx(nx, nz);
      if (prev.has(j) || !canStand(t, blocked, j)) continue;
      // the stepping stones are crossed straight (east-west), never along the river
      if ((j === FORD || i === FORD) && az !== 0) continue;
      prev.set(j, i); todo.push(j);
    }
  }
  return null;
}

/** Finds the child is close enough to see (on the tile or next to it), not found yet, and not under fog. */
/** Noor's pages come in order: each one leads to the next, so a later page stays hidden until then. */
export const pageReady = (f: Find, have: string[]) => !f.page || FINDS.every((g) => !g.page || g.page >= f.page! || have.includes(g.id));
export function findsNear(x: number, z: number, have: string[], fog: string, t?: Terrain): Find[] {
  return FINDS.filter((f) => {
    if (have.includes(f.id) || !pageReady(f, have)) return false;
    if (f.id === 'woods') return Math.hypot(f.x - x, f.z - z) <= 2.3;                       // the edge of the woods is enough
    if (f.id === 'stream' && t) {                                                             // any bank of the stream
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) { const i = idx(x + dx, z + dz); if (inside(x + dx, z + dz) && t.river[i] && t.h[i] > 0 && i !== t.spring && isSeen(fog, i)) return true; }
      return false;
    }
    return Math.max(Math.abs(f.x - x), Math.abs(f.z - z)) <= 1 && isSeen(fog, idx(f.x, f.z));
  });
}

/* ---------------------------------------------------------------- the survival board */
export type GoalState = 0 | 1 | 2 | 3;   // 0 unknown, 1 spotted, 2 started (good for now), 3 done
export interface BoardInput { finds: string[]; shelter: 0 | 1 | 2 | 3; fireLit: boolean; boiled: boolean; tools: number; food: number; hutPct?: number }
export interface GoalView { goal: Goal; state: GoalState; next: string }
/** Where each goal stands and what to do next (one short line, shown on the board). */
export function boardOf(b: BoardInput): GoalView[] {
  const has = (id: FindId) => b.finds.includes(id);
  const out: GoalView[] = [];
  out.push(b.shelter >= 2 ? { goal: 'shelter', state: 3, next: b.shelter >= 3 ? 'A strong house. Well done!' : 'A hut keeps you dry. One day: a real house.' }
    : b.shelter === 1 ? { goal: 'shelter', state: 2, next: b.hutPct === undefined ? 'A lean-to for now. Draw and build a hut.' : b.hutPct >= 100 ? 'The hut is built. Will it stay dry in a storm?' : `A lean-to for now. Your hut is ${b.hutPct}% built.` }
      : has('woods') ? { goal: 'shelter', state: 1, next: 'You found wood. Build a shelter before dark.' }
        : { goal: 'shelter', state: 0, next: 'Find wood for a shelter.' });
  out.push(b.boiled ? { goal: 'water', state: 3, next: 'Safe water every day.' }
    : has('spring') || has('stream') ? { goal: 'water', state: has('spring') ? 2 : 1, next: 'Fresh water found. Boil it 1 minute before drinking.' }
      : { goal: 'water', state: 0, next: 'Find fresh water.' });
  const foodFound = ['figs', 'fishing', 'soil'].filter((id) => has(id as FindId)).length;
  out.push(b.food >= 2 ? { goal: 'food', state: 3, next: 'Food is growing or caught every day.' }
    : b.food === 1 ? { goal: 'food', state: 2, next: 'Some food. Plan a farm or go fishing.' }
      : foodFound ? { goal: 'food', state: 1, next: has('figs') ? 'Figs found. Look for more food: the sea, good soil.' : 'Food spotted. Keep exploring.' }
        : { goal: 'food', state: 0, next: 'Look for food you know is safe.' });
  out.push(b.fireLit ? { goal: 'fire', state: 3, next: 'Your fire is lit. Always put it out cold.' }
    : has('woods') ? { goal: 'fire', state: 1, next: 'Dry wood found. Light a signal fire at night.' }
      : { goal: 'fire', state: 0, next: 'A fire needs fuel, heat and air.' });
  out.push(b.tools >= 2 ? { goal: 'tools', state: 3, next: 'Good tools make work faster.' }
    : b.tools === 1 ? { goal: 'tools', state: 2, next: 'Your first tool. Next: rope from plant fibre.' }
      : has('rocks') ? { goal: 'tools', state: 1, next: 'Sharp stones found. A stone axe needs a handle and a cord.' }
        : { goal: 'tools', state: 0, next: 'Find hard stones for tools.' });
  return out;
}

/* ---------------------------------------------------------------- map questions */
const DIR8 = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
/** Compass direction from a to b on the map (north = up = smaller z). */
export function compass(ax: number, az: number, bx: number, bz: number): string {
  const deg = (Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI;      // 0 = north, 90 = east
  return DIR8[Math.round(((deg + 360) % 360) / 45) % 8];
}
/** Bearing in whole degrees, clockwise from north. */
export const bearing = (ax: number, az: number, bx: number, bz: number) => Math.round(((Math.atan2(bx - ax, -(bz - az)) * 180) / Math.PI + 360) % 360);

function shuffle<T>(a: T[], rng: SeededRandom): T[] {
  for (let i = a.length - 1; i > 0; i--) { const j = rng.range(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
function numberChoices(right: number, rng: SeededRandom, near: number[]): { choices: string[]; answer: number } {
  const set = [...new Set([right, ...near.filter((v) => v > 0 && v !== right)])].slice(0, 4);
  shuffle(set, rng);
  return { choices: set.map(String), answer: set.indexOf(right) };
}

/**
 * One question about the child's own map. `from` is where they stand (usually the boat or the shelter),
 * `finds` are the places already on the map. Helpers (5-7) point at a picture; Builders count squares;
 * Engineers use a scale and the compass; Planners use straight-line distance and bearings.
 */
export function mapQuestion(stage: Stage, level: number, from: { x: number; z: number; name: string }, finds: Find[], rng: SeededRandom): Problem | null {
  const places = finds.filter((f) => f.page === undefined && (f.x !== from.x || f.z !== from.z));
  if (!places.length) return null;
  const f = places[rng.range(0, places.length - 1)];
  const dx = f.x - from.x, dz = f.z - from.z, ax = Math.abs(dx), az = Math.abs(dz);
  const ew = dx >= 0 ? 'east' : 'west', ns = dz <= 0 ? 'north' : 'south';
  if (stage === 'helper') {
    const pool = shuffle(places.slice(), rng).slice(0, Math.min(3, places.length));
    if (!pool.includes(f)) pool[0] = f;
    shuffle(pool, rng);
    return { family: 'map', level, input: 'choice', text: `Which picture is ${f.name.toLowerCase()} on your map?`,
      choices: pool.map((p) => p.emoji), answer: pool.indexOf(f), explain: `${f.name} looks like ${f.emoji} on the map.`, demo: 'short' };
  }
  if (stage === 'builder') {
    const right = ax + az;
    const words = level >= 3 ? `${ax} squares ${ew} and ${az} squares ${ns}` : `${ax} squares ${ew}, then ${az} squares ${ns}`;
    return { family: 'map', level, input: 'choice', unit: 'm',
      text: `On your map, ${f.name.toLowerCase()} is ${words} of ${from.name}. Each square is 1 m. How many metres do you walk to get there?`,
      ...numberChoices(right, rng, [Math.max(ax, az), right + 2, right - 1, ax * az || right + 4]),
      explain: `${ax} m ${ew} + ${az} m ${ns} = ${right} m of walking.`, demo: 'short' };
  }
  if (stage === 'engineer') {
    if (level <= 3 || rng.range(0, 1) === 0) {
      const right = compass(from.x, from.z, f.x, f.z), opts = shuffle([right, ...shuffle(DIR8.filter((d) => d !== right), rng).slice(0, 3)], rng);
      return { family: 'map', level, input: 'choice', text: `Look at the compass on your map. In which direction is ${f.name.toLowerCase()} from ${from.name}?`,
        choices: opts, answer: opts.indexOf(right), explain: `It is ${ax} m ${ew} and ${az} m ${ns}, so it lies to the ${right}.`, demo: 'short' };
    }
    const scale = 2, cm = ax + az, right = cm * scale;
    return { family: 'map', level, input: 'pad', unit: 'm',
      text: `On your paper map, 1 cm stands for ${scale} m. The path to ${f.name.toLowerCase()} measures ${cm} cm on the map. How long is it on the island?`,
      answer: right, explain: `${cm} cm × ${scale} m = ${right} m.`, demo: 'short' };
  }
  const right = Math.round(Math.hypot(dx, dz));
  if (level <= 4 || rng.range(0, 1) === 0)
    return { family: 'map', level, input: 'pad', unit: 'm',
      text: `${f.name} is ${ax} m ${ew} and ${az} m ${ns} of ${from.name}. How far is it in a straight line, to the nearest metre?`,
      answer: right, explain: `Pythagoras: √(${ax}² + ${az}²) = √${ax * ax + az * az} ≈ ${right} m.`, demo: 'short' };
  const b = bearing(from.x, from.z, f.x, f.z), opts = shuffle([b, (b + 90) % 360, (b + 180) % 360, (b + 270) % 360], rng);
  return { family: 'map', level, input: 'choice', unit: '°',
    text: `${f.name} is ${ax} m ${ew} and ${az} m ${ns} of ${from.name}. Which compass bearing do you follow (degrees clockwise from north)?`,
    choices: opts.map((v) => `${v}°`), answer: opts.indexOf(b), explain: `North is 0°, east 90°, south 180°, west 270°. This place lies at about ${b}°.`, demo: 'short' };
}

/* ---------------------------------------------------------------- the quest save */
export type KeepsakeKind = 'tracks' | 'lamp' | 'figs' | 'sundial' | 'cairn' | 'flag';
export interface Keepsake { kind: KeepsakeKind; x: number; z: number; colour?: string }
export interface Quest {
  v: 1;
  fog: string;
  finds: string[];
  at: number;                 // where the explorer stands (tile index)
  shelter: 0 | 1 | 2 | 3;     // 0 none, 1 lean-to, 2 hut, 3 house
  fireLit: boolean;
  boiled: boolean;
  tools: number;
  food: number;
  mapAsked: number;           // map questions asked (one per few finds)
  house?: House;              // S2: the hut the child drew, and how far it has come
  donkey?: boolean;           // S3: Dusty the donkey joined (needs the rope as a halter)
  fedDay?: number;            // S3: the farm day of the last breakfast
  petJob?: boolean;           // S3: the animal friend found its farm job
  clothes?: string[];         // S3: weather clothes made ('sunhat')
  water?: 'channel' | 'well' | 'tank' | 'dam';   // S4: the water plan the child chose
  waterDone?: boolean;
  path?: 'land' | 'sea';      // S4: the needs director's path
  pathStep?: number;          // 0 chosen, 1 halfway (sea: fished), 2 done
  crop?: 'beans' | 'wheat' | 'tomato';
  dam?: number;               // the river tile with the dam
  pathDay?: number;           // the farm day of the last path step (one a day)
  keepsake?: Keepsake;        // what the first mission left at the camp (from the child's interests)
  room?: Piece[];             // furniture inside the hut
  told?: string[];            // evenings already told (noor.ts), and 'id+' once somebody remembered a choice
  chose?: Record<string, number>;   // the choices people remember
  sniffDay?: number;          // the farm day the pet last led to a page
  res?: Partial<Record<Res, number>>;        // what the child gathered (resources.ts)
  gathered?: Partial<Record<SiteId, number>>;   // the farm day of the last visit to each place
  made?: string[];            // things made from it
  mill?: boolean;             // the windmill turns again
  relit?: boolean;            // the lighthouse shines, Noor is home
  ending?: boolean;           // the child taught the next castaway
  today?: { day: number; did: string[] };   // S5: what we did today (campfire recap)
}
const KEY = 'journey.quest.v1';
export const QUEST_KEY = KEY;
export const newQuest = (t: Terrain): Quest => {
  const bx = t.boat % N, bz = (t.boat / N) | 0;
  return { v: 1, fog: reveal(fogAll(false), bx, bz - 1, 3.2).fog, finds: [], at: idx(bx, bz - 1), shelter: 0, fireLit: false, boiled: false, tools: 0, food: 0, mapAsked: 0 };
};
/** An island that skips the story (phase 1 testers' saves, tests): no fog, nothing found yet. */
export const openQuest = (t: Terrain): Quest => ({ ...newQuest(t), fog: fogAll(true), shelter: 2, fireLit: true });

/** A save from the smaller island: the same places, now on the bigger map. */
function growSave(q: Partial<Quest>): void {
  const move = (i: number) => idx(i % OLD_N, (i / OLD_N) | 0), fog = fogAll(q.fog === '1'.repeat(OLD_N * OLD_N)).split('');
  [...q.fog!].forEach((c, i) => { fog[move(i)] = c; });
  q.fog = fog.join('');
  if (Number.isInteger(q.at)) q.at = move(q.at!);
  if (Number.isInteger(q.dam)) q.dam = move(q.dam!);
}
export function loadQuest(t: Terrain, st: Pick<Storage, 'getItem'> = localStorage): Quest | null {
  try {
    const q = JSON.parse(st.getItem(KEY) || 'null') as Partial<Quest> | null;
    if (!q || q.v !== 1) return null;
    const b = newQuest(t);
    if (q.fog?.length === OLD_N * OLD_N) growSave(q);
    const fog = typeof q.fog === 'string' && q.fog.length === N * N && /^[01]+$/.test(q.fog) ? q.fog : b.fog;
    const at = Number.isInteger(q.at) && q.at! >= 0 && q.at! < N * N && t.h[q.at!] > 0 ? q.at! : b.at;
    return { ...b, ...q, fog, at, finds: Array.isArray(q.finds) ? q.finds.filter((f) => f in FIND) : [] } as Quest;
  } catch { return null; }
}
export function saveQuest(q: Quest, st: Pick<Storage, 'setItem'> = localStorage) { try { st.setItem(KEY, JSON.stringify(q)); } catch { /* ignore */ } }
