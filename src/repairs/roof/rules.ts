/**
 * The roof, as rules. Pure.
 *
 * Real numbers: a ladder stands safely at about 75 degrees, one step out for every four steps up (Health and Safety
 * Executive, INDG455 "Safe use of ladders and stepladders"). A clay roof tile weighs about 3 kg. Rain runs down: every
 * tile has to lie on top of the one below it, so tiles are laid from the eave to the ridge.
 */
import type { Stage } from '../../island/placement';

/** How high the ladder leans against the edge of the roof (metres). */
export const EAVE = 2.7;
export type Stand = 'steep' | 'good' | 'flat';
/** `out` is how far the foot stands from the wall. */
export const angle = (out: number) => (Math.atan2(EAVE, out) * 180) / Math.PI;
export function stands(out: number): Stand { const a = angle(out); return a > 79 ? 'steep' : a < 69 ? 'flat' : 'good'; }
export const BEST = EAVE / 4;

/** The hole: rows from the ridge (0) down to the eave, and columns. */
export const HOLE: Record<Stage, { rows: number; cols: number }> = { helper: { rows: 3, cols: 2 }, builder: { rows: 3, cols: 3 }, engineer: { rows: 4, cols: 3 }, planner: { rows: 4, cols: 3 } };
/** The two others are smaller. */
export const NEXT: typeof HOLE = { helper: { rows: 2, cols: 2 }, builder: { rows: 3, cols: 2 }, engineer: { rows: 3, cols: 2 }, planner: { rows: 3, cols: 2 } };
export const TILE_KG = 3;
/** Tiles that lie in the hole now, in the order in which they were laid. */
export type Laid = { row: number; col: number }[];
export const has = (l: Laid, row: number, col: number) => l.some((t) => t.row === row && t.col === col);
export const lay = (l: Laid, row: number, col: number): Laid => (has(l, row, col) ? l : [...l, { row, col }]);
export const lift = (l: Laid, row: number, col: number): Laid => l.filter((t) => t.row !== row || t.col !== col);
/** Where water runs in: a gap, or a tile whose lower edge was tucked under the next one because it was laid first. */
export function leaks(l: Laid, h: { rows: number; cols: number }): { row: number; col: number; why: 'gap' | 'under' }[] {
  const out: { row: number; col: number; why: 'gap' | 'under' }[] = [], when = (r: number, c: number) => l.findIndex((t) => t.row === r && t.col === c);
  for (let col = 0; col < h.cols; col++) for (let row = 0; row < h.rows; row++) { const a = when(row, col); if (a < 0) { out.push({ row, col, why: 'gap' }); continue; } if (row + 1 < h.rows) { const b = when(row + 1, col); if (b >= 0 && b > a) out.push({ row, col, why: 'under' }); } }
  return out;
}
export const tight = (l: Laid, h: { rows: number; cols: number }) => leaks(l, h).length === 0;
