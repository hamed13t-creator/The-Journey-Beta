/**
 * The first minutes of the game: a night eleven years ago, played as the child of six that the hero was. The howl under
 * the floor, Grandma's small lamp, the ball of stars, and the last time that the big light looked in at the window.
 */
import * as THREE from 'three';
import { h } from '../game/dom';
import { loadPeople } from '../island/people';
import { Cast } from '../stage/cast';
import { Play, type PlayCtx } from '../stage/play';
import { caption, hear, ready } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { stillness } from '../island/sfx';
import { COUSIN_BED, DOOR, OldRoom, WINDOW } from './room';

export type StarPlay = Play<OldRoom>;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export async function nightOfStars(ctx: PlayCtx, onOpen: (p: StarPlay) => void = () => {}): Promise<void> {
  await Promise.all([loadVillage(), loadPeople()]); const s = new OldRoom(ctx.look), p: StarPlay = new Play(ctx, s), { mentor } = p.hud; mentor.radio = false; p.helpAfter = [6, 14]; ready('creak', 'under'); onOpen(p);
  const cast = new Cast(mentor, { little: s.cousin, mira: s.mira, hero: s.hero }), ball = V(...s.ball.middle), floor = V(COUSIN_BED.x - 1.1, 0, COUSIN_BED.z + 0.3), samy = s.cousin.adult!, me = s.hero.adult!; s.after = (t) => cast.update(t);
  const card = async (text: string, seconds: number) => { const c = h('div.sc-later', text); p.hud.el.append(c); await p.wait(seconds); c.remove(); };

  /* ---- rain, the big light, and then the howl ---- */
  await p.hud.dim(true, 0); s.hero.put(2.35, -1.75, 0.9); s.look({ x: 2.9, y: 1.25, z: -3.2, dist: 4.6, yaw: 0.1, pitch: 0.16, tall: { x: 3.1 } }); s.cut(); s.lightSoon(4.4); p.hud.air.set({ rain: 0.45, wind: 0.5 }); await card('Eleven years ago', 2.2);
  void p.hud.dim(false, 2600); cast.stare.set('hero', V(WINDOW.x, 1.5, WINDOW.z)); s.look({ x: 3.1, y: 0.95, z: -2.4, dist: 4.9, yaw: 0.2, pitch: 0.24, tall: { x: 3.3 } }, 0.45); await p.wait(1.4); caption('Rain on the tiles'); await p.wait(4.8);
  stillness(3.4, 0.9); await p.wait(1.5); hear.under(1.2); me.brows = 0.8; await p.wait(1.1);
  s.look({ x: COUSIN_BED.x - 0.15, y: 0.78, z: COUSIN_BED.z, dist: 2.9, yaw: -0.25, pitch: 0.2 }, 1.5); s.cousin.hold('ears'); samy.brows = -1; cast.stare.set('little', floor); cast.stare.set('hero', V(COUSIN_BED.x, 0.9, COUSIN_BED.z)); s.hero.face(COUSIN_BED.x, COUSIN_BED.z);
  void rolls(); await p.wait(2.6);
  await p.talk('star-floor', (line) => (line === 1 ? comes() : undefined));

  /* ---- she bends down, and gives the light away ---- */
  cast.stare.delete('little'); cast.stare.delete('hero'); s.look({ x: 2.75, y: 0.82, z: -1.8, dist: 3.1, yaw: 0.08, pitch: 0.12, low: 0.12, tall: { x: 2.8, dist: 3.6 } }, 1.3); await s.mira.go([[2.05, -1.05], [3.05, -1.2], [3.2, -1.9]]); s.mira.face(s.hero.at.x, s.hero.at.z); s.hero.face(s.mira.at.x, s.mira.at.z); await p.wait(0.4);
  s.mira.hold('stoop'); hear.creak(0.35); await p.wait(1.3); await p.talk('star-dark'); s.handOver(); s.mira.adult!.smile = 0.6; hear.tick(); await p.wait(0.7);
  s.hero.face(ball.x, ball.z); cast.stare.set('hero', ball); s.look({ x: 2.75, y: 1.2, z: -2.0, dist: 3.7, yaw: 0.05, pitch: 0.1, tall: { x: 2.9, dist: 4.2 } }, 1.1); await p.wait(0.9);
  p.goal('✨', 'Bring the light to the glass ball.'); p.help = () => ({ x: 0, z: 0, hint: 'Up! Slide your finger up, slowly.' }); s.lifting = true; p.hud.el.classList.add('lifting'); p.free(true);
  let notes = 0; while (s.high < 0.97 || s.bright < 0.75) { await p.wait(0.08); if (s.high > (notes + 1) * 0.2) hear.star(notes++, 0.6); }
  s.high = 1; s.lifting = false; p.begin();

  /* ---- the stars ---- */
  me.smile = 0.9; me.brows = 0.6; p.hud.air.set({ rain: 0.25 }, 2); s.look({ x: 2.8, y: 1.75, z: -2.3, dist: 4.2, yaw: 0.25, pitch: -0.16 }, 0.9); hear.melody(); await p.wait(3.6);
  s.look({ x: COUSIN_BED.x - 0.35, y: 0.95, z: COUSIN_BED.z - 0.1, dist: 3, yaw: -0.2, pitch: 0.08 }, 1); cast.stare.set('little', V(3.6, 2.4, -3.9)); s.cousin.hold('knees'); samy.brows = 0.9; samy.smile = 1; await p.wait(1.9); await p.talk('star-again'); await p.wait(0.9);

  /* ---- the big light, once more, and a last time ---- */
  s.lightSoon(3.4); s.look({ x: WINDOW.x - 0.16, y: 1.58, z: WINDOW.z, dist: 1.75, yaw: 0.16, pitch: -0.16 }, 0.7); s.cut(); p.hud.air.set({ rain: 0.25, wind: 0.35 }, 3); await p.wait(2.4); void p.talk('star-last'); const seen = s.passes; while (s.passes < seen + 1 || mentor.talking) await p.wait(0.1);
  s.lightSoon(1.6); s.dark = true; await p.wait(5.2); p.hud.air.set({}, 2); await p.hud.dim(true, 1800);
  const name = h('div.sc-title', h('b', 'THE JOURNEY'), h('span', 'Part one: Leila Island')); p.hud.el.append(name); await p.wait(4.6); name.remove(); await p.wait(2); p.end();

  /** The blue marble falls out of Samy's hand, and rolls over the boards until it is under the other bed. */
  async function rolls() {
    const m = s.marble, x = COUSIN_BED.x - 0.42, z = COUSIN_BED.z + 0.12; m.visible = true;
    await s.over(0.42, (k) => m.position.set(x, 0.62 - 0.6 * k * k, z)); hear.drop('wood', 0.2, 0, 1.4); await s.over(0.24, (k) => m.position.set(x - 0.12 * k, 0.022 + 0.09 * Math.sin(k * Math.PI), z)); hear.drop('wood', 0.15, 0, 0.8);
    const knock = window.setInterval(() => hear.drop('wood', 0.1, 0, 0.18), 210); await s.over(3, (k) => { const u = 1 - (1 - k) ** 2; m.position.set(x - 0.12 - u * 2.3, 0.022, z - 0.1 * u); m.rotation.z = u * 105; }); clearInterval(knock);
  }
  /** Grandma stands in the door. She has heard it too: first she looks at the floor. */
  async function comes() {
    s.miraCarries(); s.mira.put(DOOR.x - 0.9, DOOR.z, Math.PI / 2); cast.stare.set('mira', V(DOOR.x + 1.2, 0, DOOR.z - 0.6)); s.mira.adult!.brows = -0.6; hear.creak(0.5); s.look({ x: DOOR.x + 0.75, y: 1.15, z: DOOR.z - 0.2, dist: 3.4, yaw: 0.75, pitch: 0.14 }, 1.6); void s.mira.go([[DOOR.x + 0.45, DOOR.z]]); await p.wait(2.9);
    cast.stare.set('hero', V(DOOR.x + 0.5, 1.4, DOOR.z)); cast.stare.delete('mira'); await p.wait(0.7);
  }
}
