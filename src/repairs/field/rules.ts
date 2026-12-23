/**
 * The field and the wild animals, as rules. Pure.
 *
 * Real numbers: broad beans are sown 5 to 7.5 cm deep and 15 to 23 cm apart, on a sunny place (Royal Horticultural
 * Society, "How to grow broad beans"). A vegetable garden needs about one inch of water a week, that is 25 litres on
 * every square metre, and soil that is covered keeps it longer (University of Minnesota Extension, "Watering the vegetable
 * garden"). Goats and hens that are not used to people keep a distance: whoever moves fast makes them run, whoever stands
 * still may come nearer (Penn State Extension, "Working safely around farm animals").
 */
import type { Stage } from '../../island/placement';

/* ---- a bean ---- */
export const DEPTH = { min: 5, max: 7.5 }, DEEPEST = 14;
export type Sown = 'shallow' | 'good' | 'deep';
/** A finger is not a ruler: half a centimetre more or less is fine. */
export const sown = (cm: number): Sown => (cm < DEPTH.min - 0.5 ? 'shallow' : cm > DEPTH.max + 0.5 ? 'deep' : 'good');
/** One row in metres, and how far apart so many beans lie in it (centimetres). */
export const ROW = 2;
export const apart = (beans: number) => (ROW * 100) / beans;
export type Room = 'crowded' | 'good' | 'empty';
export const room = (beans: number): Room => { const a = apart(beans); return a < 14 ? 'crowded' : a > 26 ? 'empty' : 'good'; };

/* ---- water ---- */
/** How deep the soil is wet after pouring (centimetres), and what that is worth for a bean at this depth. */
export type Soak = 'dry' | 'good' | 'flood';
export const soaked = (wet: number, bean: number): Soak => (wet < bean ? 'dry' : wet > bean + 6.5 ? 'flood' : 'good');
export const LITRES_M2_WEEK = 25, BED_M2 = 1.8, BUCKET = 10;
export const weekLitres = () => LITRES_M2_WEEK * BED_M2;
export const weekBuckets = () => Math.ceil(weekLitres() / BUCKET);

/* ---- somebody who does not know you ---- */
export interface Shy { /** 0 = runs away at once, 1 = friends. */ trust: number; mood: 'eat' | 'look' | 'flee'; /** Seconds that this mood still lasts, and that somebody has moved while it looked. */ left: number; seen: number }
export const EYES: Record<Stage, { eat: number; look: number; grace: number }> = { helper: { eat: 3.6, look: 1.6, grace: 0.9 }, builder: { eat: 3, look: 1.8, grace: 0.7 }, engineer: { eat: 2.5, look: 2, grace: 0.55 }, planner: { eat: 2.2, look: 2.2, grace: 0.5 } };
export const NEAR = 6.5, REACH = 1.7;
export const newShy = (s: Stage): Shy => ({ trust: 0, mood: 'eat', left: EYES[s].eat, seen: 0 });
/** One step in time: `dist` metres away somebody moves or stands still. */
export function shy(a: Shy, s: Stage, now: { dist: number; moving: boolean }, dt: number): Shy {
  const e = EYES[s], left = a.left - dt; if (a.mood === 'flee') return left > 0 ? { ...a, left } : { ...a, mood: 'eat', left: e.eat, seen: 0 };
  if (now.dist > NEAR) return { ...a, mood: 'eat', left: Math.max(e.eat * 0.6, left), seen: 0 };
  if (a.mood === 'eat') return left > 0 ? { ...a, left } : { ...a, mood: 'look', left: e.look, seen: 0 };
  const seen = now.moving ? a.seen + dt : a.seen; if (seen > e.grace) return { trust: Math.max(0, a.trust - 0.2), mood: 'flee', left: 1.6, seen: 0 };
  return left > 0 ? { ...a, left, seen } : { trust: Math.min(1, a.trust + (now.dist < 4 ? 0.25 : 0.12)), mood: 'eat', left: e.eat, seen: 0 };
}

/* ---- hens and grain ---- */
export interface P { x: number; z: number }
/** Hens see the next grains only when they lie near enough (metres). */
export const SIGHT = 1.7;
/** Which grains the hens find, one after the other, from where they are. */
export function trail(from: P, grains: P[]): number[] {
  const out: number[] = []; let at = from; for (;;) { let best = -1, bd = SIGHT; grains.forEach((g, i) => { const d = Math.hypot(g.x - at.x, g.z - at.z); if (!out.includes(i) && d <= bd) { bd = d; best = i; } }); if (best < 0) return out; out.push(best); at = grains[best]; }
}

/* ---- milk ---- */
/** Litres of one milking, and where a fair share for the kid ends. */
export const MILK = { all: 1.6, fair: 0.8, over: 1.15 };
