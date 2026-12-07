/**
 * One delivery attempt, one line of JSON (spec §8).
 * PRIVACY: never add a name, birth date, device id or anything that identifies the child.
 */
export interface AttemptRecord {
  ts: Date;
  player: string;
  session: number;
  orderNo: number;
  templateId: string;
  skillId: string;
  tier: number;
  seed: number;
  values: Record<string, number>;
  answer: number;
  correct: boolean;
  errorType: string | null;
  hintsUsed: number;
  timeMs: number;
  attemptNo: number;
}

export interface AttemptSink { write(r: AttemptRecord): void }

export class MemorySink implements AttemptSink {
  records: AttemptRecord[] = [];
  write(r: AttemptRecord): void { this.records.push(r); }
}

/** Same field order and format as the Unity greybox, so old and new logs line up. */
export function recordToJson(r: AttemptRecord): string {
  const values: Record<string, number> = {};
  for (const k of Object.keys(r.values).sort()) values[k] = r.values[k];
  return JSON.stringify({
    ts: r.ts.toISOString().replace(/\.\d{3}Z$/, 'Z'),
    player: r.player,
    session: r.session,
    orderNo: r.orderNo,
    templateId: r.templateId,
    skillId: r.skillId,
    tier: r.tier,
    seed: r.seed,
    values,
    answer: r.answer,
    correct: r.correct,
    errorType: r.errorType,
    hintsUsed: r.hintsUsed,
    timeMs: r.timeMs,
    attemptNo: r.attemptNo,
  });
}
