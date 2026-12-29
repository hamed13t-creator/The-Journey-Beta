/** The riddle from the tower: where is a place under a house that has no basement? The dog has known it since the first night. */
import * as THREE from 'three';
import { rings } from '../stage/rings';
import { hear } from '../stage/sound';
import { goDown } from './cellarplay';
import type { Doable, HouseCtx, HousePlay } from './houseplay';
import { call, indoors } from './indoors';
import { RIDDLE } from '../story/script';
import { openLetter } from './letter';
import { curious, seeIt } from './morningplay';
import { FURNITURE, HATCH } from './plan';

/** Six years old, four steps, five smiles (the old dog counts). */
export const NUMBERS = [6, 4, 5] as const;
const W = FURNITURE.woodbox, T = FURNITURE.table, AT_HATCH: [number, number] = [HATCH.x + 0.95, HATCH.z];
export async function theWoodBox(ctx: HouseCtx, onOpen: (p: HousePlay) => void): Promise<void> {
  const { p, s } = await indoors(ctx, onOpen, { hour: 'morning', dry: true, open: false }); let read = false, away = false, open = false, done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });
  const sit = () => { s.dogStays = true; return s.dogTo(W.x + 1.2, W.z + 0.95, true, [W.x, W.z]); }; void sit(); void p.hud.dim(false, 900); await p.wait(1.2);
  p.hud.mentor.hide();
  p.list = () => {
    const out: Doable[] = [...curious(p), { id: 'riddle', icon: '📜', label: 'Read the riddle', x: T.x - 0.4, y: 1.0, z: T.z, stand: [T.x - 0.4, T.z - 0.8], next: !read }];
    if (!away) {
      out.push({ id: 'box', icon: '🪵', label: 'Push the wood box', x: W.x + 0.2, y: 0.85, z: W.z, stand: [W.x + 0.95, W.z], next: read });
    } else out.push({ id: 'hatch', icon: open ? '🪜' : '🔢', label: open ? 'Go down' : 'Turn the rings', x: HATCH.x + 0.2, y: 0.35, z: HATCH.z, stand: AT_HATCH, next: true });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next) !; return { x: d.stand![0], z: d.stand![1], hint: d.id === 'riddle' ? 'What does the paper say?' : d.id === 'hatch' ? 'My age that night, the steps, the smiles.' : 'What feeds a fire? Look at the dog!' }; };
  p.act = async (id) => {
    if (id.startsWith('see')) await seeIt(p, id);
    else if (id === 'riddle') { s.hero.hold('use'); await openLetter(p.hud.el, p.hud.mentor, RIDDLE, 'The riddle'); s.hero.hold(null); if (!read) { read = true; await call(p, () => p.talk('riddle')); s.look({ x: W.x + 0.7, y: 0.45, z: W.z + 0.3, dist: 3.6 }, 1.4); hear.bark(); s.dog.joy(0.8); await p.wait(1.8); } }
    else if (id === 'box') await push();
    else if (id === 'hatch') { if (open) { done(); return; } await lock(); }
    p.hud.mentor.hide(); s.look(null); if (!away) void sit();
  };
  p.free(true); await over; p.free(false);
  s.look({ x: HATCH.x + 0.3, y: 0.2, z: HATCH.z, dist: 3.7, pitch: 0.85 }, 2); await p.wait(0.4); await goDown(p, false, true);
  s.hero.put(...AT_HATCH, Math.PI / 2); s.dog.put(HATCH.x + 1.3, HATCH.z - 0.8, 0); s.look({ x: HATCH.x + 0.3, y: 0.3, z: HATCH.z, dist: 4 }); s.cut(); void p.hud.dim(false, 800); await p.wait(1); s.hero.hold('pick'); s.openHatch(false); hear.creak(1); await p.wait(1.1); hear.thud(); s.hero.hold(null); await p.wait(0.6); await p.talk('first-lamp'); await p.hud.dim(true, 700); p.end();

  async function push() {
    s.look({ x: W.x + 0.5, y: 0.4, z: W.z + 0.6, dist: 4.4, pitch: 0.6 }, 1.8); s.hero.hold('fix'); hear.drag(); await p.wait(0.5); hear.creak(0.6); s.dogStays = false; void s.dogTo(W.x + 1.5, W.z - 0.9, true, [W.x, W.z]); hear.drag(); await s.rollBox(true); hear.thud(); s.hero.hold(null); s.hero.put(...s.nearFree(...AT_HATCH), -Math.PI / 2); away = true;
    for (let i = 0; i < 6; i++) s.smoke.puff(new THREE.Vector3(HATCH.x + 0.4 - i * 0.15, 0.1, HATCH.z + (i % 3) * 0.3 - 0.3), 0.2, 0.25, 0.3); await p.wait(0.6); hear.bark(2); s.dog.joy(1.2); await p.talk('hatch');
  }
  async function lock() {
    s.look({ x: HATCH.x + 0.2, y: 0.2, z: HATCH.z, dist: 3.7, pitch: 0.85 }, 2); s.hero.hold('pick'); const ok = await rings(p.hud, 'My age. The steps. The smiles.', NUMBERS, 'Look around again'); s.hero.hold(null); if (!ok) return;
    ctx.noticed('logic', true); s.openHatch(true); hear.creak(1.3); p.hud.air.set({ wind: 0.5 }); await p.wait(1); hear.breath(false); p.hud.word('hhhhh', new THREE.Vector3(HATCH.x, 0.6, HATCH.z), { cold: true, ms: 1600 }); await p.wait(1.6); open = true;
  }
}
