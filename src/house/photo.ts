/** Pictures that can be taken off the wall and looked at: the family in the kitchen, and what a child once drew. */
import { h, svg } from '../game/dom';
import type { Look } from '../island/people';
import { hear } from '../stage/sound';
import { familyPhoto } from './family';

const INK = '#4a3423', PAPER = '#e9d5ab', DARK = '#5d4430';
type Put = (tag: string, attrs: Record<string, string | number>) => void;
function draw(w: number, high: number, label: string, f: (a: Put) => void): HTMLElement {
  let out = ''; f((tag, attrs) => { out += `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`; }); return svg(`<svg viewBox="0 0 ${w} ${high}" role="img" aria-label="${label}">${out}</svg>`);
}
/** Somebody from the old days: a coat, a face, and a smile. */
function person(a: Put, x: number, y: number, k: number, coat: string, hair: string, smile = true) {
  a('path', { d: `M${x - 30 * k} ${y + 112 * k} q0 -74 ${30 * k} -78 q${30 * k} 4 ${30 * k} 78z`, fill: coat }); a('circle', { cx: x, cy: y, r: 23 * k, fill: PAPER }); a('path', { d: `M${x - 25 * k} ${y - 1} q${2 * k} ${-28 * k} ${25 * k} ${-28 * k} q${23 * k} 0 ${25 * k} ${28 * k} q${-22 * k} ${-14 * k} ${-50 * k} 0z`, fill: hair });
  for (const s of [-1, 1]) a('circle', { cx: x + s * 8 * k, cy: y, r: 2.4 * k, fill: INK }); a('path', { d: `M${x - 9 * k} ${y + 9 * k} q${9 * k} ${smile ? 9 * k : 1} ${18 * k} 0`, fill: 'none', stroke: INK, 'stroke-width': 2.4 * k, 'stroke-linecap': 'round' });
}
/** Without its frame, so that its edge can be seen too. */
const family = () => draw(460, 260, 'The kitchen picture without its frame. Two grown-ups, two children and a dog smile. At the edge, where the frame was, stands a sixth person.', (a) => {
  a('rect', { x: 0, y: 0, width: 460, height: 260, fill: DARK }); a('rect', { x: 0, y: 170, width: 460, height: 90, fill: '#4d3826' }); a('rect', { x: 40, y: 24, width: 74, height: 66, fill: '#cdb183' });
  person(a, 118, 82, 1.15, '#3f4d55', '#b9ac97'); person(a, 206, 90, 1.08, '#7d4a3c', '#8a7a66'); person(a, 274, 140, 0.78, '#7b6a34', '#3b2a1e'); person(a, 330, 144, 0.74, '#44604c', '#2c2019');
  a('ellipse', { cx: 172, cy: 222, rx: 42, ry: 24, fill: '#8d6f4b' }); a('circle', { cx: 206, cy: 200, r: 17, fill: '#9a7a53' }); a('path', { d: 'M196 188 l-6 18 l10 -4z', fill: INK }); a('circle', { cx: 210, cy: 197, r: 2, fill: INK }); a('path', { d: 'M206 206 q8 7 15 0', fill: 'none', stroke: INK, 'stroke-width': 2.2 });
  a('rect', { x: 398, y: 0, width: 62, height: 260, fill: PAPER, opacity: 0.13 }); person(a, 424, 88, 1.05, '#5b4a63', '#4a3a30', false);
});
const fish = () => draw(400, 260, 'A drawing by a child: two big fish, five small fish and a boot.', (a) => {
  a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#f3ead2' }); a('path', { d: 'M10 70 q24 -14 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t44 0', fill: 'none', stroke: '#3f7fa6', 'stroke-width': 5 });
  const one = (x: number, y: number, k: number, c: string) => { a('ellipse', { cx: x, cy: y, rx: 34 * k, ry: 18 * k, fill: 'none', stroke: c, 'stroke-width': 4 }); a('path', { d: `M${x + 33 * k} ${y} l${20 * k} ${-14 * k} v${28 * k}z`, fill: 'none', stroke: c, 'stroke-width': 4, 'stroke-linejoin': 'round' }); a('circle', { cx: x - 18 * k, cy: y - 4 * k, r: 3, fill: c }); };
  one(95, 122, 1.5, '#b5523e'); one(265, 118, 1.5, '#b5523e'); for (const [x, y] of [[50, 186], [112, 200], [176, 182], [236, 200], [296, 184]] as const) one(x, y, 0.55, '#4e8a5c');
  a('path', { d: 'M344 160 h24 v38 l22 10 v14 h-46z', fill: '#7a6a5a', stroke: '#4a3a2c', 'stroke-width': 3 });
});
function open(host: HTMLElement, label: string, pic: HTMLElement, words: string, button: string, beam = false): Promise<void> {
  return new Promise((done) => {
    const close = () => { hear.paper(); page.remove(); done(); };
    const page = h('div.letter', { role: 'dialog', 'aria-label': label }, h(beam ? 'div.old-photo.beam' : 'div.old-photo', pic, h('p', words)), h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, button)));
    host.append(page); hear.paper();
  });
}
export const openPicture = (host: HTMLElement, look: Look) => { const c = familyPhoto(look), label = 'The family in the kitchen: two grown-ups, two children and an old dog, all of them smiling.'; return open(host, 'The kitchen picture', c ? h('img', { src: c.toDataURL('image/jpeg', 0.85), alt: label }) : h('p', label), 'Our kitchen, that summer.', 'Hang it back ▸'); };
export const openWhole = (host: HTMLElement) => open(host, 'The kitchen picture without its frame', family(), 'Five smiles. And at the edge...', 'Put it down ▸', true);
/** The back of the picture, and a line that was not there before. */
export const openBack = (host: HTMLElement) => open(host, 'The back of the kitchen picture', draw(400, 260, 'Brown cardboard, and one line in a careful hand.', (a) => { a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#a98d63' }); a('path', { d: 'M6 6h388v248h-388z', fill: 'none', stroke: '#8a6f49', 'stroke-width': 4 }); }), 'Ask them who drew the other half.', 'Turn it round ▸');
/** The ship on the northern beach, as the hero has drawn it. */
export const openShip = (host: HTMLElement) => open(host, 'A pencil drawing', draw(400, 260, 'A pencil drawing of a ship with three masts.', (a) => {
  const pen = (d: string, w = 3) => a('path', { d, fill: 'none', stroke: '#4b4642', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }); a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#f6efdc' });
  pen('M58 164 Q200 190 338 160 L312 212 Q200 226 92 212z', 4); pen('M338 160 L382 138'); pen('M58 164 L56 142 L104 146 L106 168'); for (const [x, y] of [[118, 62], [200, 38], [282, 58]]) { pen(`M${x} 176 V${y}`); for (const k of [0, 1]) pen(`M${x - 30 + k * 6} ${y + 14 + k * 40} H${x + 30 - k * 6} Q${x + 38 - k * 6} ${y + 32 + k * 40} ${x + 30 - k * 6} ${y + 50 + k * 40} H${x - 30 + k * 6} Q${x - 22 + k * 6} ${y + 32 + k * 40} ${x - 30 + k * 6} ${y + 14 + k * 40}z`, 2.4); } pen('M20 226 q14 -10 28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0 t28 0', 2.4);
}), 'It lies on the beach in the north.', 'Put it on the table ▸');
export const openDrawing = (host: HTMLElement) => open(host, 'A drawing', fish(), 'Me and Grandpa', 'Leave it on the wall ▸');

