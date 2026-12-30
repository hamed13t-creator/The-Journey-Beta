/**
 * The crossing, played from the first second at the tiller. Fair wind, and Grandpa's voice while the player learns to
 * steer; a long part without a word; the wind stops; the storm comes from the west; the third great wave breaks the mast.
 */
import { Vector3 } from 'three';
import type { Look } from '../island/people';
import type { Tale } from '../story/tale';
import { loadPeople } from '../island/people';
import { loadBeasts } from '../island/beasts';
import { heroIs } from '../island/mentor';
import type { Skill, Stage as AgeStage } from '../island/placement';
import { stillness } from '../island/sfx';
import { Cast } from '../stage/cast';
import { Hud, type Pin } from '../stage/hud';
import { hear, ready } from '../stage/sound';
import { loadBoat } from '../stage/village';
import { Sea } from './sea';

export interface CrossingCtx { host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; stage: AgeStage; noticed: (s: Skill, ok: boolean) => void; /** What was decided so far, and what is added to it. */ tale: () => Tale; tell: (t: Tale) => void }
/** Seconds of quiet sailing, and from where the great waves come (degrees). */
const QUIET = 34, WEST = -50;
const near = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

export class Crossing {
  readonly hud: Hud; readonly sea: Sea; private closed = false; private last = 0; private push = 0; private head = 0; /** Where the bow should point now, and how hard something pulls it away (degrees in a second). */ private want = 0; private pull = 0; private speed = 4; private idle = 0; private steering = false; private onKey: () => void = () => {}; private each: (dt: number) => void = () => {};
  constructor(private ctx: CrossingCtx) {
    heroIs(ctx.name, ctx.look); this.hud = new Hud(ctx.host, { steer: (x) => { this.push = x; if (x) { this.idle = 0; this.hud.call(false); } }, use: () => this.onKey() }, ctx.voice, ctx.easy); this.hud.el.classList.add('at-sea', 'tiller'); this.hud.el.querySelector('.cp-knob')!.textContent = '⛵'; this.hud.play(false);
    const s = (this.sea = new Sea(ctx.look)), cast = new Cast(this.hud.mentor, { hero: s.hero }); s.after = (t) => cast.update(t); this.cast = cast;
    this.hud.stage.show(s); const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); }; let jumps = 0; s.friend.onJump = () => { if (jumps++ % 4 === 0) hear.dolphin(0.8); }; s.friend.onDive = () => hear.dive(0.45);
  }
  private cast: Cast;
  end() { if (this.closed) return; this.closed = true; this.hud.destroy(); }
  /** For tests: where the bow points, and where it should. */
  get state() { return { head: this.head, want: this.want, steering: this.steering }; }

  private tick() {
    const t = this.hud.stage.time, dt = near(t - this.last, 0, 0.1), s = this.sea; this.last = t; this.each(dt);
    // the sea turns the bow a little all the time; for a small child the boat finds its way back alone
    const sway = Math.sin(t * 0.43) * 1.6 + Math.sin(t * 0.21) * 1.2, back = (this.want - this.head) * (this.steering && !this.ctx.easy ? 0 : this.steering ? 0.14 : 0.5);
    this.head = near(this.head + ((this.steering ? this.push * 30 : 0) + this.pull + sway + back) * dt, -75, 75); s.head = this.head; s.helm = this.steering ? this.push : 0; s.speed = this.speed; if (!this.steering) return;
    // nobody touches the tiller although the bow points somewhere else: the sign calls, and then the dog
    if (Math.abs(this.head - this.want) < 24) this.idle = 0; else if ((this.idle += dt) > 5) { this.idle = -6; this.hud.call(true); this.bark(1); void this.hud.mentor.note(this.head < this.want ? 'Steer to the right.' : 'Steer to the left.'); }
  }
  private bark(n: number) { hear.bark(n); this.hud.word('Woof!', this.sea.dog.obj.getWorldPosition(new Vector3()).setY(2), { ms: 1000 }); }
  private wait(s: number) { return this.hud.stage.wait(s); }
  /** The player holds the tiller, or does not. */
  private helm(on: boolean) { this.steering = on; this.push = 0; this.idle = 0; this.hud.call(false); this.hud.play(on); }
  /** Something changes slowly: k goes from 0 to 1 in so many seconds. */
  private over(seconds: number, f: (k: number) => void): Promise<void> { return new Promise((done) => { const was = this.each; let k = 0; const mine = (dt: number) => { was(dt); if (k >= 1) return; k = Math.min(1, k + dt / seconds); f(k); if (k >= 1) done(); }; this.each = mine; }); }
  private sign(icon: string, label: string, at: () => Vector3): () => void { let on = true; const show = () => { if (on) { const p = at(), pin: Pin = { id: 'way', icon, label, x: p.x, y: p.y, z: p.z, next: true }; this.hud.setPins([pin]); } }; const was = this.each; this.each = (dt) => { was(dt); show(); }; return () => { on = false; this.hud.setPins([]); }; }
  /** Lightning behind the clouds, and its thunder: late and low while the storm is far (0), at once and loud when it is here (1). */
  private async rumble(near: number) { this.sea.flash = 0.35 + 0.65 * near; await this.wait(1.9 - 1.5 * near); if (!this.closed) hear.thunder(0.6 + 0.4 * near); await this.wait(0.9); if (!this.closed) hear.fright(); }
  private async quiet() { while (this.hud.mentor.talking && !this.closed) await this.wait(0.15); }

  async play(): Promise<void> {
    ready('sail', 'wave', 'bark', 'dolphin', 'splash', 'thunder', 'whine'); await this.hud.dim(true, 10); await this.fair(); if (!this.closed) await this.turn(); if (!this.closed) await this.waves();
  }

  /* ---------------------------------------------------------------- fair wind */
  private async fair() {
    const { hud, sea } = this, m = hud.mentor; hud.air.set({ sea: 0.45, wind: 0.2 }); sea.dog.dogRest('idle'); this.pull = 0; void hud.dim(false, 2200); await this.wait(2.6);
    hud.goal('🧭', 'Keep the boat on course. The island is in the north.'); let off = this.sign('🧭', 'North', () => sea.north); this.helm(true); this.pull = -4.5; await this.wait(3);
    void m.talk('sea-feel'); await this.wait(1); await this.quiet(); this.pull = -1.2;
    // she runs straight as soon as the hand gives a little
    for (let k = 0; k < 1.4 && !this.closed; ) { await this.wait(0.2); k = Math.abs(this.head) < 14 ? k + 0.2 : 0; } this.pull = 0; this.speed = 5; void this.over(3, (k) => { sea.heel = 0.05 + 0.07 * k; }); hear.sail(0.5); void m.talk('sea-now'); await this.wait(1); await this.quiet(); hud.goal(null);

    /* ---- a long part without a word ---- */
    let gone = 0, tap = 6; const was = this.each; this.each = (dt) => { was(dt); if (gone >= 1) return; gone = Math.min(1, gone + (dt / QUIET) * Math.max(0.25, Math.cos((this.head * Math.PI) / 90))); sea.dusk = gone * 0.55; sea.near = near((gone - 0.55) / 0.45, 0, 1) * 0.7; if ((tap -= dt) < 0) { tap = 7 + Math.random() * 6; hear.drop('wood', 0.3, 0, 0.5); } };
    while (gone < 1 && !this.closed) { await this.wait(0.2); sea.friend.here = gone > 0.18 && gone < 0.5; if (gone > 0.62 && !this.seen) { this.seen = true; off(); off = this.sign('🏝️', 'The island', () => sea.north); void m.talk('sea-land'); } }
    await this.quiet(); off();
  }
  private seen = false;

  /* ---------------------------------------------------------------- the wind stops */
  private async turn() {
    const { hud, sea } = this, m = hud.mentor; this.helm(false); hud.goal(null); hud.air.set({ sea: 0.12 }, 2.5); void this.over(2.6, (k) => { sea.wind = 0.8 - 0.72 * k; sea.heel = 0.12 * (1 - k); sea.rise = 0.5 - 0.3 * k; this.speed = 5 * (1 - k) ** 2; });
    sea.shot = { dist: 7.6, up: 2.5, side: 1.6, look: 1.9, turn: -0.35 }; await this.wait(1.8); hear.sail(0.35); await this.wait(1.4); stillness(3, 0.6); void this.over(24, (k) => { sea.front = 0.035 + 0.4 * k * k; sea.strip = Math.min(1, k * 3); sea.dusk = 0.55 + k * 0.25; }); await this.wait(1.2); void this.rumble(0); await this.wait(2.6);
    hear.whine(); sea.shot = { dist: 7.4, up: 2.3, side: -1.6, look: 1.9, turn: -0.82 }; await this.wait(2.4); this.cast.stare.set('hero', new Vector3(-60, 6, -30)); void this.rumble(0.3); await this.wait(2.4);
    await m.talk('sky-wind', (line) => { if (line === 0) this.cast.stare.set('hero', new Vector3(0, 9, -8)); if (line === 1) this.cast.stare.set('hero', new Vector3(-60, 6, -30)); if (line === 3) sea.hero.adult!.brows = -0.8; }); hear.hiss(); void this.rumble(0.5); await this.wait(1.6);

    /* ---- three pulls at the rope ---- */
    this.cast.stare.delete('hero'); sea.shot = { dist: 6.4, up: 2.4, side: 1.8, look: 2, turn: -0.3 }; hud.goal('🪢', 'Make the sail small, before the wind comes.'); sea.hero.put(-0.08, -0.75, 0, 0.12); sea.hero.hold('idle'); await this.wait(0.8); void hud.air.set({ sea: 0.15, wind: 0.15 }, 8);
    for (let n = 0; n < 3 && !this.closed; n++) {
      await this.key('reef', '🪢', 'Pull the rope', new Vector3(0, 2.1, 0.4)); sea.hero.hold('haul'); hear.rope(); hear.sail(0.5); hear.puff(0.5); await this.over(1, (k) => sea.boat.reef((n + k * k * (3 - 2 * k)) / 3)); sea.hero.hold('idle'); if (n === 1) void this.rumble(0.7); await this.wait(0.25);
    }
    hud.goal(null); sea.hero.put(-0.28, -1.5, 0, 0.12); sea.hero.hold('steer'); await this.wait(0.6);
    // and now it comes back, from the west, and it is cold
    hear.cold(); hear.sail(1); hud.air.set({ storm: 0.35, wind: 0.6, sea: 0.4 }, 4); sea.shot = { dist: 9, up: 3.2, side: 0.6, look: 1.7, turn: -0.5 }; sea.hero.adult!.brows = -0.5; this.pull = 3; this.want = 0;
    await this.over(8, (k) => { sea.wind = 0.1 + 0.8 * Math.min(1, k * 3); sea.heel = 0.2 * Math.min(1, k * 3); this.speed = 2 + k * 2; sea.storm = k; sea.rise = 0.2 + 1.6 * k; sea.wet = near(k * 2 - 0.6, 0, 1); sea.strip = 1 - near(k * 1.5 - 0.3, 0, 1); }); this.pull = 0; void this.rumble(1);
  }
  /** One big button for the hands. Who does nothing is called. */
  private key(id: string, icon: string, label: string, at: Vector3): Promise<void> {
    const pin: Pin = { id, icon, label, x: at.x, y: at.y, z: at.z, next: true }; this.hud.canWalk = false; this.hud.play(true); this.hud.setPins([pin]); this.hud.setNear(pin); let shown = true; void this.wait(9).then(() => { if (shown) { this.hud.call(true); this.bark(1); } });
    return new Promise((done) => { this.onKey = () => { shown = false; this.onKey = () => {}; this.hud.call(false); this.hud.setPins([]); this.hud.play(false); this.hud.canWalk = true; done(); }; });
  }

  /* ---------------------------------------------------------------- three waves */
  private async waves() {
    const { hud, sea } = this, me = sea.hero.adult!, w = sea.swell; hud.goal('🌊', 'Turn the bow into the big waves.'); this.helm(true); this.want = WEST; w.dir = (WEST * Math.PI) / 180; w.far = 60; sea.shot = { dist: 9.4, up: 3.6, side: 0.4, look: 1.4, turn: -0.62 }; const off = this.sign('🌊', 'The big wave', () => sea.crest);
    for (const [n, high] of [1.3, 2, 3.1].entries()) {
      if (this.closed) return; w.high = 0; w.far = 58; hear.swell(); this.pull = n ? 7 : 3; const last = n === 2; let hit = false;
      const roll = this.over(last ? 6.4 : 7.4, (k) => { w.far = 58 - k * 86; w.high = high * near(k * 4, 0, 1) * near((1 - k) * 5, 0, 1); if (!hit && w.far < 1.5) { hit = true; if (!last) this.blow(high); } });
      if (last) { while (w.far > 20 && !this.closed) await this.wait(0.05); off(); this.helm(false); this.want = WEST; hud.goal(null); sea.hero.hold('brace'); me.brows = -1; sea.shot = { dist: 6.8, up: 2.6, side: 0.9, look: 1.5, turn: -0.5 }; hear.bark(2); while (w.far > 2.2 && !this.closed) await this.wait(0.03); await this.great(); return; }
      while (w.far > 11 && !this.closed) await this.wait(0.05); sea.hero.hold('brace'); await roll; sea.hero.hold('steer'); await this.wait(0.7);
    }
  }
  /** A wave is here. With the bow in it she climbs over; from the side it throws her about. */
  private blow(high: number) {
    const { sea } = this, good = Math.abs(this.head - WEST) < (this.ctx.easy ? 40 : 26); hear.wave(good ? 0.5 : 0.95); sea.burst(good ? 14 : 34); sea.jolt = good ? 0.25 : 1; this.ctx.noticed('logic', good); if (good) return; sea.flood = Math.min(0.5, sea.flood + 0.1 * high); hear.thud(); this.head += 14;
  }
  /** The third one: the hat, the mast, and then for one second nothing. */
  private async great() {
    const { hud, sea } = this, me = sea.hero.adult!; hear.wave(1.2); sea.burst(60); sea.jolt = 1.3; sea.flood = 0.5; hear.thud(); this.head = WEST + 30; sea.takeCap(); await this.wait(0.35); hear.crack(); void this.over(0.9, (k) => sea.snap(k * k)); await this.wait(0.75); sea.jolt = 0.9; sea.burst(30);
    hud.air.set({}, 0.2); stillness(1.1, 0.04); this.speed = 1; sea.wind = 0; sea.heel = 0.02; sea.hero.hold('grab'); this.cast.stare.set('hero', new Vector3(7, 2, 4)); await this.wait(1.6);
    hud.air.set({ storm: 0.6, wind: 0.4, sea: 0.4 }, 2.5); void this.over(3, (k) => { sea.rise = 1.8 - 0.9 * k; sea.flood = 0.5 - 0.2 * k; }); this.want = -15; await this.wait(2.4); sea.dog.put(0.3, -0.5, Math.PI - 0.35, 0.13); sea.shot = { dist: 4, up: 1.75, side: 0.5, look: 0.95, turn: 2.35 }; sea.cut(); this.cast.stare.set('hero', sea.dog.obj.getWorldPosition(new Vector3()).setY(0.8)); sea.hero.hold('steer'); hear.whine(); me.puffed = 1; hear.puff(0.8); await this.wait(1.6); await hud.mentor.talk('sky-stay'); await this.wait(0.8); await hud.dim(true, 1800);
  }
}
/** `onOpen` gets the running crossing, so that the game can close it early. */
export async function crossing(ctx: CrossingCtx, onOpen: (c: Crossing) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts(), loadBoat()]); const c = new Crossing(ctx); onOpen(c); await c.play(); c.end(); }
