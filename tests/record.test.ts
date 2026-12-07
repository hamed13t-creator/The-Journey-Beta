import { expect, it } from 'vitest';
import { recordToJson, type AttemptRecord } from '../src/core/record';

const sample = (): AttemptRecord => ({
  ts: new Date(Date.UTC(2026, 11, 6, 20, 10, 0)), player: 'local-1', session: 5, orderNo: 2,
  templateId: 'ADDR', skillId: 'math.add.regroup.2digit', tier: 2, seed: 48213,
  values: { b: 15, a: 27 }, answer: 32, correct: false, errorType: 'FORGOT_CARRY',
  hintsUsed: 1, timeMs: 18450, attemptNo: 1,
});

it('JSON matches the spec / Unity format exactly', () => {
  expect(recordToJson(sample())).toBe(
    '{"ts":"2026-12-06T20:10:00Z","player":"local-1","session":5,"orderNo":2,' +
      '"templateId":"ADDR","skillId":"math.add.regroup.2digit","tier":2,"seed":48213,' +
      '"values":{"a":27,"b":15},"answer":32,"correct":false,"errorType":"FORGOT_CARRY",' +
      '"hintsUsed":1,"timeMs":18450,"attemptNo":1}',
  );
});

it('null error type and escaping', () => {
  const r = { ...sample(), errorType: null, player: 'a"b' };
  const json = recordToJson(r);
  expect(json).toContain('"errorType":null');
  expect(json).toContain('"player":"a\\"b"');
});

it('has no personal fields', () => {
  const json = recordToJson(sample()).toLowerCase();
  for (const banned of ['name', 'birth', 'device', 'email', 'age']) expect(json).not.toContain('"' + banned);
});
