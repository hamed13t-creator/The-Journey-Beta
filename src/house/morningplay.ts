/** The morning after, played: what the rain did, a gap as wide as four books, crosses under the carpet, and a call on the radio. */
import * as THREE from 'three';
import { avatarPage } from '../island/avatarpage';
import { hear } from '../stage/sound';
import { did, note, type Fact } from '../story/tale';
import type { Doable, HousePlay } from './houseplay';
import { NAIL } from './inside';
import { call, RADIO } from './indoors';
import { BOOKS, CARPET, CLOTHES, DOORSTEP, FURNITURE, SEEN } from './plan';
import { openDrawing, openPicture } from './photo';
import type { Morning } from './morning';
import { byMorning, drip, holdsAllNight, pot, type DripId, type PotId } from './leaks';
import { lay } from '../stage/walk';

/** Things that nobody asks for, for those who look around. */
export function curious(p: HousePlay): Doable[] {
  const t = p.ctx.tale(), out: Doable[] = [{ id: 'see:picture', icon: '🖼️', label: 'Look at the picture', ...SEEN.picture }, { id: 'see:drawing', icon: '🖍️', label: 'Look at the drawing', ...SEEN.drawing }, { id: 'see:nail', icon: '📌', label: 'Look at the nail', x: NAIL.x, y: 1.3, z: NAIL.z, stand: [NAIL.x, NAIL.z + 0.5] }, { id: 'see:clothes', icon: '👕', label: 'Change clothes', ...CLOTHES }];
  if (!did(t, 'clock')) out.push({ id: 'see:clock', icon: '🕰️', label: 'Look at the clock', ...SEEN.clock }); if (!did(t, 'marble')) out.push({ id: 'see:marble', icon: '🔵', label: 'Something blue under the bed', ...SEEN.marble });
  return out;
}
export async function seeIt(p: HousePlay, id: string): Promise<void> {
  const s = p.inside, what = id.split(':')[1], tick = (f: Fact) => p.ctx.tell(note(p.ctx.tale(), f)); s.hero.hold('use');
  if (what === 'picture') { await openPicture(p.hud.el); }
  else if (what === 'drawing') { await openDrawing(p.hud.el); }
  else if (what === 'nail') { s.look({ x: NAIL.x, y: 1.9, z: NAIL.z, dist: 3.3, pitch: 0.3, yaw: 0.5 }, 1.8); await p.wait(1.2); }
  else if (what === 'clothes') {
    hear.creak(0.6);
    const look = await avatarPage(p.ctx.pages, p.ctx.look, { title: 'The wardrobe', done: 'Wear this ▸', back: '◂ Leave it', clothes: true }); if (look) { p.ctx.look = look; p.ctx.wear(look); s.hero.dress(look); }
  }
  else if (what === 'clock') { tick('clock'); hear.tick(); await p.wait(0.8); }
  else { s.hero.hold('pick'); await p.wait(0.5); hear.star(3); tick('marble'); }
  s.hero.hold(null); p.hud.mentor.hide(); s.look(null);
}

/** Resolves when the hero opens the door and goes out. */
export async function playMorning(p: HousePlay): Promise<void> {
  const s = p.inside; let m: Morning = structuredClone(p.ctx.morning); const save = () => p.ctx.saveMorning(structuredClone(m));
  let done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });

  /* ---- the rooms in the morning ---- */
  p.begin();
  const n = p.ctx.night, bed = n.bed ? lay(n.bed[0], n.bed[1], 0.95, 1.75, s.solidNow()) : null;
  s.setHour('morning'); s.holdBy(null); s.wedge(null); s.packHere(); s.closeWindow(true, true); s.rollCarpet(did(p.ctx.tale(), 'chalk') || m.called ? 1 : 0, true); s.bedAt(bed); s.setStove([]); p.words = false;
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) s.setPot(id, d);
  s.morningWater(n.pots);
  if (bed) { s.hero.put(...s.nearFree(bed.x + 0.8, bed.z + 0.2), Math.PI / 2); s.dog.put(bed.x + 1.2, bed.z + 0.8, Math.PI); }
  p.hud.air.set({ birds: 1, wind: 0.12 });

  p.needs.classList.remove('come'); p.needs.replaceChildren();
  const marble = () => did(p.ctx.tale(), 'marble');
  p.list = () => {
    const out: Doable[] = curious(p).map((d) => ({ ...d, next: d.id === 'see:marble' && m.looked }));
    out.push({ id: 'wood', icon: '🪵', label: 'Look into the wood box', x: FURNITURE.woodbox.x + 0.2, y: 0.8, z: FURNITURE.woodbox.z, stand: [FURNITURE.woodbox.x + 0.9, FURNITURE.woodbox.z] });
    if (!m.looked) out.push({ id: 'books', icon: '📚', label: 'Look for the four books', ...BOOKS, y: BOOKS.y + 0.5, next: true });
    else if (m.called) out.push({ id: 'out', icon: '🚪', label: 'Go outside', x: DOORSTEP.x, y: 1.1, z: DOORSTEP.z + 0.5, stand: [DOORSTEP.x, DOORSTEP.z], next: true });
    else if (marble()) out.push({ ...RADIO, label: 'Answer the radio' });
    return out;
  };
  p.help = () => { const d = p.list().find((q) => q.next); return d ? { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, hint: { out: 'Out into the sun!', radio: 'The radio makes a noise!', books: 'Four books. Where did they stand?' }[d.id] ?? 'Something blue lies under the bed!' } : null; };
  p.act = async (id) => {
    if (id.startsWith('see')) { const had = marble(); await seeIt(p, id); if (m.looked && !m.called && !had && marble()) { await stumble(); rings(); } }
    else if (id === 'books') await gap();
    else if (id === 'radio') await radio();
    else if (id === 'wood') { s.look({ x: FURNITURE.woodbox.x + 0.4, y: 0.5, z: FURNITURE.woodbox.z, dist: 3.6 }, 2); s.hero.hold('pick'); hear.drop('wood', 0.5); void s.dogTo(FURNITURE.woodbox.x + 1.2, FURNITURE.woodbox.z + 0.9, true, [FURNITURE.woodbox.x, FURNITURE.woodbox.z]); await p.wait(0.9); s.hero.hold(null); s.look(null); }
    else if (id === 'out') { hear.creak(1.2); await p.hud.dim(true, 600); done(); }
  };
  function rings() { hear.hiss(); p.hud.word('KRRRR', new THREE.Vector3(RADIO.x, 1.3, RADIO.z), { big: true }); }

  /** A gap in the shelf, exactly four books wide. */
  async function gap() {
    s.look({ x: BOOKS.x, y: BOOKS.y, z: BOOKS.z, dist: 2.7, pitch: 0.3, yaw: 0.9 }, 2.2); s.hero.hold('use'); await p.wait(0.7); for (let i = 0; i < 3; i++) s.steam.puff(new THREE.Vector3(BOOKS.x + 0.1, BOOKS.y, BOOKS.z), 0.07, 0.04, 0.25); hear.paper(); await p.wait(1.6); s.hero.hold(null);
    hear.whine(); p.hud.word('HATCHOO!', p.over(s.dog.at, 0.8), { big: true }); s.dog.joy(0.5); await p.wait(0.8); m = { ...m, looked: true }; save(); s.look(null); if (marble()) { await stumble(); rings(); }
  }
  /** On the way to the table to the table a foot catches the carpet, and under it somebody has been counting. */
  async function stumble() {
    const edge = CARPET.x + CARPET.w / 2; s.look({ x: CARPET.x + 0.5, y: 0.4, z: CARPET.z, dist: 5.4, pitch: 0.75 }, 1.6); await s.walk(edge + 0.55, CARPET.z + 0.1); await s.walk(edge - 0.05, CARPET.z);
    s.rollCarpet(0.36); s.hero.hold('jump'); hear.drag(); hear.thud(); p.hud.word('WHOOPS!', p.over(s.hero.at, 1.9), { big: true, ms: 1100 }); for (let i = 0; i < 6; i++) s.steam.puff(new THREE.Vector3(edge - i * 0.15, 0.08, CARPET.z + (i % 3 - 1) * 0.4), 0.2, 0.15, 0.3); await p.wait(0.6); s.hero.hold(null); hear.bark(); await p.wait(1);
    s.look({ x: CARPET.x, y: 0.05, z: CARPET.z, dist: 4.4, pitch: 1.0 }, 1.5); s.hero.hold('pick'); void s.dogTo(edge + 0.2, CARPET.z + 0.75, false, [CARPET.x, CARPET.z]); await p.wait(0.7); s.rollCarpet(1); hear.drag(); await p.wait(1.2); s.hero.hold(null);
    p.ctx.tell(note(p.ctx.tale(), 'chalk')); p.hud.mentor.hide(); s.look(null);
  }
  async function radio() {
    await call(p, async () => { await p.talk('morning'); for (let i = 0; i < 3; i++) { hear.hiss(); await p.wait(1.1); } await p.talk('basement'); });
    m = { ...m, called: true }; save();
  }

  /* ---- waking up ---- */
  if (!m.woke) {
    s.lieDown(true); s.look({ x: s.hero.at.x, y: 0.5, z: s.hero.at.z, dist: 4.4 }); s.cut(); void p.hud.dim(false, 2200); await p.wait(2.4); hear.bark(); s.dog.joy(); await p.wait(0.6);
    s.getUp();
    const pots = Object.entries(n.pots) as [PotId, DripId][], over1 = pots.map(([a, d]) => ({ a, d, ...byMorning(pot(a), drip(d)) })).filter((w) => w.over > 0), dry = holdsAllNight(n.pots); p.ctx.noticed('number', dry);
    if (pots.length) {
      const w = over1[0] ?? { d: pots[0][1], a: pots[0][0], water: 0, over: 0 }, q = drip(w.d); s.look({ x: q.x, y: 0.3, z: q.z, dist: 3.8 }, 1.8); await p.wait(1.6);
    }
    p.hud.mentor.hide(); s.look(null); m.woke = true; save();
  } else { s.cut(); void p.hud.dim(false, 900); }
  p.free(true); return over;
}
