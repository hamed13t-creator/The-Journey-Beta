/**
 * The crossing, played: a course on paper, and then the whole way at the tiller, past black rocks and through a current
 * that nobody drew. What the boat touches decides how it arrives; every way leads to the same bay.
 */
import { Vector3 } from 'three';
import { h } from '../game/dom';
import type { Look } from '../island/people';
import type { Tale } from '../story/tale';
import { loadPeople } from '../island/people';
import { loadBeasts } from '../island/beasts';
import { heroIs } from '../island/mentor';
import type { Skill, Stage as AgeStage } from '../island/placement';
import { Hud } from '../stage/hud';
import { hear } from '../stage/sound';
import { loadBoat } from '../stage/village';
import { ease } from '../stage/stage';
import { drawCourse, SmallChart } from './chart';
import { aimFor, bearing, BOAT, CHART, clock, compass, CURRENT, gap, HOLD, inStream, miles, PORT, REEFS, sail, touches, track, turnTo, type P, type Sail } from './course';
import { Sea, SQUARE } from './sea';

export interface CrossingCtx { host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; stage: AgeStage; noticed: (s: Skill, ok: boolean) => void; /** What was decided so far, and what is added to it. */ tale: () => Tale; tell: (t: Partial<Tale>) => void }
/** Hours of the sea in one second of play: fast while nothing happens, slower at the tiller. */
const FAST = 0.06, SLOW = 0.036;

export class Crossing {
  readonly hud: Hud; readonly sea: Sea; private closed = false; private push = 0; private s: Sail = { x: 0, y: 0, head: 0, hours: 0 }; private speed = 0; private small: SmallChart | null = null; private legs: P[] = []; private last = 0; private planned = 1; private quiet = 0;
  constructor(private ctx: CrossingCtx) {
    heroIs(ctx.name, ctx.look, ctx.dog); this.hud = new Hud(ctx.host, { steer: (x) => { this.push = x; if (x) this.quiet = 0; }, use: () => { /* nothing to pick up at sea */ } }, ctx.voice, ctx.easy); this.hud.el.classList.add('at-sea'); this.hud.el.querySelector('.cp-knob')!.textContent = '⛵'; this.hud.play(false);
    this.sea = new Sea(ctx.look); this.hud.stage.show(this.sea); const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); };
  }
  end() { if (this.closed) return; this.closed = true; this.hud.destroy(); }
  /** Where the boat is now, for tests. */
  get state() { return { ...this.s, water: this.water, hurt: this.hurt, sunk: this.sunk, best: aimFor([this.s.x, this.s.y], PORT, this.current()) }; }
  private by(a: string, b: string) { return (this.ctx.easy && a) || b; }
  /** The current is weaker near the sandbank in the east: nobody is carried off the chart. */
  private current() { return inStream(this.s.y) ? CURRENT * Math.max(0, Math.min(1, (7.7 - this.s.x) / 0.7)) : 0; }

  /** How far the boat has slid away from the line that was drawn. */
  private beside() { return Math.min(...this.legs.slice(1).map((p, i) => gap(this.legs[i], p, [this.s.x, this.s.y]))); }
  /** How far it is to the edge of the nearest reef (squares). */
  private danger() { return Math.min(...REEFS.map((r) => Math.hypot(r.x - this.s.x, r.y - this.s.y) - r.r)); }

  private tick() {
    const t = performance.now() / 1000, dt = Math.min(0.1, this.last ? t - this.last : 0); this.last = t; if (!this.legs.length) return;
    const s = this.s, cur = this.current(), pace = this.speed * (1 - this.water * 0.45);
    s.head = (s.head + this.push * 46 * dt + 360) % 360; if (this.speed) this.quiet += dt;
    const next = sail(s, dt * pace, cur); next.x = Math.max(0.3, Math.min(CHART.w - 0.3, next.x)); next.y = Math.max(0.5, Math.hypot(next.x - PORT[0], next.y - PORT[1]) > 0.5 ? Math.min(next.y, 7.75) : next.y);      // the shore: the boat slides along it
    this.s = next; if (this.speed) this.rocks(dt); const here: P = [this.s.x, this.s.y];
    const way = track(s.head, cur), port = bearing(here, PORT), good = inStream(s.y) && this.danger() > 0.1 && Math.abs(turnTo(way, port)) < HOLD[this.ctx.stage];
    if (good && !this.sea.good) hear.drop('tin', 0.1);
    Object.assign(this.sea.at, { x: this.s.x, y: this.s.y, head: s.head, track: way, toPort: port, far: Math.hypot(PORT[0] - s.x, PORT[1] - s.y), speed: this.speed ? pace * BOAT * SQUARE : 1.2 }); this.sea.good = good; this.sea.flood = this.water; const p = this.sea.port; if (inStream(s.y)) this.hud.setPins([{ id: 'port', icon: '🏝️', label: 'The island', x: p.x, y: p.y, z: p.z, next: true }]);
    this.sea.dusk = ease(this.sea.dusk, Math.min(1, Math.max(0, (s.hours - this.planned * 0.4) / (this.planned * 0.62))), 0.8, dt); this.small?.move(this.s.x, this.s.y, s.head);
    this.dial.textContent = this.ctx.easy ? '' : this.ctx.stage === 'builder' ? `Bow: ${compass(s.head)}` : `Bow ${String(Math.round(s.head) % 360).padStart(3, '0')}°`;
  }
  /** Knocks against the rocks: the first one makes a hole, every other one makes it bigger. Only a boat full of water sinks. */
  private rocks(dt: number) {
    if (this.hole) this.water = Math.min(1, this.water + dt / (this.ctx.easy ? 60 : 42)); if ((this.safe -= dt) > 0) return;
    const hit = touches(this.s.x, this.s.y, this.s.head); if (!hit) return; const { stone } = hit, away = bearing([stone.x, stone.y], [this.s.x, this.s.y]), a = (away * Math.PI) / 180, far = stone.r + 0.16;
    this.s = { ...this.s, x: stone.x + Math.sin(a) * far, y: stone.y + Math.cos(a) * far, head: (this.s.head + turnTo(this.s.head, away) * (hit.hard ? 0.6 : 0.25) + 360) % 360 }; this.safe = 1.6; this.hurt++; this.sea.jolt = 1; hear.crack(); hear.thud(); hear.splash(); this.hud.word('CRUNCH!', this.sea.hero.obj.getWorldPosition(new Vector3()).setY(2.2), { big: true, ms: 1300 });
    if (!this.hole) this.leak(); else this.water = Math.min(1, this.water + (this.ctx.easy ? 0.2 : 0.3));
  }
  private hole = false; private water = 0; private hurt = 0; private safe = 0; /** How often she went down. */ private sunk = 0;
  /** Water comes in: the player steers, or empties the boat. */
  private leak() {
    this.hole = true; this.water = 0.2; hear.pour(); const m = this.hud.mentor; void m.note('hero', this.by('A hole! Water comes in. Throw it out!', 'We touched a rock, and water comes in. I can steer, or I can empty the boat. Not both at once.'), 4.5);
    const b = h('button.sc-put', { type: 'button', 'data-act': 'bail', onclick: () => { this.water = Math.max(0, this.water - 0.13); this.quiet = 0; hear.splash(); } }, '🪣 Water out!'); this.hud.el.append(b);
  }
  private dial = document.createElement('div');

  async play(): Promise<void> {
    const { hud, ctx } = this, m = hud.mentor, by = this.by.bind(this); let missed = 0;
    hud.air.set({ sea: 0.5, wind: 0.15 }); await hud.dim(true, 10); void hud.dim(false, 900);
    this.legs = await drawCourse(hud.el, { easy: ctx.easy, numbers: ctx.stage === 'engineer' || ctx.stage === 'planner', onMiss: () => { missed++; void m.note('hero', by('Rocks! Go around them.', 'Rocks. The course has to go around them.')); }, onGood: () => m.hide() });
    ctx.noticed('logic', missed < 2); this.planned = miles(this.legs) / BOAT; this.small = new SmallChart(this.legs); hud.side.append(this.small.el); this.dial.className = 'c-dial'; hud.el.append(this.dial);

    /* ---- the player steers from the first second ---- */
    while (await this.steer()) {                              // she sank: back to where the player took the tiller, with the line that was drawn
      if (this.closed) return; this.sunk++; hear.splash(); hud.air.set({ sea: 1, wind: 1 }); m.hide(); await m.say('hero', by('She sinks! No!', 'She fills up, and she goes down. No. Not like this. Not on the first day.'), ['↩ Back to the start']); m.hide(); await hud.dim(true, 900);
    }
    if (this.closed) return; hud.air.set({ sea: 0.7, wind: 0.8 }); m.hide(); hear.thunder(); hear.bark(2); await m.say('hero', by('We are here! But it is late.', `The bay. ${clock(Math.max(0.25, this.s.hours - this.planned))} later than my plan. Behind me the sky is black, and it growls.`), ['▸']); await hud.dim(true, 1200);
  }
  /** The whole way at the tiller, from the first second. True when the boat went down on it. */
  private async steer(): Promise<boolean> {
    const { hud, sea, ctx } = this, m = hud.mentor, by = this.by.bind(this), wait = (s: number) => hud.stage.wait(s);
    this.s = { x: this.legs[0][0], y: this.legs[0][1], head: bearing(this.legs[0], this.legs[1]), hours: 0 }; this.water = this.hurt = this.safe = this.quiet = 0; this.hole = false; sea.dusk = 0;
    hud.air.set({ sea: 1, wind: 0.5, birds: 0.3 }); this.speed = SLOW; hud.play(true); hud.el.classList.add('tiller'); if (this.sunk) void hud.dim(false, 900); void m.note('hero', this.sunk ? by('Again! Far from the rocks.', 'Again. And this time I leave the rocks where they are.') : by('⬅ ➡ I steer! Along my line.', 'The tiller is mine. Along the line that I drew.'), 4);
    const there = () => this.water >= 1 || Math.hypot(this.s.x - PORT[0], this.s.y - PORT[1]) < 0.5; let late = false, seen = false, smile = 0, helped = 0, told = false; const bark = (t: string) => { hear.bark(2); hud.word(t, sea.dog.obj.getWorldPosition(new Vector3()).setY(1.9), { ms: 1200 }); };
    sea.friend.onJump = () => hear.splash();
    while (!there()) {
      await wait(0.2); if (this.closed) return false; const near = this.danger(); this.speed = near < 0.55 || this.s.y > 7.2 ? SLOW : FAST; sea.friend.here = this.s.y > 1.4 && this.s.y < 3.3 && near > 0.4;
      if (!smile && !this.sunk && this.s.y > 1.7) { smile = 1; bark('WOOF!'); void m.note('hero', by('A dolphin! And I am the captain!', "First time alone. Don't tell anybody that I am smiling."), 4); }
      if (near < 0.5 && !seen) { seen = true; bark('WOOF! WOOF!'); void m.note('hero', by('Rocks! Careful!', 'At least the rocks are where they should be. That is the good news. That is also the bad news.'), 5); }
      if (inStream(this.s.y) && !told && this.beside() > 0.35) { told = true; hear.whine(); void this.show(); void m.note('hero', by('I steer to the island, and still it moves away. The whole sea moves!', 'The boat is right. The line is right. So what is moving? ... Oh. All of it.'), 6); this.quiet = 0; }
      if (this.s.y > 6.9 && !late) { late = true; hud.air.set({ sea: 1, wind: 1 }); hear.thunder(); }
      // help comes when nothing gets better: first the dog, then a thought, then two arrows on the water
      if (told && !sea.good && this.quiet > 7 && near > 0.5) {
        const d = turnTo(this.s.head, aimFor([this.s.x, this.s.y], PORT, this.current())), side = d < 0 ? 'left' : 'right'; this.quiet = 0; helped++;
        if (helped === 1) { bark('Woof!'); void m.note('hero', by(`${ctx.dog} looks to the ${side}.`, `${ctx.dog} barks to the ${side}, against the current.`)); } else if (helped === 2) void m.note('hero', by(`More to the ${side}!`, 'If I point at the island, I miss it. So I have to point beside it.')); else { sea.arrows = 1; void m.note('hero', by('The orange arrow must point to the island!', 'White: where the bow points. Orange: where we really go.'), 6); }
      }
    }
    this.speed = 0; hud.play(false); hud.setPins([]); sea.arrows = 0; hud.el.classList.remove('tiller'); this.dial.textContent = ''; hud.el.querySelector('[data-act=bail]')?.remove(); if (this.water >= 1) return true;
    ctx.tell({ boat: this.hole ? 'leak' : 'pier' }); ctx.noticed('number', !this.hole && helped < 3); return false;
  }
  /** The small chart comes near for a moment: two lines where there should be one. */
  private async show() { this.hud.side.classList.add('big'); await this.hud.stage.wait(4); this.hud.side.classList.remove('big'); }
}
/** `onOpen` gets the running crossing, so that the game can close it early. */
export async function crossing(ctx: CrossingCtx, onOpen: (c: Crossing) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts(), loadBoat()]); const c = new Crossing(ctx); onOpen(c); await c.play(); c.end(); }
