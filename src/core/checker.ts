/** Answer checking and error types (spec §4). Port of OrderChecker.cs / CrateContents.cs. */
import type { OrderInstance } from './generator';
import { TemplateIds } from './templates';

export const ErrorTypes = {
  SwapTensOnes: 'SWAP_TENS_ONES',
  OffByOne: 'OFF_BY_ONE',
  OnesOnly: 'ONES_ONLY',
  NoRegroup: 'NO_REGROUP',
  ForgotCarry: 'FORGOT_CARRY',
  AddedNotMultiplied: 'ADDED_NOT_MULTIPLIED',
  WrongShape: 'WRONG_SHAPE',
  Other: 'OTHER',
} as const;

export interface GridCell { row: number; col: number }

export interface Crate {
  ones: number;
  tens: number;
  hundreds: number;
  tiles: GridCell[];
}

export function emptyCrate(): Crate { return { ones: 0, tens: 0, hundreds: 0, tiles: [] }; }
export function crateFromBlocks(tens: number, ones: number, hundreds = 0): Crate { return { ones, tens, hundreds, tiles: [] }; }
export function crateFromGrid(rows: number, cols: number): Crate {
  const c = emptyCrate();
  for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) c.tiles.push({ row: r, col: k });
  return c;
}
export function blockValue(c: Crate): number { return c.hundreds * 100 + c.tens * 10 + c.ones; }

/** Rows x cols if the tiles form one filled rectangle (anywhere on the board), else null. */
export function getRectangle(tiles: GridCell[]): { rows: number; cols: number } | null {
  if (!tiles.length) return null;
  const unique = new Set(tiles.map((t) => `${t.row},${t.col}`));
  const rs = tiles.map((t) => t.row), cs = tiles.map((t) => t.col);
  const h = Math.max(...rs) - Math.min(...rs) + 1, w = Math.max(...cs) - Math.min(...cs) + 1;
  if (unique.size !== tiles.length || unique.size !== h * w) return null;
  return { rows: h, cols: w };
}

export interface CheckResult {
  correct: boolean;
  /** null when correct with nothing to note; ONES_ONLY can come with correct = true. */
  errorType: string | null;
  /** What we treated as the child's answer (logged). */
  answer: number;
}

export const swapDigits = (n: number): number => (n % 10) * 10 + Math.floor(n / 10);
const offByOne = (a: number, t: number) => a === t - 1 || a === t + 1;
const R = (correct: boolean, errorType: string | null, answer: number): CheckResult => ({ correct, errorType, answer });

export function checkOrder(order: OrderInstance, crate: Crate | null, entered: number | null): CheckResult {
  const c = crate ?? emptyCrate();
  switch (order.templateId) {
    case TemplateIds.PV2: {
      const target = order.expectedAnswer, answer = blockValue(c);
      if (answer === target) {
        const onesOnly = target >= 10 && c.tens === 0 && c.hundreds === 0;
        return R(true, onesOnly ? ErrorTypes.OnesOnly : null, answer);
      }
      if (target % 10 !== 0 && answer === swapDigits(target)) return R(false, ErrorTypes.SwapTensOnes, answer);
      if (offByOne(answer, target)) return R(false, ErrorTypes.OffByOne, answer);
      return R(false, ErrorTypes.Other, answer);
    }
    case TemplateIds.ADDR: {
      const { a, b } = order.values, sum = order.expectedAnswer;
      const answer = entered ?? blockValue(c);
      const onesSum = (a % 10) + (b % 10);
      const tensSum = Math.floor(a / 10) + Math.floor(b / 10);
      if (answer === sum) return R(true, null, answer);
      if (onesSum >= 10 && answer === tensSum * 100 + onesSum) return R(false, ErrorTypes.NoRegroup, answer);
      if (onesSum >= 10 && answer === tensSum * 10 + (onesSum % 10)) return R(false, ErrorTypes.ForgotCarry, answer);
      if (offByOne(answer, sum)) return R(false, ErrorTypes.OffByOne, answer);
      return R(false, ErrorTypes.Other, answer);
    }
    case TemplateIds.ARR: {
      const { rows, cols } = order.values, product = order.expectedAnswer;
      const answer = entered ?? c.tiles.length;
      const rect = getRectangle(c.tiles);
      const shapeOk = !!rect && rect.rows === rows && rect.cols === cols;
      if (answer === product && shapeOk) return R(true, null, answer);
      if (answer === rows + cols) return R(false, ErrorTypes.AddedNotMultiplied, answer);
      if (!shapeOk) return R(false, ErrorTypes.WrongShape, answer);
      if (offByOne(answer, product)) return R(false, ErrorTypes.OffByOne, answer);
      return R(false, ErrorTypes.Other, answer);
    }
    default:
      throw new Error(`No checker for template '${order.templateId}'.`);
  }
}
