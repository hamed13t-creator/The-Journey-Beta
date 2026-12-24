/**
 * The tower, as rules: steps that a foot can trust, a crack that howls, a ring for the electricity and a battery that has to
 * last through dark nights. Pure.
 *
 * Real numbers: a safe step rises at most 22 cm and goes at least 22.5 cm forward (Scottish building standards, domestic
 * handbook 2022, 4.3.2; the workshop uses the same). A lighthouse light of today with LEDs needs 12 watts (Sabik LED 350,
 * nauticexpo.com); lanterns of that size run on a gel battery of 12 volts and 60 amp hours (Almarin SC 160 II), that is
 * 12 x 60 = 720 watt hours. A lead battery that is regularly emptied to half lives about twice as long as one that is emptied
 * further ("50% DOD", solar-electric.com, deep cycle battery FAQ). In Athens the shortest day has 9 hours 32 minutes
 * (timeanddate.com), so the longest night has about 14.5 hours. Air that blows over an opening makes the air behind it
 * swing: the bigger the room, the deeper the tone (Helmholtz resonance, as in a bottle).
 */
import type { Stage } from '../../island/placement';
import { BROKEN, GOING, RISE } from '../workshop/rules';

/* ---- the stairs ---- */
/** Rises from one floor to the next, and the last step that is still good. */
export const RISES = 16, GOOD = RISES - 1 - BROKEN;
/** What is missing: so many centimetres up and forward, from the last good step to the landing. */
export const GAP = { up: (RISES - GOOD) * RISE, on: (RISES - GOOD) * GOING };
/** Height and depth of every step, when `boards` boards fill the gap. The landing itself is the last step up. */
export const split = (boards: number) => ({ rise: GAP.up / (boards + 1), going: GAP.on / (boards + 1) });
export type Steps = 'good' | 'high' | 'flat';
/** How it feels under the feet: too high to climb, or so little room that the heel hangs in the air. */
export const feels = (boards: number): Steps => { const { rise, going } = split(boards); return rise > 22 ? 'high' : going < 22.5 ? 'flat' : 'good'; };
export type Built = Steps | 'odd' | 'short' | 'far';
/** Steps of a chosen height (and depth), one after the other: does the last one meet the landing? */
export function builds(rise: number, going?: number): Built {
  const n = GAP.up / rise; if (rise > 22) return 'high'; if (Math.abs(n - Math.round(n)) > 0.01) return 'odd';
  const deep = going ?? GAP.on / n; if (deep < 22.5) return 'flat'; const end = deep * n - GAP.on; return end < -1 ? 'short' : end > 1 ? 'far' : 'good';
}
/** Posts for the four boards, from the shortest to the longest. */
export const POSTS = Array.from({ length: BROKEN }, (_, i) => (i + 1) * RISE);
export type Post = 'good' | 'high' | 'low';
/** The youngest set one post after the other. */
export const fitsNext = (post: number, set: number): Post => (post === POSTS[set] ? 'good' : post > POSTS[set] ? 'high' : 'low');

/* ---- the howl ---- */
/** Where the crack is on the landing (degrees around the tower, 0 = south, 90 = east), and other places that look guilty. */
export const CRACK = 268;
/** How strongly the ribbon flies at this distance from the crack (0..1). */
export const draught = (metres: number) => Math.max(0, Math.min(1, 1.15 - metres / 1.9)) ** 1.5;
export const NEAR = 0.75;
/** The tone of a bottle, compared with an empty one: half the air sings higher (one over the root of the air that is left). */
export const tone = (air: number) => 1 / Math.sqrt(air);
export type Filler = 'cloth' | 'sand' | 'mortar';
export const holds = (f: Filler) => f === 'mortar';

/* ---- a ring for the electricity ---- */
export type Port = 'plus' | 'minus' | 'switchA' | 'switchB' | 'fuseA' | 'fuseB' | 'lampA' | 'lampB';
export type Wire = [Port, Port];
export const PARTS = { switch: ['switchA', 'switchB'], fuse: ['fuseA', 'fuseB'], lamp: ['lampA', 'lampB'] } as const;
export type Part = keyof typeof PARTS;
/** Which parts are on the board; the fuse only for those who already know a ring. */
export const board = (s: Stage): Part[] => (s === 'helper' ? ['switch', 'lamp'] : ['switch', 'fuse', 'lamp']);
/** The coloured ends that belong together, for the youngest. */
export const COLOURS: Partial<Record<Port, string>> = { plus: '#C4553A', switchA: '#C4553A', switchB: '#E0A53A', lampA: '#E0A53A', lampB: '#3E7FA0', minus: '#3E7FA0' };
const same = (a: Wire, b: Wire) => (a[0] === b[0] && a[1] === b[1]) || (a[0] === b[1] && a[1] === b[0]);
/** Put a wire between two ends, or take it away when it is there already. */
export const wire = (wires: Wire[], a: Port, b: Port): Wire[] => (a === b ? wires : wires.some((w) => same(w, [a, b])) ? wires.filter((w) => !same(w, [a, b])) : [...wires, [a, b]]);
export type Flow = { is: 'ring' | 'short' | 'open' | 'always' | 'bare'; /** The way of the electricity, as far as it comes. */ way: Port[] };
/**
 * Where the electricity goes from the plus side of the battery. `ring`: through every part and home again. `short`: home
 * without meeting the lamp. `always`: the switch is left out, `bare`: the fuse is left out. `open`: a dead end.
 */
export function flow(wires: Wire[], parts: Part[]): Flow {
  const inside: Wire[] = parts.map((p) => [PARTS[p][0], PARTS[p][1]]), next = (at: Port) => [...wires, ...inside].flatMap((w) => (w[0] === at ? [w[1]] : w[1] === at ? [w[0]] : []));
  const home: Port[][] = []; let far: Port[] = ['plus'];
  const walk = (way: Port[]) => { const at = way[way.length - 1]; if (at === 'minus') { home.push(way); return; } if (way.length > far.length) far = way; for (const n of next(at)) if (!way.includes(n)) walk([...way, n]); };
  walk(['plus']); if (!home.length) return { is: 'open', way: far };
  // a wire from one end of a part to its other end leads around it: the electricity takes that way
  const around = (p: Part) => wires.some((w) => same(w, [PARTS[p][0], PARTS[p][1]])), meets = (way: Port[], p: Part) => way.includes(PARTS[p][0]) && way.includes(PARTS[p][1]) && !around(p), without = (p: Part) => (parts.includes(p) ? home.find((w) => !meets(w, p)) : undefined);
  const short = without('lamp'); if (short) return { is: 'short', way: short }; const on = without('switch'); if (on) return { is: 'always', way: on }; const bare = without('fuse'); return bare ? { is: 'bare', way: bare } : { is: 'ring', way: home[0] };
}

/* ---- dark nights ---- */
export const LAMP_W = 12, VOLT = 12, AMP_H = 60, NIGHT_H = 14.5;
export const FULL = VOLT * AMP_H, HALF = FULL / 2, PER_NIGHT = LAMP_W * NIGHT_H;
/** What is left of the battery (0..1) after so many nights without any sun. */
export const left = (nights: number) => Math.max(0, 1 - (nights * PER_NIGHT) / FULL);
/** Whole nights before the battery is emptied below its half. */
export const SAFE_NIGHTS = Math.floor(HALF / PER_NIGHT);
export type Nights = 'good' | 'tired' | 'dark' | 'few';
export const lasts = (nights: number): Nights => (nights < SAFE_NIGHTS ? 'few' : nights === SAFE_NIGHTS ? 'good' : left(nights) > 0 ? 'tired' : 'dark');

/** The tower is a long day's work: it is saved after every part, and goes on there. */
export const CHAPTERS = ['stairs', 'howl', 'lamp', 'light'] as const;
export type Chapter = (typeof CHAPTERS)[number];
export const cleanChapter = (raw: unknown): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(0, Math.min(CHAPTERS.length - 1, Math.floor(raw))) : 0);
