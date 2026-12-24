/** The tower, played in four parts: safe stairs, a howl with a reason, a lamp with power and clean glass, and the light. */
import { Gauge } from '../../stage/hands';
import { Play } from '../../stage/play';
import type { RepairCtx, RepairPlay } from '..';
import { STAIR, TOP } from './plan';
import { howl } from './howl';
import { lamp } from './lamp';
import { light } from './light';
import { cleanChapter } from './rules';
import { Shaft } from './shaft';
import { stairs } from './stairs';

export async function playTower(ctx: RepairCtx, onOpen: (p: RepairPlay) => void): Promise<boolean> {
  const s = new Shaft(ctx.look), p = new Play(ctx, s, 'wood'), sign = new Gauge(p), part = cleanChapter(ctx.part); onOpen(p); await p.hud.dim(true, 0);
  // whoever comes back later finds everything as it was left
  if (part > 0) { s.took(); s.steps(4); } if (part > 1) { s.close(1); s.gust = 0; s.coat.visible = false; } if (part > 2) { s.mount(); s.power.visible = true; s.dirt.fill(0); s.late = 1; }
  if (part) { s.stand(Math.min(2, part), part === 3 ? 350 : TOP + 8, part === 3 ? 1.4 : STAIR.r, 0); s.cut(); void p.hud.dim(false, 900); }
  if (part < 1) { await stairs(p, sign); ctx.savePart(1); } if (part < 2) { await howl(p); ctx.savePart(2); } if (part < 3) { await lamp(p); ctx.savePart(3); }
  await light(p); p.end(); return true;
}
