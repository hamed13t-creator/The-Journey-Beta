/**
 * The evening on the shore. A rock breaks the boat in the last metres, two of them pull her onto the sand, and then there is
 * a dark tower, a howl, and a door that is open.
 */
import * as THREE from 'three';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import { STORM } from '../terrain/mood';
import { DOOR_AT, HOME_WAY, HOUSE_WALLS, LIGHTHOUSE_AT, PIER } from '../terrain/places';
import { Roam, type RoamCtx } from '../terrain/roam';
import { Berth, SAND_X } from './boat';

/** Tonight only the bay and the house are open: it gets dark. */
const TONIGHT = { x: -30, z: 83, r: 40 };

export class Landing extends Roam {
  private berth: Berth; private narrow = innerWidth < innerHeight * 0.8;
  constructor(ctx: RoamCtx, isle: OpenIsland) {
    super(ctx, isle); this.berth = new Berth(isle.ground); isle.hour(STORM); isle.hero.pack(true); isle.scene.add(this.berth.group); isle.fence = TONIGHT; isle.onFence = () => this.hint('It gets dark. First the house!');
    const fill = new THREE.PointLight('#C9D6E0', 26, 13, 1.5); fill.position.set(DOOR_AT.x + 2.4, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.7, DOOR_AT.z + 4.2); isle.scene.add(fill);      // the last light of the sky on the front of the house
  }
  private async thunder(s = 0.35) { this.isle.lightning(); await this.wait(s); hear.thunder(); }
  async play(): Promise<void> {
    const { hud } = this; hud.air.set({ storm: 0.9, wind: 0.5 }); await hud.dim(true, 10);
    await this.bay(); await this.sand(); if (!this.closed) await this.tower(); if (!this.closed) await this.door();
  }

  /** The last metres are the player's too. Then a rock under the water tears a hole into her side, the mast breaks, and the waves push her onto the sand. */
  private async bay(): Promise<void> {
    const { hud, isle, berth } = this, { hero, pal, follow } = isle, o = berth.boat.obj, g = isle.ground; let at = { x: -24.2, z: 137, head: 0 }, sinks = 0, broken = false, ended = false;
    pal.free = false; hero.hold('sit'); isle.ride = 3.4; hud.el.classList.add('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '⛵'; const tap = isle.onTap; isle.onTap = () => { /* nobody walks on the sea */ };
    isle.carried = (dt, time) => {
      const w = Math.sin(time * 1.5); if (!ended) { const to = Math.max(-0.95, Math.min(0.95, at.head + (isle.tiller * 1.15 - at.head * 0.25) * dt)), pull = broken ? (SAND_X - at.x) * 0.5 : 0; at = { head: to, x: Math.max(-31, Math.min(-9, at.x + (Math.sin(to) * 3.4 + w * 0.35 + pull) * dt)), z: at.z - Math.cos(to) * 3.4 * dt }; }
      if (broken) sinks = Math.min(0.28, sinks + dt * 0.12);
      o.position.set(at.x, 0.05 + w * 0.22 - sinks, at.z); o.rotation.set(Math.sin(time * 1.7) * 0.07, Math.PI - at.head, Math.sin(time * 1.35) * 0.1 - isle.tiller * 0.08 - sinks * 0.7, 'YXZ'); berth.boat.tiller.rotation.y = isle.tiller * 0.5; berth.seat(hero, -0.28, 0.02, -1.5); berth.seat(pal.dog, 0.05, 0.12, 1.75);
      if (at.z < PIER.end + 1 || g.land(at.x, at.z - 1.8) > -0.32) ended = true;
    };
    hero.at.set(at.x, 0.4, at.z); follow.yaw = 0; follow.far = 11; follow.pitch = 0.24; follow.cut(); void hud.dim(false, 1200); await this.wait(0.8); this.free(true); this.hint('The bay! ⬅ ➡', 3); void this.wait(4).then(() => { if (!ended) void this.thunder(); });
    while (at.z > 121 && !this.closed) await this.wait(0.05);
    broken = true; berth.wreck(); hear.crack(); hear.thud(); isle.lightning(); hud.word('CRACK!', o.position.clone().setY(2.6), { big: true, ms: 1500 }); hear.bark(2); void this.wait(0.4).then(() => { hear.thunder(); hear.splash(); });
    while (!ended && !this.closed) await this.wait(0.05); this.free(false); hear.thud(); hear.drag(); await hud.dim(true, 350); isle.ride = 0; isle.onTap = tap; hud.el.classList.remove('sailing');
  }

  /** Alone she is too heavy. The dog takes the other rope between its teeth; a splinter cuts its paw, and it does not let go. */
  private async sand(): Promise<void> {
    const { hud, isle, berth } = this, film = isle.film, hero = isle.hero, dog = isle.pal.dog, look = () => hero.face(SAND_X, berth.boat.obj.position.z), over = (y: number) => isle.eyes.setY(isle.eyes.y + y); isle.carried = null; berth.beach(true);
    const hand = new THREE.Vector3(), nose = new THREE.Vector3(); let mate = false; this.onTick = () => { hero.hand(hand); nose.set(0, 0.42, 0.3).applyMatrix4(dog.obj.matrixWorld); berth.tow(mate ? [hand, nose] : [hand]); };
    isle.put(SAND_X - 0.9, 97.4, -0.6); isle.pal.put(SAND_X - 2.6, 96.6, 0.5); isle.pal.free = true; look(); void film.shot(this.narrow ? { eye: [-28, 3.6, 91], look: [-21.8, 0.8, 100.5], s: 0 } : { eye: [-28.4, 2.9, 92.2], look: [-21.4, 0.8, 100.4], s: 0 }); void hud.dim(false, 600); await this.wait(1);
    await this.press('pull-the-rope', '🪢', 'Pull!', async (n) => {
      look(); isle.pose = 'use'; hear.rope(); hear.drag(); hud.word(mate ? 'HNNNG!' : 'Hnng!', over(0.5), { big: mate, cold: !mate, ms: 700 }); const up = berth.haul(mate ? 0.8 : 0.2); await this.wait(0.8); isle.pose = null;
      if (n === 1) { hear.bark(2); isle.pal.come(); await isle.pal.show(SAND_X + 0.8, 97.2); mate = true; } else if (!up) void isle.walk([{ x: SAND_X - 0.9, z: berth.boat.obj.position.z - 4.4 }]).then(look);
      if (n === 2) { hear.whine(); hud.word('!', dog.at.clone().setY(dog.at.y + 0.9), { ms: 900 }); } return up;
    });
    this.onTick = () => {}; berth.tow([]); hear.thud(); await this.wait(1.4); hear.whine(); hero.face(dog.at.x, dog.at.z); await this.wait(0.8);
  }

  /* ---- the beach ---- */
  /** For one moment the tower stands there, and then something howls. */
  private async tower(): Promise<void> {
    const { hud, isle } = this, film = isle.film, hero = isle.hero, L = LIGHTHOUSE_AT;
    hud.word('HATCHOO!', isle.pal.dog.at.clone().setY(isle.pal.dog.at.y + 0.9)); hear.hiss(); await this.wait(0.7);
    void film.shot({ eye: this.narrow ? [-22.4, 2.6, 95.4] : [-21.6, 2.4, 94.2], look: this.narrow ? [L.x + 6, 19, L.z - 3] : [L.x + 12, 16, L.z - 8], s: 0, zoom: this.narrow ? 1.5 : 1.7 }); hero.face(L.x, L.z); await this.wait(1.6); await this.thunder(0.25); await this.wait(0.7); isle.lightning();
    hear.howl(); hud.word('HOOOOOO', new THREE.Vector3(-34, 7, 82), { big: true, cold: true, ms: 2600 }); await this.wait(2.6); hear.whine(); await this.talk('beach');
  }
  private async door(): Promise<void> {
    const { hud, isle } = this, hero = isle.hero, film = isle.film; isle.buildings.push(0.14); isle.put(isle.body.x, isle.body.z, 0.12, isle.body.y + 0.1); isle.follow.pitch = 0.07; film.release(1.5);
    await this.reach({ id: 'the-door', icon: '🏠', text: 'Find the old house', sign: 'To the door of the old house', at: [DOOR_AT.x, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.6, DOOR_AT.z], way: HOME_WAY, block: HOUSE_WALLS, reach: 1.5, hint: 'Up to the house!' });
    if (this.closed) return; const y = isle.ground.land(DOOR_AT.x, DOOR_AT.z), end = HOME_WAY[HOME_WAY.length - 1]; void isle.walk([end]).then(() => hero.face(DOOR_AT.x, DOOR_AT.z)); void film.shot({ eye: [DOOR_AT.x + (this.narrow ? 1.5 : 2.5), y + 2.1, DOOR_AT.z + (this.narrow ? 4.6 : 4)], look: [DOOR_AT.x + (this.narrow ? 0.1 : 0.5), y + 1.25, DOOR_AT.z], s: 1.5 }); await this.wait(1.5); hero.face(DOOR_AT.x, DOOR_AT.z);
    await this.press('push-the-door', '🚪', 'Push the door', async () => { isle.pose = 'use'; hear.creak(1.2); isle.buildings.push(0.5); hud.word('creeeak', new THREE.Vector3(DOOR_AT.x, y + 2.1, DOOR_AT.z + 0.4), { ms: 1100 }); await this.wait(1.2); isle.pose = null; return true; });
    void this.thunder(0.6);
    isle.buildings.push(1); hear.creak(0.8); hear.bark(); void isle.walk([{ x: DOOR_AT.x, z: DOOR_AT.z + 0.55 }]); await this.wait(0.3); await hud.dim(true, 900);
  }
}
/** `onOpen` gets the running scene, so that the game can close it early. */
export async function landing(ctx: RoamCtx, onOpen: (l: Landing) => void = () => {}): Promise<void> {
  const [data] = await Promise.all([loadIsland(), loadPeople(), loadBeasts(), loadVillage()]); const l = new Landing(ctx, new OpenIsland(data, ctx.look)); onOpen(l); await l.play(); l.end();
}
/** The files of the island can come while the boat is still at sea. */
export const warm = () => { void loadIsland().catch(() => { /* it is asked for again when the boat arrives */ }); void loadVillage(); };
