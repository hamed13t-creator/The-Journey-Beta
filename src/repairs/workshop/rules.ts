/**
 * The workshop, as rules. Pure.
 *
 * Real numbers: a fine hand saw takes away 1.2 mm of wood with every cut (leevalley.com, professional handsaw, kerf
 * 0.048 inch). Stairs that are safe for a family rise at most 22 cm a step, go at least 22.5 cm forward and are never
 * steeper than 42 degrees; twice the rise and one going together make 55 to 70 cm (Scottish building standards, domestic
 * handbook 2022, 4.3.2 and table 4.3). A step has to be level, or everything on it (feet too) slides.
 */
import type { Stage } from '../../island/placement';

/* ---- measuring ---- */
/** How wide the steps of the tower are, how long a board is, and how many steps are broken. */
export const STEP = 60, BOARD = 250, BROKEN = 4;
/** The old tape: its first two centimetres broke off long ago, so its end says "2". */
export const TAPE_GONE = 2;
export const KERF = 0.12;
/** What the tape shows at a place that is really `cm` away from the end of the board. */
export const reads = (cm: number, whole: boolean) => cm + (whole ? 0 : TAPE_GONE);
export const TOL: Record<Stage, number> = { helper: 2.2, builder: 1.2, engineer: 0.7, planner: 0.5 };
export type Fit = 'short' | 'good' | 'long';
export const fits = (cm: number, s: Stage): Fit => (cm < STEP - TOL[s] ? 'short' : cm > STEP + TOL[s] ? 'long' : 'good');
/** Whole steps out of one board, and what is left of it (centimetres); every cut turns a little wood into dust. */
export const stepsFrom = (board = BOARD, step = STEP) => Math.floor((board + KERF) / (step + KERF));
export const rest = (n: number, board = BOARD, step = STEP) => board - n * step - n * KERF;

/* ---- the angle ---- */
export const RISE = 20, GOING = 26;
/** How steep the stairs are (degrees). */
export const STEEP = (Math.atan2(RISE, GOING) * 180) / Math.PI;
export const comfortable = (rise: number, going: number) => rise <= 22 && going >= 22.5 && 2 * rise + going >= 55 && 2 * rise + going <= 70 && (Math.atan2(rise, going) * 180) / Math.PI <= 42;
export const LEVEL: Record<Stage, number> = { helper: 3, builder: 2, engineer: 1.2, planner: 0.9 };
/** `tilt`: degrees between the step and the horizon; a marble on it rolls to the lower side. */
export const rolls = (tilt: number, s: Stage): -1 | 0 | 1 => (Math.abs(tilt) <= LEVEL[s] ? 0 : tilt > 0 ? 1 : -1);
/** Metres that a rolling ball has gone after some seconds on a slope: 5/7 of g goes into the rolling. */
export const rolled = (tilt: number, t: number) => ((5 / 7) * 9.81 * Math.sin((Math.abs(tilt) * Math.PI) / 180) * t * t) / 2;

/* ---- the tools on the wall ---- */
export type ToolId = 'hammer' | 'saw' | 'plane' | 'square';
export const TOOLS: Record<ToolId, { name: string; icon: string; long: string }> = {
  hammer: { name: 'the hammer', icon: '🔨', long: 'The hammer. Its handle is shiny from two people\'s hands.' }, saw: { name: 'the saw', icon: '🪚', long: 'The saw! Under the bench, not on its nail. And brown with rust.' },
  plane: { name: 'the plane', icon: '🧰', long: 'The plane. It takes off wood as thin as paper.' }, square: { name: 'the square', icon: '📐', long: 'The square. Its corner is always right, even when nobody else is.' },
};
