/**
 * The evening on the shore. The player steers into the bay, to the pier or onto the sand, with a whole boat, a leaking one,
 * or none: five ways to arrive, and every one leads to the same beach. Then a dark tower, a howl, and a door that is open.
 */
import * as THREE from 'three';
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import type { Actor } from '../stage/actor';
import { hear } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import { STORM } from '../terrain/mood';
import { DOOR_AT, HOME_WAY, HOUSE_WALLS, LIGHTHOUSE_AT, PIER } from '../terrain/places';
import { Roam, type RoamCtx } from '../terrain/roam';
import { gap } from '../terrain/heading';
import { Berth, SAND_X } from './boat';
import { HIT, OVER, ROPE, pull, slack } from './rules';

/** The hero stands here with the rope in the hands, and here when the great wave comes. */
const HAUL = { x: PIER.x + 0.45, z: 103.2 }, SAFE = { x: PIER.x - 0.3, z: 98.2 };
/** Tonight only the bay and the house are open: it gets dark. */
const TONIGHT = { x: -30, z: 83, r: 40 };

export class Landing extends Roam {
  private berth: Berth; private narrow = innerWidth < innerHeight * 0.8;
  constructor(ctx: RoamCtx, isle: OpenIsland) {
    super(ctx, isle); this.berth = new Berth(isle.sea.uLow, isle.ground); isle.hour(STORM); isle.raining = 1; isle.scene.add(this.berth.group); isle.fence = TONIGHT; isle.onFence = () => this.think(this.by('It gets dark. First the house!', 'Not that way in the dark. First we need a roof over our heads.'));
    const fill = new THREE.PointLight('#C9D6E0', 26, 13, 1.5); fill.position.set(DOOR_AT.x + 2.4, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.7, DOOR_AT.z + 4.2); isle.scene.add(fill);      // the last light of the sky on the front of the house
  }
  /** A leap from the boat to the pier. */
  private async leap(a: Actor, x: number, z: number, y: number) {
    const from = a.at.clone(), t0 = this.hud.stage.time; a.face(x, z); a.hold('jump'); for (;;) { const k = Math.min(1, (this.hud.stage.time - t0) / 0.62); a.at.set(from.x + (x - from.x) * k, from.y + (y - from.y) * k + Math.sin(k * Math.PI) * 0.75, from.z + (z - from.z) * k); if (k >= 1 || this.closed) break; await this.wait(0.01); } a.hold(null); hear.step('wood');
  }

  private async thunder(s = 0.35) { this.isle.lightning(); await this.wait(s); hear.thunder(); }
  async play(): Promise<void> {
    const { hud, ctx } = this, came = ctx.tale().boat;
    hud.air.set({ rain: 0.5, wind: 0.75, sea: 0.9 }); await hud.dim(true, 10);
    if (came === 'sunk') await this.swim(); else if ((await this.bay()) === 'pier') { if (came === 'leak') await this.sinks(); else await this.pier(); } else await this.sand(came === 'leak');
    if (!this.closed) await this.tower(); if (!this.closed) await this.door();
  }

  /** The last metres are the player's too: the pier on the left, a strip of sand on the right. Nobody says that there is a choice. */
  private async bay(): Promise<'pier' | 'sand'> {
    const { hud, isle, berth } = this, { hero, pal, follow } = isle, o = berth.boat.obj, g = isle.ground, leak = this.ctx.tale().boat === 'leak'; let at = { x: -24.2, z: 137, head: 0 }, end: 'pier' | 'sand' | null = null;
    pal.free = false; hero.hold('sit'); if (leak) berth.boat.hurt(1, -1, 0); isle.ride = 3.4; hud.el.classList.add('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '⛵'; const tap = isle.onTap; isle.onTap = () => { /* nobody walks on the sea */ };
    isle.carried = (dt, time) => {
      const w = Math.sin(time * 1.5); if (!end) { at.head = Math.max(-0.95, Math.min(0.95, at.head + (isle.tiller * 1.15 - at.head * 0.25) * dt)); at = { ...at, x: Math.max(-31, Math.min(-9, at.x + (Math.sin(at.head) * 3.4 + w * 0.35) * dt)), z: at.z - Math.cos(at.head) * 3.4 * dt }; }
      o.position.set(at.x, 0.05 + w * 0.22 - (leak ? 0.28 : 0), at.z); o.rotation.set(Math.sin(time * 1.7) * 0.07, Math.PI - at.head, Math.sin(time * 1.35) * 0.1 - isle.tiller * 0.08, 'YXZ'); berth.boat.tiller.rotation.y = isle.tiller * 0.5; berth.seat(hero, -0.28, 0.02, -1.5); berth.seat(pal.dog, 0.05, 0.12, 1.75);
      if (!end) { if (at.z < PIER.end - 1 && at.x < -23.7 && at.x > -28.3) end = 'pier'; else if (g.land(at.x, at.z - 1.8) > -0.32) end = 'sand'; }
    };
    hero.at.set(at.x, 0.4, at.z); follow.yaw = 0; follow.far = 11; follow.pitch = 0.24; follow.cut(); void hud.dim(false, 1200); await this.wait(0.8); this.free(true); this.think(this.by('The bay! ⬅ ➡', `Waves as high as the boat. Hold on, ${this.ctx.dog}!`), 3); void this.wait(5).then(() => { if (!end) void this.thunder(); });
    while (!end && !this.closed) await this.wait(0.05); this.free(false); hear.thud(); hear.bark(); await hud.dim(true, 350); isle.ride = 0; isle.onTap = tap; hud.el.classList.remove('sailing'); return end ?? 'sand';
  }

  /* ---- the pier: a rope, two knots, and a wave ---- */
  private async pier(): Promise<void> {
    const { hud, isle, ctx, berth } = this, film = isle.film, hero = isle.hero, pal = isle.pal, dog = pal.dog;
    let aboard = [true, true]; berth.coming = 0; berth.settle(); hero.hold('sit'); isle.carried = (dt, time) => { berth.update(dt, time); if (aboard[0]) berth.seat(hero, -0.28, 0.02, -1.5); if (aboard[1]) berth.seat(dog, 0.05, 0.12, 1.75); };
    void film.shot(this.narrow ? { eye: [-28.6, 3.5, 100.2], look: [-22.8, 0.9, 112], s: 0 } : { eye: [-29.6, 2.7, 101.8], look: [-22, 1.1, 111.5], s: 0 }); void hud.dim(false, 500); await this.wait(1.2); hear.bark();
    aboard = [true, false]; await this.leap(dog, PIER.x + 0.1, 104.6, PIER.y); dog.face(PIER.x + 3, 105); aboard = [false, false]; await this.leap(hero, HAUL.x, HAUL.z, PIER.y); isle.carried = null; isle.put(HAUL.x, HAUL.z, 0, PIER.y + 0.1); pal.put(PIER.x - 0.3, 104.9, 1.2);
    hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); const hand = new THREE.Vector3(); this.onTick = (dt) => { hero.hand(hand); berth.update(dt, hud.stage.time); }; berth.hold(hand); pal.free = true;

    // the rope: whoever pulls with the wave needs three pulls
    const near = (k: number, s: number) => film.shot(this.narrow ? { eye: [-19.4, 3.3, 114], look: [-23.9 - k * 0.5, 1.2 + k * 0.3, 104.4], s, zoom: 1 + k * 0.45 } : { eye: [-19.9, 2.6, 112.2], look: [-24 - k * 0.3, 1.4 + k * 0.15, 103.8], s, zoom: 1.05 + k * 0.5 }); void near(0, 0);
    let got = 0; await this.pull((n) => { got = Math.min(ROPE, got + n); berth.loose = 1 - got / ROPE; void near(got / ROPE, 1); return got >= ROPE; });
    berth.hold(null); this.onTick = (dt) => berth.update(dt, hud.stage.time); hear.thud(); dog.joy(); hear.bark(); this.think(this.by('Tied up!', 'Tied up, with two perfect knots.'), 2.4); await this.wait(2.3);

    const look = () => hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); void isle.walk([{ x: PIER.x - 0.2, z: 101 }, SAFE]).then(look); void film.shot(this.narrow ? { eye: [-29.6, 3.6, 95.6], look: [-22.9, 1.4, 106], s: 1.8 } : { eye: [-30.6, 3, 96.8], look: [-22.4, 1.3, 106], s: 1.8 }); await this.wave(look, () => { hear.crack(); hud.word('CRACK!', berth.boat.obj.position.clone().setY(2.6), { big: true, ms: 1500 }); });
    void film.shot(this.narrow ? { eye: [-18.6, 2.9, 107.4], look: [-24.4, 0.9, 103.2], s: 0 } : { eye: [-19, 2.3, 106.6], look: [-24.6, innerHeight < 460 ? -0.9 : 0.5, 103.4], s: 0 }); await this.wait(1.2); ctx.tell({ boat: 'pier' });
    await this.say('Oh no! Our boat is broken.', 'I tied two perfect knots. ... The knots are still perfect.');
    await this.say('Next time: on the sand!', 'On the sand. In waves like these you put her on the sand. Page forty. I even underlined it.');
  }
  /** Wait for the wave, or pull against it. `done` gets how much rope came in, and says when it is enough. */
  private async pull(done: (gain: number) => boolean, label = 'Pull the rope', stop: () => boolean = () => false): Promise<void> {
    const { hud, isle, berth } = this; let heavy = 0, light = 0;
    await this.press('pull-the-rope', '🪢', label, async () => {
      const gain = pull(berth.wave), good = slack(berth.wave); isle.hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); isle.pose = 'use'; hear.rope(); const enough = done(gain); hud.word(good ? 'Hoo-ruck!' : gain > 0.3 ? 'Hnng!' : 'Uff!', isle.eyes.setY(isle.eyes.y + 0.5), { big: good, cold: !good, ms: 700 });
      if (good) { hear.splash(); light++; } else heavy++; await this.wait(good ? 0.55 : 0.8); isle.pose = null; if (enough || stop()) return true;
      if (heavy === 1 && !good) this.think(this.by('So heavy! The wave pulls too.', 'Heavy! That wave was stronger than me.'), 3); else if (light === 1 && good && heavy) this.think(this.by('Now it was light! The wave helped.', 'When the wave comes in, she is as light as a feather.'), 3); return false;
    }, () => slack(berth.wave));
  }
  /** The dog hears it first. Then the great wave comes. */
  private async wave(look: () => void, hit: () => void): Promise<void> {
    const { hud, isle, berth } = this, dog = isle.pal.dog; await this.thunder(0.5); await this.wait(0.8); hear.bark(3); hud.word('Woof! Woof!', dog.at.clone().setY(dog.at.y + 0.9)); await this.wait(0.7);
    hud.air.set({ rain: 0.6, wind: 1, sea: 1 }); berth.strike(); await this.wait(HIT); look(); hear.splash(); hear.thud(); hit(); isle.lightning(); await this.wait(0.45); hear.thunder(); await this.wait(OVER - HIT); hear.whine();
  }

  /* ---- the sand: whoever pulls her up saves her ---- */
  private async sand(leak: boolean): Promise<void> {
    const { hud, isle, ctx, berth } = this, film = isle.film, hero = isle.hero, dog = isle.pal.dog, look = () => hero.face(SAND_X, berth.boat.obj.position.z); isle.carried = null; berth.beach('coming', true); if (leak) berth.boat.hurt(1, -1, 0);
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.34, 0.32), new THREE.MeshStandardMaterial({ color: '#7A5A3A', roughness: 1 })); bag.geometry.userData.own = true; bag.position.set(SAND_X + 2, isle.ground.land(SAND_X + 2, 98.6) + 0.15, 98.6); bag.rotation.y = 0.5; isle.scene.add(bag);
    this.onTick = (dt) => berth.update(dt, hud.stage.time); isle.put(SAND_X - 1.7, 97.6, -0.6); isle.pal.put(SAND_X - 2.6, 96.6, 0.5); isle.pal.free = true; look(); isle.follow.yaw = Math.PI * 0.8; isle.follow.cut(); hear.drag(); void hud.dim(false, 600); await this.wait(0.8);
    this.think(leak ? this.by('On the sand! And full of water.', 'On the sand, with half the sea inside her. She did not sink. Good girl.') : this.by('On the sand!', 'Sand under the keel. We are out. Out!'), 2.8);
    // the hands are free, and so are the feet: whoever walks away has decided too
    let up = false, gone = false, hauls = 0; this.free(true); const left = () => gone || (gone = isle.body.z < 88 || Math.abs(isle.body.x - SAND_X) > 15); const pulled = this.pull((n) => { if (gone) return true; const a = isle.body; if (gap(a, { x: SAND_X, z: berth.boat.obj.position.z }) > 5) return false; hauls += n; up = berth.haul(n * 2.2); return up; }, 'Pull her up the beach', () => gone).then(() => { up ||= !gone; });
    const t0 = hud.stage.time; while (!up && !left() && !this.closed && !(hauls === 0 && hud.stage.time - t0 > 40)) await this.wait(0.1); gone ||= !up; this.unpress(); void pulled; this.free(false); hud.mentor.hide();
    void film.shot(this.narrow ? { eye: [-29, 4, 88.5], look: [-21.5, 1, 100], s: 1.6 } : { eye: [-30, 3.4, 90], look: [-21, 1, 100], s: 1.6 }); if (isle.body.z > 91) void isle.walk([{ x: SAND_X - 2.6, z: 90.5 }]).then(look);
    const lies = leak ? 'leak' : up ? 'safe' : 'turned'; await this.wave(look, () => { if (lies !== 'safe') berth.beach(lies); if (lies === 'turned') { hear.crack(); hud.word('CRACK!', berth.boat.obj.position.clone().setY(2), { big: true, ms: 1400 }); } const from = bag.position.clone(), t = hud.stage.time, was = this.onTick; this.onTick = (dt) => { was(dt); if (up && !leak) return; const k = Math.min(1, (hud.stage.time - t) / 3); bag.position.set(from.x + k * 2, Math.max(from.y - k * 0.4, 0.05 + Math.sin(k * 20) * 0.08), from.z + k * k * 16); bag.visible = k < 1; }; });
    ctx.tell({ boat: lies }); await this.wait(0.8);
    if (lies === 'safe') await this.say('She is safe! Bravo, me!', 'Page forty: in high waves, pull her up on the sand. I love page forty.'); else if (lies === 'turned') await this.say('Oh no! She lies on her side.', 'On the sand, yes. Page forty. And page forty-one says: pull her up. I never read page forty-one.'); else await this.say('A hole! But she is here.', 'One rock, one hole. A hole can be closed. She is here, and so are we.');
    void dog;
  }
  /** A boat full of water does not float at a pier. */
  private async sinks(): Promise<void> {
    const { hud, isle, berth, ctx } = this; isle.carried = null; berth.beach('sunk', true); berth.boat.obj.visible = false; this.onTick = (dt) => berth.update(dt, hud.stage.time); isle.put(PIER.x, 101, 0, PIER.y + 0.1); isle.pal.put(PIER.x + 0.5, 99.8, 1); isle.pal.free = true; isle.hero.face(-23.8, 104);
    void isle.film.shot({ eye: [-29.6, 3.2, 95.6], look: [-24, 1, 104], s: 0 }); void hud.dim(false, 600); await this.wait(0.8); hear.splash(); hud.word('glug glug', new THREE.Vector3(-23.6, 1, 104), { cold: true, big: true, ms: 1800 }); await this.wait(1.6); ctx.tell({ boat: 'sunk' });
    await this.say('She sinks! Right here!', 'She was full of water, and at the pier there is nothing under her. I tied up a boat, and now I have a rope.');
  }
  /** Only the two of them reach the beach tonight. */
  private async swim(): Promise<void> {
    const { hud, isle, berth } = this; berth.beach('sunk', true); berth.boat.obj.visible = false; this.onTick = (dt) => berth.update(dt, hud.stage.time); isle.put(-19, 99.5, 0.3); isle.pal.put(-17.8, 98.8, 0.4); isle.pal.free = true; hear.splash();
    void isle.film.shot({ eye: [-24.5, 1.9, 94.4], look: [-18.6, 0.8, 100], s: 0 }); void hud.dim(false, 900); await this.wait(1.4); hear.bark(); isle.pal.dog.joy(1); hud.word('BRRRRR!', isle.pal.dog.at.clone().setY(1.4), { cold: true, ms: 1200 }); await this.wait(0.8);
    await this.say(`You swim better than me, ${this.ctx.dog}.`, `We are two, and we have eight arms and legs. That is enough. You swim better than me, ${this.ctx.dog}.`);
  }

  /* ---- the beach ---- */
  /** For one moment the tower stands there, and then something howls. */
  private async tower(): Promise<void> {
    const { hud, isle, ctx } = this, film = isle.film, hero = isle.hero, L = LIGHTHOUSE_AT;
    if (ctx.tale().boat === 'safe') await this.say('We have our bag! But my cap is gone!', 'The bag is wet, but I have it. Only my cap swims away. There in the morning, home for dinner. That was the plan, wasn\'t it?'); else await this.say('Our bag is gone too. And my cap!', 'The bag is gone, and my cap swims away behind it. There in the morning, home for dinner. That was the plan, wasn\'t it?'); hud.word('HATCHOO!', isle.pal.dog.at.clone().setY(isle.pal.dog.at.y + 0.9)); hear.hiss(); await this.wait(0.7);
    void film.shot({ eye: this.narrow ? [-22.4, 2.6, 95.4] : [-21.6, 2.4, 94.2], look: this.narrow ? [L.x + 6, 19, L.z - 3] : [L.x + 12, 16, L.z - 8], s: 0, zoom: this.narrow ? 1.5 : 1.7 }); hero.face(L.x, L.z); await this.wait(1.6); await this.thunder(0.25); await this.wait(0.7); isle.lightning();
    await this.say('The lighthouse! It is dark.', 'There he is. The big light that brings everybody home. Everybody except Samy. He slept with a pot on his head.'); hud.mentor.hide();
    hear.howl(0.9); hud.word('HOOOOOO', new THREE.Vector3(-34, 7, 82), { big: true, cold: true, ms: 2600 }); await this.wait(2.6); hear.whine();
    await this.say(`... Come, ${ctx.dog}. To the house!`, '... Come. House. An empty stomach makes bad decisions, and I have made enough today.');
  }
  private async door(): Promise<void> {
    const { hud, isle } = this, hero = isle.hero, film = isle.film; isle.buildings.push(0.14); isle.put(isle.body.x, isle.body.z, 0.12, isle.body.y + 0.1); isle.follow.pitch = 0.07; film.release(1.5);
    await this.reach({ id: 'the-door', icon: '🏠', text: 'Find the old house', sign: 'To the door of the old house', at: [DOOR_AT.x, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.6, DOOR_AT.z], way: HOME_WAY, block: HOUSE_WALLS, reach: 1.5, hint: this.by('Up to the house!', 'The house is up there, behind the beach.') });
    if (this.closed) return; const y = isle.ground.land(DOOR_AT.x, DOOR_AT.z), end = HOME_WAY[HOME_WAY.length - 1]; void isle.walk([end]).then(() => hero.face(DOOR_AT.x, DOOR_AT.z)); void film.shot({ eye: [DOOR_AT.x + (this.narrow ? 1.5 : 2.5), y + 2.1, DOOR_AT.z + (this.narrow ? 4.6 : 4)], look: [DOOR_AT.x + (this.narrow ? 0.1 : 0.5), y + 1.25, DOOR_AT.z], s: 1.5 }); await this.wait(1.5); hero.face(DOOR_AT.x, DOOR_AT.z);
    await this.press('push-the-door', '🚪', 'Push the door', async () => { isle.pose = 'use'; hear.creak(1.2); isle.buildings.push(0.5); hud.word('creeeak', new THREE.Vector3(DOOR_AT.x, y + 2.1, DOOR_AT.z + 0.4), { ms: 1100 }); await this.wait(1.2); isle.pose = null; return true; });
    void this.thunder(0.6); await this.say('The door was open. The lock is broken!', 'It was open. The lock hangs on one screw, and the broken wood is still pale. Not grey. Pale.'); await this.say('Somebody was here!', 'That was not the wind. And it was not eleven years ago.');
    hud.mentor.hide(); isle.buildings.push(1); hear.creak(0.8); hear.bark(); void isle.walk([{ x: DOOR_AT.x, z: DOOR_AT.z + 0.55 }]); await this.wait(0.3); await hud.dim(true, 900);
  }
}
/** `onOpen` gets the running scene, so that the game can close it early. */
export async function landing(ctx: RoamCtx, onOpen: (l: Landing) => void = () => {}): Promise<void> {
  const [data] = await Promise.all([loadIsland(), loadPeople(), loadBeasts(), loadVillage()]); const l = new Landing(ctx, new OpenIsland(data, ctx.look)); onOpen(l); await l.play(); l.end();
}
/** The files of the island can come while the boat is still at sea. */
export const warm = () => { void loadIsland().catch(() => { /* it is asked for again when the boat arrives */ }); void loadVillage(); };
