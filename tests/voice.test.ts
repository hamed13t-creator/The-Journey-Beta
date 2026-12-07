import { describe, expect, it, vi } from 'vitest';

vi.mock('../src/game/store', () => ({ load: () => ({ settings: { aiVoice: true } }) }));
const { isSafeLine } = await import('../src/game/voice');
// @ts-expect-error plain JS module
const { validate } = await import('../worker/src/index.js');

describe('AI line safety check (game side)', () => {
  const order = { kind: 'order' as const, templateId: 'ADDR', values: { a: 27, b: 15 } };
  it('accepts a reworded order that keeps the numbers', () => expect(isSafeLine('I have 27 shiny stones, can you bring 15 more?', order)).toBe(true));
  it('rejects an order that drops a number', () => expect(isSafeLine('I have 27 stones, bring some more!', order)).toBe(false));
  it('rejects a line that leaks the answer', () => expect(isSafeLine('27 and 15 make 42!', order)).toBe(false));
  it('rejects praise with an invented number', () =>
    expect(isSafeLine('You got 10 stars!', { kind: 'correct', templateId: 'PV2', values: { target: 34 } })).toBe(false));
  it('rejects links and markup', () =>
    expect(isSafeLine('Visit https://x.y for 27 and 15', order)).toBe(false));
  it('rejects overly long lines', () => expect(isSafeLine('27 15 ' + 'la '.repeat(80), order)).toBe(false));
});

describe('proxy request validation (worker side)', () => {
  it('accepts the exact shape', () =>
    expect(validate({ kind: 'hint_check', templateId: 'ARR', values: { rows: 3, cols: 4 } })).toEqual({ kind: 'hint_check', templateId: 'ARR', values: { cols: 4, rows: 3 } }));
  it('rejects extra fields (e.g. free text or a name)', () =>
    expect(validate({ kind: 'order', templateId: 'PV2', values: { target: 34 }, name: 'Sam' })).toBeNull());
  it('rejects text in values', () => expect(validate({ kind: 'order', templateId: 'PV2', values: { target: 'hi' } })).toBeNull());
  it('rejects unknown kinds', () => expect(validate({ kind: 'chat', templateId: 'PV2', values: { target: 34 } })).toBeNull());
  it('rejects wrong keys', () => expect(validate({ kind: 'order', templateId: 'PV2', values: { a: 1 } })).toBeNull());
});
