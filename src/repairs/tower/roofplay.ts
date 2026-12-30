/** The door to the roof of the long house: it hangs on one hinge, the wind blows over the gap, and the whole tower howls. The hero hangs it straight, and steps out over the island. */
import * as THREE from 'three';
import { choose, holdUntil } from '../../stage/hands';
import { hear } from '../../stage/sound';
import type { TowerPlay } from './climb';
import { FLOORS, GATE } from './plan';

const Y = FLOORS[1], NEAR: [number, number] = [-1.42, 0.12], OUT: [number, number] = [-4.4, 0.4], RAIL: [number, number] = [-6.2, 1.45];
export async function howlingDoor(p: TowerPlay): Promise<void> {
  const s = p.set, { mentor } = p.hud, gap = new THREE.Vector3(-GATE.out + 0.3, Y + 1.7, 0); let go: () => void = () => {}; const step = () => new Promise<void>((r) => { go = r; });
  const howl = async () => { s.door.gust = 1; hear.howl(); p.hud.word('WHOOOOO', gap, { big: true, cold: true, ms: 2600 }); await p.wait(2.2); s.door.gust = 0.4; };
  p.hud.air.set({ wind: 0.6, birds: 0.15 }); void howl(); await p.wait(1.4); hear.whine(); await s.dogTo(-0.5, 0.7, true, [-2.2, 0]); s.look({ x: -1.5, y: Y + 1.05, z: 0, dist: 4.6, yaw: 0.75, pitch: 0.12, low: 0.3, tall: { dist: 3.9 } }, 1.6); await p.wait(0.8);
  p.hud.air.set({ wind: 0.35 }); await p.talk('door'); s.look(null);
  let wait = step(); p.list = () => [{ id: 'gate', icon: '🚪', label: 'Look at the door', x: -2.2, y: Y + 1.2, z: 0, stand: NEAR, next: true }]; p.help = () => ({ x: NEAR[0], z: NEAR[1], hint: 'The door makes that noise!' }); p.act = async () => { go(); }; p.free(true); await wait; p.begin();

  /* ---- what is wrong with it ---- */
  const CLOSE = { x: -2.0, y: Y + 1.05, z: 0, dist: 3.3, yaw: 1.0, pitch: 0.1, low: 0.25, tall: { dist: 3 } }; s.look(CLOSE, 1.6); await s.walk(-1.42, -0.92, [-2.3, 0]); s.hero.hold('use'); await p.wait(0.7); hear.creak(0.8); await p.wait(0.6); s.hero.hold(null);
  for (const gone = new Set<string>(); ;) {
    const c = await choose(p, gone.size ? 'And now?' : 'How do I make it quiet?', [{ id: 'cloth', icon: '🧣', name: 'Push cloth into the gap', off: gone.has('cloth') }, { id: 'tie', icon: '🪢', name: 'Tie it shut with a rope', off: gone.has('tie') }, { id: 'mend', icon: '🔨', name: 'Hang it straight again', off: false }]); p.ctx.noticed('logic', c === 'mend'); if (c === 'mend') break; gone.add(c);
    s.hero.hold('pick'); hear[c === 'tie' ? 'rope' : 'drag'](); await p.wait(1); s.hero.hold(null);
    if (c === 'cloth') { await p.hint('Quiet!'); mentor.hide(); await howl(); await p.hint('The cloth flew away!'); }
    else { await howl(); await p.hint('It still howls. And now I cannot get out!'); } mentor.hide();
  }
  let n = 0, tick = 0.3; s.hero.hold('fix'); await holdUntil(p, '🔨', 'Hammer!', 'hang', (dt) => { if (dt && (tick += dt) > 0.3) { tick = 0; n++; hear.drop('wood', 0.9); hear.thud(); p.hud.word(['tok', 'TOK', 'tok', 'TOK!'][(n - 1) % 4], gap, { ms: 240 }); s.door.straighten(Math.min(1, n / 9)); } return n >= 9; });
  s.hero.hold(null); s.door.mend(); hear.creak(0.5); await p.wait(0.9); hear.thud(); hear.click(); p.hud.air.set({}); await p.wait(3.2);
  s.dog.joy(1.2); hear.hiss(); await p.talk('door-shut'); await p.wait(3); hear.click(); await p.wait(0.8); s.look(null); p.hud.air.set({ wind: 0.12, birds: 0.3 });

  /* ---- out on the roof, over the island ---- */
  wait = step(); p.list = () => [{ id: 'roof', icon: '👀', label: 'Go out on the roof', x: OUT[0], y: Y + 1.4, z: OUT[1], stand: OUT, next: true }]; p.help = () => ({ x: OUT[0], z: OUT[1], hint: 'What is behind the door?' }); p.act = async () => { go(); }; p.free(true); await wait; p.begin();
  void s.dogTo(OUT[0] - 0.6, OUT[1] - 0.8, false); await s.walk(...RAIL, [RAIL[0] - 1, 30]); p.hud.air.set({ wind: 0.3, sea: 0.45, birds: 0.4 }); s.look({ x: RAIL[0], y: Y + 1.5, z: RAIL[1], dist: 3.4, yaw: Math.PI + 0.35, pitch: 0.08, tall: { dist: 3.2 } }, 1.5); await p.wait(2.8); s.look(null);
}
