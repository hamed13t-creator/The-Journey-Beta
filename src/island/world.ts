/**
 * The island as data: a 40 x 40 tile grid with heights, a river from a spring on the hill to the sea,
 * and the things the child has placed. Pure TypeScript (no 3D), so the rules can be tested in Node.
 *
 * Heights: 0 = sea, 1 = shore (sand), 2 = plain (grass), 3 = hill.
 * Water rule 1 ("water flows downhill") lives here too: water moves from a tile to a neighbour of the same or lower height.
 */
import { cellsOf, turnCell, goodShape, type Shape } from './shape';

/** The first beta was 24 x 24; the west part of the map still has the same places on the same tiles. */
export const N = 40, OLD_N = 24;
export type Level = 0 | 1 | 2 | 3;
export type Kind = 'hut' | 'pen' | 'field' | 'well' | 'tank' | 'pipe' | 'shed' | 'channel' | 'raft';
export type Turn = 0 | 1 | 2 | 3;

/** A placed thing. A hut the child drew has its own size (w, d in tiles = metres); everything else uses KINDS. */
export interface Placed { id: string; kind: Kind; x: number; z: number; r: Turn; w?: number; d?: number; cells?: string }
/** `cells` = which squares of the w x d box are floor (a hut drawn as an L, a T...); see shape.ts. */
export type Size = { w?: number; d?: number; cells?: string };

export interface KindInfo { name: string; w: number; d: number; max: number; emoji: string; hint: string }
export const KINDS: Record<Kind, KindInfo> = {
  hut: { name: 'Hut', w: 2, d: 2, max: 1, emoji: '🛖', hint: 'Your shelter' },
  pen: { name: 'Goat pen', w: 3, d: 3, max: 1, emoji: '🐐', hint: 'For the goats and hens' },
  field: { name: 'Field', w: 3, d: 2, max: 2, emoji: '🥕', hint: 'Carrots grow here' },
  well: { name: 'Well', w: 1, d: 1, max: 1, emoji: '🪣', hint: 'Water from under the ground' },
  tank: { name: 'Rain tank', w: 1, d: 1, max: 2, emoji: '🛢️', hint: 'Keeps rain water' },
  pipe: { name: 'Pipe', w: 1, d: 1, max: 40, emoji: '🔧', hint: 'Bamboo pipe: carries water from a tank' },
  shed: { name: 'Workshop', w: 2, d: 2, max: 1, emoji: '🛠️', hint: 'Make pipes, buckets and stands, safely' },
  channel: { name: 'Channel', w: 1, d: 1, max: 40, emoji: '🏞️', hint: 'A ditch that brings stream water, downhill all the way' },
  raft: { name: 'Raft', w: 1, d: 2, max: 1, emoji: '🛶', hint: 'Logs tied with rope: it floats because wood is lighter than water' },
};
export const KIND_ORDER: Kind[] = ['hut', 'pen', 'field', 'well', 'tank', 'pipe', 'channel', 'shed'];

export type Why = 'find' | 'home' | 'light' | 'edge' | 'sea' | 'river' | 'slope' | 'taken' | 'boat' | 'limit';
export const WHY_TEXT: Record<Why, string> = {
  edge: 'That is off the island.',
  sea: 'That is in the sea. Build on land.',
  find: 'Something special is here. Build next to it, so everybody can still find it.',
  river: 'That is the river. Water would flood it.',
  slope: 'The ground is not flat there. Pick ground at one height.',
  taken: 'Something is already there.',
  light: 'The old lighthouse stands there.',
  home: 'The old house stands there. Keep a way to the door.',
  boat: 'The old pier starts there. Keep the way to the boat free.',
  limit: 'You already have enough of these for now.',
};

export interface Terrain { h: Level[]; river: boolean[]; spring: number; boat: number; riverPath: number[] }

export const idx = (x: number, z: number) => z * N + x;
/** The old lighthouse stands here, on the north edge of the hill. Nothing is built or grows on it. */
export const LIGHT = { x: 15, z: 7 };
/** The old house of the grandparents, and the tile in front of its door. */
export const HOME = { x: 11, z: 14, w: 5, d: 4 };
export const DOOR = { x: 12, z: 18 };
export const isHome = (x: number, z: number) => x >= HOME.x && x < HOME.x + HOME.w && z >= HOME.z && z < HOME.z + HOME.d;
export const inside = (x: number, z: number) => x >= 0 && z >= 0 && x < N && z < N;
const DIRS: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

const LANDS = [
  { x: 30.6, z: 11, r: 7.6, flat: 1, w: 0.7 }, { x: 23, z: 13, r: 3.4, flat: 1.1, w: 2 },
  { x: 28, z: 29, r: 8.4, flat: 1.15, w: 2.6 }, { x: 31, z: 20, r: 3.8, flat: 0.8, w: 1 },
];
const HILLS = [{ x: 33, z: 10, rx: 3.9, rz: 3.4 }, { x: 31.5, z: 29.5, rx: 2.4, rz: 2 }];

/** The island is the same for every child in phase 1 (their placement makes it theirs). */
export function makeTerrain(): Terrain {
  const h: Level[] = new Array(N * N).fill(0);
  const c = (OLD_N - 1) / 2;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    const dx = x - c, dz = z - c - 2, a = Math.atan2(dz, dx);
    const r = 9.9 * (1 + 0.1 * Math.sin(3 * a + 0.4) + 0.06 * Math.cos(5 * a + 1.3));
    const d = Math.hypot(dx, dz) / r;
    let l: Level = d > 1 ? 0 : d > 0.8 ? 1 : 2;
    // the hill: an oval in the north-east
    if (l === 2 && ((x - 15.5) / 4.2) ** 2 + ((z - 9.5) / 3.6) ** 2 < 1) l = 3;
    // the Highlands in the east and the Palm Coast in the south-east, joined by narrow necks of land
    const e = Math.max(...LANDS.map((o) => { const ex = x - o.x, ez = z - o.z, ea = Math.atan2(ez, ex); return 1 - Math.hypot(ex, ez * o.flat) / (o.r * (1 + 0.1 * Math.sin(3 * ea + o.w) + 0.07 * Math.cos(5 * ea + o.w * 2))); }));
    if (e > 0) l = Math.max(l, e > 0.16 ? 2 : 1) as Level;
    if (l === 2 && HILLS.some((o) => ((x - o.x) / o.rx) ** 2 + ((z - o.z) / o.rz) ** 2 < 1)) l = 3;
    h[idx(x, z)] = l;
  }
  const spring = idx(15, 9);
  // the river: from the spring, step to the neighbour that is not higher and is closest to the south-west shore
  const target: [number, number] = [0, 21];
  const river: boolean[] = new Array(N * N).fill(false);
  const path = [spring];
  river[spring] = true;
  let x = 15, z = 9;
  for (let step = 0; step < 80 && h[idx(x, z)] > 0; step++) {
    let best: [number, number] | null = null, bestScore = Infinity;
    for (const [ax, az] of DIRS) {
      const nx = x + ax, nz = z + az;
      if (!inside(nx, nz) || river[idx(nx, nz)] || h[idx(nx, nz)] > h[idx(x, z)]) continue;
      const score = Math.hypot(nx - target[0], nz - target[1]) + (step % 3 === 1 && ax !== 0 ? 0.6 : 0);
      if (score < bestScore) { bestScore = score; best = [nx, nz]; }
    }
    if (!best) break;
    [x, z] = best;
    river[idx(x, z)] = true;
    path.push(idx(x, z));
  }
  // the boat: the first shore tile south of the island centre
  let boat = idx(12, N - 1);
  for (let bz = 12; bz < N; bz++) if (h[idx(12, bz)] === 1 && !river[idx(12, bz)]) { boat = idx(12, bz); break; }
  return { h, river, spring, boat, riverPath: path };
}

/** Width and depth in tiles after turning (a drawn hut keeps its own size). */
export function turnedSize(kind: Kind, r: Turn, s?: Size): { w: number; d: number } {
  const w0 = s?.w ?? KINDS[kind].w, d0 = s?.d ?? KINDS[kind].d;
  return r % 2 ? { w: d0, d: w0 } : { w: w0, d: d0 };
}

/** Tiles covered by a thing (width and depth swap when it is turned a quarter). */
export function footprint(kind: Kind, x: number, z: number, r: Turn, s?: Size): [number, number][] {
  const { w, d } = turnedSize(kind, r, s), out: [number, number][] = [];
  if (s?.cells && s.w && s.d) return cellsOf({ w: s.w, d: s.d, cells: s.cells }).map(([i, j]) => { const [a, b] = turnCell(i, j, s.w!, s.d!, r); return [x + a, z + b] as [number, number]; });
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) out.push([x + i, z + j]);
  return out;
}

/** Can this thing go here? Returns null when it can, or the reason it cannot (shown to the child). */
/** Tiles with something to discover on them (filled by explore.ts): nothing big is built over those. */
export const RESERVED = new Set<number>();
export function whyNot(t: Terrain, items: Placed[], p: Omit<Placed, 'id'> & { id?: string }, saved = false): Why | null {
  const others = items.filter((o) => o.id !== p.id);
  if (!p.id && others.filter((o) => o.kind === p.kind).length >= KINDS[p.kind].max) return 'limit';
  const tiles = footprint(p.kind, p.x, p.z, p.r, p);
  if (tiles.some(([x, z]) => !inside(x, z))) return 'edge';
  if (tiles.some(([x, z]) => t.h[idx(x, z)] === 0)) return 'sea';
  if (tiles.some(([x, z]) => t.river[idx(x, z)])) return 'river';
  if (tiles.some(([x, z]) => idx(x, z) === t.boat)) return 'boat';
  if (tiles.some(([x, z]) => x === LIGHT.x && (z === LIGHT.z || z === LIGHT.z + 1))) return 'light';          // the tower, and the ground in front of its door
  if (tiles.some(([x, z]) => isHome(x, z) || (x === DOOR.x && z === DOOR.z))) return 'home';
  const l0 = t.h[idx(tiles[0][0], tiles[0][1])];
  if (tiles.some(([x, z]) => t.h[idx(x, z)] !== l0)) return 'slope';
  const used = new Set(others.flatMap((o) => footprint(o.kind, o.x, o.z, o.r, o).map(([x, z]) => idx(x, z))));
  if (tiles.some(([x, z]) => used.has(idx(x, z)))) return 'taken';
  if (!saved && p.kind !== 'pipe' && p.kind !== 'channel' && tiles.some(([x, z]) => RESERVED.has(idx(x, z)))) return 'find';
  return null;
}

/** Height of the ground a placed thing stands on. */
export const levelOf = (t: Terrain, p: Placed): Level => t.h[idx(p.x, p.z)];

/** Water rule 1: can water run from tile a to the next tile b? Only to the same height or lower. */
export const flowsTo = (t: Terrain, a: number, b: number): boolean => t.h[a] > 0 && t.h[b] > 0 && t.h[b] <= t.h[a];

/** Tiles that water starting at `from` can reach by running downhill or along flat ground (4 directions). */
export function wetFrom(t: Terrain, from: number, blocked: (i: number) => boolean = () => false): Set<number> {
  const seen = new Set([from]), todo = [from];
  while (todo.length) {
    const i = todo.pop()!, x = i % N, z = (i / N) | 0;
    for (const [ax, az] of DIRS) {
      const nx = x + ax, nz = z + az, j = idx(nx, nz);
      if (!inside(nx, nz) || seen.has(j) || blocked(j) || !flowsTo(t, i, j)) continue;
      seen.add(j); todo.push(j);
    }
  }
  return seen;
}

/* ---------- trees, palms and rocks (the same for everyone; the view draws them, walking goes round them) ---------- */
export type Decor = 'palm' | 'tree' | 'pine' | 'rock';
/** The woods (south-east of the hill) grow thicker; nothing grows on the paths, the boat or the finds. */
export const WOODS = { x: 17, z: 15, r: 2.3 };
const hash01 = (n: number) => { let h = (n * 2654435761) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; return (h >>> 0) / 4294967296; };
export function decorAt(t: Terrain, i: number, keepClear: Set<number> = new Set()): Decor | null {
  const l = t.h[i], x = i % N, z = (i / N) | 0, s = x < OLD_N && z < OLD_N ? z * OLD_N + x : 1000 + i;   // the first part of the island keeps its trees
  if (!l || t.river[i] || (x >= HOME.x - 1 && x <= HOME.x + HOME.w && z >= HOME.z - 1 && z <= HOME.z + HOME.d + 1) || i === t.boat || i === t.spring || keepClear.has(i) || (Math.abs(x - LIGHT.x) <= 1 && Math.abs(z - LIGHT.z) <= 1)) return null;
  const bx = t.boat % N, bz = (t.boat / N) | 0;
  if (Math.abs(bx - x) + Math.abs(bz - z) < 3) return null;
  const r = hash01(s * 7 + 1), woods = Math.hypot(x - WOODS.x, z - WOODS.z) < WOODS.r || Math.hypot(x - 35, z - 15) < 2.2;
  if (l === 1) return r < (z > OLD_N ? 0.26 : 0.1) ? 'palm' : r > 0.95 ? 'rock' : null;
  if (woods) return r < 0.62 ? (hash01(s + 7) < 0.3 ? 'pine' : 'tree') : null;
  if (r < (l === 3 ? 0.3 : 0.12)) return l === 3 || hash01(s + 7) < 0.35 ? 'pine' : 'tree';
  return r > 0.95 ? 'rock' : null;
}

/* ---------- saving the layout on the device ---------- */
const KEY = 'journey.island.v3';
export interface IslandSave { v: 1; items: Placed[] }

export function cleanItems(t: Terrain, raw: unknown): Placed[] {
  const out: Placed[] = [];
  if (!Array.isArray(raw)) return out;
  for (const r of raw) {
    if (!r || typeof r !== 'object') continue;
    const o = r as Record<string, unknown>;
    if (typeof o.kind !== 'string' || !(o.kind in KINDS)) continue;
    const p: Placed = { id: String(o.id ?? ''), kind: o.kind as Kind, x: Number(o.x) | 0, z: Number(o.z) | 0, r: ((Number(o.r) | 0) & 3) as Turn };
    if (p.kind === 'hut' && o.w !== undefined) {
      const s: Shape = { w: Number(o.w) | 0, d: Number(o.d) | 0, ...(typeof o.cells === 'string' ? { cells: o.cells } : {}) };
      if (goodShape(s)) Object.assign(p, s); else { p.w = Math.max(2, Math.min(4, s.w)); p.d = Math.max(2, Math.min(4, s.d)); }
    }
    if (!p.id || out.some((q) => q.id === p.id)) p.id = newId(p.kind, out);
    if (whyNot(t, out, { ...p, id: undefined }, true) === null) out.push(p);
  }
  return out;
}

export function newId(kind: Kind, items: Placed[]): string {
  let n = 1;
  while (items.some((o) => o.id === kind + n)) n++;
  return kind + n;
}

export function loadItems(t: Terrain, storage: Pick<Storage, 'getItem'> = localStorage): Placed[] {
  try { const s = JSON.parse(storage.getItem(KEY) || 'null') as IslandSave | null; return cleanItems(t, s?.items); } catch { return []; }
}
export function saveItems(items: Placed[], storage: Pick<Storage, 'setItem'> = localStorage): void {
  try { storage.setItem(KEY, JSON.stringify({ v: 1, items } satisfies IslandSave)); } catch { /* storage full or blocked: the island still works this visit */ }
}

/** Where the first shelter goes: the nearest good 2 x 2 spot to the boat, on the plain if one is close. */
export function shelterSpot(t: Terrain): { x: number; z: number } {
  const bx = t.boat % N, bz = (t.boat / N) | 0;
  let best: { x: number; z: number } | null = null, bestD = Infinity;
  for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    if (whyNot(t, [], { kind: 'hut', x, z, r: 0 }) !== null) continue;
    const d = Math.hypot(x + 0.5 - bx, z + 0.5 - bz) + (t.h[idx(x, z)] === 1 ? 2 : 0);
    if (d >= 2.5 && d < bestD) { bestD = d; best = { x, z }; }
  }
  return best ?? { x: 11, z: 12 };
}
