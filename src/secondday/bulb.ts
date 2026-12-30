/** In the lamp room on the second day: water for the windows, a stuck wind wheel, and the new bulb. It still says click. */
import * as THREE from 'three';
import { h } from '../game/dom';
import { inside, type Open } from '../firstday/tower';
import { sfx } from '../island/sfx';
import type { TowerPlay } from '../repairs/tower/climb';
import { GLASS_ROOM, SWITCH, cleanGlass } from '../repairs/tower/handwork';
import { FLOORS, STAIR, TOP, at, spot } from '../repairs/tower/plan';
import type { Shaft } from '../repairs/tower/shaft';
import { holdUntil } from '../stage/hands';
import type { PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';

const Y = FLOORS[2];
export const DIRTY = 0.8;
/** The whole glass room and the wind wheel outside it, so that everything there is to do can be seen at once. */
const ROOMY = { ...GLASS_ROOM, x: 0.45, tall: { dist: 9.6, x: 0.75, y: Y + 0.9 } };
/** The lamp room as somebody finds it who comes up again; `done` = the windows shine and the new bulb is in. */
export async function lampRoom(ctx: PlayCtx, onOpen: Open, done: boolean): Promise<{ s: Shaft; p: TowerPlay }> {
  const q = await inside(ctx, onOpen), { s, p } = q; s.secondDay(); s.dirt.fill(done ? 0 : DIRTY); s.windy = done; if (done) s.lamp.screwIn(); s.stand(2, TOP + 8, STAIR.r, -0.6); p.hud.air.set({ wind: 0.3, sea: 0.5, birds: 0.35 }); s.look(GLASS_ROOM, 1.3); s.cut(); return q;
}

export async function newBulb(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await lampRoom(ctx, onOpen, false), { mentor } = p.hud, up = new THREE.Vector3(0, Y + 2, 0);
  const card = h('div.sc-later', '🪣 Up the hill!'); p.hud.el.append(card); for (let i = 0; i < 6; i++) { hear.step('wood'); await p.wait(0.3); } card.remove(); void p.hud.dim(false, 900); await s.walk(-0.62, 1.25, [0, 0]);
  mentor.hide(); s.look(ROOMY, 1.4);

  /* ---- three things to do, in any order; the switch goes off before anybody touches the lamp ---- */
  const [px, pz] = at('wheel'), [ix, iz] = spot(64, 3.05); let turns = false, off = false, bulb = false;
  await cleanGlass(p, {
    shot: ROOMY,
    list: () => [...(turns ? [] : [{ id: 'wheel', icon: '🌬️', label: 'Free the wind wheel', x: px, y: Y + 1.8, z: pz, stand: [ix, iz] as [number, number], next: true }]), ...(off || bulb ? [] : [{ id: 'main', icon: '🔌', label: 'Turn the switch off', ...SWITCH }]), ...(bulb ? [] : [{ id: 'bulb', icon: '💡', label: 'Change the bulb', x: 0, y: Y + 1.9, z: 0, stand: [0.1, 0.82] as [number, number], next: true }])],
    help: () => (turns ? bulb ? null : off ? { x: 0.1, z: 0.82, hint: 'Now the old bulb!' } : { x: SWITCH.stand[0], z: SWITCH.stand[1], hint: 'First the red switch!' } : { x: ix, z: iz, hint: 'The wheel is stuck!' }),
    act: async (id) => {
      if (id === 'wheel') { await free(); return; }
      if (id === 'main') { s.hero.hold('use'); await p.wait(0.4); hear.click(); off = true; s.hero.hold(null); p.hud.word('CLICK', new THREE.Vector3(SWITCH.x, Y + 1.4, SWITCH.z)); return; }
      if (!off) { await p.hint('Stop! First the red switch.'); mentor.hide(); return; }
      await change(); bulb = true;
    },
  });
  sfx.badge(); s.look(GLASS_ROOM, 1.5); s.dog.joy(1); await p.wait(0.8);

  /* ---- and now? ---- */
  let on: () => void = () => {}, tries = 0; const over = new Promise<void>((r) => { on = r; }); s.look(ROOMY, 1.4);
  p.list = () => [{ id: 'light', icon: '🔘', label: 'Switch it on', ...SWITCH, next: true }]; p.help = () => ({ x: SWITCH.stand[0], z: SWITCH.stand[1], hint: 'And now: light!' });
  p.act = async () => {
    s.look({ x: 0.2, y: Y + 1.45, z: 0, dist: 5, yaw: 0.1, pitch: 0.08, low: 0.3, tall: { dist: 4.4 } }, 2); s.hero.hold('use'); await p.wait(0.6); hear.click(); tries++; p.hud.word(tries < 2 ? 'click' : 'CLICK!', new THREE.Vector3(SWITCH.x, Y + 1.5, SWITCH.z), { big: tries > 1 }); await p.wait(1.1); s.hero.hold(null); s.hero.face(0, 0); if (tries < 2) { return; }
    hear.whine(); on();
  };
  p.free(true); await over; p.begin(); mentor.hide(); await p.hud.dim(true, 700); p.end();

  async function free() {
    s.look({ x: px * 0.8, y: Y + 1.05, z: pz * 0.8, dist: 4.6, yaw: 0.5, pitch: 0.24, tall: { dist: 4 } }, 1.6); s.hero.hold('use'); let g = 0, tick = 0; hear.splash(); await holdUntil(p, '🌬️', 'Turn!', 'wheel', (dt) => { g += dt / 2.4; if (dt) s.nudge(dt * g * 2.6); if (dt && (tick += dt) > 0.45) { tick = 0; if (g < 0.5) hear.scratch(); else hear.creak(0.3); } return g >= 1; }); s.hero.hold(null); s.windy = turns = true; hear.star(3); await p.wait(0.9);
    mentor.hide(); s.look(ROOMY, 1.4);
  }
  async function change() {
    s.look({ x: 0, y: Y + 1.45, z: 0, dist: 4.4, yaw: 0.15, pitch: 0.1, low: 0.2, tall: { dist: 4 } }, 1.6); let k = 0, tick = 0; const turn = (dt: number, way: number) => { k += dt / 1.8; if (dt && (tick += dt) > 0.3) { tick = 0; hear.creak(0.3); (way > 0 ? s.lamp.old : s.lamp.fresh).rotation.y += 0.7 * way; } return k >= 1; };
    s.hero.hold('fix'); await holdUntil(p, '🔧', 'Turn!', 'unscrew', (dt) => turn(dt, 1)); s.hero.hold(null); s.lamp.old.visible = false; hear.thud(); await p.wait(0.3); s.lamp.screwIn(); k = 0; s.hero.hold('fix'); await holdUntil(p, '🔧', 'Turn it in!', 'screw', (dt) => turn(dt, -1)); s.hero.hold(null); sfx.right(); p.hud.word('Tight!', up.clone()); await p.wait(0.6); s.look(ROOMY, 1.4);
  }
}
