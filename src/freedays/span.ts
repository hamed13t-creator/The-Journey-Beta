/**
 * A bridge over the stream, as rules. Pure.
 *
 * Real numbers: a board that lies on both ends sags in the middle by F·l³ / (48·E·I) when somebody of the weight F stands there,
 * and I = b·h³ / 12: twice as high is eight times as stiff. Ordinary spruce or pine (class C18 of the European standard EN 338) bends with
 * E = 9 000 N/mm² and breaks from about 18 N/mm².
 */
/** Metres from one bank to the other, and the longest board of the workshop. Every end has to lie on something for a hand's breadth. */
export const GAP = 9, BOARD = 5, REST = 0.2;
/** Its two sides (metres), and what weighs on it (kilograms). */
export const THIN = 0.03, WIDE = 0.2, HERO_KG = 72, DOG_KG = 10;
const E = 9e9, BREAKS = 18e6, G = 9.81;
export type Lie = 'flat' | 'edge';
const sides = (lie: Lie): [number, number] => (lie === 'flat' ? [WIDE, THIN] : [THIN, WIDE]);
/** How far the middle goes down (metres). */
export const sag = (kg: number, metres: number, lie: Lie) => { const [b, h] = sides(lie); return (kg * G * metres ** 3) / (48 * E * ((b * h ** 3) / 12)); };
/** Does the wood hold? */
export const holds = (kg: number, metres: number, lie: Lie) => { const [b, h] = sides(lie); return (kg * G * metres) / 4 / ((b * h ** 2) / 6) < BREAKS; };
/** Places in the stream where stones can lie (metres from our bank). */
export const PLACES = [{ id: 'near', at: 2.4 }, { id: 'middle', at: GAP / 2 }, { id: 'far', at: 6.6 }] as const;
export type PlaceId = (typeof PLACES)[number]['id'];
/** Is a board long enough for both halves? If not, how long the longer one is. */
export const reaches = (id: PlaceId) => { const a = PLACES.find((p) => p.id === id)!.at, long = Math.max(a, GAP - a); return { ok: long + REST <= BOARD, long }; };
