/**
 * The soup at home, and the next morning in the harbour, told on pages of a comic: pictures that come alive one after the other.
 * The talks go on by themselves; a tap turns the page faster.
 */
import { h } from '../game/dom';
import { loadBeasts } from '../island/beasts';
import { loadPeople, type Look } from '../island/people';
import { heroIs, Mentor, nameOf, wait } from '../island/mentor';
import { sfx } from '../island/sfx';
import { Ambience, hear, type Bed } from '../stage/sound';
import { SCRIPT, type Talk } from '../story/script';
import { Ink } from './ink';
import { HARBOUR, PICTURES, type Picture } from './pictures';

export interface FavourCtx { host: HTMLElement; look: Look; name: string; voice: boolean; easy: boolean }
/** One picture: who talks in it (nobody = only look), where the words hang, and a list that lies on it. */
interface Panel { talk?: Talk; at?: string; /** The hero stands on the right side of it. */ me?: true; list?: [icon: string, name: string][]; /** What is heard now and then. */ often?: () => void; begins?: () => void }
const spoon = () => { if (Math.random() < 0.5) hear.drop('tin', 0.3, 0, 0.5); else hear.tick(); };
const SOUP: Panel[] = [
  { talk: 'soup-roof', at: 'tl', me: true, often: spoon },
  { talk: 'soup-box', at: 'bl', often: spoon, list: [['🌿', "Amira's plant notebook"], ['⚙️', "Adam's engineering book"], ['🖼️', 'The photo album'], ['📒', 'The recipe book'], ['🔒', 'The iron box']] },
  { talk: 'soup-howl', at: 'tl', often: spoon }, { talk: 'soup-why', at: 'tl' }, { talk: 'soup-letter', at: 'bc', often: () => hear.tick() },
];
/** Sunrise in the harbour. The family has packed the bag. */
const PIER: Panel[] = [
  { talk: 'pier-lantern', at: 'bl', me: true, begins: () => hear.bark(1), list: [['🥖', 'Bread and cheese'], ['🍶', 'Water'], ['🩹', 'Bandages'], ['✏️', 'Paper and pencils'], ['🪢', 'Rope'], ['🔥', 'Matches'], ['📻', 'Radio']] },
  { talk: 'pier-light', at: 'tl' }, { begins: () => hear.splash() },
];

export class Favour {
  private el: HTMLElement; readonly mentor = new Mentor(); readonly air = new Ambience(); private ink = new Ink(); private raf = 0; private now: { pic: Picture; to: HTMLCanvasElement; t: number } | null = null; private last = 0; private closed = false; private next: (() => void) | null = null; private open: Picture[] = []; private often: (() => void) | undefined; private beat = 0;
  constructor(private ctx: FavourCtx, private page: Panel[], private pictures: typeof PICTURES, air: Partial<Record<Bed, number>>) {
    heroIs(ctx.name, ctx.look); this.mentor.voice = ctx.voice; this.mentor.radio = false; this.air.set(air); this.beat = window.setInterval(() => this.often?.(), 1000);
    this.el = h('div.comic' + (ctx.easy ? '.easy' : ''), { onclick: () => this.next?.() }, h(`div.comic-page${page.length < 5 ? '.pier' : ''}`, ...page.map((_, i) => h(`div.comic-box.b${i + 1}`, h('canvas')))), h('div.comic-go', h('button.mt-btn.go', { type: 'button', 'data-act': 'next', 'aria-label': 'Go on' }, '▸'))); ctx.host.append(this.el);
  }
  end() { if (this.closed) return; this.closed = true; clearInterval(this.beat); cancelAnimationFrame(this.raf); this.mentor.hush(); this.air.destroy(); for (const p of this.open) p.dispose(); this.ink.dispose(); this.el.remove(); }
  /** The picture that lives now is drawn twelve times a second, as in hand-made animation. */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); if (!this.now || n - this.last < 80) return; const dt = this.last ? Math.min(0.12, (n - this.last) / 1000) : 0.08; this.last = n; this.now.t += dt; this.now.pic.tick(dt, this.now.t); this.ink.draw(this.now.to, this.now.pic.scene, this.now.pic.camera, this.now.pic.style, this.now.t);
  };
  /** Until this is over, or the player taps. */
  private until(over: Promise<void>): Promise<void> { return new Promise((done) => { this.next = () => { this.next = null; sfx.tap(); done(); }; void over.then(done); }); }
  async play(): Promise<void> {
    const boxes = [...this.el.querySelectorAll<HTMLElement>('.comic-box')]; this.raf = requestAnimationFrame(this.frame);
    for (const [i, { talk, at = 'tl', me, list, often, begins }] of this.page.entries()) {
      const box = boxes[i], pic = this.pictures[i](this.ctx.look); this.open.push(pic); this.now = { pic, to: box.querySelector('canvas')!, t: 0 }; box.classList.add('on'); boxes.forEach((b, k) => b.classList.toggle('live', k === i)); hear.paper(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); this.often = often; begins?.();
      if (list) box.append(h('ul.comic-list', ...list.map(([e, t], k) => h('li', { style: { animationDelay: `${k * 0.28}s` } }, h('span', e), t)))); await this.until(wait(talk ? 900 : 4500));
      for (const [who, text] of talk ? SCRIPT[talk] : []) { if (this.closed) return; box.querySelector('.says')?.remove(); box.append(h(`div.says.${at}${me && who === 'hero' ? '.mine' : ''}`, h('b', nameOf(who)), text)); await this.until(this.mentor.speak(who, text).then(() => wait(450))); }
      this.mentor.hush(); if (i < this.page.length - 1) { this.now = null; pic.dispose(); this.open.splice(this.open.indexOf(pic), 1); box.querySelector('.says')?.remove(); }
    }
    this.el.classList.add('off'); hear.paper(); await wait(500);
  }
}
/** `onOpen` gets the running page, so that the game can close it early. */
type Opened = (f: Favour) => void;
const show = async (f: () => Favour, onOpen: Opened) => { await Promise.all([loadPeople(), loadBeasts()]); const p = f(); onOpen(p); await p.play(); p.end(); };
export const favour = (ctx: FavourCtx, onOpen: Opened = () => {}) => show(() => new Favour(ctx, SOUP, PICTURES, { rain: 0.35, fire: 0.3 }), onOpen);
export const harbour = (ctx: FavourCtx, onOpen: Opened = () => {}) => show(() => new Favour(ctx, PIER, HARBOUR, { harbour: 0.8 }), onOpen);
