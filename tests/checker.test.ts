import { describe, expect, it } from 'vitest';
import { checkOrder, crateFromBlocks, crateFromGrid, emptyCrate, ErrorTypes, getRectangle, swapDigits, type Crate } from '../src/core/checker';
import { computeAnswer, type OrderInstance } from '../src/core/generator';

const make = (id: string, values: Record<string, number>): OrderInstance => ({
  templateId: id, skillId: 'x', tier: 1, seed: 0, values, expectedAnswer: computeAnswer(id, values), promptKey: 'order.' + id,
});
const pv2 = (t: number) => make('PV2', { target: t });
const addr = (a: number, b: number) => make('ADDR', { a, b });
const arr = (rows: number, cols: number) => make('ARR', { cols, rows });
const expectR = (o: OrderInstance, crate: Crate | null, n: number | null, correct: boolean, err: string | null) => {
  const r = checkOrder(o, crate, n);
  expect(r.correct).toBe(correct);
  expect(r.errorType).toBe(err);
};

describe('PV2', () => {
  it('correct', () => expectR(pv2(34), crateFromBlocks(3, 4), null, true, null));
  it('correct with extra unbundled ones', () => expectR(pv2(34), crateFromBlocks(2, 14), null, true, null));
  it('swap tens/ones', () => expectR(pv2(34), crateFromBlocks(4, 3), null, false, ErrorTypes.SwapTensOnes));
  it('off by one below', () => expectR(pv2(34), crateFromBlocks(3, 3), null, false, ErrorTypes.OffByOne));
  it('off by one above', () => expectR(pv2(34), crateFromBlocks(3, 5), null, false, ErrorTypes.OffByOne));
  it('ones only counts but is logged', () => expectR(pv2(34), crateFromBlocks(0, 34), null, true, ErrorTypes.OnesOnly));
  it('round number is not a swap', () => expectR(pv2(30), crateFromBlocks(0, 3), null, false, ErrorTypes.Other));
  it('other', () => expectR(pv2(34), crateFromBlocks(1, 0), null, false, ErrorTypes.Other));
  it('empty crate is other', () => expectR(pv2(34), null, null, false, ErrorTypes.Other));
  it('answer is block value', () => expect(checkOrder(pv2(34), crateFromBlocks(4, 3), null).answer).toBe(43));
});

describe('ADDR 27+15', () => {
  it('correct', () => expectR(addr(27, 15), null, 42, true, null));
  it('no regroup', () => expectR(addr(27, 15), null, 312, false, ErrorTypes.NoRegroup));
  it('forgot carry', () => expectR(addr(27, 15), null, 32, false, ErrorTypes.ForgotCarry));
  it('off by one', () => expectR(addr(27, 15), null, 43, false, ErrorTypes.OffByOne));
  it('other', () => expectR(addr(27, 15), null, 50, false, ErrorTypes.Other));
  it('no typed number uses crate', () => expectR(addr(27, 15), crateFromBlocks(4, 2), null, true, null));
  it('one-digit b', () => expectR(addr(38, 5), null, 33, false, ErrorTypes.ForgotCarry));
});

describe('ARR 3x4', () => {
  it('correct', () => expectR(arr(3, 4), crateFromGrid(3, 4), 12, true, null));
  it('added not multiplied', () => expectR(arr(3, 4), crateFromGrid(3, 4), 7, false, ErrorTypes.AddedNotMultiplied));
  it('transposed is wrong shape', () => expectR(arr(3, 4), crateFromGrid(4, 3), 12, false, ErrorTypes.WrongShape));
  it('gap is wrong shape', () => {
    const c = crateFromGrid(3, 4);
    c.tiles.splice(5, 1);
    expectR(arr(3, 4), c, 12, false, ErrorTypes.WrongShape);
  });
  it('empty board is wrong shape', () => expectR(arr(3, 4), emptyCrate(), 12, false, ErrorTypes.WrongShape));
  it('off by one', () => expectR(arr(3, 4), crateFromGrid(3, 4), 11, false, ErrorTypes.OffByOne));
  it('other', () => expectR(arr(3, 4), crateFromGrid(3, 4), 20, false, ErrorTypes.Other));
  it('rectangle anywhere on the board is fine', () => {
    const c = emptyCrate();
    for (let r = 2; r < 5; r++) for (let k = 1; k < 5; k++) c.tiles.push({ row: r, col: k });
    expectR(arr(3, 4), c, 12, true, null);
  });
  it('duplicate tile is not a rectangle', () => expect(getRectangle([{ row: 0, col: 0 }, { row: 0, col: 0 }])).toBeNull());
});

it('swapDigits', () => expect(swapDigits(34)).toBe(43));
