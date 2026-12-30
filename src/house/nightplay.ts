/**
 * The first night, played: every room with a lantern and a broom, a door and a window against the storm, three pots, a fire,
 * the one dry corner. Then the wind is gone, and something else keeps time. One job after the other; a reload goes on at the same job.
 */
import * as THREE from 'three';
import { h } from '../game/dom';
import { stillness } from '../island/sfx';
import { Cast } from '../stage/cast';
import { glow } from '../stage/light';
import { hear, ready } from '../stage/sound';
import { lay } from '../stage/walk';
import { note } from '../story/tale';
import type { Doable, HousePlay } from './houseplay';
import { STOVE_DOOR } from './inside';
import { DRIPS, drip, pot, POTS, type DripId, type PotId } from './leaks';
import { PLACE, nextJob, type Night } from './night';
import { BROOM, BY_PANE, DOORSTEP, FURNITURE, HOOKS, PANE, SEEN } from './plan';
import { bandage, halfLoaf } from './props';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), BOX = FURNITURE.woodbox, BED = FURNITURE.bedA;
/** The one place that is dry and warm, and what lies around it. */
const CORNER: [number, number] = [-3.1, 0.6], LABEL: Record<PotId, string> = { stewpot: 'Take the stew pot', saucepan: 'Take the little pan', bucket: 'Take the bucket' };
const ROOMS: Doable[] = [
  { id: 'children', icon: '🚪', label: 'The room of the children', x: 0.75, y: 1.3, z: -1.0, stand: [1.05, -1.0], walk: 0.55, next: true },
  { id: 'grand', icon: '🚪', label: "Grandma's and Grandpa's room", x: 0.75, y: 1.3, z: 1.25, stand: [1.0, 1.4], walk: 0.55, next: true },
];
/** What told something can be looked at again, as long as the hero is up; nobody says it twice. */
const AGAIN: Doable[] = [{ id: 'photo', icon: '🖼️', label: 'The picture', ...SEEN.picture }, { id: 'clock', icon: '✨', label: 'The silver clock', ...SEEN.clock, y: 1.6 }];
const HINT: Record<string, string> = {
  broom: 'A broom. Better than nothing.', children: 'Is somebody in there?', grand: 'One more room.', clock: 'Something shines on the shelf.', bar: 'Two hooks beside the door. The broom fits.', shut: 'The window! Quick!', stewpot: 'Drip, drip. A pot!', saucepan: 'Drip, drip. A pot!', bucket: 'Drip, drip. A pot!',
  under: 'Under the drops with it.', fire: 'So cold. Dry wood lies in the box by the stove.', roll: 'My old mattress. But not in this room.', put: 'Close to the fire.', photo: 'The old picture on the wall.', lie: 'My eyes are closing.',
};

export async function playNight(p: HousePlay): Promise<void> {
  const s = p.inside, n: Night = structuredClone(p.ctx.night), { hud } = p, { hero, dog } = s, me = hero.adult!, air = hud.air, save = () => { p.ctx.night = structuredClone(n); p.ctx.saveNight(p.ctx.night); }, begins = nextJob(n);
  const cast = new Cast(hud.mentor, { hero }), stare = (at: THREE.Vector3 | null) => { if (at) cast.stare.set('hero', at); else cast.stare.delete('hero'); }; s.after = (t) => cast.update(t); ready('creak', 'gate', 'thunder', 'cold', 'breath', 'drag');
  const narrow = innerWidth < innerHeight * 0.8;

  /** The player does something: resolves when `act` says that this was it. */
  const turn = (goal: [string, string] | null, list: () => Doable[], act: (id: string) => Promise<boolean>) => new Promise<void>((done) => {
    p.begin(); p.list = list; if (goal) p.goal(...goal); p.help = () => { const d = list().find((q) => q.next) ?? list()[0]; return d ? { x: d.stand?.[0] ?? d.x, z: d.stand?.[1] ?? d.z, hint: HINT[d.id] ?? '' } : null; };
    p.act = async (id) => { if (await act(id)) { p.begin(); done(); } }; s.look(null); p.free(true);
  });
  const storm = (k: 'loud' | 'half' | 'soft') => air.set({ ...(k === 'loud' ? { rain: 0.8, wind: 0.75, storm: 0.3 } : k === 'half' ? { rain: 0.4, wind: 0.25 } : { rain: 0.3, wind: 0.08 }), ...(n.fire && { fire: 0.7 }) }, 1);

  /* ---- the rooms as the night was left ---- */
  s.gloom = n.fire ? 0.5 : 1; s.setHour('night'); s.drips.on = n.window; s.rollCarpet(0, true); s.packHere(); s.hold(0.05); s.nearer();
  if (n.door) s.barDoor(); else s.looseDoor(); if (n.window) s.tieWindow(true, true); s.blow(n.window ? 0.15 : 0.5); s.take(!n.door, n.searched && !n.door);
  for (const [id, d] of Object.entries(n.pots) as [PotId, DripId][]) { s.setPot(id, d); p.level[d] = 0.12; } if (n.fire) { s.setStove(true); s.flames.power = 0.9; }
  if (n.bed) { const at = lay(...n.bed, 0.95, 1.75, s.solidNow()); if (at) s.bedAt(at); else n.bed = null; }
  if (begins !== 'search') { storm(n.window ? 'soft' : n.door ? 'half' : 'loud'); s.cut(); void hud.dim(false, 900); }

  if (nextJob(n) === 'search') await search();
  if (nextJob(n) === 'door') await door();
  if (nextJob(n) === 'window') await pane();
  if (nextJob(n) === 'pots') await pots();
  if (nextJob(n) === 'fire') await fire();
  if (nextJob(n) === 'bed') await corner();
  await picture(); await howl();

  /* ---- 6. The open door ---- */
  /** The head goes round the door before the feet do. */
  async function search() {
    await hud.dim(true, 10); storm('half'); hero.put(DOORSTEP.x, 3.75, Math.PI); dog.put(DOORSTEP.x + 0.5, 3.85, Math.PI); me.brows = 0.7; stare(V(-1.2, 1, -1.5)); s.look({ x: DOORSTEP.x + 0.1, y: 1.15, z: 2.9, dist: 3.3, yaw: 2.6, pitch: 0.12, tall: { dist: 2.9 } }); s.cut(); void hud.dim(false, 1500); hear.creak(0.8); await p.wait(1.1); stare(V(-4.5, 1.1, -1)); await p.wait(1.1); stare(V(0.8, 1, 1)); await p.wait(0.9);
    s.look({ x: -2.6, y: 0.8, z: 0.9, dist: 6.4, yaw: 0.42, pitch: 0.52 }, 0.9); void s.dogTo(-2.3, 2.2); await s.walk(DOORSTEP.x, 2.3); hear.creak(0.35); await p.wait(0.6); void p.talk('night-mess'); stare(V(-1.2, 0.4, -1)); await p.wait(1.6); stare(null);
    await turn(['🧹', 'Take the broom.'], () => [{ id: 'broom', icon: '🧹', label: 'Take the broom', x: BROOM.x, y: 1.1, z: BROOM.z, stand: [BROOM.x - 0.1, 3.0], next: true }], async () => true);
    hero.face(BROOM.x, 4); s.look({ x: BROOM.x, y: 0.95, z: 3.1, dist: 3.4, yaw: 2.5, pitch: 0.16 }, 1.8); hero.hold('use'); await p.wait(0.55); hear.drop('wood', 0.35); s.take(true, true); hero.hold(null); await p.wait(0.9);
    const shine = glow('#DCE6F2', 0.42, 0.5); shine.position.set(SEEN.clock.x + 0.07, SEEN.clock.y, SEEN.clock.z + 0.08); s.scene.add(shine); const left = new Set(ROOMS.map((q) => q.id)), clock: Doable = { id: 'clock', icon: '✨', label: 'Something shines', ...SEEN.clock, y: 1.6, next: true };
    await turn(['🏮', 'Look into every room.'], () => (left.size ? ROOMS.filter((q) => left.has(q.id)) : [clock]), async (id) => {
      if (id === 'clock') return true; left.delete(id); const back = id === 'children';
      hero.face(3, back ? -2.2 : 2); s.look(back ? { x: 2.3, y: 0.75, z: -1.7, dist: 5, pitch: 0.42 } : { x: 2.1, y: 0.75, z: 2.0, dist: 5, pitch: 0.46 }, 1.3); stare(back ? V(4.4, 0.6, -2.8) : V(3.8, 0.6, 1.4)); hear.creak(0.3); await p.wait(1.3); stare(back ? V(1.1, 0.5, -3.1) : V(1.7, 0.7, 3.5)); if (!back) { hear.thud(); hear.whine(); } await p.wait(1.6); stare(null); s.look(null); p.refresh(); return false;
    });
    hero.face(SEEN.clock.x, SEEN.clock.z); stare(V(SEEN.clock.x, SEEN.clock.y, SEEN.clock.z)); s.look({ x: SEEN.clock.x + 0.25, y: 1.95, z: SEEN.clock.z + 0.1, dist: 2.3, yaw: 0.75, pitch: 0.04, tall: { dist: 1.9 } }, 1.4); for (let i = 0; i < 3; i++) { hear.tick(); await p.wait(0.7); }
    p.ctx.tell(note(p.ctx.tale(), 'clock')); me.brows = -0.4; await p.wait(0.5); await p.talk('night-silver'); await p.wait(0.4); me.brows = 0; shine.removeFromParent(); n.searched = true; save();
  }
  /** Nothing keeps it shut any more, so the hero does. */
  async function door() {
    storm('loud'); s.gloom = 0.7; s.blow(1); hear.gate(); s.lightning(); stare(V(DOORSTEP.x, 1, HOOKS.z)); hero.face(DOORSTEP.x, DOORSTEP.z); s.look({ x: DOORSTEP.x + 0.2, y: 1.05, z: 3.4, dist: 4.4, yaw: 2.5, pitch: 0.16 }, 1.8); s.cut(); await p.wait(0.7); hear.thud(); hear.thunder(); hear.bark(1); await p.wait(1.5); stare(null); s.take(true, true);
    await turn(['🚪', 'The lock is broken. Bar the door with the broom.'], () => [{ id: 'bar', icon: '🚪', label: 'Shut it, and bar it', x: HOOKS.stand[0], y: 1.15, z: HOOKS.z, stand: HOOKS.stand, next: true }], async () => true);
    s.look({ x: HOOKS.stand[0], y: 1.05, z: 3.5, dist: 3.5, pitch: 0.17, yaw: 2.25 }, 2); hero.face(DOORSTEP.x, 5); hero.hold('push'); hear.puff(0.7); hear.creak(1); s.looseDoor(false); await p.wait(1); hear.thud(); s.take(false, false); void p.wait(1.95).then(() => hear.drop('wood', 0.8)); await s.liftBar(); hear.thud();
    stillness(1.5, 0.15); storm('half'); s.gloom = 1; s.blow(0.3); await p.wait(0.6); hero.face(-2, -2); hero.hold('puff'); me.puffed = 0.7; for (let i = 0; i < 2; i++) { hear.puff(0.9 - i * 0.3); await p.wait(1.3); } hero.hold(null); me.puffed = 0; n.door = true; save();
  }

  /* ---- 7. One dry corner ---- */
  async function pane() {
    const wet = (k: number) => { for (let i = 0; i < k; i++) s.steam.puff(V(PANE.x + (i / k - 0.5) * 1.2, 1.2, PANE.z + 0.2), 0.2, 0.02, 0.35); }, flicker = { on: true };
    s.look({ x: PANE.x - 0.2, y: 1.2, z: -3.1, dist: 5, yaw: 0.3, pitch: 0.24, tall: { dist: 4.4 } }, 2.2); await p.wait(0.5); s.lightning(); s.hold(null); s.blow(1.15); hear.crack(); hear.thud(); storm('loud'); wet(5); stare(V(PANE.x, 1.3, PANE.z)); hero.face(PANE.x, PANE.z); me.brows = 1;
    void (async () => { while (flicker.on) { s.lamp.power = 0.12 + Math.random() * 0.4; await p.wait(0.09 + Math.random() * 0.16); } s.lamp.power = 1; })(); await p.wait(0.9); hear.thunder(); void p.talk('night-light'); await p.wait(1.2); hear.fright(); wet(3);
    const gusts = window.setInterval(() => wet(2), 900);
    await turn(['🪟', 'Shut the window before the light goes out.'], () => [{ id: 'shut', icon: '🪟', label: 'Shut the window', x: PANE.x, y: 1.3, z: PANE.z, stand: BY_PANE, next: true }], async () => true); clearInterval(gusts);
    s.look({ x: PANE.x, y: 1.15, z: PANE.z + 0.3, dist: 3.9, yaw: 0.42, pitch: 0.18, tall: { x: PANE.x - 0.2, dist: 3.6 } }, 2.4); hero.face(PANE.x, PANE.z); hero.hold('push'); hear.creak(0.9); s.hold(0.35); await p.wait(0.7); hear.puff(0.8); s.hold(0.05); await p.wait(0.6); hear.thud(); hero.hold('use'); for (let i = 0; i < 3; i++) { hear.rope(); await p.wait(0.42); }
    s.tieWindow(true); flicker.on = false; s.blow(0.15); storm('soft'); await p.wait(0.8); hero.hold(null); me.brows = 0; stare(null); n.window = true; save(); await p.wait(0.7);
    // now it is still enough to hear the drops: on wood, on the bed, beside the desk
    s.drips.on = true; s.gloom = 0.35; stare(V(DRIPS[0].x, 0, DRIPS[0].z)); await p.wait(1.2); for (const d of DRIPS) { s.look({ x: d.x, y: 0.5, z: d.z, dist: 4 }, 2.2); hero.face(d.x, d.z); stare(V(d.x, 0.1, d.z)); await p.wait(1.7); }
    s.look({ x: hero.at.x, y: 1.25, z: hero.at.z, dist: 3.2, yaw: 0.6, pitch: 0.05 }, 2); stare(V(DRIPS[0].x, 2.6, DRIPS[0].z)); await p.wait(1.1); await p.talk('night-holes'); stare(null); s.gloom = 0.85;
  }
  async function pots() {
    const hand: { it: PotId | null } = { it: null };
    await turn(['🪣', 'Catch the rain. Three holes, three pots.'], () => {
      if (hand.it) { const q = drip(PLACE[hand.it]); return [{ id: 'under', icon: '💧', label: 'Put it under the drops', x: q.x, y: 0.5, z: q.z, next: true }]; }
      return POTS.filter((q) => !n.pots[q.id]).map((q) => ({ id: q.id, icon: '🪣', label: LABEL[q.id], x: q.x, y: q.id === 'saucepan' ? 1.05 : 0.5, z: q.z, next: true }));
    }, async (id) => {
      if (id !== 'under') { hand.it = pot(id as PotId).id; hero.hold('pick'); await p.wait(0.45); s.setWater(hand.it, 0); s.carry(s.pots[hand.it].obj); hear.drop('tin', 0.4); p.refresh(); return false; }
      const it = hand.it!, d = PLACE[it]; hero.hold('pick'); await p.wait(0.35); s.carry(null); s.setPot(it, d); p.level[d] = 0; hear.drop('tin', 0.8); n.pots[it] = d; hand.it = null; save(); await p.wait(0.9); p.refresh(); return nextJob(n) !== 'pots';
    });
  }
  async function fire() {
    await p.wait(0.4); s.look({ x: hero.at.x, y: 1.05, z: hero.at.z, dist: 3.4, yaw: 0.5, pitch: 0.34 }, 2); hero.hold('shiver'); hear.cold(); await p.wait(1.6); hear.whine(); void s.dogTo(hero.at.x + 0.6, hero.at.z + 0.3, false, [hero.at.x, hero.at.z]); await p.wait(1.4);
    await turn(['🔥', 'Make a fire.'], () => [{ id: 'fire', icon: '🔥', label: 'Dry wood, and a match', x: BOX.x + 0.3, y: 0.95, z: BOX.z - 0.2, stand: [BOX.x + 0.95, BOX.z], next: true }], async () => true);
    const at: [number, number] = [STOVE_DOOR.x + 0.72, STOVE_DOOR.z]; hero.hold('pick'); hear.drop('wood', 0.7); await p.wait(0.6); hear.drop('wood', 0.4); s.look({ x: at[0], y: 0.75, z: at[1], dist: 3.5, yaw: 0.45, pitch: 0.24 }, 1.8); await s.walk(...at, [STOVE_DOOR.x, STOVE_DOOR.z]); hero.hold('kneel'); await p.wait(0.6); s.setStove(true); hear.drag(); await p.wait(0.9);
    stare(V(STOVE_DOOR.x, 0.3, STOVE_DOOR.z)); hear.match(); await p.wait(0.25); s.flames.power = 0.22; hear.puff(0.5); await p.wait(1.3); n.fire = true; save(); storm('soft'); s.gloom = 0.5; await s.over(3.2, (k) => { s.flames.power = 0.22 + 0.7 * k * k; }); hero.hold('warm'); me.smile = 0.4;
    void s.dogTo(at[0] + 0.1, at[1] + 0.75, false, [STOVE_DOOR.x, STOVE_DOOR.z]); s.look({ x: at[0] + 0.1, y: 0.62, z: at[1] + 0.2, dist: 3, yaw: 0.5, pitch: 0.16 }, 0.8); await p.wait(3.4); hero.hold(null); me.smile = 0; stare(null); if (!p.over12) void p.hint('🧑‍🦰 In real life, only grown-ups light a fire.');
  }
  /** It is the first rest. Two short lines, and the dog answers. */
  async function corner() {
    await turn(['🛏️', 'Bring the mattress to the fire.'], () => [{ id: 'roll', icon: '🛏️', label: 'Roll up the mattress', x: BED.x, y: 0.85, z: BED.z, stand: [BED.x - 0.8, BED.z + 0.2], next: true }], async () => {
      hero.face(BED.x, BED.z); s.look({ x: BED.x - 0.7, y: 0.85, z: BED.z, dist: 3.9, yaw: 0.5, pitch: 0.3 }, 1.6); hero.hold('warm'); stare(V(BED.x, 0.4, BED.z)); await p.wait(1.6); stare(V(drip('fast').x, 1.6, drip('fast').z)); await p.talk('night-wet'); stare(null); hero.hold('pick'); await p.wait(0.5); s.rollUp(); hear.drag(); return true; });
    await turn(['🛏️', 'Bring the mattress to the fire.'], () => [{ id: 'put', icon: '🔥', label: 'Put it down here', x: CORNER[0], y: 0.4, z: CORNER[1], next: true }], async () => true);
    const at = lay(...CORNER, 0.95, 1.75, s.solidNow())!, paw = bandage(), [x, z] = [at.x, at.z], small = halfLoaf(0.75), big = halfLoaf(1); hero.hold('pick'); await p.wait(0.4); s.carry(null); s.bedAt(at); hear.thud(); hear.drag(); n.bed = [x, z]; save();
    s.look({ x: x + 0.35, y: 0.5, z, dist: 3.5, yaw: 0.72, pitch: 0.24, tall: { dist: 3.3 } }, 1.4); hero.put(...s.nearFree(x + 1.05, z - 0.1), -Math.PI / 2); void s.dogTo(x + 0.1, z - 0.15, false, [x + 1.2, z - 0.1]); await p.wait(1.5); hero.face(dog.at.x, dog.at.z); hero.hold('kneel'); stare(dog.at.clone().setY(0.25)); await p.wait(1.1); hear.whine(); await p.wait(0.5); hear.paper(); await p.wait(0.7);
    dog.beast?.wear(paw, [-0.112, 0.15, 0.32]); hear.rope(); await p.wait(1.3); dog.joy(0.7); me.smile = 0.7; await p.wait(1);
    // the bread that Amira packed, broken in two: the bigger half goes to the dog
    await p.talk('night-hungry'); hear.bark(1); dog.joy(0.7); await p.wait(0.9); await p.talk('night-eat');
    s.scene.add(big, small); const mid = V((hero.at.x + dog.at.x) / 2, 0.2, hero.at.z); big.position.copy(mid).x += 0.05; small.position.copy(mid).x += 0.2; hear.paper(); await p.wait(0.9); hear.paper(); void s.over(0.6, (k) => { big.position.x = mid.x + 0.05 - k * 0.12; big.position.y = 0.2 - k * 0.02; }); await p.wait(0.7); dog.dogRest('eat'); hear.munch();
    const seat = hero.at.clone(); hero.put(x + 0.12, z + 0.25, Math.PI / 2 + 0.5); hero.hold('knees'); small.position.set(x + 0.42, 0.62, z + 0.12); stare(big.position); for (let i = 0; i < 3; i++) { await p.wait(1.3); hear.munch(); small.scale.multiplyScalar(0.8); big.scale.multiplyScalar(0.72); } big.removeFromParent(); small.removeFromParent();
    dog.dogRest('idle'); hero.face(STOVE_DOOR.x, STOVE_DOOR.z); stare(V(STOVE_DOOR.x, 0.4, STOVE_DOOR.z)); hear.puff(0.35); await p.wait(2.6); me.smile = 0; stare(null); hero.hold(null); hero.put(...s.nearFree(seat.x, seat.z), Math.PI);
  }

  /* ---- 8. The howl ---- */
  async function picture() {
    const q = SEEN.picture; if (begins === 'sleep') await p.wait(0.8);
    await turn(null, () => [{ id: 'photo', icon: '🖼️', label: 'Lift the lantern to the picture', ...q, next: true }], async () => true);
    await s.walk(q.x - 0.62, -3.05, [q.x, q.z]); s.take(true, false); stare(V(q.x, q.y, q.z)); s.look({ x: q.x + 0.02, y: q.y, z: q.z, dist: narrow ? 1.15 : 1.25, yaw: 0.1, pitch: 0.02 }, 1.5); s.gloom = 0.7; await p.wait(2.8); me.smile = 0.6; void p.talk('night-photo'); while (!hud.mentor.talking) await p.wait(0.05); await p.wait(2.6); me.smile = 0; me.brows = -0.4;
    s.look({ x: q.x + 0.14, y: q.y, z: q.z, dist: narrow ? 1.02 : 0.85, yaw: 0.05, pitch: 0.02 }, 0.6); while (hud.mentor.talking) await p.wait(0.1); await p.wait(1.2); s.take(false, false); stare(null); me.brows = 0;
  }
  async function howl() {
    const [x, z] = n.bed!, box = V(BOX.x + 0.4, 0.25, BOX.z), low = V(BOX.x + 0.6, 0, BOX.z);
    await turn(null, () => [{ id: 'lie', icon: '🌙', label: 'Lie down by the fire', x, y: 0.6, z, stand: s.nearFree(x + 0.8, z + 0.2), next: true }, ...AGAIN], async (id) => {
      if (id === 'lie') return true; const q = id === 'photo' ? SEEN.picture : SEEN.clock; hero.face(q.x, q.z); s.take(true, false); stare(V(q.x, q.y, q.z)); s.look({ x: q.x + 0.05, y: q.y, z: q.z, dist: id === 'photo' ? (narrow ? 1.15 : 1) : 1.9, yaw: id === 'photo' ? 0.1 : 0.6, pitch: 0.02 }, 1.5); await p.wait(4.2); s.take(false, false); stare(null); s.look(null); p.refresh(); return false;
    });
    // the lantern goes out first: its oil has to last
    s.look({ x: x + 0.2, y: 0.55, z, dist: 3.2, yaw: 0.7, pitch: 0.24, tall: { dist: 3.5 } }, 1.1); await s.sitDown(); s.lamp.toFloor(...s.bedside); hear.drop('tin', 0.2); await p.wait(0.4); hero.hold('snuff'); stare(V(s.bedside[0], 0.25, s.bedside[1])); await p.wait(1.2); void p.talk('night-keep'); await p.wait(1.0); s.gloom = 0.8; await s.over(0.5, (k) => { s.lamp.power = 1 - k; }); s.lamp.power = 0; hear.puff(0.15); await p.wait(1.4); stare(null);
    air.set({ rain: 0.2, wind: 0.2, fire: 0.45 }, 4); s.look({ x: x + 0.1, y: 0.35, z, dist: 3.6, yaw: 0.6, pitch: 0.46, tall: { dist: 3.7 } }, 0.7); s.lieDown(false, 0.14); await p.wait(0.8); await s.dogToBed(); hear.puff(0.3); void s.over(5, (k) => { s.flames.power = 0.92 - 0.3 * k; }); await p.wait(1.6); s.look({ x: x + 0.05, y: 0.3, z: z - 0.25, dist: 2.3, yaw: 1.05, pitch: 0.62, tall: { dist: 3 } }, 0.3);
    hear.howl(0.5); await p.wait(3.6); s.drips.on = false; s.raining(false); air.set({ fire: 0.3 }, 3); hear.howl(0.2); await p.wait(4); air.set({ fire: 0.12 }, 2); await p.wait(1.4); await p.talk('night-still'); await p.wait(1.6);
    // it does not come from the hill
    hear.under(); await p.wait(1.3); dog.beast?.rest(true, true); s.look({ x: x + 0.7, y: 0.4, z: z + 0.25, dist: 3.4, yaw: 0.75, pitch: 0.3, tall: { x: x - 0.05, z: z + 0.5, dist: 3.7 } }, 1.1); await p.wait(3); me.brows = 0.7; void s.sitDown(); hear.puff(0.4); s.look({ x: x + 0.35, y: 0.6, z, dist: 3.4, yaw: 0.7, pitch: 0.22, tall: { x: x - 0.05, z: z + 0.4, dist: 3.7 } }, 0.8); await p.wait(5.3); hear.under(); stare(V(x + 0.6, 0, z + 0.3)); await p.wait(3.6);
    p.goal('👆', 'Count with the hero.'); for (let round = 0; round < 2; round++) { await count(); hear.under(); if (round) stare(low); await p.wait(3.6); } hud.goal(null);
    await p.talk('night-time'); s.dogUp(); void s.dogTo(BOX.x + 0.25, BOX.z + 0.95, false, [BOX.x, BOX.z]); s.look({ x: box.x + 0.45, y: 0.4, z: box.z + 0.2, dist: 3.1, yaw: 0.85, pitch: 0.2 }, 0.8); stare(box); await p.wait(2.6); hear.under(0.8); await p.wait(3.8);
    s.look({ x: x + 0.45, y: 0.5, z: z - 0.1, dist: 2.9, yaw: 0.7, pitch: 0.22 }, 1); await p.wait(1.6);
    n.beat = 'asleep'; save(); await hud.dim(true, 3600); stare(null); s.lamp.power = 1; s.lamp.toBelt(); hero.hold(null); me.brows = 0; s.after = () => {};
  }
  /** Seven seconds between two howls. A tap counts; without one the hero counts alone, a little slower. */
  async function count() {
    let tapped = false; const face = h('div.sc-count', { 'aria-live': 'polite' }), b = h('button.sc-act.now', { type: 'button', 'data-do': 'count', onclick: () => { tapped = true; } }, h('span', '👆'), 'Count'); hud.el.append(face, b); const tap = s.onTap; s.onTap = () => { tapped = true; };
    for (let i = 1; i <= 7; i++) { tapped = false; const from = p.clock; await p.wait(0.55); while (!tapped && p.clock - from < 1.5) await p.wait(0.03); face.replaceChildren(h('b', String(i))); }
    await p.wait(0.5); s.onTap = tap; face.remove(); b.remove();
  }
}
