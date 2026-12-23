/**
 * The crossing, played: a perfect course on paper, a current that nobody drew, and the last stretch, which the player
 * wins by turning the boat against the sea. The numbers come after. Nobody can fail: the current only costs time.
 */
import type { Look } from '../island/people';
import { loadPeople } from '../island/people';
import { loadBeasts } from '../island/beasts';
import { heroIs } from '../island/mentor';
import type { Skill, Stage as AgeStage } from '../island/placement';
import { sfx } from '../island/sfx';
import { Hud } from '../stage/hud';
import { hear } from '../stage/sound';
import { ease } from '../stage/stage';
import { drawCourse, SmallChart } from './chart';
import { aimFor, bearing, BOAT, clock, compass, CURRENT, HOLD, inStream, miles, PORT, sail, STREAM_Y, track, turnTo, type P, type Sail } from './course';
import { Sea } from './sea';

export interface CrossingCtx { host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; stage: AgeStage; noticed: (s: Skill, ok: boolean) => void }
/** Hours of the sea in one second of play: fast while nothing happens, slower at the tiller. */
const FAST = 0.105, SLOW = 0.03;

export class Crossing {
  readonly hud: Hud; readonly sea: Sea; private closed = false; private push = 0; private s: Sail = { x: 0, y: 0, head: 0, hours: 0 }; private speed = 0; private small: SmallChart | null = null; private mode: 'auto' | 'steer' = 'auto'; private legs: P[] = []; private leg = 1; private held = 0; private last = 0; private planned = 1; private wait: { when: () => boolean; done: () => void }[] = []; private quiet = 0;
  constructor(private ctx: CrossingCtx) {
    heroIs(ctx.name, ctx.look); this.hud = new Hud(ctx.host, { steer: (x) => { this.push = x; if (x) this.quiet = 0; }, use: () => { /* nothing to pick up at sea */ } }, ctx.voice, ctx.easy); this.hud.el.classList.add('at-sea'); this.hud.el.querySelector('.cp-knob')!.textContent = '⛵'; this.hud.play(false);
    this.sea = new Sea(ctx.look); this.hud.stage.show(this.sea); const paint = this.hud.stage.onFrame; this.hud.stage.onFrame = () => { this.tick(); paint(); };
  }
  end() { if (this.closed) return; this.closed = true; this.hud.destroy(); }
  /** Where the boat is now, for tests. */
  get state() { return { ...this.s, mode: this.mode, held: this.held, best: aimFor([this.s.x, this.s.y], PORT, this.current()) }; }
  private by(a: string, b: string) { return (this.ctx.easy && a) || b; }
  private when(f: () => boolean) { return new Promise<void>((done) => this.wait.push({ when: f, done })); }
  /** The current is weaker near the sandbank in the east: nobody is carried off the chart. */
  private current() { return inStream(this.s.y) ? CURRENT * Math.max(0, Math.min(1, (7.7 - this.s.x) / 0.7)) : 0; }

  /** The boat has reached the end of this leg of the course (or gone past it). */
  private passed([x, y]: P): boolean { const a = this.legs[this.leg - 1], b = this.legs[this.leg], dx = b[0] - a[0], dy = b[1] - a[1]; return (x - a[0]) * dx + (y - a[1]) * dy >= dx * dx + dy * dy; }

  private tick() {
    const t = performance.now() / 1000, dt = Math.min(0.1, this.last ? t - this.last : 0); this.last = t; if (!this.legs.length) return;
    const s = this.s, cur = this.current(), here: P = [s.x, s.y];
    if (this.mode === 'auto') { const to = this.legs[this.leg]; s.head += turnTo(s.head, bearing(this.legs[this.leg - 1], to)) * Math.min(1, dt * 1.6); if (this.speed && this.leg < this.legs.length - 1 && this.passed(here)) this.leg++; }
    else { s.head = (s.head + this.push * 46 * dt + 360) % 360; this.quiet += dt; }
    const next = sail(s, dt * this.speed, cur); if (this.mode === 'steer' && next.y > 7.75 && Math.hypot(next.x - PORT[0], next.y - PORT[1]) > 0.5) next.y = Math.min(next.y, 7.75); this.s = next;      // the shore: the boat slides along it
    const way = track(s.head, cur), port = bearing(here, PORT), off = Math.abs(turnTo(way, port)), good = this.mode === 'steer' && off < HOLD[this.ctx.stage];
    if (good && !this.sea.good) hear.drop('tin', 0.1); this.held = good ? this.held + dt : Math.max(0, this.held - dt * 0.5);
    Object.assign(this.sea.at, { x: s.x, y: s.y, head: s.head, track: way, toPort: port, far: Math.hypot(PORT[0] - s.x, PORT[1] - s.y), speed: this.speed ? 3.4 + this.speed * 26 : 1.2 }); this.sea.good = good; if (this.mode === 'steer') { const p = this.sea.port; this.hud.setPins([{ id: 'port', icon: '⚓', label: 'The port', x: p.x, y: p.y, z: p.z, next: true }]); }
    this.sea.dusk = ease(this.sea.dusk, Math.min(1, Math.max(0, (s.hours - this.planned * 0.4) / (this.planned * 0.62))), 0.8, dt); this.small?.move(s.x, s.y, s.head);
    if (this.mode === 'steer') this.dial.textContent = this.ctx.easy ? '' : this.ctx.stage === 'builder' ? `Bow: ${compass(s.head)}` : `Bow ${String(Math.round(s.head) % 360).padStart(3, '0')}°  ·  real way ${String(Math.round(way) % 360).padStart(3, '0')}°`;
    for (const w of this.wait.slice()) if (w.when()) { this.wait.splice(this.wait.indexOf(w), 1); w.done(); }
  }
  private dial = document.createElement('div');

  async play(): Promise<void> {
    const { hud, sea, ctx } = this, m = hud.mentor, by = this.by.bind(this), say = (a: string, b: string, btn = '▸') => m.say('hero', by(a, b), [btn]); let missed = 0;
    hud.air.set({ sea: 0.5, wind: 0.15 }); await hud.dim(true, 10); void hud.dim(false, 900);
    this.legs = await drawCourse(hud.el, { easy: ctx.easy, numbers: ctx.stage === 'engineer' || ctx.stage === 'planner', onMiss: () => { missed++; void m.note('hero', by('Rocks! Go around them.', 'Rocks under the water. The course has to go around them.')); }, onGood: () => m.hide() });
    ctx.noticed('logic', missed < 2); this.s = { x: this.legs[0][0], y: this.legs[0][1], head: bearing(this.legs[0], this.legs[1]), hours: 0 }; this.planned = miles(this.legs) / BOAT; this.small = new SmallChart(this.legs); hud.side.append(this.small.el); this.dial.className = 'c-dial'; hud.el.append(this.dial);
    hud.air.set({ sea: 1, wind: 0.5 }); Object.assign(sea.shot, { dist: 6.2, up: 2.6, side: 2.6, look: 1.3 }); this.speed = 0.012; await hud.stage.wait(1.2); hear.bark();
    await say('A perfect line! I am good at this.', 'Not one mistake. Four years of navigation school, and full marks for every course on paper.');
    Object.assign(sea.shot, { dist: 11, up: 4.6, side: 1.2, look: 1.5 }); this.speed = FAST; void m.note('hero', by('Now we follow my line.', `Now I only hold the course. We arrive in ${clock(this.planned)}.`), 4);
    // the last leg lies in the current; a side wall of time keeps strange courses short
    await this.when(() => this.s.y > STREAM_Y + 0.95); this.speed = 0.02; hear.whine(); hud.word('?!', sea.hero.obj.getWorldPosition(sea.hero.at.clone()).setY(2.3), { big: true, ms: 1300 }); await hud.stage.wait(0.7);
    await say('Oh? The island moves away!', 'Strange. The bow points right at the port, but the island slides to the left. And look at the chart!');
    hud.side.classList.add('big'); this.speed = FAST * 0.6; await hud.stage.wait(2.6); hud.side.classList.remove('big');
    await say('The sea pushes us!', ctx.stage === 'helper' || ctx.stage === 'builder' ? 'The water itself is moving! It pushes us 1 square for every 2 squares that we sail.' : 'A current. The whole sea is moving east, and it takes us along. No chart told me that.');
    this.speed = FAST * 0.7; await this.when(() => this.s.y > 7 || this.s.x > 7.1); this.speed = 0; hear.rope();
    await say('It gets dark, and we are on the wrong side. I must steer!', 'Late, nearly dark, and on the wrong side of the port. Pointing at it does not bring us there. So where do I point?', '⛵ Take the tiller');
    // the player's turn: turn the bow until the real way leads to the port
    this.mode = 'steer'; this.speed = SLOW * 0.6; hud.play(true); hud.el.classList.add('tiller'); const from = this.s.hours; let helped = 0; void sea; const grow = async () => { for (let i = 0; i <= 10; i++) { sea.arrows = i / 10; await hud.stage.wait(0.06); } }; void grow();
    void m.note('hero', by('⬅ ➡ Turn the boat. The orange arrow must point to the port!', 'White: where the bow points. Orange: where we really go.'), 6);
    const near = this.when(() => Math.hypot(this.s.x - PORT[0], this.s.y - PORT[1]) < 0.5 || (this.held > 1.2 && Math.hypot(this.s.x - PORT[0], this.s.y - PORT[1]) < 0.75)); let there = false; void near.then(() => { there = true; });
    while (!there) {                                              // help comes when nothing changes: first the dog, then a thought, then the radio
      await hud.stage.wait(0.25); const d = turnTo(this.s.head, aimFor([this.s.x, this.s.y], PORT, this.current())); this.speed = this.sea.good ? SLOW : SLOW * 0.6;
      if (this.sea.good && helped < 9) { helped = 9; sfx.right(); void m.note('hero', by('Yes! Now hold it like this.', 'There! The bow points at the empty sea, and we go straight to the port. Hold it.')); }
      if (!this.sea.good && this.quiet > 6 && helped < 3) { helped++; this.quiet = 0; if (helped === 1) { hear.bark(2); void m.note('hero', by(`${ctx.dog} looks to the ${d < 0 ? 'left' : 'right'}.`, `${ctx.dog} barks to the ${d < 0 ? 'left' : 'right'}, against the current.`)); } else if (helped === 2) void m.note('hero', by(`Turn more ${d < 0 ? 'left ⬅' : 'right ➡'}`, 'The sea pushes east. So I have to point more to the west than I want to go.')); else void m.note('tamo', 'Do not look at where you point. Look at where you go!'); }
      if (this.quiet > 9 && !this.sea.good && helped === 3) this.quiet = 0, helped = 0;
    }
    ctx.noticed('number', helped === 9 && this.s.hours - from < 1.6); this.speed = 0; this.mode = 'auto'; this.legs = [[this.s.x, this.s.y], PORT]; this.leg = 1; hud.play(false); hud.setPins([]); sea.arrows = 0; hud.el.classList.remove('tiller'); this.dial.textContent = '';
    hud.air.set({ sea: 0.6, wind: 0.6, rain: 0.25 }); Object.assign(sea.shot, { dist: 6, up: 2.4, side: 2.8, look: 1.3 }); sfx.badge(); hear.bark(2); await hud.stage.wait(1.2);
    const late = Math.max(0.25, this.s.hours - this.planned), aim = Math.round(Math.abs(turnTo(bearing([6, 5], [6, 8]), aimFor([6, 5], [6, 8]))));
    if (ctx.stage === 'builder') await say('', 'We sail 2 squares, the sea pushes us 1. So we have to aim 1 square to the side for every 2 squares. Now it is easy!');
    if (ctx.stage === 'engineer' || ctx.stage === 'planner') await say('', `We make ${BOAT} knots, the current ${CURRENT}. To go straight north here, the bow has to point ${aim} degrees into the current${ctx.stage === 'planner' ? `, because the sine of ${aim}° is ${CURRENT} divided by ${BOAT}` : ''}. And we are ${clock(late)} late.`);
    await say('My line was right. But the sea did not know my line!', 'My course was right. It was not enough. The paper was still, and the sea is not.');
    await hud.dim(true, 1400);
  }
}
/** `onOpen` gets the running crossing, so that the game can close it early. */
export async function crossing(ctx: CrossingCtx, onOpen: (c: Crossing) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts()]); const c = new Crossing(ctx); onOpen(c); await c.play(); c.end(); }
