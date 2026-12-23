/**
 * The favour, told on one page of a comic: five pictures that come alive one after the other. The player turns them
 * with a tap, and it is the player who says yes.
 */
import { h } from '../game/dom';
import { loadBeasts } from '../island/beasts';
import { loadPeople, type Look } from '../island/people';
import { heroIs, Mentor, type Who } from '../island/mentor';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { Ink } from './ink';
import { PICTURES, type Picture } from './pictures';

export interface FavourCtx { host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean }
interface Beat { who: Who | null; text: [string, string]; at: string; shout?: boolean; list?: boolean; word?: string; choice?: string; sound?: () => void }
const LISTED: [string, string][] = [['🌿', "Mira's plant notebook"], ['⚙️', "Tamo's engineering book"], ['🖼️', 'The photo album'], ['📒', 'The recipe book'], ['✨', 'The star ball']];
/** The words, picture by picture ({dog} is the name of the dog). `at` says where the bubble hangs. */
const PAGE: Beat[][] = [
  [{ who: 'tamo', at: 'tl', text: ['You are here! We need a little help.', 'Good, you are both here! We have a small favour to ask.'] }],
  [{ who: 'mira', at: 'bl', text: ['Sail to our old island. Please bring us five things.', 'Sail to our old island. A few of our things are still in the house, and we miss them.'] }, { who: 'mira', at: 'bl', list: true, text: ['The star ball is full of little mirrors!', 'The star ball hung in the children\'s room. A ball full of little mirrors, you cannot miss it.'] }],
  [{ who: 'cousin', at: 'tr', shout: true, text: ['No! That island is HAUNTED!', 'THAT island? Never. It is HAUNTED!'], sound: () => { hear.thunder(); } }],
  [{ who: 'hero', at: 'tl', choice: 'I\'ll go!', text: ['I\'ll go! And {dog} comes too.', 'I\'ll go. I just finished navigation school, what could go wrong? {dog}, are you coming?'], word: 'WOOF!', sound: () => hear.bark(2) }],
  [{ who: null, at: 'bc', text: ['They look at each other. They smile.', 'They look at each other, they smile, and they say nothing more.'] }],
];

export class Favour {
  private el: HTMLElement; private mentor = new Mentor(); private ink = new Ink(); private raf = 0; private now: { pic: Picture; to: HTMLCanvasElement; t: number } | null = null; private last = 0; private closed = false; private next: (() => void) | null = null; private open: Picture[] = [];
  constructor(private ctx: FavourCtx) {
    heroIs(ctx.name, ctx.look); this.mentor.voice = ctx.voice;
    this.el = h('div.comic' + (ctx.easy ? '.easy' : ''), { onclick: (e: Event) => { if (!(e.target as HTMLElement).closest('button')) this.next?.(); } }, h('div.comic-page', ...PAGE.map((_, i) => h(`div.comic-box.b${i + 1}`, h('canvas')))), h('div.comic-go', h('button.mt-btn.go', { type: 'button', 'data-act': 'next', onclick: () => this.next?.() }, '▸'))); ctx.host.append(this.el);
  }
  end() { if (this.closed) return; this.closed = true; cancelAnimationFrame(this.raf); this.mentor.hush(); for (const p of this.open) p.dispose(); this.ink.dispose(); this.el.remove(); }
  /** The picture that lives now is drawn twelve times a second, as in hand-made animation. */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); if (!this.now || n - this.last < 80) return; const dt = this.last ? Math.min(0.12, (n - this.last) / 1000) : 0.08; this.last = n; this.now.t += dt; this.now.pic.tick(dt, this.now.t); this.ink.draw(this.now.to, this.now.pic.scene, this.now.pic.camera, this.now.pic.style, this.now.t);
  };
  private tap(): Promise<void> { return new Promise((done) => { this.next = () => { this.next = null; sfx.tap(); done(); }; }); }
  async play(): Promise<void> {
    const boxes = [...this.el.querySelectorAll<HTMLElement>('.comic-box')], go = this.el.querySelector<HTMLElement>('.comic-go')!, say = (b: Beat) => (this.ctx.easy ? b.text[0] : b.text[1]).replaceAll('{dog}', this.ctx.dog); this.raf = requestAnimationFrame(this.frame);
    for (let i = 0; i < PAGE.length; i++) {
      const box = boxes[i], pic = PICTURES[i](this.ctx.look); this.open.push(pic); this.now = { pic, to: box.querySelector('canvas')!, t: 0 }; box.classList.add('on'); boxes.forEach((b, k) => b.classList.toggle('live', k === i)); hear.paper(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      for (const b of PAGE[i]) {
        if (b.choice) { go.hidden = true; await new Promise<void>((done) => { const c = h('button.comic-choice', { type: 'button', 'data-act': 'yes', onclick: () => { sfx.right(); c.remove(); done(); } }, b.choice!); setTimeout(() => box.append(c), 500); }); go.hidden = false; }
        box.querySelectorAll('.says').forEach((x) => x.classList.add('old')); if (b.list) box.append(h('ul.comic-list', ...LISTED.map(([e, t], k) => h('li', { style: { animationDelay: `${k * 0.28}s` } }, h('span', e), t))));
        const text = say(b); box.append(h(`div.says.${b.at}${b.shout ? '.shout' : ''}${b.who ? '' : '.told'}`, text)); b.sound?.(); if (b.word) box.append(h('div.comic-word', b.word)); if (b.who) this.mentor.speak(text, b.who); else this.mentor.hush();
        await this.tap();
      }
      if (i < PAGE.length - 1) { this.now = null; pic.dispose(); this.open.splice(this.open.indexOf(pic), 1); }
    }
    this.el.classList.add('off'); hear.paper(); await new Promise((r) => setTimeout(r, 500));
  }
}
/** `onOpen` gets the running page, so that the game can close it early. */
export async function favour(ctx: FavourCtx, onOpen: (f: Favour) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts()]); const f = new Favour(ctx); onOpen(f); await f.play(); f.end(); }
