/** Session planner + runner (spec §7). Port of SessionPlanner.cs / SessionRunner.cs. */
import { checkOrder, type CheckResult, type Crate } from './checker';
import { generateOrder, type OrderInstance } from './generator';
import { BuildingProgress, HintLadder, TierTracker } from './progress';
import { MemorySink, type AttemptSink } from './record';
import { SeededRandom } from './rng';
import { minTier, type OrderTemplate } from './templates';

export interface SessionSlot { templateId: string | null; isRevision: boolean }

export const NEWEST_COUNT = 3, OTHERS_COUNT = 3;

export function shuffle<T>(list: T[], rng: SeededRandom): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = rng.range(0, i);
    [list[i], list[j]] = [list[j], list[i]];
  }
}

/** 8 orders: 3 newest, 3 others, revision after the 4th and at the end. */
export function planSession(newestId: string, allIds: string[], seed: number): SessionSlot[] {
  const rng = new SeededRandom(seed);
  const others = allIds.filter((id) => id !== newestId);
  if (!others.length) others.push(newestId);
  shuffle(others, rng);
  const main: SessionSlot[] = [];
  for (let i = 0; i < NEWEST_COUNT; i++) main.push({ templateId: newestId, isRevision: false });
  for (let i = 0; i < OTHERS_COUNT; i++) main.push({ templateId: others[i % others.length], isRevision: false });
  shuffle(main, rng);
  const plan = [...main];
  plan.splice(4, 0, { templateId: null, isRevision: true });
  plan.push({ templateId: null, isRevision: true });
  return plan;
}

export interface DeliveryOutcome {
  check: CheckResult;
  hintStep: string | null;
  buildingGrew: boolean;
  buildingId: string;
  buildingStage: number;
  answeredOrder: OrderInstance;
  replacedWithEasierOrder: boolean;
  movedOnWithoutSuccess: boolean;
  sessionFinished: boolean;
}

export interface HintOutcome {
  hintStep: string | null;
  hintedOrder: OrderInstance;
  replacedWithEasierOrder: boolean;
  movedOnWithoutSuccess: boolean;
  sessionFinished: boolean;
}

export interface SessionOptions {
  sink?: AttemptSink;
  now?: () => Date;
  tiers?: TierTracker;
  buildings?: BuildingProgress;
  playerId?: string;
}

export class SessionRunner {
  static readonly MaxReplacementsPerSlot = 1;

  readonly plan: SessionSlot[];
  readonly tiers: TierTracker;
  readonly buildings: BuildingProgress;
  readonly playerId: string;
  currentOrder: OrderInstance | null = null;
  hints = new HintLadder();
  correctOrders = 0;
  isFinished = false;

  private templates = new Map<string, OrderTemplate>();
  private sink: AttemptSink;
  private now: () => Date;
  private rng: SeededRandom;
  private wrongByTemplate = new Map<string, number>();
  private served: string[] = [];
  private slotIndex = -1;
  private attemptNo = 0;
  private replacementsThisSlot = 0;

  constructor(templates: OrderTemplate[], newestId: string, readonly sessionSeed: number, opts: SessionOptions = {}) {
    if (!templates.length) throw new Error('No templates.');
    templates.forEach((t) => this.templates.set(t.id, t));
    if (!this.templates.has(newestId)) throw new Error(`Unknown newest template '${newestId}'.`);
    this.sink = opts.sink ?? new MemorySink();
    this.now = opts.now ?? (() => new Date());
    this.tiers = opts.tiers ?? new TierTracker();
    this.buildings = opts.buildings ?? new BuildingProgress();
    this.playerId = opts.playerId ?? 'local-1';
    this.rng = new SeededRandom(sessionSeed);
    this.plan = planSession(newestId, templates.map((t) => t.id), this.rng.nextSeed());
    this.nextSlot();
  }

  get currentTemplate(): OrderTemplate | null {
    return this.currentOrder ? this.templates.get(this.currentOrder.templateId)! : null;
  }
  /** 1-based number of the current order. */
  get orderNumber(): number { return this.slotIndex + 1; }
  get totalOrders(): number { return this.plan.length; }

  deliver(crate: Crate | null, entered: number | null, timeMs: number): DeliveryOutcome {
    if (this.isFinished) throw new Error('Session already finished.');
    const order = this.currentOrder!, template = this.currentTemplate!;
    const helpBefore = this.hints.anyHintShown;
    const check = checkOrder(order, crate, entered);
    this.attemptNo++;
    this.log(order, template, check, timeMs);
    this.tiers.record(order.templateId, check.correct, helpBefore);

    const out: DeliveryOutcome = {
      check, hintStep: null, buildingGrew: false, buildingId: template.buildingId, buildingStage: 0,
      answeredOrder: order, replacedWithEasierOrder: false, movedOnWithoutSuccess: false, sessionFinished: false,
    };
    if (check.correct) {
      this.correctOrders++;
      out.buildingGrew = this.buildings.addStage(template.buildingId);
      out.buildingStage = this.buildings.getStage(template.buildingId);
      this.nextSlot();
    } else {
      this.wrongByTemplate.set(order.templateId, (this.wrongByTemplate.get(order.templateId) ?? 0) + 1);
      out.hintStep = this.hints.onWrongAnswer();
      if (this.hints.reachedLastStep) Object.assign(out, this.endOfLadder());
      out.buildingStage = this.buildings.getStage(template.buildingId);
    }
    out.sessionFinished = this.isFinished;
    return out;
  }

  requestHint(): HintOutcome {
    if (this.isFinished) throw new Error('Session already finished.');
    const out: HintOutcome = {
      hintedOrder: this.currentOrder!, hintStep: this.hints.onHintButton(),
      replacedWithEasierOrder: false, movedOnWithoutSuccess: false, sessionFinished: false,
    };
    if (this.hints.reachedLastStep) Object.assign(out, this.endOfLadder());
    out.sessionFinished = this.isFinished;
    return out;
  }

  /** Ends the session early (e.g. play time is up). */
  stop(): void {
    this.isFinished = true;
  }

  private endOfLadder(): { replacedWithEasierOrder: boolean; movedOnWithoutSuccess: boolean } {
    if (this.replacementsThisSlot < SessionRunner.MaxReplacementsPerSlot) {
      this.replacementsThisSlot++;
      const old = this.currentOrder!;
      const t = this.templates.get(old.templateId)!;
      this.startOrder(t, Math.max(minTier(t), old.tier - 1), old);
      return { replacedWithEasierOrder: true, movedOnWithoutSuccess: false };
    }
    this.nextSlot();
    return { replacedWithEasierOrder: false, movedOnWithoutSuccess: true };
  }

  private nextSlot(): void {
    this.slotIndex++;
    this.replacementsThisSlot = 0;
    if (this.slotIndex >= this.plan.length) {
      this.isFinished = true;
      this.hints = new HintLadder();
      return;
    }
    const slot = this.plan[this.slotIndex];
    const id = slot.isRevision ? this.pickRevisionTemplate() : slot.templateId!;
    this.startOrder(this.templates.get(id)!, this.tiers.getTier(id), this.currentOrder);
  }

  private startOrder(t: OrderTemplate, tier: number, previous: OrderInstance | null): void {
    this.currentOrder = generateOrder(t, tier, this.rng.nextSeed(), previous);
    this.hints = new HintLadder(t.hintSteps);
    this.attemptNo = 0;
    this.served.push(t.id);
  }

  private pickRevisionTemplate(): string {
    let best: string | null = null, bestWrong = 0;
    // Map keeps insertion order; tie-break by ordinal id like the C# version.
    this.wrongByTemplate.forEach((n, id) => {
      if (n > bestWrong || (n === bestWrong && best !== null && id < best)) { best = id; bestWrong = n; }
    });
    if (best) return best;
    if (!this.served.length) return this.plan[0].templateId ?? [...this.templates.keys()][0];
    return this.served[this.rng.range(0, this.served.length - 1)];
  }

  private log(order: OrderInstance, t: OrderTemplate, check: CheckResult, timeMs: number): void {
    this.sink.write({
      ts: this.now(), player: this.playerId, session: this.sessionSeed, orderNo: this.orderNumber,
      templateId: order.templateId, skillId: t.skillId, tier: order.tier, seed: order.seed,
      values: { ...order.values }, answer: check.answer, correct: check.correct, errorType: check.errorType,
      hintsUsed: this.hints.hintButtonPresses, timeMs: Math.round(timeMs), attemptNo: this.attemptNo,
    });
  }
}
