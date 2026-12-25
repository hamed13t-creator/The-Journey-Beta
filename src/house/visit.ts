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
import { reachUp, type Exit } from './morningplay';
import { openPhoto } from './photo';
import type { Riddle } from '../story/save';
import { goDown } from './cellarplay';
import { DOORSTEP, FURNITURE, HATCH } from './plan';
import type { DripId, PotId } from './leaks';

export interface VisitCtx extends HouseCtx { /** It rains. */ wet: boolean; /** The roof is repaired: rain stays outside, and the pots are back in the kitchen. */ dry: boolean; /** The kitchen window was pushed shut. */ shut: boolean; saveShut: () => void; riddle: Riddle; /** Back from the memory: the hero still stands under the nail. */ after?: boolean }
const WINDOW = { x: -1.15, z: -3.8 }, TABLE = FURNITURE.table;

export async function visitHouse(ctx: VisitCtx, onOpen: (p: HousePlay) => void): Promise<Exit> {
  await Promise.all([loadVillage(), loadPeople(), loadBeasts()]);
  const p = new HousePlay(ctx), s = p.inside, m = ctx.morning, n = ctx.night; let shut = ctx.shut; onOpen(p);
  s.setHour('morning'); s.weather(ctx.wet, !ctx.dry); s.rollCarpet(true, true); s.bedAt(n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null); if (shut) s.closeWindow(true, true); else s.tieWindow(true, true);
  if (!ctx.dry) for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d); s.letter.visible = !m.read;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.21, 0.15), new THREE.MeshStandardMaterial({ color: '#F4E8C8', side: THREE.DoubleSide, roughness: 0.9 })); paper.geometry.userData.own = true; paper.position.set(TABLE.x + 0.25, 0.775, TABLE.z + 0.1); paper.rotation.set(-Math.PI / 2, 0, 0.3); paper.visible = m.read; s.scene.add(paper);
  const sounds = () => p.hud.air.set(ctx.wet ? { rain: 0.6, wind: 0.2, birds: 0 } : { birds: 0.8, wind: 0.12, rain: 0 }); sounds();

  let leave: (e: Exit) => void = () => {}; const over = new Promise<Exit>((r) => { leave = r; });
  p.list = () => {
    const out: Doable[] = [{ id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z], next: ctx.riddle === 'remembered' }];
    if (m.read) out.push({ id: 'letter', icon: '✉️', label: 'Read the letter again', x: paper.position.x, y: 1.0, z: paper.position.z, stand: [TABLE.x + 0.25, TABLE.z - 0.8] });
    out.push({ id: 'hatch', icon: '🪜', label: 'Go down to the store', x: HATCH.x + 0.3, y: 0.35, z: HATCH.z, stand: [HATCH.x + 0.85, HATCH.z] }, { id: 'nail', icon: '✨', label: ctx.riddle === 'open' ? 'Touch the empty nail' : 'Remember that night', x: NAIL.x, y: 1.2, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5], next: ctx.riddle === 'open' });
    if (ctx.riddle !== 'open') out.push({ id: 'photo', icon: '🖼️', label: 'Look at the old photo', x: TABLE.x - 0.45, y: 1.0, z: TABLE.z, stand: [TABLE.x - 0.4, TABLE.z - 0.8] });
    if (!shut) out.push({ id: 'window', icon: '🪟', label: 'Push the window with your foot', x: WINDOW.x, y: 1.1, z: WINDOW.z, stand: [WINDOW.x, WINDOW.z + 0.5] });
    return out;
  };
  p.act = async (id) => {
    if (id === 'out') { hear.creak(1.2); await p.hud.dim(true, 500); leave('out'); }
    else if (id === 'letter') { s.hero.hold('use'); paper.visible = false; await openLetter(p.hud.el, p.hud.mentor); paper.visible = true; s.hero.hold(null); }
    else if (id === 'hatch') {
      s.look({ x: HATCH.x, y: 0.2, z: HATCH.z, dist: 3.7, pitch: 0.85 }, 2); s.hero.hold('pick'); await p.wait(0.4); s.openHatch(true); hear.creak(1.2); await p.wait(1.2); s.hero.hold(null); await goDown(p, { door: true, hungry: false, day: true }, () => { /* seen before */ });
      s.hero.put(HATCH.x + 0.85, HATCH.z, Math.PI / 2); s.dog.put(HATCH.x + 0.9, HATCH.z - 0.7, 0); sounds(); s.look(null); s.cut(); void p.hud.dim(false, 700); await p.wait(0.4); s.openHatch(false); await p.wait(1); hear.thud(); p.free(true);
    } else if (id === 'nail') { await reachUp(p); leave('nail'); }
    else if (id === 'photo') { s.hero.hold('use'); await openPhoto(p.hud.el); s.hero.hold(null); if (ctx.riddle === 'remembered') await p.say('hero', p.by('Two lamps! A small one and a big one.', 'Two lamps on one photo. The small one on the stool, and behind the window...')); }
    else if (id === 'window') {
      s.look({ x: WINDOW.x, y: 1.1, z: WINDOW.z, dist: 3.6 }, 2); await p.wait(0.7); s.hero.hold('fix'); hear.rope(); await p.wait(0.8); s.tieWindow(false); s.hero.hold('use'); await p.wait(0.35); hear.thud(); s.closeWindow(true); p.hud.word('CLONK!', new THREE.Vector3(WINDOW.x, 1.6, WINDOW.z), { big: true, ms: 900 }); shut = true; ctx.saveShut(); await p.wait(0.7); s.hero.hold(null); hear.bark();
      await p.say('hero', p.by('Shut! Grandma was right.', 'Shut, with one push of the foot. And I needed a storm, a rope and two knots.')); s.look(null);
    }
  };
  p.help = () => ctx.riddle === 'open' ? { x: NAIL.x, z: NAIL.z + 0.5, think: 'When I was six... What hung here, over our beds?', radio: 'Start in the room where you slept, dear.' } : { x: DOORSTEP.x, z: DOORSTEP.z, think: 'The island waits outside.', radio: 'There is always more to do outside, dear.' };
  if (ctx.after) await back(); else { s.cut(); hear.creak(1.3); void p.hud.dim(false, 700); }
  p.free(true); const exit = await over; p.end(); return exit;

  /** Twelve years later the room is bright and quiet, and the nail is empty. */
  async function back() {
    s.hero.put(NAIL.x, NAIL.z + 0.5, Math.PI); s.dog.put(NAIL.x - 0.8, NAIL.z + 0.9, 1.6); s.hero.hold('use'); s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.1, pitch: 0.2, yaw: 0.45 }); s.cut(); await p.wait(0.3); void p.hud.dim(false, 2400); await p.wait(2.6); s.hero.hold(null); s.dog.face(NAIL.x, NAIL.z + 0.5); hear.whine();
    await p.say('hero', p.by('The little lamp! And the stars went round and round.', "Grandma's lamp. It was so small. One light, a ball that turned, and there was no dark left in the whole room."));
    if (ctx.riddle === 'remembered') await p.say('hero', p.by('"Follow the big light!" Where is such a big light?', '"Just follow the big light." So there was a big one too. A light that turns, big enough for a whole island. Where would that be?'));
    p.hud.mentor.hide(); s.look(null);
  }
}
