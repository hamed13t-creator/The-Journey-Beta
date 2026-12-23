/**
 * The old pier, as rules. Pure.
 *
 * Real numbers: a beam that lies on two supports and carries a load P in its middle has to stand the bending moment
 * M = P · L / 4; the stress in it is M / Z with Z = b · h² / 6, and seasoned softwood may carry 8 N/mm², with a stiffness of
 * 8400 N/mm² (FAO, "Farm structures in tropical climates", design of simple beams). It sags by P · L³ / (48 · E · I), so half the
 * span means an eighth of the sag. From high water to low water the sea needs 6 hours and 12.5 minutes (NOAA, "Tides and water
 * levels"). One litre of water weighs one kilogram.
 */
import type { Stage } from '../../island/placement';

const G = 9.81, E = 8.4e9, ALLOWED = 8e6, B = 0.06, H = 0.1, BEAMS = 2;
/** The part of the pier that lost its middle post (metres), and where its two good supports stand. */
export const GAP = { from: -2, to: -6, long: 4 };
/** The two parts of the beam when a new post stands `at` metres from the southern support. */
export const spans = (at: number | null): number[] => (at === null || at <= 0.05 || at >= GAP.long - 0.05 ? [GAP.long] : [at, GAP.long - at]);
export const longest = (at: number | null) => Math.max(...spans(at));
/** Kilograms that the pier carries safely in the middle of its longest part. */
export const carries = (at: number | null) => ((4 * ALLOWED * ((B * H * H) / 6)) / longest(at) / G) * BEAMS;
/** How far the beam bends down (metres) under this load. */
export const sag = (kg: number, span: number) => ((kg * G) / BEAMS * span ** 3) / (48 * E * ((B * H ** 3) / 12));

export const LAMP = 120, CART = 30, HERO = 70, NEED = LAMP + CART + HERO, BARREL = 50;
/** Barrels full of water that weigh at least as much as what has to go over the pier. */
export const BARRELS = Math.ceil(NEED / BARREL);
export type Load = 'fine' | 'creaks' | 'breaks';
/** Old wood warns before it breaks. */
export const bears = (kg: number, at: number | null): Load => { const k = kg / carries(at); return k <= 1 ? 'fine' : k <= 1.2 ? 'creaks' : 'breaks'; };

/* ---- the tide ---- */
export const TIDE_H = 12 + 25 / 60;
/** The sea `hours` after high water: 1 = high, 0 = low. */
export const water = (hours: number) => 0.5 + 0.5 * Math.cos((2 * Math.PI * hours) / TIDE_H);
export type Shore = 'deep' | 'knee' | 'dry';
export const shore = (hours: number): Shore => { const w = water(hours); return w < 0.1 ? 'dry' : w < 0.3 ? 'knee' : 'deep'; };
/** Most hours that a player can wait at once. */
export const WAIT_MAX = 12;
export const helpWait: Record<Stage, boolean> = { helper: true, builder: true, engineer: false, planner: false };
