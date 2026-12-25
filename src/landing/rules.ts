/**
 * The evening on which the boat comes in: how much a pull at the rope brings (the waves decide with the player), and what
 * the great wave does to the boat. Pure numbers.
 */
/** Seconds from one wave to the next. */
export const WAVE = 3.2;
/** -1 = the wave drags the boat out to sea, 1 = it pushes the boat to the pier. */
export const swell = (t: number) => Math.sin((t / WAVE) * Math.PI * 2);
/** The boat is at the pier after this much rope. */
export const ROPE = 3;
/** When a pull is worth the most: the wave does the work. */
export const slack = (s: number) => s > 0.3;
/** How much rope one pull brings. Against the wave it is little, but never nothing: nobody can fail. */
export const pull = (s: number) => (slack(s) ? 1 : s > -0.4 ? 0.5 : 0.25);

/** What the great wave does with the boat, `t` seconds after it was seen. */
export interface Blow { /** Metres towards the pier, and up. */ in: number; up: number; /** Lies on its side (radians; less than 0 = its mast leans over the pier). */ list: number; /** 0 = whole, 1 = mast down and a hole in the hull. */ hurt: number }
/** The boat rises, is thrown against the pier (at HIT), and lies there with a broken mast and water inside. */
export const HIT = 3.1, OVER = 5.2;
/** The top of the wave is under the boat after this long, and it runs so fast (metres in a second). */
export const CREST = 2.8, SPEED = 7.5;
export const WHOLE: Blow = { in: 0, up: 0, list: 0, hurt: 0 }, WRECKED: Blow = { in: 0.32, up: -0.16, list: -0.34, hurt: 1 };
const step = (a: number, b: number, t: number) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
export function blow(t: number): Blow {
  if (t <= 0) return WHOLE; if (t >= OVER) return WRECKED;
  const lift = step(CREST - 1, CREST, t), thrown = step(CREST - 0.35, HIT, t), sunk = step(HIT, OVER, t);
  return { in: -0.9 * lift * (1 - thrown) + thrown * (0.55 + (WRECKED.in - 0.55) * sunk), up: 1.45 * lift * (1 - step(HIT, HIT + 1.2, t)) + WRECKED.up * sunk, list: 0.24 * lift * (1 - thrown) + thrown * (-0.55 + (WRECKED.list + 0.55) * sunk), hurt: step(HIT, HIT + 0.9, t) };
}
