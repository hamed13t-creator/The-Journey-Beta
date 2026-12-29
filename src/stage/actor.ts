/**
 * Somebody on the stage: a person or the dog, in real metres. An actor walks along points, turns, plays a movement
 * and carries things; whoever directs the scene only says what should happen.
 */
import * as THREE from 'three';
import { buildPerson, redress, type Look } from '../island/people';
import { COLLAR, buildBeast, buildAnimal, dogCollar } from '../island/animals';
import { hasBeast, type Beast, type BeastKind, type BeastMove } from '../island/beasts';
import type { Adult, Move } from '../island/adults';
import { PACK } from '../island/gear';
import { blobShadow } from './light';
import { easeTurn } from './stage';

/** How tall people are (metres): Quaternius' body is 2.2 units high. */
const BODY = 2.2;
export type Tempo = 'walk' | 'run';
type Kind = 'person' | 'dog' | 'goat' | 'hen';
const SPEED: Record<Kind, Record<Tempo, number>> = { person: { walk: 1.35, run: 2.9 }, dog: { walk: 1.1, run: 3.2 }, goat: { walk: 0.9, run: 3.4 }, hen: { walk: 0.45, run: 1.9 } };

export class Actor {
  readonly obj = new THREE.Group();
  readonly adult: Adult | null = null;
  readonly beast: Beast | null = null;
  readonly scale: number;
  /** Where it wants to look (radians); turning takes a moment. */
  heading = 0;
  private path: THREE.Vector3[] = []; private arrive: (() => void) | null = null; private pace = 1;
  private held: Move | null = null; private once: { until: number; done: () => void } | null = null; private rest: BeastMove = 'idle';
  private now = 0; private gone = 0; private hopUntil = -1;
  /** Set each frame by whoever steers it directly (the pad): metres per second. */
  drive = 0;

  private constructor(readonly kind: Kind, body: THREE.Object3D, scale: number, shadow: number) {
    this.scale = scale; this.obj.add(body); body.scale.setScalar(scale);
    this.adult = (body.userData.adult as Adult | undefined) ?? null; this.beast = (body.userData.beast as Beast | undefined) ?? null;
    this.obj.add(blobShadow(shadow, kind === 'person' ? shadow : shadow * 1.6));
    if (kind !== 'person') body.scale.setScalar(1);
  }
  static person(look: Look, tall = 1.72): Actor { return new Actor('person', buildPerson(look), tall / BODY, 0.8); }
  /** The dog: a Shiba, 0.55 m from paws to ears, with its red collar. */
  static dog(tall = 0.62): Actor {
    if (!hasBeast('dog')) return new Actor('dog', buildAnimal('dog'), 1, 0.5);
    const a = buildBeast('dog', 'dog', tall), c = dogCollar(); a.userData.beast!.wear(c, COLLAR);
    return new Actor('dog', a, 1, 0.42);
  }

  /** Another animal of the island, `tall` metres high. */
  static animal(kind: 'goat' | 'hen', tall: number): Actor { return new Actor(kind, hasBeast(kind as BeastKind) ? buildBeast(kind, 'goat', tall) : buildAnimal('goat'), 1, tall * 0.8); }

  get at() { return this.obj.position; }
  get walking() { return this.path.length > 0; }
  put(x: number, z: number, heading?: number, y = 0): this { this.stop(); this.obj.position.set(x, y, z); if (heading !== undefined) this.heading = this.obj.rotation.y = heading; return this; }
  face(x: number, z: number) { this.heading = Math.atan2(x - this.at.x, z - this.at.z); }

  /** Walk along these points; resolves on the last one, or when something else stops the walk. */
  go(points: [number, number][], tempo: Tempo = 'walk'): Promise<void> {
    if (this.held === 'sit') this.held = null;
    this.stop(); if (!points.length) return Promise.resolve();
    this.pace = SPEED[this.kind][tempo]; this.path = points.map(([x, z]) => new THREE.Vector3(x, this.at.y, z)); this.held = null;
    return new Promise((done) => { this.arrive = done; });
  }
  stop() { this.path = []; const a = this.arrive; this.arrive = null; a?.(); }
  /** Where the hand is that a person holds out (their left one). */
  hand(out: THREE.Vector3): THREE.Vector3 { const b = this.adult?.bone.hand_l; return b ? b.getWorldPosition(out) : out.copy(this.at).setY(this.at.y + 1.2); }
  private load: { o: THREE.Object3D; off: [number, number, number] } | null = null; private l = new THREE.Vector3(); private r = new THREE.Vector3();
  /** Hold a thing in both hands: it goes where they go. `off` = from the middle between the hands to its foot (null = empty hands). */
  bear(o: THREE.Object3D | null, off: [number, number, number] = [0, 0, 0.08]) {
    const was = this.load?.o; if (was && was !== o && was.parent === this.obj) this.obj.parent?.attach(was);        // what is put down stays there: it must not go on walking with the hero
    this.load = o && { o, off }; if (this.adult) this.adult.holding = !!o; if (o) { this.obj.add(o); o.rotation.set(0, 0, 0); this.grasp(); }
  }
  /** What the arms do on their own, also on the way (a lantern up in one hand); null = they swing. */ arms: Move | null = null;
  private grasp() {
    if (!this.load) return; const { o, off } = this.load, b = this.adult?.bone; if (b) { this.obj.updateWorldMatrix(true, true); this.obj.worldToLocal(b.hand_l.getWorldPosition(this.l)).add(this.obj.worldToLocal(b.hand_r.getWorldPosition(this.r))).multiplyScalar(0.5); } else this.l.set(0, 0.9, 0.3);
    o.position.set(this.l.x + off[0], this.l.y + off[1], this.l.z + off[2]);
  }
  /** Other clothes, wherever the person stands. */
  dress(look: Look) { redress(this.obj.children[0], look); }
  /** The packed bag is on the back, or it is not. */
  pack(on: boolean) { const b = this.obj.getObjectByName(PACK); if (b) b.visible = on; }
  /** Down on the back, the head this way (radians), or up again. `at` = the middle of the bed; `high` = how high it is. */
  lie(at: { x: number; z: number; turn: number; high: number } | null, now = false) {
    this.down = at ? 1 : 0; if (now) this.flat = this.down; if (!at) return;
    const half = (BODY * this.scale) / 2; this.put(at.x - Math.sin(at.turn) * half, at.z - Math.cos(at.turn) * half, at.turn + Math.PI, at.high); this.held = null;
  }
  private down = 0; private flat = 0;
  /** Hold a movement until the next order (null = stand). */
  hold(m: Move | null) { this.held = m; }
  /** Play a movement for some seconds, then stand again. */
  act(m: Move, seconds: number): Promise<void> { this.once?.done(); this.held = m; return new Promise((done) => { this.once = { until: this.now + seconds, done }; }); }
  /** What an animal does when it stands. */
  dogRest(m: BeastMove) { this.rest = m; }
  /** Happy hops. */
  joy(seconds = 1.4) { this.hopUntil = this.now + seconds; }

  update(dt: number, time: number) {
    this.now = time; if (this.flat !== this.down) { this.flat += Math.sign(this.down - this.flat) * Math.min(dt / 0.9, Math.abs(this.down - this.flat)); }
    if (this.adult) { const k = this.flat * this.flat * (3 - 2 * this.flat); this.obj.children[0].rotation.x = -k * Math.PI / 2; this.obj.children[0].position.y = k * 0.13; }
    let speed = this.drive; if (this.adult) { if (this.arms) this.adult.grasp = this.arms; this.adult.holding = (!!this.load || !!this.arms) && (!this.held || this.held === 'carry'); }
    if (this.path.length) {
      const to = this.path[0], dx = to.x - this.at.x, dz = to.z - this.at.z, d = Math.hypot(dx, dz), last = this.path.length === 1;
      this.gone = Math.min(this.pace, this.gone + dt * this.pace * 4);                       // starts softly
      const v = last ? Math.min(this.gone, Math.max(0.35, d * 4)) : this.gone, go = v * dt;
      if (d > 0.01) this.heading = Math.atan2(dx, dz);
      if (d <= go + 0.02) { this.at.x = to.x; this.at.z = to.z; this.path.shift(); if (!this.path.length) { this.gone = 0; const a = this.arrive; this.arrive = null; a?.(); } }
      else { this.at.x += (dx / d) * go; this.at.z += (dz / d) * go; }
      speed = v;
    }
    if (this.once && time >= this.once.until) { const o = this.once; this.once = null; this.held = null; o.done(); }
    this.obj.rotation.y = easeTurn(this.obj.rotation.y, this.heading, speed ? 10 : 6, dt);
    const hop = time < this.hopUntil ? Math.abs(Math.sin(time * 9)) * 0.09 : 0;
    if (this.adult) {
      if (speed > 0.05 && (!this.held || this.held === 'carry' || this.held === 'push')) this.adult.go(speed / this.scale, time, this.load ? 'walk' : this.held ?? 'walk');
      else this.adult.play(this.held && this.held !== 'carry' && this.held !== 'push' ? this.held : 'idle', time);
      this.adult.pose(time); this.grasp();
    } else if (this.beast) {
      if (speed > 0.05) this.beast.go(speed, time); else this.beast.play(this.rest, time);
      this.beast.pose(time); this.beast.root.position.y = hop;
    }
  }
}
