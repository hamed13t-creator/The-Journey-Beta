import { describe, expect, it } from 'vitest';
import { crateFromBlocks, crateFromGrid, emptyCrate, type Crate } from '../src/core/checker';
import { hasSameValues, orderToString, type OrderInstance } from '../src/core/generator';
import { BuildingProgress, HintLadder, TierTracker } from '../src/core/progress';
import { MemorySink } from '../src/core/record';
import { planSession, SessionRunner } from '../src/core/session';
import { AllTemplates, HintStepIds, PlaceValue2 } from '../src/core/templates';

const fixed = () => new Date(Date.UTC(2026, 11, 6, 20, 10, 0));
const ids = AllTemplates.map((t) => t.id);
const newSession = (seed: number, sink = new MemorySink()) => new SessionRunner(AllTemplates, 'ARR', seed, { sink, now: fixed });

function right(o: OrderInstance): [Crate, number | null] {
  if (o.templateId === 'PV2') return [crateFromBlocks(Math.floor(o.expectedAnswer / 10), o.expectedAnswer % 10), null];
  if (o.templateId === 'ADDR') return [emptyCrate(), o.expectedAnswer];
  return [crateFromGrid(o.values.rows, o.values.cols), o.expectedAnswer];
}

describe('planner', () => {
  it('8 slots: 3 newest, 3 others, 2 revision; first is never revision', () => {
    for (let seed = 0; seed < 200; seed++) {
      const p = planSession('ARR', ids, seed);
      expect(p.length).toBe(8);
      expect(p.filter((s) => s.templateId === 'ARR').length).toBe(3);
      expect(p.filter((s) => !s.isRevision && s.templateId !== 'ARR').length).toBe(3);
      expect(p.filter((s) => s.isRevision).length).toBe(2);
      expect(p[0].isRevision).toBe(false);
    }
  });
  it('is deterministic', () => expect(planSession('PV2', ids, 5)).toEqual(planSession('PV2', ids, 5)));
  it('works with a single unlocked template', () => {
    const p = planSession('PV2', ['PV2'], 3);
    expect(p.filter((s) => !s.isRevision).every((s) => s.templateId === 'PV2')).toBe(true);
  });
});

describe('full session', () => {
  it('all correct finishes after 8 orders and buildings grow', () => {
    const sink = new MemorySink();
    const s = newSession(123, sink);
    let n = 0;
    while (!s.isFinished) {
      const [c, typed] = right(s.currentOrder!);
      const out = s.deliver(c, typed, 5000);
      expect(out.check.correct).toBe(true);
      expect(out.buildingGrew || out.buildingStage === BuildingProgress.StagesToComplete).toBe(true);
      expect(++n).toBeLessThanOrEqual(8);
    }
    expect(n).toBe(8);
    expect(s.correctOrders).toBe(8);
    expect(sink.records.length).toBe(8);
    expect(AllTemplates.reduce((sum, t) => sum + s.buildings.getStage(t.buildingId), 0)).toBe(8);
  });

  it('never the same values twice in a row across a session', () => {
    for (let seed = 0; seed < 200; seed++) {
      const s = newSession(seed);
      let prev: OrderInstance | null = null;
      while (!s.isFinished) {
        expect(hasSameValues(s.currentOrder, prev)).toBe(false);
        prev = s.currentOrder;
        const [c, typed] = right(s.currentOrder!);
        s.deliver(c, typed, 1000);
      }
    }
  });

  it('same session seed, same orders', () =>
    expect(orderToString(newSession(77).currentOrder!)).toBe(orderToString(newSession(77).currentOrder!)));

  it('stop() ends the session early', () => {
    const s = newSession(1);
    s.stop();
    expect(s.isFinished).toBe(true);
    expect(() => s.deliver(null, 1, 1)).toThrow();
  });
});

describe('hint ladder', () => {
  it('follows the spec steps', () => {
    const l = new HintLadder(PlaceValue2.hintSteps);
    expect(l.onWrongAnswer()).toBe(HintStepIds.HighlightDigits);
    expect(l.reachedLastStep).toBe(false);
    expect(l.onWrongAnswer()).toBe(HintStepIds.GhostTens);
    expect(l.onWrongAnswer()).toBe(HintStepIds.WorkedExample);
    expect(l.reachedLastStep).toBe(true);
    expect(l.wrongCount).toBe(3);
  });

  it('three wrong gives worked example, then an easier order in the same slot', () => {
    const s = newSession(9);
    const first = s.currentOrder!;
    const w1 = s.deliver(emptyCrate(), 0, 100);
    const w2 = s.deliver(emptyCrate(), 0, 100);
    const w3 = s.deliver(emptyCrate(), 0, 100);
    expect(w1.hintStep).toBe(HintStepIds.HighlightDigits);
    expect(w1.replacedWithEasierOrder).toBe(false);
    expect(w2.hintStep).not.toBe(HintStepIds.WorkedExample);
    expect(w3.hintStep).toBe(HintStepIds.WorkedExample);
    expect(w3.replacedWithEasierOrder).toBe(true);
    expect(w3.answeredOrder).toBe(first);
    expect(s.currentOrder).not.toBe(first);
    expect(s.currentOrder!.templateId).toBe(first.templateId);
    expect(s.currentOrder!.tier).toBeLessThanOrEqual(Math.max(1, first.tier - 1));
    expect(s.orderNumber).toBe(1);
    expect(s.hints.anyHintShown).toBe(false);
  });

  it('stuck twice moves on to the next order', () => {
    const s = newSession(9);
    for (let i = 0; i < 3; i++) s.deliver(emptyCrate(), 0, 100);
    let last;
    for (let i = 0; i < 3; i++) last = s.deliver(emptyCrate(), 0, 100);
    expect(last!.movedOnWithoutSuccess).toBe(true);
    expect(s.orderNumber).toBe(2);
  });

  it('hint button presses are logged', () => {
    const sink = new MemorySink();
    const s = newSession(4, sink);
    expect(s.requestHint().hintStep).toBe(HintStepIds.HighlightDigits);
    const [c, typed] = right(s.currentOrder!);
    s.deliver(c, typed, 2000);
    expect(sink.records[0].hintsUsed).toBe(1);
  });
});

describe('tier rule', () => {
  it('up after 3 correct without hints', () => {
    const t = new TierTracker();
    t.record('X', true, false); t.record('X', true, false);
    expect(t.getTier('X')).toBe(1);
    t.record('X', true, false);
    expect(t.getTier('X')).toBe(2);
  });
  it('a hint breaks the streak', () => {
    const t = new TierTracker();
    t.record('X', true, false); t.record('X', true, false); t.record('X', true, true); t.record('X', true, false);
    expect(t.getTier('X')).toBe(1);
  });
  it('down after 2 wrong, clamped to 1..3', () => {
    const t = new TierTracker(1, 3, 2);
    t.record('X', false, false);
    expect(t.getTier('X')).toBe(2);
    t.record('X', false, false);
    expect(t.getTier('X')).toBe(1);
    t.record('X', false, false); t.record('X', false, false);
    expect(t.getTier('X')).toBe(1);
    for (let i = 0; i < 20; i++) t.record('X', true, false);
    expect(t.getTier('X')).toBe(3);
  });
  it('is per template', () => {
    const t = new TierTracker();
    for (let i = 0; i < 3; i++) t.record('A', true, false);
    expect(t.getTier('A')).toBe(2);
    expect(t.getTier('B')).toBe(1);
  });
});

it('building completes at 5 stages', () => {
  const b = new BuildingProgress();
  for (let i = 0; i < 5; i++) expect(b.addStage('Sawmill')).toBe(true);
  expect(b.isComplete('Sawmill')).toBe(true);
  expect(b.addStage('Sawmill')).toBe(false);
  expect(b.getStage('Sawmill')).toBe(5);
});
