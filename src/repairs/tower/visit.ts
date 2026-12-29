/** Coming back to the tower on any later day: up and down the stairs, a song on the bottles, the roof of the long house, the island from the gallery, and the light at night. */
import * as THREE from 'three';
import { Play, type Doable, type PlayCtx } from '../../stage/play';
import { hear } from '../../stage/sound';
import type { Place } from '../../stage/place';
import { TURNS } from './beams';
import { follow, type TowerPlay } from './climb';
import { BOTTLES, FLOORS, STAIR, STEPS, TOP, outside, spot } from './plan';
import { tone } from './rules';
import { FAR_WAY, openShaft } from './shaft';

const DOOR: [number, number] = [0, 1.75], FOOT = spot(STAIR.from, STAIR.r), HEAD = spot(TOP + 8, STAIR.r), RAIL: [number, number] = [-0.35, 2.6], PACE = [3.4, 5.5];
/** The three bottles beside the desk: how much air each one has. */
const AIR = [0.5, 0.28, 1], SONG = ['huuuu', 'hiiii', 'HOOOOO'];

/** `fresh` = the lamp burns with the bulb of the second day. */
export async function visitTower(ctx: PlayCtx, onOpen: (p: Play<Place>) => void, fresh = false): Promise<void> {
  const s = await openShaft(ctx.look, { dry: true, wet: true }), p: TowerPlay = new Play(ctx, s, 'wood'), { mentor } = p.hud; onOpen(p); await p.hud.dim(true, 0);
  s.finished(fresh); s.watched = true; s.stand(0, 0, 1.6, Math.PI); s.look(null); s.cut(); p.hud.air.set({ wind: 0.2, sea: 0.3, birds: 0.35 }); void p.hud.dim(false, 800);
  let leave: () => void = () => {}, blown = 0, night = false; const over = new Promise<void>((r) => { leave = r; });
  const sign = (id: string, icon: string, label: string, [x, z]: [number, number], y = 1, next = false, walk = 0): Doable => ({ id, icon, label, x, y: FLOORS[s.level] + y, z, stand: [x, z], next, walk }), down = () => sign('down', '⬇️', 'Go down', HEAD), up = () => sign('up', '⬆️', s.level ? 'Climb to the lamp' : 'Climb the stairs', FOOT, 1, true);
  p.list = () => {
    if (s.level === 0) return [sign('out', '🚪', 'Go outside', DOOR, 0.2, false, 0.4), up(), { id: 'bottle', icon: '🍾', label: 'Blow over a bottle', x: BOTTLES.x, y: 1, z: BOTTLES.z, stand: [BOTTLES.x, BOTTLES.z + 0.75] }];
    if (s.level === 1) return [down(), up(), ...(outside(s.hero.at.x, s.hero.at.z) ? [] : [sign('roof', '🚪', 'Go out on the roof', [-3.6, 0.2], 1.2)])];
    return [down(), sign('sea', '👀', 'Look out over the sea', RAIL, 1.1), ...(fresh ? [{ id: 'hour', icon: night ? '☀️' : '🌙', label: night ? 'Wait for the morning' : 'Wait for the dark', x: 0, y: FLOORS[2] + 2, z: 0.4, stand: [0.1, 0.9] as [number, number] }] : [])];
  };
  p.help = () => s.level < 2 ? { x: FOOT[0] - 0.2, z: FOOT[1], think: p.by('Up to the lamp!', 'From up there I see the whole island.'), radio: 'Slowly on the stairs, dear.' } : { x: RAIL[0], z: RAIL[1], think: p.by('How far I can see!', 'The best place on the whole island is out here at the railing.'), radio: 'Hold on to the railing, dear. We can hear the wind.' };
  p.act = async (id) => {
    if (id === 'out') { hear.creak(1.1); await p.hud.dim(true, 500); leave(); }
    else if (id === 'up') await travel(s.level, 1);
    else if (id === 'down') await travel(s.level - 1, -1);
    else if (id === 'bottle') { const k = blown++ % 3; s.hero.hold('use'); await p.wait(0.35); hear.bottle(tone(AIR[k])); p.hud.word(SONG[k], new THREE.Vector3(BOTTLES.x, 1.25, BOTTLES.z), { big: k === 2, ms: 1300 }); await p.wait(1.1); s.hero.hold(null); }
    else if (id === 'sea') { s.hero.face(night ? Math.sin(FAR_WAY) * 40 : -14, night ? Math.cos(FAR_WAY) * 40 : -30); s.look({ x: -0.7, y: FLOORS[2] + 1.55, z: 3.1, dist: 5.6, yaw: 2.12, pitch: 0.06, tall: { x: -0.9, y: FLOORS[2] + 1.9 } }, 1.1); await p.wait(night ? 8.5 : 3.2); await p.say('hero', night ? p.by('There! It shines back again.', 'There it is again. Every time the light passes over it, it answers.') : p.by('So much sea! And our house is so small.', 'The house, the field, the port. From up here it all fits into one hand.')); mentor.hide(); s.look(null); }
    else if (id === 'hour') { night = !night; const to = night ? 1 : 0; p.hud.air.set(night ? { wind: 0.15, sea: 0.7 } : { wind: 0.2, sea: 0.3, birds: 0.35 }); if (!night) { s.lamp.power = 0; hear.click(); } await s.over(5, (k) => { s.late = night ? k : 1 - k; }); s.late = to; if (night) { hear.click(); hear.hum(); s.lamp.power = 1; await s.over(2, (k) => { s.lamp.speed = TURNS * k; }); } else s.lamp.speed = 0; }
  };
  p.free(true); await over; p.end();

  /** One storey up or down the stairs, with the camera. */
  async function travel(storey: number, way: 1 | -1) {
    const all = STEPS[storey]; s.step(storey, way > 0 ? 0 : all, way < 0); s.foldLanding(storey === 0); let t = p.clock; const q = s.climbing!;
    while (way > 0 ? q.u < all : q.u > 0) { await p.wait(1 / 60); s.climb((p.clock - t) * PACE[storey] * way); t = p.clock; follow(p, 1.8); }
    s.foldLanding(false); if (way > 0) s.stand(storey + 1, TOP + 8, STAIR.r, 0); else s.stand(storey, STAIR.from - 8, STAIR.r, 0); s.look(null);
  }
}
