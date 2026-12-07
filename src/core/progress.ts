/** Hint ladder (spec §5), tier rule (spec §7), building stages (spec §6). */

export class HintLadder {
  level = 0;
  wrongCount = 0;
  hintButtonPresses = 0;
  constructor(private readonly steps: string[] = []) {}

  get anyHintShown(): boolean { return this.level > 0; }
  get reachedLastStep(): boolean { return this.steps.length > 0 && this.level >= this.steps.length; }

  onWrongAnswer(): string | null { this.wrongCount++; return this.advance(); }
  onHintButton(): string | null { this.hintButtonPresses++; return this.advance(); }

  private advance(): string | null {
    if (!this.steps.length) return null;
    if (this.level < this.steps.length) this.level++;
    return this.steps[this.level - 1];
  }
}

interface TierState { tier: number; correctStreak: number; wrongStreak: number }

/** 3 correct in a row without hints -> tier +1; 2 wrong in a row -> tier -1. Per template. */
export class TierTracker {
  static readonly CorrectStreakToLevelUp = 3;
  static readonly WrongStreakToLevelDown = 2;
  private states = new Map<string, TierState>();

  constructor(private minTier = 1, private maxTier = 3, private startTier = 1) {}

  getTier(id: string): number { return this.get(id).tier; }

  setTier(id: string, tier: number): void {
    const s = this.get(id);
    s.tier = Math.min(Math.max(tier, this.minTier), this.maxTier);
    s.correctStreak = 0;
    s.wrongStreak = 0;
  }

  record(id: string, correct: boolean, usedHelp: boolean): void {
    const s = this.get(id);
    if (correct) {
      s.wrongStreak = 0;
      s.correctStreak = usedHelp ? 0 : s.correctStreak + 1;
      if (s.correctStreak >= TierTracker.CorrectStreakToLevelUp) {
        if (s.tier < this.maxTier) s.tier++;
        s.correctStreak = 0;
      }
    } else {
      s.correctStreak = 0;
      s.wrongStreak++;
      if (s.wrongStreak >= TierTracker.WrongStreakToLevelDown) {
        if (s.tier > this.minTier) s.tier--;
        s.wrongStreak = 0;
      }
    }
  }

  /** Tiers only (streaks are not saved, as in the greybox). */
  toJSON(): Record<string, number> {
    const o: Record<string, number> = {};
    this.states.forEach((s, k) => (o[k] = s.tier));
    return o;
  }

  private get(id: string): TierState {
    let s = this.states.get(id);
    if (!s) { s = { tier: this.startTier, correctStreak: 0, wrongStreak: 0 }; this.states.set(id, s); }
    return s;
  }
}

/** Each correct delivery adds one stage; 5 stages = building complete. */
export class BuildingProgress {
  static readonly StagesToComplete = 5;
  private stages = new Map<string, number>();

  getStage(id: string): number { return this.stages.get(id) ?? 0; }
  isComplete(id: string): boolean { return this.getStage(id) >= BuildingProgress.StagesToComplete; }

  addStage(id: string): boolean {
    const s = this.getStage(id);
    if (s >= BuildingProgress.StagesToComplete) return false;
    this.stages.set(id, s + 1);
    return true;
  }

  setStage(id: string, stage: number): void {
    this.stages.set(id, Math.min(Math.max(stage, 0), BuildingProgress.StagesToComplete));
  }

  toJSON(): Record<string, number> {
    const o: Record<string, number> = {};
    this.stages.forEach((s, k) => (o[k] = s));
    return o;
  }
}
