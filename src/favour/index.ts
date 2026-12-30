/**
 * The evening at home and the next morning in the harbour. The family talks while the player carries: bowls to the table,
 * and then everything the journey needs into the boat.
 */
import * as THREE from 'three';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { stillness } from '../island/sfx';
import { Cast } from '../stage/cast';
import { Play, type PlayCtx } from '../stage/play';
import { hear, ready } from '../stage/sound';
import { loadVillage } from '../stage/village';
import type { Talk } from '../story/script';
import { AT_STOVE, HomeKitchen, SEATS, STOVE, TABLE, type Seat } from './home';
import { Pier, PLACES, type Cargo } from './pier';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
type Open = (p: { hud: Play<HomeKitchen>['hud']; end(): void }) => void;

/* ---------------------------------------------------------------- the kitchen */
export async function favour(ctx: PlayCtx, onOpen: Open = () => {}): Promise<void> {
  await Promise.all([loadPeople(), loadVillage()]); const s = new HomeKitchen(ctx.look), p = new Play(ctx, s), { hud } = p, { mentor } = hud; mentor.radio = false; ready('wood', 'bowl', 'spoon'); onOpen(p);
  const cast = new Cast(mentor, { tamo: s.tamo, mira: s.mira, cousin: s.cousin, hero: s.hero }), adam = s.tamo.adult!, amira = s.mira.adult!, samy = s.cousin.adult!, me = s.hero.adult!, pot = V(STOVE.x, 0.95, STOVE.z + 0.1), own = (k: Seat) => V(SEATS[k].bowl[0], TABLE.y, SEATS[k].bowl[1]); s.after = (t) => cast.update(t);
  let stirs = true; const spoon = window.setInterval(() => { if (stirs) hear.spoon(); }, 2300);

  /* ---- he feels for a switch that is not there ---- */
  await hud.dim(true, 0); hud.air.set({ fire: 0.35 }); cast.stare.set('mira', pot); cast.stare.set('cousin', V(-1, 1.5, -1.9)); cast.stare.set('tamo', V(-1.3, 1.45, -9)); s.look({ x: -0.8, y: 1.38, z: -1.9, dist: 3, yaw: -0.3, pitch: 0.06, tall: { dist: 3.3 } }); s.cut(); await p.wait(0.8); hear.tick(); await p.wait(1); hear.tick();
  void hud.dim(false, 1800); s.look({ x: -0.78, y: 1.42, z: -1.9, dist: 2.5, yaw: -0.2, pitch: 0.04, tall: { dist: 3 } }, 0.35); await p.wait(1.2); s.tamo.hold('feel'); await p.wait(2.4); void p.talk('home-window', async (line) => { if (line === 1) { cast.stare.set('mira', V(s.tamo.at.x, 1.5, s.tamo.at.z)); amira.brows = -0.5; await p.wait(0.6); } }); await p.wait(3.2); s.tamo.hold(null);
  s.look({ x: 0.1, y: 0.9, z: -0.5, dist: 6.2, yaw: 0.1, pitch: 0.28, tall: { x: 0.4 } }, 0.8); while (mentor.talking) await p.wait(0.1); s.tamo.face(s.mira.at.x, s.mira.at.z); cast.stare.delete('tamo'); await p.wait(1.6); s.tamo.face(-1.3, -9); cast.stare.set('tamo', V(-1.3, 1.45, -9)); cast.stare.set('mira', pot); amira.brows = 0; await p.wait(0.6); s.look(null);

  /* ---- three bowls, and what is said while they are carried ---- */
  p.goal('🥣', 'Dinner is ready. Bring the bowls to the table.'); hud.air.set({ fire: 0.3 });
  await carry('tamo', async () => { void p.wait(1.3).then(() => talk('home-roof', async (line) => { if (line === 2) { cast.stare.delete('tamo'); s.tamo.face(s.mira.at.x, s.mira.at.z); adam.brows = -0.5; await p.wait(0.9); } })); });
  await quiet(); void s.tamo.go([[-1.75, -0.9], [-1.85, 0.2], [-1.45, 0.86], [-1.0, 0.98]]).then(() => { s.sit('tamo'); hear.creak(0.3); });
  await carry('cousin', async () => {
    stirs = false; amira.brows = -0.7; hud.air.set({}, 0.3); stillness(2.4, 0.2); await p.wait(1.5); void talk('home-box').then(() => { hud.air.set({ fire: 0.3 }); });
  });
  await quiet(); cast.stare.set('mira', pot); await carry('mira', async () => {});
  p.begin(); stirs = false; clearInterval(spoon);

  /* ---- everybody sits, and Adam stands up ---- */
  s.serve('hero'); hear.bowl(); s.look({ x: -0.1, y: 1.0, z: 0.25, dist: 4.5, yaw: 0.12, pitch: 0.2, low: 0.35, tall: { dist: 4.6 } }, 1.3); void s.hero.go([[1.35, 1.2], [1.3, 0.95], [1.02, 0.86]]).then(() => s.sit('hero')); await s.mira.go([[1.0, -0.75], [0.4, -0.62]]); s.sit('mira'); cast.stare.clear(); await p.wait(1.6);
  s.look({ x: -0.75, y: 1.12, z: 0.45, dist: 3.3, yaw: 0.35, pitch: 0.1, low: 0.2, tall: { dist: 3.6 } }, 1.4); cast.stare.set('tamo', V(-0.98, 1.4, -4)); hear.creak(0.4); s.tamo.hold('rise'); await p.wait(1.9); hear.thud(); adam.brows = -1; await p.wait(1.1); hear.creak(0.6); for (const k of ['mira', 'cousin', 'hero'] as const) cast.stare.set(k, own(k)); await p.wait(2.4); s.tamo.hold('table'); cast.stare.set('tamo', own('tamo')); await p.wait(1);
  s.look({ x: 0, y: 1.05, z: 0.2, dist: 4, yaw: -0.18, pitch: 0.12, low: 0.3, tall: { dist: 4.3 } }, 0.7); const eyes = (k: Seat) => V(SEATS[k].x, 1.2, SEATS[k].z);
  await p.talk('home-go', async (line) => {
    if (line === 1) { cast.stare.set('tamo', eyes('cousin')); await p.wait(1.5); samy.brows = -0.8; cast.stare.set('tamo', eyes('hero')); await p.wait(1.3); cast.stare.delete('hero'); me.brows = 0.3; await p.wait(0.6); void p.wait(0.7).then(() => cast.stare.clear()); }      // he asks nobody: one looks at the plate, the other one looks up
    if (line === 3) { me.smile = 0.7; adam.smile = 0.35; } if (line === 4) adam.brows = 0;
  }); me.smile = 0.2;
  await p.wait(1.2); cast.stare.set('cousin', own('cousin')); samy.brows = -0.9; s.look({ x: -0.35, y: 1.12, z: 0.1, dist: 2.9, yaw: 0.05, pitch: 0.08, low: 0.2, tall: { dist: 3.4 } }, 1.1); await p.talk('home-howl', (line) => { if (line === 1) adam.brows = 0.7; if (line === 2) { adam.brows = -0.4; cast.stare.set('tamo', own('tamo')); amira.brows = -0.6; } });
  await p.wait(1.1); s.look({ x: 0.05, y: 1.08, z: 0.2, dist: 3.8, yaw: 0.2, pitch: 0.12, low: 0.3, tall: { dist: 4.2 } }, 1); await p.talk('home-why', async (line) => { if (line === 1) cast.stare.delete('tamo'); if (line === 2) { amira.smile = 0.8; cast.stare.set('cousin', V(...s.mira.at.toArray()).setY(1.2)); await p.wait(0.35); } });
  const slice = s.bread.children[s.bread.children.length - 1]; hear.paper(); s.tamo.hold('table'); s.bread.position.x -= 0.2; slice.position.x -= 0.16; cast.stare.set('tamo', V(...s.bread.getWorldPosition(V(0, 0, 0)).toArray())); amira.smile = 0; await p.wait(2.6); hear.tick(); await p.wait(1); hear.tick(); await hud.dim(true, 1700); p.end();

  async function quiet() { while (mentor.talking) await p.wait(0.15); }
  function talk(id: Talk, on?: (line: number) => void | Promise<void>) { return p.talk(id, on); }
  /** One bowl: out of her hands, over the boards, and down on the table. `taken` begins what is said on the way. */
  async function carry(to: Seat, taken: () => Promise<void>) {
    const spot = SEATS[to].bowl, home: [number, number] = [spot[0], 1.32]; let have = false, done: () => void = () => {}; const over = new Promise<void>((r) => { done = r; });
    p.list = () => (have ? [{ id: 'serve', icon: '🍽️', label: `Put it down ${to === 'tamo' ? 'for Grandpa' : to === 'mira' ? 'for Grandma' : 'for Samy'}`, x: spot[0], y: TABLE.y + 0.3, z: spot[1], stand: home, next: true }] : [{ id: 'bowl', icon: '🥣', label: 'Take a bowl', x: AT_STOVE.x - 0.1, y: 1.35, z: AT_STOVE.z, stand: [AT_STOVE.x - 0.82, AT_STOVE.z + 0.28], next: true }]);
    p.help = () => (have ? { x: home[0], z: home[1], hint: 'To the table.' } : { x: AT_STOVE.x - 0.8, z: AT_STOVE.z + 0.3, hint: 'Grandma has a bowl for you.' });
    p.act = async (id) => {
      if (id === 'bowl') {
        const b = s.bowls[to]; stirs = false; s.mira.hold(null); b.visible = true; s.mira.bear(b, [0, -0.03, 0.05]); cast.stare.delete('mira'); s.mira.face(s.hero.at.x, s.hero.at.z); s.hero.face(s.mira.at.x, s.mira.at.z); await p.wait(0.9);
        s.mira.bear(null); s.hero.bear(b, [0, -0.03, 0.08]); s.carries = have = true; await p.wait(0.35); s.mira.face(STOVE.x, STOVE.z - 1); s.mira.hold('stir'); cast.stare.set('mira', pot); stirs = true; void taken();
      } else { s.hero.bear(null); s.carries = false; s.serve(to); hear.bowl(); s.hero.hold('use'); await p.wait(0.45); s.hero.hold(null); done(); }
    };
    p.free(true); await over; p.list = () => []; p.refresh();
  }
}

/* ---------------------------------------------------------------- the harbour */
export async function harbour(ctx: PlayCtx, onOpen: Open = () => {}): Promise<void> {
  await Promise.all([loadPeople(), loadBeasts(), loadVillage()]); const s = new Pier(ctx.look), p = new Play<Pier>(ctx, s, 'stone'), { hud } = p, { mentor } = hud; mentor.radio = false; ready('wood', 'stone', 'breath', 'oar', 'sail'); onOpen(p as never); s.onStep = () => hear.step(s.hero.at.x < -3.4 ? 'stone' : 'wood', 0.45);
  const cast = new Cast(mentor, { tamo: s.tamo, mira: s.mira, cousin: s.cousin, hero: s.hero }), adam = s.tamo.adult!, samy = s.cousin.adult!, me = s.hero.adult!; s.after = (t) => cast.update(t);
  await hud.dim(true, 0); hud.air.set({ harbour: 0.6 }); s.look({ x: 0.5, y: 1.2, z: -0.8, dist: 10.5, yaw: 0.45, pitch: 0.16, tall: { dist: 10 } }); s.cut(); void hud.dim(false, 2200); s.look({ x: -1.5, y: 1.05, z: -0.6, dist: 8, yaw: 0.25, pitch: 0.2 }, 0.4); await p.wait(2); hear.gull(); await p.wait(2.2); s.look(null); p.goal('⛵', 'Load the boat.');
  const wants = V(...s.boat.obj.getWorldPosition(V(0, 0, 0)).toArray()); cast.stare.set('tamo', wants);
  await load('basket', 'Grandma', PLACES.mira, 'pier-basket', (line) => { if (line === 2) cast.stare.set('mira', V(4, 1.2, -6)); });
  while (mentor.talking) await p.wait(0.15); cast.stare.delete('mira');
  await load('radio', 'Grandpa', PLACES.tamo, 'pier-tooth', (line) => { if (line === 0) cast.stare.delete('tamo'); if (line === 2) { cast.stare.set('tamo', V(30, 1.5, -40)); adam.brows = -0.6; } });
  while (mentor.talking) await p.wait(0.15);

  /* ---- Samy comes, one shoe open ---- */
  p.begin(); s.cousin.obj.visible = true; s.cousin.bear(s.cargo.lantern, [0, -0.28, 0.05]); s.look({ x: -0.9, y: 1.15, z: 0, dist: 4.6, yaw: 0.3, pitch: 0.12, low: 0.2 }, 1.5); const steps = window.setInterval(() => hear.step(s.cousin.at.x < -3.4 ? 'stone' : 'wood', 0.9), 270); void s.hero.go([[0.55, -0.1]]).then(() => s.hero.face(-3, 0)); s.cousin.put(-9.4, 0.2, Math.PI / 2); await s.cousin.go([[-0.35, 0.05]], 'run'); clearInterval(steps); s.cousin.bear(null); s.scene.attach(s.cargo.lantern); s.cargo.lantern.position.set(-0.2, 0, 0.5); s.cargo.lantern.rotation.set(0, 0, 0); s.cousin.hold('puff'); samy.puffed = 1; hear.puff(0.8); await p.wait(1.1); hear.puff(0.7); await p.wait(1);
  s.cousin.hold(null); s.cousin.bear(s.cargo.lantern, [0, -0.2, 0.1]); await p.wait(0.4); await p.talk('pier-lantern', async (line) => { if (line === 1) { samy.brows = -0.4; await p.wait(0.5); } }); s.cousin.bear(null); s.hero.bear(s.cargo.lantern, [0, -0.2, 0.1]); s.carries = true; samy.puffed = 0.2; me.smile = 0.5; await p.wait(0.5); s.look(null); p.goal('⛵', 'Load the boat.'); await stow('lantern');

  /* ---- "Off you go, Captain." ---- */
  p.begin(); s.look({ x: 1.6, y: 1.05, z: -0.7, dist: 5, yaw: 0.35, pitch: 0.16, low: 0.2 }, 1.2); void s.mira.go([[0.9, 0.55]]).then(() => s.mira.face(1.4, -1.6)); void s.cousin.go([[0.1, 0.3]]).then(() => s.cousin.face(1.6, -1.6)); await s.tamo.go([[2.5, -0.2]]); s.tamo.face(2.1, -2); await hud.dim(true, 450); s.board(); s.boat.wear([], ['moored']); cast.stare.set('hero', V(2.5, 1.4, -0.2)); await hud.dim(false, 500); hear.rope(); s.tamo.hold('offer'); me.brows = 0.2; await p.wait(2.3); adam.smile = 0.5; await p.talk('pier-off'); me.brows = 0.9;
  /** One big button for the hands of whoever stands or sits in the boat. */
  const key = (id: string, icon: string, label: string, hint: string, at: THREE.Vector3) => new Promise<void>((done) => { hud.canWalk = false; p.list = () => [{ id, icon, label, x: at.x, y: at.y, z: at.z, stand: [s.hero.at.x, s.hero.at.z], next: true }]; p.help = () => ({ x: 0, z: 0, hint }); p.act = async () => { p.list = () => []; done(); }; p.free(true); }).then(() => { p.free(false); });
  const here = (y: number) => s.hull.position.clone().setY(y), smooth = (k: number) => k * k * (3 - 2 * k), mind = s.boat.boom.rotation;

  /* ---- the oar against the pier ---- */
  p.goal('⛵', 'Push the boat off.'); await key('push-off', '🫱', 'Push off', 'Push the boat off.', V(1.2, 0.5, -1.3)); hud.goal(null); cast.stare.delete('hero'); s.look({ x: 1.7, y: 0.75, z: -1.2, dist: 5.4, yaw: 0.55, pitch: 0.2 }, 0.9);
  const tip = s.pole!.clone(); void p.wait(1).then(() => { hear.creak(0.35); hear.rope(); }); void p.wait(2.2).then(() => { hear.splash(); hear.oar(0.5); });
  await s.over(3.4, (k) => { me.lead('pushoff', k); const u = smooth(Math.max(0, Math.min(1, (k - 0.16) / 0.84))); s.away = { x: u * 0.35, z: -u * 1.15, turn: Math.sin(u * Math.PI) * 0.05 }; const free = Math.max(0, (k - 0.62) / 0.38); s.pole = free ? V(tip.x + s.away.x * free, tip.y + 0.12 * Math.sin(free * Math.PI) - 0.2 * free, tip.z + (s.away.z + 0.55) * free) : tip; });
  me.lead(null); s.pole = null; s.boat.row(null); hud.air.set({ harbour: 0.4, sea: 0.2 }, 6); adam.smile = 0.2;

  /* ---- a few strokes, with the face to the ones who stay ---- */
  let last = 0, v = 0.25, phase = -1, gone = false, near = 0, back = 0; const from = { x: 1.7, y: 0.75, z: -1.2, dist: 5.4, yaw: 0.55, pitch: 0.2 };
  // the camera stays beside the hero who rows, then goes slowly around the boat, until it looks back at the pier
  void s.over(90, () => { const dt = Math.min(0.1, Math.max(0, p.clock - (last || p.clock))); last = p.clock; if (gone) return; v *= Math.exp(-dt * (s.wind ? 0.05 : 0.5)); if (phase >= 0) { phase += dt / 2; if (phase > 0.1 && phase < 0.5) v += dt * 1.9; if (phase >= 1) phase = -1; } if (s.rows) me.lead('row', phase < 0 ? 0 : phase); if (s.wind) v = Math.min(2.6, v + dt * 0.5); s.away = { x: s.away.x + v * dt, z: s.away.z - v * dt * 0.09, turn: s.away.turn };
    near = Math.min(1, near + dt / 11); if (s.hoists || s.wind) back = Math.min(1, back + dt / 4.5); const u = smooth(near), b = s.hull.position; s.look({ x: from.x + (b.x - 0.5 - from.x) * Math.min(1, u * 2.5), y: from.y - 0.1 * u, z: from.z + (b.z + 0.2 - from.z) * Math.min(1, u * 2.5), dist: from.dist - 0.9 * u, yaw: from.yaw + 0.25 * u + 1.5 * smooth(back), pitch: from.pitch - 0.05 * u, tall: { dist: from.dist - 0.4 * u } }, 3); });
  await s.step(0, 0.2, -Math.PI, 0.08); s.rows = true; s.hero.hold('row'); me.lead('row', 0); cast.stare.set('hero', V(3, 1.3, 0)); s.cousin.hold('wave'); s.mira.hold('wave'); await p.wait(0.5); p.goal('🚣', 'Row out of the harbour.');
  for (let n = 0; n < 5; n++) { await key('row', '🚣', 'Row', 'Row!', here(0.7)); phase = 0; void p.wait(0.24).then(() => hear.oar(0.8)); if (n === 1) { s.tamo.hold(null); void p.talk('pier-captain'); } if (n === 2) { s.mira.hold(null); void s.mira.go([[-3, 0.4], [-12, 0.4]]); } if (n === 3) { void s.tamo.go([[-3, -0.2], [-12, -0.2]]); void s.cousin.go([[4.7, 0]]).then(() => { s.cousin.face(30, -3); s.cousin.hold('wave'); }); } while (phase >= 0 && phase < 0.86) await p.wait(0.05); }

  /* ---- and now the sail ---- */
  while (phase >= 0) await p.wait(0.05); hud.goal(null); s.rows = false; me.lead(null); s.boat.row(null); hear.drop('wood', 0.7, 0, 1.2); await s.step(-0.3, 0.42, 0.72); cast.stare.delete('hero'); p.goal('⛵', 'Open the sail.'); s.hoists = true; s.hero.hold('hoist'); me.lead('hoist', 0);
  for (let n = 0; n < 3; n++) { await key('hoist', '🪢', 'Pull the rope', 'Pull the sail up.', here(1)); hear.rope(); hear.sail(0.35); hear.puff(0.4); await s.over(1.7, (k) => { me.lead('hoist', k); s.boat.hoist((n + smooth(k)) / 3); mind.y = -0.95 + 0.5 * ((n + k) / 3); s.wind = 0.001 + 0.5 * ((n + k) / 3) ** 2; }); }
  hud.goal(null); hear.sail(0.8); s.hoists = false; me.lead(null); hud.air.set({ harbour: 0.15, sea: 0.35, wind: 0.25 }, 4); await s.step(-0.28, -1.5, 0); s.hero.hold('steer'); await p.wait(3.4); await hud.dim(true, 1700); gone = true; p.end();

  async function load(what: Cargo, who: string, at: { x: number; z: number }, id: Talk, on: (line: number) => void) {
    let took: () => void = () => {}; const done = new Promise<void>((r) => { took = r; }), other = what === 'basket' ? s.mira : s.tamo, side = what === 'basket' ? -0.85 : -0.8;
    p.list = () => [{ id: 'take', icon: what === 'basket' ? '🧺' : '📻', label: `Take it from ${who}`, x: at.x, y: 1.5, z: at.z, stand: [at.x + side, at.z - 0.1], next: true }]; p.help = () => ({ x: at.x + side, z: at.z, hint: `${who} has something for you.` });
    p.act = async () => { cast.stare.delete(what === 'basket' ? 'mira' : 'tamo'); other.face(s.hero.at.x, s.hero.at.z); await p.wait(0.8); other.bear(null); s.hero.bear(s.cargo[what], what === 'basket' ? [0, -0.34, 0.1] : [0, -0.18, 0.1]); s.carries = true; me.brows = what === 'radio' ? 0.6 : 0; if (what === 'radio') hear.thud(); await p.wait(0.5); void p.talk(id, on); took(); };
    p.free(true); await done; await stow(what);
  }
  async function stow(what: Cargo) {
    let put: () => void = () => {}; const done = new Promise<void>((r) => { put = r; }), { x, z } = PLACES.load; p.list = () => [{ id: 'stow', icon: '⛵', label: 'Into the boat', x, y: 0.9, z: z - 0.7, stand: [x, z], next: true }]; p.help = () => ({ x, z, hint: 'Into the boat.' });
    p.act = async () => { s.hero.hold('use'); await p.wait(0.4); s.carries = false; s.stow(what); if (what === 'lantern') hear.drop('tin', 0.6); else hear.thud(); await p.wait(0.4); s.hero.hold(null); put(); };
    p.refresh(); if (what === 'lantern') p.free(true); await done; p.list = () => []; p.refresh();
  }
}
