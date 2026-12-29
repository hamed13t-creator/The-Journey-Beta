/** Playing in the old house: what every part of the story in these rooms shares (the drips and their sounds). */
import { Play, type PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';
import { Inside } from './inside';
import { drip, type DripId } from './leaks';
import type { Night } from './night';
import type { Morning } from './morning';

export type { Doable } from '../stage/play';
export interface HouseCtx extends PlayCtx { night: Night; saveNight: (n: Night) => void; morning: Morning; saveMorning: (m: Morning) => void }

export class HousePlay extends Play<Inside, HouseCtx> {
  /** How full the pots look tonight (0..1); the true amounts come in the morning. */
  readonly level: Partial<Record<DripId, number>> = {};

  constructor(ctx: HouseCtx) {
    super(ctx, new Inside(ctx.look));
    this.inside.onWindow = () => hear.creak(0.4); this.inside.drips.onDrop = (d) => this.dropped(d);
  }
  get inside() { return this.set; }

  /** A drop falls: its sound tells what it hit, and it is louder when the hero is near. */
  private dropped(d: DripId) {
    const q = drip(d), pot = this.inside.potUnder(d), far = Math.hypot(this.inside.hero.at.x - q.x, this.inside.hero.at.z - q.z), k = this.level[d] ?? 0, vol = Math.max(0.1, 0.8 - far / 6) * (1 - 1.4 * k);      // who has heard them for a while hears them less
    if (pot) hear.drop(k > 0.04 ? 'water' : 'tin', pot === 'bucket' ? 1 : pot === 'stewpot' ? 0.6 : 0.25, k, vol); else hear.drop('wood', 0.5, 0, vol);
    if (pot) { this.level[d] = Math.min(0.5, k + 0.006); this.inside.setWater(pot, this.level[d]!); }
  }
}
