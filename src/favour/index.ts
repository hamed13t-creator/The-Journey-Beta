/**
 * The favour, and the next morning in the harbour, told on pages of a comic: pictures that come alive one after the other.
 * The player turns them with a tap, and it is the player who says yes.
 */
import { h } from '../game/dom';
import { loadBeasts } from '../island/beasts';
import { loadPeople, type Look } from '../island/people';
import { heroIs, Mentor, type Who } from '../island/mentor';
import { sfx } from '../island/sfx';
import { hear } from '../stage/sound';
import { Ink } from './ink';
import { note, type Tale } from '../story/tale';
import { HARBOUR, PICTURES, type Picture } from './pictures';

export { packing } from './packing';

export interface FavourCtx { host: HTMLElement; look: Look; name: string; dog: string; voice: boolean; easy: boolean; tale: () => Tale; tell: (t: Partial<Tale>) => void }
interface Beat { who: Who | null; text: [string, string]; /** What is said when no lantern was packed. */ dark?: [string, string]; at: string; shout?: boolean; list?: boolean; word?: string; /** The player says it. The second button asks first, and gets no answer. */ choice?: [go: string, ask?: string]; sound?: () => void }
const LISTED: [string, string][] = [['🌿', "Amira's plant notebook"], ['⚙️', "Adam's engineering book"], ['🖼️', 'The photo album'], ['📒', 'The recipe book'], ['🔒', 'The iron box']];
/** The words, picture by picture ({dog} is the name of the dog). `at` says where the bubble hangs. */
const PAGE: Beat[][] = [
  [{ who: 'tamo', at: 'tl', text: ['Our old house has stood empty for eleven winters.', 'Eleven winters that house has stood empty. One more, and the roof comes down on everything we wrote.'] }, { who: 'tamo', at: 'tl', text: ['I would go. But my knees said no.', 'I would go myself. I have asked my knees. They voted against it.'] },
    { who: 'tamo', at: 'tl', text: ['And now somebody has written to us about the old pap...', 'And now that somebody has written to us about the old pap...'] }, { who: 'mira', at: 'tl', text: ['Adam. Bread?', 'Adam. Bread?'] }],
  [{ who: 'mira', at: 'bl', list: true, text: ['Four books. And the iron box. Bring it home closed!', 'Four books. Thirty years of our life. And the iron box. Bring it home closed.'] }, { who: 'hero', at: 'bl', text: ['What is in the box?', 'What is in the box?'] }, { who: 'mira', at: 'bl', text: ['Eat your soup.', 'Eat your soup.'] }],
  [{ who: 'cousin', at: 'tr', shout: true, text: ['No! That island is HAUNTED!', "Don't look at me! That island is HAUNTED. I heard it!"], sound: () => { hear.thunder(); } }],
  [{ who: 'hero', at: 'tl', choice: ["I'll go!", 'Who has written to you?'], text: ["I'll go! And {dog} comes too.", "I'll go. There in the morning, home for dinner. I have full marks in this."], word: 'WOOF!', sound: () => hear.bark(2) }],
  [{ who: 'tamo', at: 'bc', text: ['Full marks! The sea will like that, Captain.', 'Full marks! Then the sea will be very impressed, Captain.'] }, { who: 'mira', at: 'bc', text: ['Take your pencils! Nobody draws like you.', 'And take your pencils. You look at a thing once, and then it is on paper. Nobody else in this family can do that.'] }],
];
/** Sunrise in the harbour. */
const PIER: Beat[][] = [
  [{ who: 'cousin', at: 'tl', text: ['It howls at night.', 'It howls at night. Everybody said it was the wind.'], sound: () => hear.bark(1) }, { who: 'cousin', at: 'tl', text: ['The wind does not keep time. This did. I counted.', 'But the wind does not keep time. This did. I counted.'] }, { who: 'hero', at: 'tl', text: ['Come with us, and show me!', 'Come with us, then, and show me.'] }],
  [{ who: 'cousin', at: 'bl', text: ['... My lantern is in your bag! Keep it. And bring my marble back!', '... That is my lantern in your bag. I saw it. Keep it. And bring my marble back, if you find it.'], dark: ['... No lantern? Brave! And bring my marble back!', '... No lantern in that bag? You are braver than you look. Bring my marble back, if you find it in the dark.'] }],
];

/** The table at home, for whoever sails south; and the harbour on the next morning. */
const HOME: Beat[][] = [
  [{ who: 'hero', at: 'tl', text: ['The wave, the window, the four steps, the light!', 'And then the great wave, and the window, and four steps that nobody had told me about.'] }, { who: 'mira', at: 'tl', text: ['And you ate enough?', 'And did you eat enough?'] }, { who: 'tamo', at: 'tl', text: ['Good stories. And the other side?', 'Good stories. The house, the tower, the forest. And the other side?'] }, { who: 'hero', at: 'tl', text: ['Which other side?', 'Which other side?'] }, { who: 'tamo', at: 'tl', text: ['Hm. More soup?', 'Hm. More soup?'] }],
  [{ who: null, at: 'bc', text: ['Far away over the black sea a light turns.', 'Far away over the black sea a light turns, and comes back, and turns.'] }, { who: 'hero', at: 'tl', text: ['You never asked why I did not go there!', "... You never asked me to go there. You only never asked why I didn't."] }],
  [{ who: 'cousin', at: 'bl', text: ['If you laugh, I get out.', 'If you laugh, I get out.'] }, { who: 'hero', at: 'bl', text: ['I am not laughing.', 'I am not laughing.'], sound: () => hear.bark(1) }, { who: 'cousin', at: 'bl', text: ['This is not fear. This is statistics.', 'This is not fear. This is statistics.'] }],
];

export class Favour {
  private el: HTMLElement; readonly mentor = new Mentor(); private ink = new Ink(); private raf = 0; private now: { pic: Picture; to: HTMLCanvasElement; t: number } | null = null; private last = 0; private closed = false; private next: (() => void) | null = null; private open: Picture[] = [];
  constructor(private ctx: FavourCtx, private page = PAGE, private pictures = PICTURES) {
    heroIs(ctx.name, ctx.look); this.mentor.voice = ctx.voice;
    this.el = h('div.comic' + (ctx.easy ? '.easy' : ''), { onclick: (e: Event) => { if (!(e.target as HTMLElement).closest('button')) this.next?.(); } }, h(`div.comic-page${page.length < 5 ? '.pier' : ''}`, ...page.map((_, i) => h(`div.comic-box.b${i + 1}`, h('canvas')))), h('div.comic-go', h('button.mt-btn.go', { type: 'button', 'data-act': 'next', onclick: () => this.next?.() }, '▸'))); ctx.host.append(this.el);
  }
  end() { if (this.closed) return; this.closed = true; cancelAnimationFrame(this.raf); this.mentor.hush(); for (const p of this.open) p.dispose(); this.ink.dispose(); this.el.remove(); }
  /** The picture that lives now is drawn twelve times a second, as in hand-made animation. */
  private frame = (n: number) => {
    this.raf = requestAnimationFrame(this.frame); if (!this.now || n - this.last < 80) return; const dt = this.last ? Math.min(0.12, (n - this.last) / 1000) : 0.08; this.last = n; this.now.t += dt; this.now.pic.tick(dt, this.now.t); this.ink.draw(this.now.to, this.now.pic.scene, this.now.pic.camera, this.now.pic.style, this.now.t);
  };
  private tap(): Promise<void> { return new Promise((done) => { this.next = () => { this.next = null; sfx.tap(); done(); }; }); }
  private choose(box: HTMLElement, [go, ask]: NonNullable<Beat['choice']>): Promise<void> {
    return new Promise((done) => {
      const row = h('div.comic-choices', h('button.comic-choice', { type: 'button', 'data-act': 'yes', onclick: () => { sfx.right(); row.remove(); done(); } }, go),
        ask && h('button.comic-choice.small', { type: 'button', 'data-act': 'ask', onclick: (e: Event) => { sfx.tap(); (e.currentTarget as HTMLElement).remove(); this.ctx.tell(note(this.ctx.tale(), 'asked')); box.append(h('div.says.bc.told', 'They look at each other. Then you get more bread.')); } }, ask));
      setTimeout(() => box.append(row), 500);
    });
  }
  async play(): Promise<void> {
    const boxes = [...this.el.querySelectorAll<HTMLElement>('.comic-box')], go = this.el.querySelector<HTMLElement>('.comic-go')!, say = (b: Beat) => ((b.dark && !this.ctx.tale().pack.includes('lantern') ? b.dark : b.text)[this.ctx.easy ? 0 : 1]).replaceAll('{dog}', this.ctx.dog); this.raf = requestAnimationFrame(this.frame);
    for (let i = 0; i < this.page.length; i++) {
      const box = boxes[i], pic = this.pictures[i](this.ctx.look); this.open.push(pic); this.now = { pic, to: box.querySelector('canvas')!, t: 0 }; box.classList.add('on'); boxes.forEach((b, k) => b.classList.toggle('live', k === i)); hear.paper(); box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      for (const b of this.page[i]) {
        if (b.choice) { go.hidden = true; await this.choose(box, b.choice); go.hidden = false; }
        box.querySelectorAll('.says').forEach((x) => x.classList.add('old')); if (b.list) box.append(h('ul.comic-list', ...LISTED.map(([e, t], k) => h('li', { style: { animationDelay: `${k * 0.28}s` } }, h('span', e), t))));
        const text = say(b); box.append(h(`div.says.${b.at}${b.shout ? '.shout' : ''}${b.who ? '' : '.told'}`, text)); b.sound?.(); if (b.word) box.append(h('div.comic-word', b.word)); if (b.who) this.mentor.speak(text, b.who); else this.mentor.hush();
        await this.tap();
      }
      if (i < this.page.length - 1) { this.now = null; pic.dispose(); this.open.splice(this.open.indexOf(pic), 1); }
    }
    this.el.classList.add('off'); hear.paper(); await new Promise((r) => setTimeout(r, 500));
  }
}
/** `onOpen` gets the running page, so that the game can close it early. */
export async function favour(ctx: FavourCtx, onOpen: (f: Favour) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts()]); const f = new Favour(ctx); onOpen(f); await f.play(); f.end(); }
export async function harbour(ctx: FavourCtx, onOpen: (f: Favour) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts()]); const f = new Favour(ctx, PIER, HARBOUR); onOpen(f); await f.play(); f.end(); }
export async function homeVisit(ctx: FavourCtx, onOpen: (f: Favour) => void = () => {}): Promise<void> { await Promise.all([loadPeople(), loadBeasts()]); const f = new Favour(ctx, HOME, [PICTURES[0], PICTURES[3], HARBOUR[0]]); onOpen(f); await f.play(); f.end(); }
