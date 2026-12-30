/** Wires that Grandpa has mixed up himself. The hero remembers his hands, one wire after the other, and then does the same. */
import * as THREE from 'three';
import type { Open } from '../firstday/tower';
import { BOX, CYL, M, add, grp } from '../island/kit';
import { TAMO, normLook } from '../island/people';
import { BOARD, CABINET, GLASS_ROOM, SWITCH, ring } from '../repairs/tower/handwork';
import { FLOORS, spot } from '../repairs/tower/plan';
import { board, shuffled, type Wire } from '../repairs/tower/rules';
import { Board } from '../repairs/tower/wires';
import { Actor } from '../stage/actor';
import type { PlayCtx } from '../stage/play';
import { hear } from '../stage/sound';
import { lampRoom } from './bulb';

const Y = FLOORS[2];
export async function wires(ctx: PlayCtx, onOpen: Open): Promise<void> {
  const { s, p } = await lampRoom(ctx, onOpen, true), { mentor } = p.hud; let go: () => void = () => {}; const step = () => new Promise<void>((r) => { go = r; });
  s.bucket.visible = false; s.stand(2, 12, 1.35, 0); s.cut(); void p.hud.dim(false, 900); await p.wait(0.8); s.look(null); const parts = board(p.easy ? 'helper' : ctx.stage);

  /* ---- the call ---- */
  s.hero.face(...spot(18, 4)); s.hero.hold('use'); s.look({ x: s.hero.at.x, y: Y + 1.15, z: s.hero.at.z, dist: 4.4, yaw: 0.25, pitch: 0.08, low: 0.35 }, 1.8); hear.hiss(); p.hud.word('krrr', p.over(s.hero.at, 1.7)); await p.wait(0.8);
  await p.talk('wires'); s.hero.hold(null); s.look(null);

  /* ---- red switch first, then the cabinet ---- */
  let off = false; const box = { ...CABINET, y: Y + 1.55 };
  p.list = () => [...(off ? [] : [{ id: 'main', icon: '🔌', label: 'Red switch off', ...SWITCH, y: Y + 1.15, next: true }]), { id: 'box', icon: '🚪', label: 'Open the cabinet', ...box, next: off }]; p.help = () => (off ? { x: box.stand[0], z: box.stand[1], hint: 'The big cabinet!' } : { x: SWITCH.stand[0], z: SWITCH.stand[1], hint: 'Red switch off first!' });
  p.act = async (id) => { if (id === 'main') { s.hero.hold('use'); await p.wait(0.4); hear.click(); s.cupboard.flip(false); off = true; s.hero.hold(null); p.hud.word('CLICK', new THREE.Vector3(SWITCH.x, Y + 1.3, SWITCH.z)); return; } if (!off) { await p.hint('Stop! Red switch off first.'); return; } go(); }; const opened = step(); p.free(true); await opened; p.begin();
  await s.walk(...CABINET.stand, [box.x, box.z]); s.look(BOARD, 1.7); s.hero.hold('use'); hear.creak(0.7); await s.over(1.1, (k) => s.cupboard.open(k * k * (3 - 2 * k))); s.hero.hold(null); await p.wait(1.4);

  await remembered(); const breathing = setInterval(() => hear.hiss(), 9000);
  try { await ring(p, shuffled); } finally { clearInterval(breathing); }
  s.cupboard.tidy(); s.look(GLASS_ROOM, 1.6); s.dog.joy(1); hear.hiss(); await p.wait(2); await p.hud.dim(true, 900); p.end();

  /** Eyes closed: a summer long ago. A child on a small stool holds the lamp, and two old hands lay one wire after the other. */
  async function remembered() {
    await p.hud.dim(true, 1100); const film = p.hud.stage.canvas.style, tamo = Actor.person(TAMO, 1.76), kid = Actor.person(normLook({ ...ctx.look, body: 'kid', hat: 'none' }), 1.15), [kx, kz] = [CABINET.stand[0] - 0.62, CABINET.stand[1] + 0.12], stool = grp(kx, Y, kz), lamp = grp();
    add(CYL(0.19, 0.19, 0.04, 14), M('#8A6844'), 0, 0.3, 0, stool); for (const a of [0, 2.1, 4.2]) add(CYL(0.018, 0.022, 0.3, 6), M('#6B4A2E'), Math.cos(a) * 0.13, 0.15, Math.sin(a) * 0.13, stool);
    add(BOX(0.11, 0.02, 0.11), M('#3C4A50'), 0, 0.01, 0, lamp); add(CYL(0.045, 0.045, 0.12, 10), new THREE.MeshBasicMaterial({ color: '#FFE2A0' }), 0, 0.08, 0, lamp); add(BOX(0.11, 0.02, 0.11), M('#3C4A50'), 0, 0.15, 0, lamp); const glow = new THREE.PointLight('#FFC47A', 3.2, 4); glow.position.y = 0.2; lamp.add(glow);
    tamo.put(...CABINET.stand, 0, Y); tamo.face(box.x, box.z); tamo.hold('fix'); kid.put(kx, kz, 0, Y + 0.32); kid.face(box.x, box.z); kid.bear(lamp); s.people.push(tamo, kid); s.scene.add(tamo.obj, kid.obj, stool);
    s.hero.obj.visible = s.dog.obj.visible = false; film.filter = 'sepia(.55) saturate(1.25) brightness(1.08) blur(.6px)'; p.hud.air.set({ wind: 0.05, birds: 0.5 }); s.look({ x: 0.9, y: Y + 1.05, z: 0.5, dist: 4.3, yaw: 0.15, pitch: 0.14, low: 0.35, tall: { y: Y + 0.6 } }); s.cut(); await p.hud.dim(false, 1600); await p.wait(1.6);
    const w = new Board(parts, p.easy, ''), way: Wire[] = [['plus', 'switchA'], ...(parts.includes('fuse') ? ([['switchB', 'fuseA'], ['fuseB', 'lampA']] as Wire[]) : ([['switchB', 'lampA']] as Wire[])), ['lampB', 'minus']]; w.el.classList.add('demo'); void mentor.ask('What did his hands do?', [], w.el);
    for (const q of way) { await p.wait(1.9); hear.click(); w.lay(q); } await p.wait(2.6); mentor.hide();
    await p.hud.dim(true, 1100); for (const o of [tamo.obj, kid.obj, stool]) o.removeFromParent(); s.people.length = 0; s.hero.obj.visible = s.dog.obj.visible = true; film.filter = ''; p.hud.air.set({ wind: 0.3, sea: 0.5, birds: 0.35 }); s.look(BOARD); s.cut(); await p.hud.dim(false, 900);
  }
}
