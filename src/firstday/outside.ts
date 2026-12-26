/** Out on the island on the first day: from the house to the tower, down to the workshop for boards, up again, and home before the rain. */
import { boatSwims, finished } from './day';
import * as THREE from 'three';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadVillage } from '../stage/village';
import { Berth } from '../landing/boat';
import { hear } from '../stage/sound';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import type { Hour } from '../terrain/mood';
import { DOOR_AT, DOORSTEP, HOUSE_WALLS, LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';
import { Roam, type RoamCtx } from '../terrain/roam';
import { FRONT, SILL, TODAY } from './places';
import { Barrier, armful } from './things';
export type OnOpen = (p: { hud: Roam['hud']; end(): void }) => void;
export class Outside extends Roam {
  readonly barrier = new Barrier(); /** The broken boat beside the pier. */ readonly berth: Berth; readonly narrow = innerWidth < innerHeight * 0.8; private arms: THREE.Group | null = null; private seen = new Set<string>();
  /** What the hero says at the edge of the open land. */ stay: [string, string] = ['Not that way. The tower!', 'That way can wait. Today is for the tower.'];
  constructor(ctx: RoamCtx, isle: OpenIsland, hour: Hour, open: boolean) {
    super(ctx, isle); const boat = (this.berth = new Berth(isle.sea.uLow, isle.ground)); boat.lie(ctx.tale().boat); isle.scene.add(boat.group); isle.hour(hour); isle.buildings.light.group.add(this.barrier.group); if (open) { this.barrier.away(); isle.buildings.open(1, true); }
    isle.fence = TODAY; isle.onFence = () => this.think(this.by(...this.stay)); this.onTick = () => { boat.update(0, this.hud.stage.time); };
  }
  /** A place in the plan of the lighthouse, on the island. */
  at(x: number, y: number, z: number): THREE.Vector3 { return new THREE.Vector3(x, y, z).applyMatrix4(this.isle.buildings.lightAt); }
  point(x: number, y: number, z: number): [number, number, number] { const p = this.at(x, y, z); return [p.x, p.y, p.z]; }
  /** Stand here, look there. */
  stand(a: Spot2, to: Spot2) { const turn = Math.atan2(a.x - to.x, a.z - to.z); this.isle.put(a.x, a.z, turn, this.isle.ground.land(a.x, a.z) + 1.5);        // never on the gallery over the door
    this.isle.pal.put(a.x + Math.cos(turn) * 1.1, a.z - Math.sin(turn) * 1.1, turn + Math.PI); }
  /** Both arms full, or empty again. */
  carry(what: 'boards' | 'step' | null) { this.arms?.removeFromParent(); this.arms = what && armful(what); this.isle.hero.bear(this.arms, [0, 0.02, 0.06]); this.isle.pose = what ? 'carry' : null; }
  /** A thought on the way, once, when the hero comes near a place. */
  passing(id: string, at: Spot2, r: number, short: string, full: string, and?: () => void) { const was = this.onTick; this.onTick = (dt) => { was(dt); const b = this.isle.body; if (!this.seen.has(id) && Math.hypot(b.x - at.x, b.z - at.z) < r) { this.seen.add(id); this.think(this.by(short, full), 4.2); and?.(); } }; }
  /** To the tower door, and in. */
  async toTower(way: Spot2[], text: string, hint: string) { const [x, y, z] = this.point(0, 4.2, FRONT); await this.reach({ id: 'the-tower', icon: '🗼', text, sign: 'To the door of the tower', at: [x, y, z], way, block: HOUSE_WALLS, reach: 1.7, hint }); }
  async enter() { this.hud.mentor.hide(); void this.isle.walk([SILL]); const e = this.point(this.narrow ? 0.9 : 1.6, 3.1, FRONT + (this.narrow ? 5 : 4.6)); void this.isle.film.shot({ eye: e, look: this.point(0, 2.3, FRONT), s: 1.3 }); await this.wait(1.1); hear.creak(0.7); await this.hud.dim(true, 800); }
}
export async function goOut(ctx: RoamCtx & { day?: number }, onOpen: OnOpen, hour: Hour, open: boolean): Promise<Outside> {
  const [data] = await Promise.all([loadIsland(), loadPeople(), loadBeasts(), loadVillage()]); const o = new Outside(ctx, new OpenIsland(data, ctx.look, { dry: gained(ctx.day ?? 0).roof }), hour, open); onOpen(o); await o.hud.dim(true, 0); return o;
}
/** The first look out of the door: where is the big light? */
export async function outOfTheDoor(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, L = LIGHTHOUSE_AT, y = isle.ground.land(DOOR_AT.x, DOOR_AT.z); isle.buildings.push(1); o.stand(DOORSTEP, L); hud.air.set({ birds: 0.8, wind: 0.12, sea: 0.25 });
  void isle.film.shot(o.narrow ? { eye: [DOORSTEP.x + 3.6, y + 1.9, DOORSTEP.z - 0.4], look: [L.x + 26, y + 7.5, L.z - 40], s: 0 } : { eye: [DOORSTEP.x + 4.2, y + 1.8, DOORSTEP.z - 1.2], look: [L.x + 20, y + 6, L.z - 30], s: 0 }); isle.hero.face(L.x, L.z); void hud.dim(false, 1200); await o.wait(2.4); hear.bark();
  await o.say('Everything smells of rain and sun!', 'What a morning. The storm has washed the whole island.'); await o.say('"Follow the big light." The tower!', '"Just follow the big light." A light that turned, big enough for a whole island... The lighthouse. What else could it be?');
  hud.mentor.hide(); isle.pal.dog.joy(); await isle.walk([{ x: -41.5, z: 69 }]); isle.film.release(1.6); o.think(o.by(`Come, ${ctx.dog}! To the tower!`, `Come, ${ctx.dog}. We look at it from near.`), 2.4);
}
