/** Going up: hold the button or push the pad, and the steps go by under the feet. */
import { holdButton } from '../../stage/hands';
import type { Play } from '../../stage/play';
import { STAIR } from './plan';
import type { Shaft } from './shaft';

export type TowerPlay = Play<Shaft>;
/** Steps per second; on the long stairs the feet know after a while how it goes. */
const PACE = [2.6, 4.2];
export async function climb(p: TowerPlay, to: number, label = p.by('Up!', 'Climb')): Promise<void> {
  const s = p.set, q = s.climbing!, b = holdButton(p, '⬆️', label, 'climb'); s.touching = 'climb'; s.push = 0; p.list = () => []; p.help = () => ({ x: s.hero.at.x, z: s.hero.at.z, think: p.by('Up the stairs!', 'One step after the other. The steps do not come to me.'), radio: 'Always one hand on the wall, dear.' }); p.free(true); let t = p.clock;
  try { while (q.u < to) { await p.wait(1 / 60); const dt = p.clock - t; t = p.clock; if (b.held() || s.push) s.climb(Math.min(dt * PACE[q.storey], to - q.u)); follow(p, 1.8); } } finally { b.end(); s.touching = 'none'; s.push = 0; } p.begin();
}
/** The camera goes up with the hero, and looks a little ahead; near the top it waits under the gallery, and then above it. */
export function follow(p: TowerPlay, soft: number) { const h = p.set.hero.at; p.set.look({ x: h.x * 0.45, y: h.y + 1.25, z: 0, dist: 6.4, yaw: 0.1 - h.x * 0.05, pitch: h.y > 11 && p.set.climbing ? 0.36 : h.y > 8.6 && p.set.climbing ? -0.13 : 0.1, tall: { dist: 5.6, x: h.x * 0.7 } }, soft); }
/** Walk to the foot of the next stairs and step on them. */
export async function toStairs(p: TowerPlay, storey: number) { const s = p.set; await s.walk(Math.sin((STAIR.from * Math.PI) / 180) * STAIR.r, Math.cos((STAIR.from * Math.PI) / 180) * STAIR.r); s.step(storey, 0); }
/** Move along the stairs without the player, for a moment (somebody tries a step). */
export async function slip(p: TowerPlay, to: number, seconds: number) { const q = p.set.climbing!, from = q.u; await p.set.over(seconds, (k) => p.set.climb(from + (to - from) * k - q.u)); }
