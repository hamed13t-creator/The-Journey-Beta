/**
 * Phase 1, M3: the farm and its water, as pure rules (no 3D) so they can be tested.
 *
 * The 5 water rules (stated the same way in the game and checked by a teacher before release):
 * 1. Water flows downhill: through a pipe it reaches only ground lower than the water's surface.
 * 2. Tanks hold a fixed amount: more makes them overflow and the extra is lost.
 * 3. 1 litre of water weighs 1 kg: a stand has a load rating; above it, it leans, then cracks after a day.
 * 4. Higher tank, more pressure: a tall stand lifts the water's surface 1 m higher, so it reaches higher ground and flows faster.
 * 5. Rain fills, sun dries: rain on the roof fills the tank (1 mm on 1 m² = 1 L); in the hot dry season everything needs more.
 * Animals never die: thirsty animals are sad and give less. Needs only change while the child plays (a day ends when they say so).
 *
 * The numbers are real-world figures, rounded (checked 2026-12-08):
 * - a goat drinks 4 to 11 L a day, more in hot weather (goats.extension.org): 5 L rainy, 8 L hot dry season.
 * - a laying hen drinks 0.18 to 0.32 L a day, up to 50% more above 30 °C (Ontario OMAFRA): 0.25 L, 0.5 L when hot.
 * - a vegetable bed needs about 25 mm of water a week = about 4 L per m² a day when hot and dry (UMN Extension).
 *   The carrot bed is 3 m x 2 m = 6 m²: 24 L in the dry season, a 12 L top-up in the rainy season (damp soil).
 * - roof rain: litres = roof m² x rain mm x 0.8 (some is lost; roofs give 0.5 to 0.9, Warwick DTU).
 * - a child carries a 5 L bucket; a watering can holds 10 L. A 100 L plastic tank weighs about 8 kg empty, 200 L about 15 kg.
 */
import { channelNet } from './channel';
import { HOME, N, idx, inside, footprint, levelOf, type Terrain, type Placed } from './world';

export type Season = 'rainy' | 'dry';
export const RAINY_DAYS = 5;
export const BUCKET_L = 5;
export const FIELD_M2 = 6;
export const NEED = { goatRainy: 5, goatDry: 8, henRainy: 0.25, henDry: 0.5, fieldRainy: 12, fieldDry: 24 };
export const GOATS = 2, HENS = 4;

export type StandKind = 'short' | 'tall';
export const STAND = { short: { levels: 1, kg: 150 }, tall: { levels: 2, kg: 250 } } as const;  // 1 level = 1 m
export const TANK_SIZES = [100, 200] as const;
export const TANK_KG: Record<number, number> = { 100: 8, 200: 15 };
export const ROOF_M2 = 6, TANK_TOP_M2 = 0.5, ROOF_LOSS = 0.8;
/** Rain in mm on each night of the rainy season (night after day 1, 2, ...). */
export const RAIN_MM = [10, 6, 14, 8, 12];

export interface Tank { cap: number; stand: StandKind; L: number; over: number; broken: boolean }
export interface Farm {
  v: 1;
  day: number;
  tanks: Record<string, Tank>;
  trough: number;                 // litres in the goat trough today
  field: Record<string, number>;  // litres given to each field today
  happyDays: number;
  eggs: number;
  milk: number;
  stamps: number;                 // Master planner stamps
  doneToday: boolean;
  tiers: Record<string, number>;  // problem family -> difficulty level 1..5
  seen: string[];                 // Why? demos and rules already met
  drought: boolean;
  // M4
  stock: Stock;
  safety: boolean;                                  // Safety badge earned in the workshop
  calls: string[];                                  // Oki's fix-it calls done, in order
  callDay: number;                                  // the day of the last call (one a day)
  journal: Record<string, Card>;                    // Field Journal cards and their review boxes
  lastQuiz: string;                                 // local date of the last journal quiz
  trails: string[];                                 // Library trails unlocked
}
export interface Stock { planks: number; bamboo: number; pipes: number; buckets: number }
export interface Card { got: string; box: number; due: string }
/** Pipe pieces not yet laid (stock.pipes counts all pieces ever made). */
export const pipesFree = (f: Farm, items: Placed[]) => Math.max(0, f.stock.pipes - items.filter((p) => p.kind === 'pipe').length);
export const newFarm = (): Farm => ({ v: 1, day: 1, tanks: {}, trough: 0, field: {}, happyDays: 0, eggs: 0, milk: 0, stamps: 0, doneToday: false, tiers: {}, seen: [], drought: false,
  stock: { planks: 12, bamboo: 2, pipes: 6, buckets: 1 }, safety: false, calls: [], callDay: 0, journal: {}, lastQuiz: '', trails: [] });
/** Each new day the forest and the river bank give this much (fallen wood, bamboo). */
export const GATHER = { planks: 4, bamboo: 2 };

export const seasonOf = (day: number): Season => (day <= RAINY_DAYS ? 'rainy' : 'dry');
/** Rain in the air: every day of the rainy season but the first one, the bright morning after the storm. */
export const rainsOn = (day: number) => day > 1 && seasonOf(day) === 'rainy';
export const fieldNeed = (day: number) => (seasonOf(day) === 'rainy' ? NEED.fieldRainy : NEED.fieldDry);
export const goatNeed = (day: number) => (seasonOf(day) === 'rainy' ? NEED.goatRainy : NEED.goatDry);
export const henNeed = (day: number) => (seasonOf(day) === 'rainy' ? NEED.henRainy : NEED.henDry);

export interface Needs { goats: number; hens: number; fields: { id: string; L: number }[]; total: number }
/** Today's water need in litres, from what is built. Animals only once the pen exists. */
export function needs(items: Placed[], day: number): Needs {
  const pen = items.some((p) => p.kind === 'pen');
  const goats = pen ? GOATS * goatNeed(day) : 0, hens = pen ? HENS * henNeed(day) : 0;
  const fields = items.filter((p) => p.kind === 'field').map((p) => ({ id: p.id, L: fieldNeed(day) }));
  return { goats, hens, fields, total: goats + hens + fields.reduce((a, f) => a + f.L, 0) };
}
/** The same need in 5 L buckets (for the youngest): a goat 1 or 2, the hens together 1, a field 3 or 5. */
export const bucketsFor = (L: number) => Math.ceil(L / BUCKET_L);
export function needsInBuckets(n: Needs): number {
  return bucketsFor(n.goats / GOATS) * (n.goats ? GOATS : 0) + (n.hens ? 1 : 0) + n.fields.reduce((a, f) => a + bucketsFor(f.L), 0);
}

/** Steps from the pen to the nearest river tile, and to the well (both by the shortest straight walk). */
export function distances(t: Terrain, items: Placed[]): { river: number; well: number | null } {
  const pen = items.find((p) => p.kind === 'pen'), from = pen ? footprint(pen.kind, pen.x, pen.z, pen.r, pen) : [[12, 12] as [number, number]];
  let river = Infinity;
  const ch = channelNet(t, items).wet;          // S4: a channel brings the stream closer
  for (let i = 0; i < N * N; i++) if ((t.river[i] && t.h[i] > 0) || ch.has(i)) for (const [x, z] of from) river = Math.min(river, Math.abs((i % N) - x) + Math.abs(((i / N) | 0) - z));
  const well = items.find((p) => p.kind === 'well');
  const wd = well ? Math.min(...from.map(([x, z]) => Math.abs(well.x - x) + Math.abs(well.z - z))) : null;
  return { river: river === Infinity ? 20 : river, well: wd };
}
/** A well gives this many litres a day (less in the dry season, much less in a drought). */
export const wellYield = (day: number, drought: boolean) => (drought ? 30 : seasonOf(day) === 'rainy' ? 500 : 300);

/* ---------- rules 1 and 4: pipes ---------- */
export interface PipeNet { reaches: Set<string>; wet: Set<number>; dry: Set<number>; why: Map<number, 'uphill'> }
/**
 * Water leaves a tank at its head height (ground level + stand levels) and runs through connected pipe tiles.
 * A pipe tile gets water if its ground is lower than the head (rules 1 and 4). Length does not stop water, it only slows it.
 * A pen or field is reached if a wet pipe (or the tank) touches it.
 */
export function pipeNet(t: Terrain, items: Placed[], farm: Farm): PipeNet {
  const pipes = new Set(items.filter((p) => p.kind === 'pipe').map((p) => idx(p.x, p.z)));
  const wet = new Set<number>(), dry = new Set<number>(), why = new Map<number, 'uphill'>(), reaches = new Set<string>();
  const wetTanks: number[] = [];
  for (const tank of items.filter((p) => p.kind === 'tank')) {
    const tk = farm.tanks[tank.id]; if (!tk || tk.broken) continue;
    const st = STAND[tk.stand], head = levelOf(t, tank) + st.levels, start = idx(tank.x, tank.z);
    wetTanks.push(start);
    const dist = new Map([[start, 0]]), todo = [start];
    while (todo.length) {
      const i = todo.shift()!, x = i % N, z = (i / N) | 0;
      for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax, nz = z + az, j = idx(nx, nz);
        if (!inside(nx, nz) || !pipes.has(j) || dist.has(j)) continue;
        const d = dist.get(i)! + 1;
        if (t.h[j] >= head) { if (!wet.has(j)) { dry.add(j); why.set(j, 'uphill'); } continue; }
        dist.set(j, d); wet.add(j); dry.delete(j); why.delete(j); todo.push(j);
      }
    }
  }
  for (const p of pipes) if (!wet.has(p) && !dry.has(p)) dry.add(p);         // not joined to any tank
  const sources = [...wet, ...wetTanks];
  for (const it of items.filter((p) => p.kind === 'pen' || p.kind === 'field')) {
    const cells = footprint(it.kind, it.x, it.z, it.r, it);
    if (sources.some((s) => cells.some(([x, z]) => Math.abs(x - (s % N)) + Math.abs(z - ((s / N) | 0)) === 1))) reaches.add(it.id);
  }
  return { reaches, wet, dry, why };
}

/* ---------- rule 3: stand load ---------- */
export const emptyKg = (cap: number) => TANK_KG[cap] ?? Math.round(cap * 0.08);
export const tankKg = (tk: Tank) => tk.L + emptyKg(tk.cap);     // water (1 L = 1 kg) + the tank itself
export const overloaded = (tk: Tank) => !tk.broken && tankKg(tk) > STAND[tk.stand].kg;
export const safeLitres = (tk: Tank) => Math.min(tk.cap, STAND[tk.stand].kg - emptyKg(tk.cap));

/* ---------- rule 2 and 5: rain into tanks, a new day ---------- */
/** Rain in mm on the night after `day` (none in the dry season). */
export const rainMm = (day: number) => (seasonOf(day) === 'rainy' ? RAIN_MM[(day - 1) % RAIN_MM.length] : 0);
/** Does the tank stand close enough to a roof (the old house, or a hut) for its gutter to feed it? */
export function byRoof(items: Placed[], tank: Placed): boolean {
  const hut = items.find((p) => p.kind === 'hut'), near = (x: number, z: number) => Math.abs(x - tank.x) + Math.abs(z - tank.z) <= 2;
  const away = (at: number, from: number, long: number) => Math.min(Math.max(at, from), from + long - 1);        // the tile of the house that is nearest
  return near(away(tank.x, HOME.x, HOME.w), away(tank.z, HOME.z, HOME.d)) || (!!hut && footprint('hut', hut.x, hut.z, hut.r, hut).some(([x, z]) => near(x, z)));
}
/** Rain into a tank on the night after `day`: its own open top, plus the part of a roof that the gutter drains (ROOF_M2) if it stands by one. */
export function rainFor(t: Terrain, items: Placed[], tank: Placed, day: number): number {
  void t;
  const mm = rainMm(day);
  return Math.round(mm * (TANK_TOP_M2 + (byRoof(items, tank) ? ROOF_M2 * ROOF_LOSS : 0)));
}

export interface DayReport { happy: boolean; troughShort: number; fieldsShort: number; rain: number; spilled: number; cracked: string[]; leaning: string[]; seasonTurned: boolean; droughtStarted: boolean; eggs: number; milk: number; mm: number }

/** End the day: animals and fields judged, produce collected, then tomorrow's rain, stand stress and season. */
export function endDay(t: Terrain, items: Placed[], f: Farm, age: number): { farm: Farm; report: DayReport } {
  const n = needs(items, f.day);
  const troughShort = Math.max(0, n.goats + n.hens - f.trough);
  const fieldsShort = n.fields.reduce((a, fl) => a + Math.max(0, fl.L - (f.field[fl.id] ?? 0)), 0);
  const happy = (n.goats + n.hens > 0) && troughShort === 0;
  // a laying hen gives about 5 eggs a week, a milk goat 1 to 3 L a day; thirst cuts both sharply
  const eggs = n.hens ? (troughShort === 0 ? 3 : 1) : 0, milk = n.goats ? (troughShort === 0 ? 3 : 1) : 0;
  const day = f.day + 1, tanks: Record<string, Tank> = {};
  let rain = 0, spilled = 0;
  const cracked: string[] = [], leaning: string[] = [];
  for (const tank of items.filter((p) => p.kind === 'tank')) {
    const tk = { ...(f.tanks[tank.id] ?? { cap: 100, stand: 'short' as StandKind, L: 0, over: 0, broken: false }) };
    if (overloaded(tk)) { tk.over += 1; if (tk.over >= 2) { tk.broken = true; tk.L = 0; cracked.push(tank.id); } }
    else tk.over = 0;
    const r = rainFor(t, items, tank, f.day);
    if (r && !tk.broken) { const room = tk.cap - tk.L; spilled += Math.max(0, r - room); tk.L = Math.min(tk.cap, tk.L + r); rain += r; }
    if (overloaded(tk)) leaning.push(tank.id);
    tanks[tank.id] = tk;
  }
  const seasonTurned = seasonOf(day) !== seasonOf(f.day);
  const droughtStarted = !f.drought && age >= 11 && day >= RAINY_DAYS + 3;
  return {
    farm: { ...f, day, tanks, trough: 0, field: {}, doneToday: false, stock: { ...f.stock, planks: f.stock.planks + GATHER.planks, bamboo: f.stock.bamboo + GATHER.bamboo }, happyDays: f.happyDays + (happy ? 1 : 0), eggs: f.eggs + eggs, milk: f.milk + milk, drought: f.drought || droughtStarted },
    report: { happy, troughShort, fieldsShort, rain, spilled, cracked, leaning, seasonTurned, droughtStarted, eggs, milk, mm: rainMm(f.day) },
  };
}

/* ---------- saving ---------- */
const KEY = 'journey.farm.v3';
export function loadFarm(st: Pick<Storage, 'getItem'> = localStorage): Farm {
  try { const f = JSON.parse(st.getItem(KEY) || 'null') as Farm | null; return f && f.v === 1 ? { ...newFarm(), ...f, stock: { ...newFarm().stock, ...(f.stock ?? {}) } } : newFarm(); } catch { return newFarm(); }
}
export function saveFarm(f: Farm, st: Pick<Storage, 'setItem'> = localStorage) { try { st.setItem(KEY, JSON.stringify(f)); } catch { /* ignore */ } }
export const FARM_KEY = KEY;
