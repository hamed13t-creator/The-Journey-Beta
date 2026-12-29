/** What every later evening and morning in the house shares: the rooms as they are by then, a call on the radio, and going to bed. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { hear } from '../stage/sound';
import { loadClutter } from './clutter';
import { loadVillage } from '../stage/village';
import { carries } from '../story/tale';
import { lay } from '../stage/walk';
import { HousePlay, type Doable, type HouseCtx } from './houseplay';
import { FURNITURE } from './plan';

const T = FURNITURE.table;
export const RADIO: Doable = { id: 'radio', icon: '📻', label: 'Call home', x: T.x + 0.4, y: 1.05, z: T.z, stand: [T.x + 0.3, T.z - 0.8], next: true };
/** `dry`: the roof is repaired. `open`: the wood box was rolled away before. */
export interface House { hour: 'night' | 'morning'; dry: boolean; open: boolean; rain?: number }
export async function indoors(ctx: HouseCtx, onOpen: (p: HousePlay) => void, o: House) {
  await Promise.all([loadVillage(), loadClutter(), loadPeople(), loadBeasts()]); const p = new HousePlay(ctx), s = p.inside, bed = ctx.night.bed ?? ([-3.1, 1.9] as [number, number]), night = o.hour === 'night', rain = o.rain ?? 0; onOpen(p); await p.hud.dim(true, 0);
  s.setHour(o.hour); s.mended(o.dry); if (rain && !night) s.weather(true, !o.dry); s.drips.on = rain > 0 && !o.dry; s.rollCarpet(1, true); s.closeWindow(true, true); if (night) s.lantern(carries(ctx.tale(), 'lantern')); if (o.open) await s.rollBox(true, true); const at = lay(bed[0], bed[1], 0.95, 1.75, s.solidNow()); s.bedAt(at); s.flames.power = night ? 0.8 : 0; p.words = s.drips.on;
  p.hud.air.set(night ? { fire: 0.7, rain, sea: 0.2, wind: 0.1 } : { birds: rain ? 0 : 0.8, wind: 0.12, rain }); s.look(null); s.cut();
  return { p, s, bed: (at ? [at.x, at.z] : bed) as [number, number] };
}
export const sleepAt = (bed: [number, number]): Doable => ({ id: 'sleep', icon: '🌙', label: 'Go to sleep', x: bed[0], y: 0.6, z: bed[1], next: true });
/** The noise of the line, the talk, and the noise again. */
export async function call(p: HousePlay, talk: () => Promise<unknown>): Promise<void> {
  const s = p.inside, noise = () => { hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); }; s.hero.hold('use'); s.look({ x: s.hero.at.x, y: 1, z: s.hero.at.z, dist: 4.2 }, 2); noise(); await p.wait(0.8); await talk(); noise(); await p.wait(0.5); s.hero.hold(null); p.hud.mentor.hide(); s.look(null);
}
export async function goToBed(p: HousePlay, [x, z]: [number, number], words: [string, string]): Promise<void> {
  const s = p.inside; s.lieDown(false, carries(p.ctx.tale(), 'blanket')); s.look({ x: x + 0.3, y: 0.4, z, dist: 4.2, pitch: 0.7 }, 0.9); void s.dogTo(x + 0.75, z + 0.5, false, [x, z]); await p.wait(1.3); await p.say('hero', p.by(...words), ['🌙']); p.hud.mentor.hide(); await p.hud.dim(true, 1800);
}
