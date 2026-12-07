/** Turns saved data into tutor objects and decides what is unlocked. */
import { BuildingProgress, TierTracker } from '../core/progress';
import { AllTemplates, type OrderTemplate } from '../core/templates';
import { load, update } from './store';

/** Next place opens when the previous building reaches this stage. */
export const UNLOCK_AT_STAGE = 3;

export function unlockedTemplates(stages: Record<string, number> = load().stages): OrderTemplate[] {
  const out: OrderTemplate[] = [AllTemplates[0]];
  for (let i = 1; i < AllTemplates.length; i++) {
    const prev = AllTemplates[i - 1];
    if ((stages[prev.buildingId] ?? 0) >= UNLOCK_AT_STAGE) out.push(AllTemplates[i]);
    else break;
  }
  return out;
}

export function loadTutor(): { tiers: TierTracker; buildings: BuildingProgress } {
  const d = load();
  const tiers = new TierTracker();
  const buildings = new BuildingProgress();
  for (const [k, v] of Object.entries(d.tiers)) tiers.setTier(k, v);
  for (const [k, v] of Object.entries(d.stages)) buildings.setStage(k, v);
  return { tiers, buildings };
}

export function saveTutor(tiers: TierTracker, buildings: BuildingProgress): void {
  update((d) => {
    d.tiers = { ...d.tiers, ...tiers.toJSON() };
    d.stages = { ...d.stages, ...buildings.toJSON() };
  });
}

/** Stars earned after a building is complete: one per 5 extra correct deliveries. */
export function starsFor(buildingId: string): number {
  const n = load().deliveries[buildingId] ?? 0;
  return Math.max(0, Math.floor((n - 5) / 5));
}
