/**
 * The northern sky, as rules: real stars at their real places, and how they turn. Pure.
 *
 * Right ascension (hours) and declination (degrees) for the year 2000 and the brightness (magnitude, small = bright) are
 * those of the common star catalogues (Yale Bright Star Catalogue / Hipparcos). The sky turns once in 23 hours and 56
 * minutes around the pole, 15 degrees an hour; the pole star stands two thirds of a degree beside it. How high the pole
 * stands over the horizon is how far north of the equator somebody is.
 */
export type Vec = [number, number, number];
export interface Star { id: string; ra: number; dec: number; mag: number }
const s = (id: string, ra: number, dec: number, mag: number): Star => ({ id, ra, dec, mag });
/** The Big Dipper from the front edge of its bowl to the end of its handle. */
export const DIPPER = ['merak', 'dubhe', 'megrez', 'phecda', 'alioth', 'mizar', 'alkaid'] as const;
/** The lines that make a pan of them. */
export const PAN: [string, string][] = [['dubhe', 'merak'], ['merak', 'phecda'], ['phecda', 'megrez'], ['megrez', 'dubhe'], ['megrez', 'alioth'], ['alioth', 'mizar'], ['mizar', 'alkaid']];
export const POLE = 'polaris';
export const STARS: Star[] = [
  s('polaris', 2.530, 89.26, 2.0), s('dubhe', 11.062, 61.75, 1.8), s('merak', 11.031, 56.38, 2.4), s('phecda', 11.897, 53.69, 2.4), s('megrez', 12.257, 57.03, 3.3), s('alioth', 12.9, 55.96, 1.8), s('mizar', 13.399, 54.93, 2.2), s('alkaid', 13.792, 49.31, 1.9),
  s('kochab', 14.845, 74.16, 2.1), s('pherkad', 15.345, 71.83, 3.0), s('yildun', 17.537, 86.59, 4.4), s('epsilon-umi', 16.766, 82.04, 4.2), s('zeta-umi', 15.734, 77.79, 4.3), s('eta-umi', 16.292, 75.76, 5.0),
  s('schedar', 0.675, 56.54, 2.2), s('caph', 0.153, 59.15, 2.3), s('gamma-cas', 0.945, 60.72, 2.5), s('ruchbah', 1.43, 60.24, 2.7), s('segin', 1.907, 63.67, 3.4),
  s('alderamin', 21.31, 62.59, 2.5), s('alfirk', 21.478, 70.56, 3.2), s('errai', 23.656, 77.63, 3.2), s('eltanin', 17.943, 51.49, 2.2), s('rastaban', 17.507, 52.3, 2.8), s('eta-dra', 16.4, 61.51, 2.7), s('edasich', 15.415, 58.97, 3.3), s('thuban', 14.073, 64.38, 3.7),
  s('vega', 18.616, 38.78, 0), s('deneb', 20.69, 45.28, 1.25), s('capella', 5.278, 46, 0.1), s('arcturus', 14.261, 19.18, 0), s('mirfak', 3.405, 49.86, 1.8), s('altair', 19.846, 8.87, 0.8),
];
export const star = (id: string) => STARS.find((q) => q.id === id)!;
const RAD = Math.PI / 180;
/** Our island lies as far north as the middle of the Mediterranean. */
export const LAT = 36;
/** The whole sky is one ball: seen from here it turns around `AXIS` by this angle, against the clock when somebody looks north. */
export const AXIS: Vec = [0, Math.sin(LAT * RAD), -Math.cos(LAT * RAD)], turned = (hour: number) => -(hour - EVENING) * 15 * RAD;
/** Where a star stands (x east, y up, z south) when the clock of the stars shows `hour`. */
export function where(q: { ra: number; dec: number }, hour: number, lat = LAT): Vec {
  const H = (hour - q.ra) * 15 * RAD, d = q.dec * RAD, L = lat * RAD; return [-Math.cos(d) * Math.sin(H), Math.sin(d) * Math.sin(L) + Math.cos(d) * Math.cos(H) * Math.cos(L), -(Math.sin(d) * Math.cos(L) - Math.cos(d) * Math.cos(H) * Math.sin(L))];
}
export const angle = (a: Vec, b: Vec) => Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))) / RAD;
/** How far (degrees) a star wanders over the sky in so many hours. */
export const wanders = (q: Star, hour: number, hours: number) => angle(where(q, hour), where(q, hour + hours));
/** It stands still for everybody who only has eyes. */
export const stays = (q: Star) => wanders(q, 0, 6) < 2;
/** From the front edge of the pan straight on: `k` edges beyond its upper star. */
export function beyond(k: number, hour: number): Vec {
  const a = where(star('merak'), hour), b = where(star('dubhe'), hour), t = angle(a, b) * RAD, u = t * (1 + k), p = a.map((v, i) => (v * Math.sin(t - u) + b[i] * Math.sin(u)) / Math.sin(t)); return p as Vec;
}
/** In the evening of the story: the pan stands upright, left above the pole star. */
export const EVENING = 14.6;
