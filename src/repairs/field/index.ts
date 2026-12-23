/** The field, played in four parts: earth and seeds, a goat that has to trust us, hens on a trail of grain, and the first eggs and milk. */
import type { PlayCtx } from '../../stage/play';
import { Gauge } from '../../stage/hands';
import { Play } from '../../stage/play';
import type { RepairPlay } from '..';
import { sow } from './sow';
import { befriend, callHens } from './shy';
import { dryWeeks, firstMorning } from './harvest';
import { FieldYard } from './yard';

export interface Field { p: Play<FieldYard, PlayCtx>; s: FieldYard; sign: Gauge; /** Beans in one row, and how many the goat ate of it. */ beans: number; eaten: number }

export async function playField(ctx: PlayCtx, onOpen: (p: RepairPlay) => void): Promise<boolean> {
  const s = new FieldYard(ctx.look), p = new Play(ctx, s, 'sand'), f: Field = { p, s, sign: new Gauge(p), beans: 0, eaten: 0 }; onOpen(p);
  p.hud.air.set({ birds: 0.8, wind: 0.2 }); await p.hud.dim(true, 0); void p.hud.dim(false, 900); await p.wait(1.2);
  await sow(f); await befriend(f); await callHens(f); if (ctx.stage === 'engineer' || ctx.stage === 'planner') await dryWeeks(f); await firstMorning(f);
  p.end(); return true;
}
