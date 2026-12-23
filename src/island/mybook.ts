/**
 * The player's own diary: a drawing with a few words.
 * They stay on this phone only, are never in the parent download, and are deleted with everything else.
 */
import { h } from '../game/dom';
import type { Quest } from './explore';
import type { Mentor } from './mentor';
import { sfx } from './sfx';

export const BOOK_KEY = 'journey.mybook.v2';
export const BOOK_MAX = 10, WORDS_MAX = 140;
export interface MyPage { day: number; words: string; img: string }
export function loadBook(st: Pick<Storage, 'getItem'> = localStorage): MyPage[] {
  try { const a = JSON.parse(st.getItem(BOOK_KEY) || '[]'); return Array.isArray(a) ? a.filter((p) => p && typeof p.img === 'string' && p.img.startsWith('data:image/') && typeof p.words === 'string') : []; } catch { return []; }
}
export function saveBook(a: MyPage[], st: Pick<Storage, 'setItem'> = localStorage): boolean {
  try { st.setItem(BOOK_KEY, JSON.stringify(a.slice(-BOOK_MAX))); return true; } catch { return false; }
}

const INKS = ['#3a2c18', '#c0392b', '#2f6db5', '#4b9a4f', '#e0a020', '#8a5fb0'];
/** A sheet of paper to draw on, with room for a few words (or none). Resolves with the page, or null for "not now". */
export function writePage(root: HTMLElement, m: Mentor, o: { day: number; easy: boolean; about: string }): Promise<MyPage | null> {
  return new Promise((done) => {
    const W = 480, H = 320, cv = h('canvas.mb-cv', { width: W, height: H, 'aria-label': 'Drawing paper' }) as HTMLCanvasElement, g = cv.getContext('2d')!;
    const blank = () => { g.fillStyle = '#fbf3df'; g.fillRect(0, 0, W, H); };
    blank(); g.lineCap = g.lineJoin = 'round';
    let ink = INKS[0], last: [number, number] | null = null, used = false;
    const undo: ImageData[] = [];
    const at = (e: PointerEvent): [number, number] => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H]; };
    const line = (a: [number, number], b: [number, number]) => { g.strokeStyle = ink; g.lineWidth = 7; g.beginPath(); g.moveTo(...a); g.lineTo(b[0] + 0.01, b[1]); g.stroke(); };
    cv.addEventListener('pointerdown', (e) => { cv.setPointerCapture(e.pointerId); undo.push(g.getImageData(0, 0, W, H)); if (undo.length > 12) undo.shift(); used = true; last = at(e); line(last, last); });
    cv.addEventListener('pointermove', (e) => { if (!last) return; const p = at(e); line(last, p); last = p; });
    for (const ev of ['pointerup', 'pointercancel'] as const) cv.addEventListener(ev, () => { last = null; });
    const words = h('textarea.ob-input.mb-words', { maxlength: WORDS_MAX, rows: 2, placeholder: o.easy ? 'Words, if you like' : 'What do you want to remember?', 'aria-label': 'Words for your page' }) as HTMLTextAreaElement;
    const inks = h('div.ob-chips', ...INKS.map((c) => h('button.ob-chip.sw', { type: 'button', style: { background: c }, 'aria-label': `ink ${c}`, 'aria-pressed': String(c === ink), onclick: (e: Event) => { ink = c; inks.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === e.currentTarget))); } })),
      h('button.ob-chip', { type: 'button', onclick: () => { const u = undo.pop(); if (u) g.putImageData(u, 0, 0); } }, '↶ Undo'));
    const close = (p: MyPage | null) => { page.remove(); m.hush(); done(p); };
    const page = h('div.ob-page.mb-page', h('div.ob-card',
      h('h1', '✏️ My diary'), h('p', o.about), cv, inks, words,
      h('p.small.muted', 'This page stays on this phone. No real names, please.'),
      h('div.row', h('button.ob-btn', { type: 'button', 'data-act': 'no-page', onclick: () => close(null) }, 'Not now'),
        h('button.ob-btn.go', { type: 'button', 'data-act': 'keep-page', onclick: () => {
          if (!used && !words.value.trim()) { close(null); return; }
          sfx.right(); close({ day: o.day, words: words.value.trim().slice(0, WORDS_MAX), img: cv.toDataURL('image/jpeg', 0.7) });
        } }, 'Put it in the book ▸'))));
    root.append(page);
    if (o.easy) m.speak(o.about, 'mira');
  });
}
/** After something big was done: a page about it, once for each. */
const ABOUT: [string, (q: Quest) => boolean, string][] = [
  ['hut', (q) => !!q.house?.tested, 'You built a hut that stays dry. Draw it! What was the hard part?'],
  ['water', (q) => !!q.waterDone, 'You brought water closer. Draw how you did it.'],
  ['path', (q) => (q.pathStep ?? 0) >= 2, 'Food for the whole island! What is your best trick?'],
];
export interface DiaryCtx { root: HTMLElement; mentor: Mentor; day: () => number; easy: () => boolean; quest: () => Quest; setQuest: (q: Quest) => void; say: (text: string) => void }
export async function offerPage(c: DiaryCtx): Promise<void> {
  const q = c.quest(), next = ABOUT.find(([id, ok]) => ok(q) && !(q.told ?? []).includes(`page-${id}`)); if (!next) return;
  c.setQuest({ ...q, told: [...(q.told ?? []), `page-${next[0]}`] });
  const i = await c.mentor.say('mira', 'I drew everything I found on this island, every evening. Do you want to start a diary too?', ['Not tonight', '✏️ Make a page']);
  if (i === 0) return;
  c.mentor.hide();
  const p = await writePage(c.root, c.mentor, { day: c.day(), easy: c.easy(), about: next[2] });
  if (p) c.say(saveBook([...loadBook(), p]) ? '📖 Your page is in the Library.' : 'This phone is full, so the page could not be kept.');
}
/** The child's pages, for the Library. */
export const bookView = (pages: MyPage[]) => h('div.al-grid', ...pages.map((p) => h('figure.al-photo', h('img', { src: p.img, alt: 'My drawing' }), h('figcaption', p.words ? h('strong', p.words) : null, h('small', `Day ${p.day}`)))));
