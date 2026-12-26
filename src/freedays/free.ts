/** The days after the story, when the island belongs to the player: what is saved, and what one night changes. Pure. */
import { KINDS, grown, rested, type Fish, type FishId } from './fish';
import { ROWS, SORTS, night, newRow, sort, type Crop, type Row } from './garden';
import { NETS, WISHES, wish } from './wishes';

export interface Free {
  v: 1; /** Days of play; two weeks lie between two of them. */ day: number; /** 0 = morning, 1 = the evening is here. */ time: number;
  rows: Row[]; /** Pieces harvested so far. */ crops: Partial<Record<Crop, number>>; /** The most that one row gave, and with how many plants. */ record: Partial<Record<Crop, { got: number; n: number }>>;
  /** The longest fish of each kind (centimetres). */ best: Partial<Record<FishId, number>>; /** How full the bay is (0..1). */ stock: number; /** The fish with the white spot: its length when it was set free, and on which day. */ friend: { cm: number; day: number } | null;
  bridge: boolean; berries: boolean; /** Pieces of old net that are gone from the beach. */ nets: number[]; /** Food for the evening. */ basket: { fish: number; green: number }; /** Which wish is open. */ wish: number; seen: string[];
}
export const FREE_KEY = 'journey.free.v1';
export const newFree = (): Free => ({ v: 1, day: 1, time: 0, rows: Array.from({ length: ROWS }, newRow), crops: {}, record: {}, best: {}, stock: 0.7, friend: null, bridge: false, berries: false, nets: [], basket: { fish: 0, green: 0 }, wish: 0, seen: [] });

const num = (v: unknown, lo: number, hi: number, or: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(hi, Math.max(lo, v)) : or), obj = (v: unknown) => (v && typeof v === 'object' ? v : {}) as Record<string, unknown>;
/** Broken or strange saves become a good one. */
export function cleanFree(raw: unknown): Free {
  const o = obj(raw), n = newFree(), whole = (v: unknown, hi: number, or = 0) => Math.floor(num(v, 0, hi, or)), pick = <K extends string>(v: unknown, ids: readonly K[], hi: number) => { const q = obj(v), out: Partial<Record<K, number>> = {}; for (const id of ids) { const x = num(q[id], 0, hi, 0); if (x > 0) out[id] = x; } return out; };
  const crops = SORTS.map((s) => s.id), rows = Array.isArray(o.rows) ? o.rows : [], rec = obj(o.record), record: Free['record'] = {}, fr = obj(o.friend), b = obj(o.basket);
  for (const id of crops) { const q = obj(rec[id]); if (num(q.got, 0, 9999, 0) > 0) record[id] = { got: whole(q.got, 9999), n: whole(q.n, 200) }; }
  return { v: 1, day: Math.max(1, whole(o.day, 99999, 1)), time: num(o.time, 0, 1, 0), stock: num(o.stock, 0.1, 1, n.stock), crops: pick(o.crops, crops, 1e6), record, best: pick(o.best, KINDS.map((k) => k.id), 200),
    rows: n.rows.map((d, i) => { const q = obj(rows[i]), crop = crops.includes(q.crop as Crop) ? (q.crop as Crop) : null, m = whole(q.n, crop ? sort(crop).max : 0); return { crop: m ? crop : null, n: m, grown: m && crop ? num(q.grown, 0, sort(crop).nights, 0) : 0, food: num(q.food, 0.05, 1, d.food), wet: num(q.wet, 0, 1, d.wet), watered: q.watered === true }; }),
    friend: num(fr.cm, 1, 200, 0) ? { cm: num(fr.cm, 1, 200, 1), day: whole(fr.day, 99999, 1) } : null, bridge: o.bridge === true, berries: o.berries === true && o.bridge === true, nets: Array.isArray(o.nets) ? [...new Set(o.nets.filter((x): x is number => Number.isInteger(x) && x >= 0 && x < NETS))] : [],
    basket: { fish: whole(b.fish, 99), green: whole(b.green, 999) }, wish: whole(o.wish, WISHES.length - 1), seen: Array.isArray(o.seen) ? o.seen.filter((x): x is string => typeof x === 'string').slice(0, 200) : [] };
}
/** Rain in the two weeks before a day (0 = none, 1 = a lot): always the same for the same day. */
export const rain = (day: number) => { const s = Math.sin(day * 12.9898) * 43758.5453, r = s - Math.floor(s); return r > 0.6 ? r : 0; };
/** Sleep: two weeks later. What was eaten is gone, what was sown has grown, and the bay had time. */
export const sleep = (f: Free): Free => ({ ...f, day: f.day + 1, time: 0, rows: f.rows.map((r) => night(r, rain(f.day + 1))), stock: rested(f.stock), basket: { fish: 0, green: 0 } });
/** The evening call: the wish is fulfilled, and the next one comes. */
export const granted = (f: Free) => wish(f.wish).is(f);
export const nextWish = (f: Free): Free => (granted(f) ? { ...f, wish: Math.min(WISHES.length - 1, f.wish + 1) } : f);
export const once = (f: Free, id: string): Free => (f.seen.includes(id) ? f : { ...f, seen: [...f.seen, id] });
/** The fish with the white spot, as long as it is today; it needs two nights before it takes a hook again. */
export const friendNow = (f: Free): Fish | null => (f.friend && f.day - f.friend.day >= 2 ? { id: 'gilthead', cm: grown(f.friend.cm, f.day - f.friend.day), spot: true } : null);
export function loadFree(st: Pick<Storage, 'getItem'> = localStorage): Free { try { return cleanFree(JSON.parse(st.getItem(FREE_KEY) || 'null')); } catch { return newFree(); } }
export function saveFree(f: Free, st: Pick<Storage, 'setItem'> = localStorage): void { try { st.setItem(FREE_KEY, JSON.stringify(f)); } catch { /* storage blocked: the play goes on this visit */ } }
