/**
 * The last light. The mast is gone: the hero rows with the back to the island and cannot see what lies ahead. A dark tower,
 * the Tooth, two who pull a boat out of the water, a path in the rain, and a door that is open.
 */
import * as THREE from 'three';
import { radioBox } from '../favour/pier';
import { loadBeasts } from '../island/beasts';
import { M } from '../island/kit';
import { loadPeople } from '../island/people';
import { stillness } from '../island/sfx';
import { Cast } from '../stage/cast';
import { Held } from '../stage/held';
import { hear, ready } from '../stage/sound';
import { loadVillage } from '../stage/village';
import { OpenIsland } from '../terrain/island';
import { loadIsland } from '../terrain/load';
import { NIGHT, STORM } from '../terrain/mood';
import { DOOR_AT, HOME_WAY, HOUSE_WALLS, LIGHTHOUSE_AT, PIER } from '../terrain/places';
import { Roam, type RoamCtx } from '../terrain/roam';
import { Berth, SAND_X } from './boat';

/** Tonight only the bay and the house are open: it gets dark. */
const TONIGHT = { x: -30, z: 83, r: 40 };
/** The rock in front of the bay, and how long one stroke of the oars takes. */
const TOOTH = { x: -22.6, z: 119.6 }, STROKE = 2;

/** A black tooth in white water. */
function tooth(): THREE.Group {
  const g = new THREE.Group(), stone = M('#454C50', { roughness: 0.7 }), foam = new THREE.Mesh(new THREE.RingGeometry(1, 2.5, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#DCE6E6', transparent: true, opacity: 0.5, depthWrite: false }));
  for (const [x, y, z, r, tall] of [[0, 0.1, 0, 0.95, 1.7], [0.8, -0.2, 0.35, 0.7, 1.1], [-0.75, -0.25, -0.2, 0.75, 0.9]]) { const q = new THREE.IcosahedronGeometry(1, 3), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const k = 1 + 0.13 * Math.sin(p.getX(i) * 7 + x) * Math.sin(p.getY(i) * 5) + 0.09 * Math.sin(p.getZ(i) * 11 + p.getX(i) * 4); p.setXYZ(i, p.getX(i) * k * (1 - Math.max(0, p.getY(i)) * 0.45), p.getY(i) * k, p.getZ(i) * k); } q.setAttribute('normal', new THREE.BufferAttribute((p.array as Float32Array).slice(), 3)); q.normalizeNormals(); q.userData.own = true; const m = new THREE.Mesh(q, stone); m.position.set(x, y, z); m.scale.set(r, r * tall, r); g.add(m); }
  foam.name = 'foam'; foam.geometry.userData.own = true; foam.position.y = 0.16; g.add(foam); g.position.set(TOOTH.x, 0, TOOTH.z); return g;
}

export class Landing extends Roam {
  private berth: Berth; private narrow = innerWidth < innerHeight * 0.8; private rock = tooth(); private lamp = new THREE.PointLight('#FFC27A', 0, 9, 1.4); private gear: Held; private cast: Cast;
  constructor(ctx: RoamCtx, isle: OpenIsland) {
    super(ctx, isle); this.berth = new Berth(isle.ground); isle.hour(STORM, { ...NIGHT, wild: 1, night: 1, clouds: 0.5, fog: [30, 330] }, 0.62); isle.raining = 0.8; isle.hero.pack(true); isle.scene.add(this.berth.group, this.rock, this.lamp); isle.fence = TONIGHT; isle.onFence = () => this.hint('It gets dark. First the house!'); this.gear = new Held(isle.hero, this.lamp); this.cast = new Cast(this.hud.mentor, { hero: isle.hero });
    const fill = new THREE.PointLight('#C9D6E0', 14, 12, 1.5); fill.position.set(DOOR_AT.x + 2.4, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.7, DOOR_AT.z + 4.2); isle.scene.add(fill);      // the last light of the sky on the front of the house
  }
  private async thunder(s = 0.35) { this.isle.lightning(); await this.wait(s); hear.thunder(); }
  /** For the tests: the rower's way. */
  get state() { return { steering: this.rowing, want: 0, head: this.at.head * 57 + (this.at.x - TOOTH.x) * 6 }; }
  /** The robot holds the pad like this. */
  set push(x: number) { if (!this.busy) this.isle.steer(x, 0); }
  private rowing = false; private at = { x: -23.4, z: 141, head: 0 };
  async play(): Promise<void> {
    const { hud } = this; ready('oar', 'breath', 'drag', 'sand', 'grass', 'thunder'); hud.air.set({ storm: 0.5, wind: 0.35, sea: 0.4 }); await hud.dim(true, 10);
    await this.row(); if (!this.closed) await this.sand(); if (!this.closed) await this.path(); if (!this.closed) await this.door();
  }

  /** Whoever rows cannot see where the boat is going. The dog can. */
  private async row(): Promise<void> {
    const { hud, isle, berth, at } = this, { hero, pal, follow } = isle, o = berth.boat.obj, g = isle.ground, me = hero.adult!, foam = this.rock.getObjectByName('foam') as THREE.Mesh, L = LIGHTHOUSE_AT; let v = 0.4, phase = -1, sinks = 0, torn = false, ended = false, roll = 0, aside = 0, n = 0;
    pal.free = false; berth.bare(); hero.hold('row'); hud.el.classList.add('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '🚣'; const tap = isle.onTap; isle.onTap = () => { /* nobody walks on the sea */ };
    isle.carried = (dt, time) => {
      const w = Math.sin(time * 1.5); if (phase >= 0) { phase += dt / STROKE; if (phase > 0.1 && phase < 0.5) v += dt * (torn ? 1.9 : 2.3); if (phase >= 1) phase = -1; } me.lead('row', phase < 0 ? 0 : phase); v *= Math.exp(-dt * 0.55); roll *= Math.exp(-dt * 1.3);
      if (!ended) { at.head = THREE.MathUtils.clamp(at.head + (isle.tiller * 0.7 - at.head * 0.3) * dt, -0.7, 0.7); const pull = torn ? (SAND_X - at.x) * 0.22 : at.z < 130 ? (TOOTH.x - at.x) * 0.45 : 0; at.x = THREE.MathUtils.clamp(at.x + (Math.sin(at.head) * v + w * 0.15 + pull) * dt + aside * dt, -31, -9); at.z -= Math.cos(at.head) * v * dt; }
      if (torn) sinks = Math.min(0.26, sinks + dt * 0.012); isle.ride = 0.6;
      o.position.set(at.x, 0.03 + w * 0.16 - sinks, at.z); o.rotation.set(Math.sin(time * 1.7) * 0.05 + (phase > 0.15 && phase < 0.5 ? -0.025 : 0), Math.PI - at.head, Math.sin(time * 1.35) * 0.07 - sinks * 0.5 + roll * Math.sin(time * 9), 'YXZ'); berth.seat(hero, 0, 0.08, 0.2, Math.PI); berth.seat(pal.dog, 0.04, 0.13, 1.75); berth.row(hero);
      const s = 1 + Math.sin(time * 1.9) * 0.16; foam.scale.set(s, 1, s); (foam.material as THREE.MeshBasicMaterial).opacity = 0.35 + 0.2 * Math.sin(time * 1.9 + 1); this.cast.update(time); if (at.z < PIER.end + 0.6 || g.land(at.x, at.z - 1.8) > -0.32) ended = true;
    };
    this.onTick = () => { if (this.rowing) hud.setPins([{ id: 'sand', icon: '🏖️', label: 'The beach', x: SAND_X, y: 1.6, z: 101, next: true }]); };
    hero.at.set(at.x, 0.4, at.z); follow.yaw = 0.16; follow.far = this.narrow ? 8 : 5.9; follow.pitch = 0.26; follow.cut(); void hud.dim(false, 2000); await this.wait(2.2); hud.goal('🚣', 'Row to the beach.');

    /* ---- eight strokes in the dark, and what they show ---- */
    const strokes = (until: () => boolean) => { this.rowing = true; this.free(true); return this.press('row', '🚣', 'Row', async () => { n++; phase = 0; await this.wait(STROKE * 0.12); hear.oar(0.9); if (n % 2 || torn) hear.puff(torn ? 0.8 : 0.45); me.puffed = Math.min(1, n / 9); while (phase >= 0 && phase < 0.86 && !this.closed) await this.wait(0.05); return until(); }, () => phase < 0).then(() => { this.rowing = false; this.free(false); hud.setPins([]); }); };
    await strokes(() => n >= 3); await this.talk('row-light'); await this.wait(0.5); this.cast.stare.set('hero', new THREE.Vector3(L.x, 20, L.z));
    void isle.film.shot({ eye: [at.x + 3.2, 1.6, at.z + 3.4], look: [L.x + 24, this.narrow ? 15 : 13, L.z - 6], s: 1.4, zoom: this.narrow ? 1.2 : 1.45 }); await this.wait(1.5); isle.lightning(); await this.wait(0.35); isle.lightning(); await this.wait(1.2); void this.talk('row-eleven'); hear.thunder(); await this.wait(0.8); while (hud.mentor.talking) await this.wait(0.1); isle.film.release(1.2); this.cast.stare.delete('hero'); await this.wait(0.8);
    let barks = 0; void strokes(() => at.z < 122.4 || this.closed); while (at.z > 128.5 && !this.closed) await this.wait(0.05);
    const warn = window.setInterval(() => { if (!this.closed && barks++ < 9) hear.bark(1 + (barks % 2)); }, 900); await this.wait(1.4); this.cast.stare.set('hero', new THREE.Vector3(TOOTH.x, 1.4, TOOTH.z)); me.brows = 0.9; while (at.z > 122.3 && !this.closed) await this.wait(0.03); clearInterval(warn);

    /* ---- the Tooth ---- */
    torn = true; phase = -1; this.unpress(); this.rowing = false; this.free(false); hud.setPins([]); hud.goal(null); v = -0.7; roll = 0.22; sinks = 0.05; berth.wreck(); hear.crack(); hear.thud(); hear.drag(); isle.lightning(); hero.hold('grab'); aside = 1.5; await this.wait(0.5); hear.wave(0.5); hear.pour(); hud.air.set({ sea: 0.3 }, 0.4); await this.wait(0.9); aside = 0; v = 0.2; hear.whine(); hud.air.set({ storm: 0.6, wind: 0.4, sea: 0.4 }, 3); this.cast.stare.delete('hero'); me.brows = -0.5; await this.wait(0.7); hero.hold('row');
    hud.goal('🚣', 'She still floats. Row!'); await strokes(() => ended || this.closed); while (!ended && !this.closed) await this.wait(0.05); hud.goal(null); hear.thud(); hear.drag(); await hud.dim(true, 450); isle.ride = 0; me.lead(null); hero.hold(null); berth.row(null); isle.onTap = tap; hud.el.classList.remove('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '';
  }

  /** Alone she is too heavy. The dog takes the rope between its teeth; a splinter cuts its paw, and it does not let go. */
  private async sand(): Promise<void> {
    const { hud, isle, berth } = this, film = isle.film, hero = isle.hero, me = hero.adult!, dog = isle.pal.dog, look = () => hero.face(SAND_X, berth.boat.obj.position.z); isle.carried = null; berth.beach(true);
    const hand = new THREE.Vector3(), nose = new THREE.Vector3(); let mate = false; this.onTick = () => { hero.hand(hand); nose.set(0, 0.42, 0.3).applyMatrix4(dog.obj.matrixWorld); berth.tow(mate ? [hand, nose] : [hand]); this.cast.update(this.clock); };
    isle.put(SAND_X - 0.7, 97.2, -0.35); isle.pal.put(SAND_X - 2.6, 96.4, 0.5); isle.pal.free = true; look(); void film.shot(this.narrow ? { eye: [-26.6, 2.6, 92.6], look: [-21.8, 0.9, 99.6], s: 0 } : { eye: [-26.8, 1.9, 93.8], look: [-21.4, 0.9, 99.2], s: 0 }); void hud.dim(false, 900); hud.goal('🪢', 'Pull her out of the water.'); await this.wait(1.2);
    await this.press('pull-the-rope', '🪢', 'Pull', async (n) => {
      look(); isle.pose = 'haul'; hear.rope(); await this.wait(0.55); hear.drag(); hear.puff(0.8); const up = berth.haul(mate ? 0.75 : 0.15); await this.wait(1); isle.pose = null;
      if (n === 1) { hear.bark(1); await isle.pal.show(SAND_X + 0.7, 97); dog.face(SAND_X, 101); mate = true; } if (n === 3) { hear.whine(); isle.pal.limp = true; } return up;
    });
    hud.goal(null); berth.tow([]); hear.thud(); await this.wait(0.6); this.onTick = () => this.cast.update(this.clock);

    /* ---- both of them breathe ---- */
    isle.pose = 'puff'; me.puffed = 1; void film.shot(this.narrow ? { eye: [-24.6, 1.7, 94.4], look: [-22.2, 0.95, 97.2], s: 2 } : { eye: [-24.8, 1.35, 94.9], look: [-21.9, 0.95, 97.2], s: 2 }); for (let i = 0; i < 3; i++) { hear.puff(1 - i * 0.2); await this.wait(1.25); }
    void isle.pal.show(isle.body.x + 0.55, isle.body.z - 0.5); await this.wait(0.8); hero.face(dog.at.x, dog.at.z); isle.pose = 'kneel'; me.puffed = 0.6; this.cast.stare.set('hero', dog.at.clone().setY(dog.at.y + 0.4)); hear.whine(); await this.wait(1.2); me.smile = 0.5; await this.talk('land-dog'); await this.wait(1);
    const radio = radioBox(); isle.pose = null; me.smile = 0; hero.face(-23.5, 94.2); hero.bear(radio, [0, -0.12, 0.08]); this.cast.stare.set('hero', new THREE.Vector3(-23, 1.1, 95.4)); await this.wait(1.2); hear.click(); await this.wait(0.7); await this.talk('land-radio'); hear.hiss(); await this.wait(1); stillness(2.6, 0.35); hud.air.set({ storm: 0.35, wind: 0.2, sea: 0.25 }, 1.5); await this.wait(2.8);
    void film.shot({ eye: [-24.2, 1.75, 95.2], look: [-21.2, 1.55, 99.5], s: 2.4 }); me.brows = -0.7; hero.face(SAND_X + 1, 140); this.cast.stare.set('hero', new THREE.Vector3(-10, 1.6, 190)); await this.wait(1.4); await this.talk('land-window'); await this.wait(0.9); await hud.dim(true, 700); hero.bear(null); radio.removeFromParent(); this.cast.stare.delete('hero'); me.brows = 0; me.puffed = 0.2;
  }

  /** Up to the house. The dog limps ahead and waits. */
  private async path(): Promise<void> {
    const { hud, isle } = this, { pal, film } = isle; this.gear.take(true, true); this.lamp.intensity = 7; hear.match(); isle.put(-23.2, 95.4, 0.35); pal.put(-24.4, 93.2, 0); isle.follow.pitch = 0.14; isle.follow.far = 5.2; film.release(0.01); isle.follow.cut(); void hud.dim(false, 900); hud.air.set({ storm: 0.6, wind: 0.45, rain: 0.4 });
    let since = 0, told = 0; const steps = [92, 79.5]; this.onTick = (dt) => {
      this.cast.update(this.clock); this.gear.update(); if ((since += dt) > 2.6 && !this.busy) { since = 0; const to = HOME_WAY.find((p) => p.z < isle.body.z - 3) ?? HOME_WAY[HOME_WAY.length - 1]; void pal.show(to.x, to.z, 4.2); }
      if (told < 2 && isle.body.z < steps[told] && !hud.mentor.talking) { if (++told === 1) void this.talk('path-run'); else void this.wild(); }
    };
    isle.buildings.push(0.2); await this.reach({ id: 'the-door', icon: '🏠', text: 'Get out of the rain. Go up to the house.', sign: 'To the door of the old house', at: [DOOR_AT.x, isle.ground.land(DOOR_AT.x, DOOR_AT.z) + 2.6, DOOR_AT.z], way: HOME_WAY, block: HOUSE_WALLS, reach: 1.7, hint: 'Up to the house!' });
    while (hud.mentor.talking && !this.closed) await this.wait(0.1);
  }
  /** The tower howls: high and wild, with the wind. */
  private async wild() {
    const { isle, hud } = this, { pal } = isle; hud.air.set({ storm: 0.5, wind: 0.9 }, 1.5); await this.wait(0.8); hear.howl(); void pal.show(pal.dog.at.x, pal.dog.at.z, 9); this.cast.stare.set('hero', new THREE.Vector3(LIGHTHOUSE_AT.x, 18, LIGHTHOUSE_AT.z)); isle.hero.adult!.brows = 0.8; await this.wait(3.6); hear.whine(); await this.talk('path-howl'); this.cast.stare.delete('hero'); isle.hero.adult!.brows = 0; hud.air.set({ storm: 0.6, wind: 0.45, rain: 0.4 });
  }

  private async door(): Promise<void> {
    const { hud, isle } = this, { hero, film } = isle, me = hero.adult!, y = isle.ground.land(DOOR_AT.x, DOOR_AT.z), lock = new THREE.Vector3(DOOR_AT.x + 0.4, y + 1.1, DOOR_AT.z); let swing = true;
    const was = this.onTick; this.onTick = (dt) => { was(dt); if (swing) isle.buildings.push(0.3 + 0.12 * Math.sin(this.clock * 1.1) + 0.05 * Math.sin(this.clock * 2.7)); }; void isle.walk([{ x: DOOR_AT.x - 0.05, z: DOOR_AT.z + 1.15 }]).then(() => hero.face(DOOR_AT.x, DOOR_AT.z)); void film.shot({ eye: [DOOR_AT.x + (this.narrow ? 1.7 : 2.6), y + 1.75, DOOR_AT.z + (this.narrow ? 4.6 : 3.6)], look: [DOOR_AT.x + 0.2, y + 1.25, DOOR_AT.z + 0.3], s: 1.6 }); hear.gate(); await this.wait(1.9);
    me.brows = 0.9; this.cast.stare.set('hero', lock); void film.shot({ eye: [DOOR_AT.x + 1.5, y + 1.6, DOOR_AT.z + 1.9], look: [lock.x - 0.1, lock.y + 0.1, lock.z], s: 2 }); await this.wait(1.6); await this.talk('door-open'); await this.wait(0.8);
    void film.shot({ eye: [DOOR_AT.x + 1.6, y + 1.7, DOOR_AT.z + 3], look: [DOOR_AT.x, y + 1.35, DOOR_AT.z + 0.4], s: 1.4 }); this.cast.stare.set('hero', new THREE.Vector3(DOOR_AT.x, y + 1.4, DOOR_AT.z - 4)); await this.wait(0.8); await this.talk('door-hello'); hud.air.set({ storm: 0.3, wind: 0.2, rain: 0.35 }, 1); await this.wait(2.6);
    await this.press('push-the-door', '🚪', 'Push the door', async () => { swing = false; isle.buildings.push(0.55); hear.creak(1); await this.wait(1.1); return true; }); isle.buildings.push(1); void isle.walk([{ x: DOOR_AT.x, z: DOOR_AT.z + 0.55 }]); void this.thunder(0.7); await this.wait(0.3); await hud.dim(true, 1000);
  }
}
/** `onOpen` gets the running scene, so that the game can close it early. */
export async function landing(ctx: RoamCtx, onOpen: (l: Landing) => void = () => {}): Promise<void> {
  const [data] = await Promise.all([loadIsland(), loadPeople(), loadBeasts(), loadVillage()]); const l = new Landing(ctx, new OpenIsland(data, ctx.look)); onOpen(l); await l.play(); l.end();
}
/** The files of the island can come while the boat is still at sea. */
export const warm = () => { void loadIsland().catch(() => { /* it is asked for again when the boat arrives */ }); void loadVillage(); };
