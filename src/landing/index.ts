/**
 * The evening on the shore: the storm brings the boat in, the hero pulls it to the pier with the help of the waves, and
 * loses it to a greater one. The lighthouse stands dark; the old house is up the path. A night on the island begins.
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
import { Berth } from './boat';
import { HIT, OVER, ROPE, pull, slack } from './rules';

/** The hero stands here with the rope in the hands, and here when the great wave comes. */
const HAUL = { x: PIER.x + 0.45, z: 103.2 }, SAFE = { x: PIER.x - 0.3, z: 98.2 };
/** Tonight only the bay and the house are open: it gets dark. */
const TONIGHT = { x: -30, z: 83, r: 40 };

export class Landing extends Roam {
  private berth: Berth; private narrow = innerWidth < innerHeight * 0.8;
  constructor(ctx: RoamCtx, isle: OpenIsland) {
    super(ctx, isle); this.berth = new Berth(isle.sea.uLow); isle.hour(STORM); isle.raining = 1; isle.scene.add(this.berth.group); isle.fence = TONIGHT; isle.onFence = () => this.think(this.by('It gets dark. First the house!', 'Not that way in the dark. First we need a roof over our heads.'));
    const fill = new THREE.PointLight('#C9D6E0', 26, 13, 1.5); fill.position.set(DOOR_AT.x + 2.4, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.7, DOOR_AT.z + 4.2); isle.scene.add(fill);      // the last light of the sky on the front of the house
    isle.put(HAUL.x, HAUL.z, 0, PIER.y + 0.1); this.onTick = (dt) => { if (!isle.carried) this.berth.update(dt, this.hud.stage.time); };
  }
  /** A leap from the boat to the pier. */
  private async leap(a: Actor, x: number, z: number, y: number) {
    const from = a.at.clone(), t0 = this.hud.stage.time; a.face(x, z); a.hold('jump'); for (;;) { const k = Math.min(1, (this.hud.stage.time - t0) / 0.62); a.at.set(from.x + (x - from.x) * k, from.y + (y - from.y) * k + Math.sin(k * Math.PI) * 0.75, from.z + (z - from.z) * k); if (k >= 1 || this.closed) break; await this.wait(0.01); } a.hold(null); hear.step('wood');
  }

  async play(): Promise<void> {
    const { hud, isle, ctx, berth } = this, film = isle.film, hero = isle.hero, pal = isle.pal, dog = pal.dog, thunder = async (s = 0.35) => { isle.lightning(); await this.wait(s); hear.thunder(); };
    hud.air.set({ rain: 0.5, wind: 0.75, sea: 0.9 }); await hud.dim(true, 10);

    // the last metres on the water
    let aboard = [true, true]; pal.free = false; hero.hold('sit'); isle.carried = (dt, time) => { berth.update(dt, time); if (aboard[0]) berth.seat(hero, -0.28, 0.02, -1.5); if (aboard[1]) berth.seat(dog, 0.05, 0.12, 1.75); };
    void film.shot(this.narrow ? { eye: [-28.6, 3.5, 100.2], look: [-22.8, 0.9, 112], s: 0 } : { eye: [-29.6, 2.7, 101.8], look: [-22, 1.1, 111.5], s: 0 }); berth.coming = 0; await this.wait(0.4); void hud.dim(false, 1200);
    this.think(this.by('The pier! Hold on!', `The pier! Hold on, ${ctx.dog}. One more wave and we are there.`), 3.4); await this.wait(4.6); hear.bark();
    aboard = [true, false]; await this.leap(dog, PIER.x + 0.1, 104.6, PIER.y); dog.face(PIER.x + 3, 105); aboard = [false, false]; await this.leap(hero, HAUL.x, HAUL.z, PIER.y); isle.carried = null; isle.put(HAUL.x, HAUL.z, 0, PIER.y + 0.1); pal.put(PIER.x - 0.3, 104.9, 1.2);
    hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); const hand = new THREE.Vector3(); this.onTick = (dt) => { hero.hand(hand); berth.update(dt, hud.stage.time); }; berth.hold(hand); pal.free = true;

    // the rope: whoever pulls with the wave needs three pulls
const near = (k: number, s: number) => film.shot(this.narrow ? { eye: [-19.4, 3.3, 114], look: [-23.9 - k * 0.5, 1.2 + k * 0.3, 104.4], s, zoom: 1 + k * 0.45 } : { eye: [-19.9, 2.6, 112.2], look: [-24 - k * 0.3, 1.4 + k * 0.15, 103.8], s, zoom: 1.05 + k * 0.5 }); void near(0, 0);
    this.think(this.by('The boat floats away. Pull the rope!', 'Quick, before the wind takes her again! I pull her in.'), 3.6); let got = 0, heavy = 0, light = 0;
    await this.press('pull-the-rope', '🪢', 'Pull the rope', async () => {
      const s = berth.wave, gain = pull(s), good = slack(s); got = Math.min(ROPE, got + gain); hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); isle.pose = 'use'; hear.rope(); berth.loose = 1 - got / ROPE; void near(got / ROPE, 1); hud.word(good ? 'Hoo-ruck!' : gain > 0.3 ? 'Hnng!' : 'Uff!', isle.eyes.setY(isle.eyes.y + 0.5), { big: good, cold: !good, ms: 700 });
      if (good) { hear.splash(); light++; } else heavy++; await this.wait(good ? 0.55 : 0.8); isle.pose = null; if (got >= ROPE) return true;
      if (heavy === 1 && !good) this.think(this.by('So heavy! The wave pulls too.', 'Heavy! That wave was stronger than me. What if I wait for the next one?'), 3); else if (light === 1 && good && heavy) this.think(this.by('Now it was light! The wave helped.', 'There! When the wave comes in, she is as light as a feather.'), 3); else if (heavy > 2 && !good) this.think(this.by('Pull when the button shines!', 'I pull when the wave pushes her to me, and rest when it drags her out.'), 3); return false;
    }, () => slack(berth.wave));
    berth.hold(null); this.onTick = (dt) => berth.update(dt, hud.stage.time); hear.thud(); this.well(); dog.joy(); hear.bark(); this.think(this.by('Tied up!', 'Tied up, with two knots. That holds in any weather.'), 2.4); await this.wait(2.3);

    // the great wave
    const look = () => hero.face(berth.boat.obj.position.x, berth.boat.obj.position.z); void isle.walk([{ x: PIER.x - 0.2, z: 101 }, SAFE]).then(look); void film.shot(this.narrow ? { eye: [-29.6, 3.6, 95.6], look: [-22.9, 1.4, 106], s: 1.8 } : { eye: [-30.6, 3, 96.8], look: [-22.4, 1.3, 106], s: 1.8 }); await thunder(0.5); await this.wait(0.8); hear.bark(3);
    hud.word('Woof! Woof!', dog.at.clone().setY(dog.at.y + 0.9)); await this.wait(0.7); hud.air.set({ rain: 0.6, wind: 1, sea: 1 }); berth.strike(); await this.wait(HIT); look(); hear.crack(); hear.splash(); hear.thud(); hud.word('CRACK!', berth.boat.obj.position.clone().setY(2.6), { big: true, ms: 1500 }); isle.lightning(); await this.wait(0.45); hear.crack(); hear.thunder(); await this.wait(OVER - HIT); hear.whine();
    void film.shot(this.narrow ? { eye: [-18.6, 2.9, 107.4], look: [-24.4, 0.9, 103.2], s: 0 } : { eye: [-19, 2.3, 106.6], look: [-24.6, innerHeight < 460 ? -0.9 : 0.5, 103.4], s: 0 }); await this.wait(1.2);
    await this.say('Oh no! Our boat is broken.', 'The mast is gone, and there is a hole in her side. My knots held. The boat did not.');
    await this.say('We cannot go home today.', 'Here in the morning, home in the evening: that was the plan. The storm did not read it.');

    // the tower, for one moment
    const L = LIGHTHOUSE_AT; void film.shot({ eye: this.narrow ? [-22.4, 2.6, 95.4] : [-21.6, 2.4, 94.2], look: this.narrow ? [L.x + 6, 19, L.z - 3] : [L.x + 12, 16, L.z - 8], s: 0, zoom: this.narrow ? 1.5 : 1.7 });  hero.face(L.x, L.z); await this.wait(2.3); await thunder(0.25); await this.wait(0.7); isle.lightning();
    await this.say('A tower! But it is dark.', 'The lighthouse. They always said that you can see it from everywhere. Nobody has lit it for years.');
    await this.say(`It is cold. Come, ${ctx.dog}, we find the house!`, `We are wet, and it gets dark. Come, ${ctx.dog}! The house has to be up there, behind the beach.`);

    // the way up is the player's
    isle.put(isle.body.x, isle.body.z, 0.12, isle.body.y + 0.1); isle.follow.pitch = 0.07; film.release(1.5);
    await this.reach({ id: 'the-door', icon: '🏠', text: 'Find the old house', sign: 'To the door of the old house', at: [DOOR_AT.x, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.6, DOOR_AT.z], way: HOME_WAY, block: HOUSE_WALLS, reach: 1.5, hint: this.by('Follow the arrow to the house!', `The arrow shows the way to the house. And ${ctx.dog} knows it already.`) });
    if (this.closed) return; const y = isle.ground.land(DOOR_AT.x, DOOR_AT.z), end = HOME_WAY[HOME_WAY.length - 1]; void isle.walk([end]).then(() => hero.face(DOOR_AT.x, DOOR_AT.z)); void film.shot({ eye: [DOOR_AT.x + (this.narrow ? 1.5 : 2.5), y + 2.1, DOOR_AT.z + (this.narrow ? 4.6 : 4)], look: [DOOR_AT.x + (this.narrow ? 0.1 : 0.5), y + 1.25, DOOR_AT.z], s: 1.5 }); await this.wait(1.5); hero.face(DOOR_AT.x, DOOR_AT.z);

    this.think(this.by('The door is stuck. Push!', 'It is not locked, only swollen from the rain. Push!'), 3.4);
    await this.press('push-the-door', '🚪', 'Push the door', async (n) => { isle.pose = 'use'; if (n === 2) void thunder(0.6); hear.creak(0.7 + n * 0.15); hear.thud(); isle.buildings.push([0.1, 0.26, 1][n - 1]); hud.word(n < 3 ? 'Crrk!' : 'CREEEAK!', new THREE.Vector3(DOOR_AT.x, y + 2.1, DOOR_AT.z + 0.4), { big: n > 2, ms: 900 }); await this.wait(n < 3 ? 0.7 : 1.2); isle.pose = null; return n >= 3; });
    hud.mentor.hide(); hear.bark(); void isle.walk([{ x: DOOR_AT.x, z: DOOR_AT.z + 0.55 }]); await this.wait(0.3); await hud.dim(true, 900);
  }
}
/** `onOpen` gets the running scene, so that the game can close it early. */
export async function landing(ctx: RoamCtx, onOpen: (l: Landing) => void = () => {}): Promise<void> {
  const [data] = await Promise.all([loadIsland(), loadPeople(), loadBeasts(), loadVillage()]); const l = new Landing(ctx, new OpenIsland(data, ctx.look)); onOpen(l); await l.play(); l.end();
}
/** The files of the island can come while the boat is still at sea. */
export const warm = () => { void loadIsland().catch(() => { /* it is asked for again when the boat arrives */ }); void loadVillage(); };
