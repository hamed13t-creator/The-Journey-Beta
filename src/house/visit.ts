/** Coming back to the old house on any later day: walk through the rooms, read the letter again, look at what stayed. */
import * as THREE from 'three';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadVillage } from '../stage/village';
import { hear } from '../stage/sound';
import { HousePlay, type Doable, type HouseCtx } from './houseplay';
import { NAIL } from './inside';
import { lay } from '../stage/walk';
import { openLetter } from './letter';
import { DOORSTEP, FURNITURE, HATCH } from './plan';
import type { DripId, PotId } from './leaks';

export interface VisitCtx extends HouseCtx { /** It rains, and the roof still has its holes. */ wet: boolean; /** The kitchen window was pushed shut. */ shut: boolean; saveShut: () => void }
const WINDOW = { x: -1.15, z: -3.8 }, TABLE = FURNITURE.table;

export async function visitHouse(ctx: VisitCtx, onOpen: (p: HousePlay) => void): Promise<void> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts()]);
  const p = new HousePlay(ctx), s = p.inside, m = ctx.morning, n = ctx.night; let shut = ctx.shut; onOpen(p);
  s.setHour('morning'); s.weather(ctx.wet); s.rollCarpet(true, true); s.bedAt(n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null); s.closeWindow(shut, true);
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d); for (const b of m.taken) s.books[b].visible = false;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.15), new THREE.MeshStandardMaterial({ color: '#F4E8C8', side: THREE.DoubleSide, roughness: 0.9 })); paper.geometry.userData.own = true; paper.position.set(TABLE.x + 0.25, 0.775, TABLE.z + 0.1); paper.rotation.set(-Math.PI / 2, 0, 0.3); paper.visible = m.read; s.scene.add(paper);
  p.hud.air.set(ctx.wet ? { rain: 0.6, wind: 0.2 } : { birds: 0.8, wind: 0.12 });

  let leave: () => void = () => {}; const over = new Promise<void>((r) => { leave = r; });
  p.list = () => {
    const out: Doable[] = [{ id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z] }];
    if (m.read) out.push({ id: 'letter', icon: '✉️', label: 'Read the letter again', x: paper.position.x, y: 1.0, z: paper.position.z, stand: [TABLE.x + 0.25, TABLE.z - 0.8] });
    out.push({ id: 'hatch', icon: '🔒', label: 'Pull the ring', x: HATCH.x + 0.3, y: 0.35, z: HATCH.z, stand: [HATCH.x + 0.85, HATCH.z] }, { id: 'nail', icon: '✨', label: 'Look at the empty nail', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5] });
    if (!shut) out.push({ id: 'window', icon: '🪟', label: 'Push the window with your foot', x: WINDOW.x, y: 1.1, z: WINDOW.z, stand: [WINDOW.x, WINDOW.z + 0.5] });
    return out;
  };
  p.act = async (id) => {
    if (id === 'out') { hear.creak(1.2); await p.hud.dim(true, 500); leave(); }
    else if (id === 'letter') { s.hero.hold('use'); paper.visible = false; await openLetter(p.hud.el, p.hud.mentor); paper.visible = true; s.hero.hold(null); }
    else if (id === 'hatch') {
      s.look({ x: HATCH.x, y: 0.1, z: HATCH.z, dist: 3.4, pitch: 0.95 }, 2); s.hero.hold('pick'); for (let i = 0; i < 2; i++) { s.shakeHatch(); hear.lock(); await p.wait(0.8); } s.hero.hold(null);
      await p.say('hero', p.by('Still locked. Not now.', 'Still locked. It will not open for a strong arm. Not now.')); s.look(null);
    } else if (id === 'nail') { s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1.8); await p.wait(1); await p.say('hero', p.by('The star ball is not here.', 'Only a nail. The dust around it is thinner than everywhere else.')); s.look(null); }
    else if (id === 'window') {
      s.look({ x: WINDOW.x, y: 1.1, z: WINDOW.z, dist: 3.6 }, 2); await p.wait(0.7); s.hero.hold('use'); await p.wait(0.25); hear.thud(); s.closeWindow(true); p.hud.word('KLONK', new THREE.Vector3(WINDOW.x, 1.6, WINDOW.z), { big: true, ms: 900 }); shut = true; ctx.saveShut(); await p.wait(0.7); s.hero.hold(null); hear.bark();
      await p.say('hero', p.by('Shut! Grandma was right.', 'Shut, with one push of the foot. No book of mine knows that, but the letter does.')); s.look(null);
    }
  };
  p.help = () => ({ x: DOORSTEP.x, z: DOORSTEP.z, think: 'The island waits outside.', radio: 'There is always more to do outside, dear.' });
  s.cut(); hear.creak(1.3); void p.hud.dim(false, 700); p.free(true);
  await over; p.end();
}
