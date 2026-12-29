/** Where things are on the free days, and where nobody can go yet. Pure. */
import type { No } from '../terrain/path';
import type { Spot2 } from '../terrain/places';

/** The stream from its spring to the sea (x, z), a little on our side of the water. */
const STREAM: [number, number][] = [[20, -38], [20, -22], [27, -10], [33, 1], [35.4, 8], [38, 16], [42.6, 24], [47, 31], [49.4, 37], [50.6, 46], [52.4, 58], [58, 72], [61, 86], [62.5, 100], [63, 122]];
/** How far east the stream runs at this height of the map. */
export function streamAt(z: number): number { const l = STREAM; if (z <= l[0][1]) return Infinity; for (let i = 1; i < l.length; i++) if (z <= l[i][1]) { const [a, b] = [l[i - 1], l[i]], k = (z - a[1]) / (b[1] - a[1]); return a[0] + (b[0] - a[0]) * k; } return l[l.length - 1][0]; }
/** Behind the stream lies the forest, and only a bridge leads there; behind the mountains lies the bay that one reaches by boat. */
export const closed = (bridge: boolean): No => (x, z) => z < -80 || (!bridge && x > streamAt(z));

/** Where one walks in: the door of the old house, the open front of the workshop. */
export const HOME_IN: Spot2 = { x: -35.6, z: 64.95 }, SHOP_IN: Spot2 = { x: -62, z: 44.4 };
/** Where the boat was washed up, and where the hero steps into her when she lies at the pier. */
export const BOAT: Spot2 = { x: -23.6, z: 94.6 }, ABOARD: Spot2 = { x: -25.15, z: 104.2 };

/** The last board of the pier: here one fishes, and looks south. */
export const ANGLER: Spot2 = { x: -26, z: 108.3 };
/** Before the stream, where the old bridge stood: its two banks, and where the way goes on. */
export const BANK: Spot2 = { x: 46.2, z: 43.8 }, OVER: Spot2 = { x: 58.6, z: 31.9 };
/** From one bank to the other (the first and the last metre of the gap). */
export const GAP_FROM: Spot2 = { x: 49.2, z: 40.9 }, GAP_TO: Spot2 = { x: 55.7, z: 34.7 };
/** Four rows behind the old fence. */
export const GATE: Spot2 = { x: 12.4, z: 60.5 }, BEDS: Spot2[] = [{ x: 16.6, z: 58.4 }, { x: 16.6, z: 62.8 }, { x: 22.4, z: 58.4 }, { x: 22.4, z: 62.8 }];
/** Red berries under the trees. */
export const BERRIES: Spot2 = { x: 92, z: 30.5 };
/** Pieces of old net on the beach of the bay, and where the seal likes to lie. */
export const NET_AT: Spot2[] = [{ x: -44, z: 92.6 }, { x: -36, z: 93.6 }, { x: -15, z: 93.4 }, { x: -7, z: 95.6 }, { x: -48.5, z: 98.5 }], SEAL: Spot2 = { x: -41, z: 95.4 };
