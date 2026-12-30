/**
 * The first night in the old house, as rules: one evening's work in one order, where each job makes the next one possible.
 * The rooms show it (inside.ts), nightplay.ts plays it. Pure.
 */
import { allCaught, DRIPS, type DripId, type Placed, type PotId } from './leaks';

/** `sleep` = everything is done, and the night can come. */
export type Job = 'search' | 'door' | 'window' | 'pots' | 'fire' | 'bed' | 'sleep';
export type Beat = 'needs' | 'asleep';
export interface Night {
  /** Somebody looked into every room. */ searched: boolean; /** The broom bars the door. */ door: boolean; /** Adam's rope holds the window. */ window: boolean;
  pots: Placed; fire: boolean; /** Where the mattress lies now. */ bed: [number, number] | null; beat: Beat;
}
export const newNight = (): Night => ({ searched: false, door: false, window: false, pots: {}, fire: false, bed: null, beat: 'needs' });

/** What comes now. */
export const nextJob = (n: Night): Job => (!n.searched ? 'search' : !n.door ? 'door' : !n.window ? 'window' : !allCaught(n.pots) ? 'pots' : !n.fire ? 'fire' : !n.bed ? 'bed' : 'sleep');
/** The hero knows this house: every pot goes where it holds all night. */
export const PLACE: Record<PotId, DripId> = { stewpot: 'steady', saucepan: 'slow', bucket: 'fast' };

/** A saved night that may be damaged or from another version: keep what makes sense. */
export function cleanNight(raw: unknown): Night {
  const n = newNight(), o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, pots = (o.pots ?? {}) as Record<string, unknown>;
  for (const p of Object.keys(PLACE) as PotId[]) if (DRIPS.some((d) => d.id === pots[p]) && !Object.values(n.pots).includes(pots[p] as DripId)) n.pots[p] = pots[p] as DripId;
  if (Array.isArray(o.bed) && o.bed.length === 2 && o.bed.every((q) => typeof q === 'number' && Number.isFinite(q))) n.bed = [o.bed[0], o.bed[1]];
  n.window = o.window === true || o.window === 'held' || o.window === 'tied'; n.door = o.door === true || o.window === 'tied'; n.searched = o.searched === true || n.door || n.window; n.fire = o.fire === true;
  if (n.bed && o.beat === 'asleep') n.beat = 'asleep';
  return n;
}
