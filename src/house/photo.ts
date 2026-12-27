/** Pictures that can be taken off the wall and looked at: the family in the kitchen, and what a child once drew. */
import { h, svg } from '../game/dom';
import { hear } from '../stage/sound';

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
/** `whole`: without its frame, so that its edge can be seen too. */
const family = (whole: boolean) => draw(whole ? 460 : 400, 260, whole ? 'The kitchen picture without its frame. Two grown-ups, two children and a dog smile. At the edge, where the frame was, stands a sixth person.' : 'The family in the kitchen: two grown-ups, two children and an old dog, all of them smiling.', (a) => {
  a('rect', { x: 0, y: 0, width: 460, height: 260, fill: DARK }); a('rect', { x: 0, y: 170, width: 460, height: 90, fill: '#4d3826' }); a('rect', { x: 40, y: 24, width: 74, height: 66, fill: '#cdb183' });
  person(a, 118, 82, 1.15, '#3f4d55', '#b9ac97'); person(a, 206, 90, 1.08, '#7d4a3c', '#8a7a66'); person(a, 274, 140, 0.78, '#7b6a34', '#3b2a1e'); person(a, 330, 144, 0.74, '#44604c', '#2c2019');
  a('ellipse', { cx: 172, cy: 222, rx: 42, ry: 24, fill: '#8d6f4b' }); a('circle', { cx: 206, cy: 200, r: 17, fill: '#9a7a53' }); a('path', { d: 'M196 188 l-6 18 l10 -4z', fill: INK }); a('circle', { cx: 210, cy: 197, r: 2, fill: INK }); a('path', { d: 'M206 206 q8 7 15 0', fill: 'none', stroke: INK, 'stroke-width': 2.2 });
  if (whole) { a('rect', { x: 398, y: 0, width: 62, height: 260, fill: PAPER, opacity: 0.13 }); person(a, 424, 88, 1.05, '#5b4a63', '#4a3a30', false); }
});
const fish = () => draw(400, 260, 'A drawing by a child: two big fish, five small fish and a boot.', (a) => {
  a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#f3ead2' }); a('path', { d: 'M10 70 q24 -14 48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t48 0 t44 0', fill: 'none', stroke: '#3f7fa6', 'stroke-width': 5 });
  const one = (x: number, y: number, k: number, c: string) => { a('ellipse', { cx: x, cy: y, rx: 34 * k, ry: 18 * k, fill: 'none', stroke: c, 'stroke-width': 4 }); a('path', { d: `M${x + 33 * k} ${y} l${20 * k} ${-14 * k} v${28 * k}z`, fill: 'none', stroke: c, 'stroke-width': 4, 'stroke-linejoin': 'round' }); a('circle', { cx: x - 18 * k, cy: y - 4 * k, r: 3, fill: c }); };
  one(95, 122, 1.5, '#b5523e'); one(265, 118, 1.5, '#b5523e'); for (const [x, y] of [[50, 186], [112, 200], [176, 182], [236, 200], [296, 184]] as const) one(x, y, 0.55, '#4e8a5c');
  a('path', { d: 'M344 160 h24 v38 l22 10 v14 h-46z', fill: '#7a6a5a', stroke: '#4a3a2c', 'stroke-width': 3 });
});
function open(host: HTMLElement, label: string, pic: HTMLElement, words: string, button: string): Promise<void> {
  return new Promise((done) => {
    const close = () => { hear.paper(); page.remove(); done(); };
    const page = h('div.letter', { role: 'dialog', 'aria-label': label }, h('div.old-photo', pic, h('p', words)), h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, button)));
    host.append(page); hear.paper();
  });
}
export const openPicture = (host: HTMLElement) => open(host, 'The kitchen picture', family(false), 'Our kitchen, that summer.', 'Hang it back ▸');
export const openWhole = (host: HTMLElement) => open(host, 'The kitchen picture without its frame', family(true), 'Our kitchen, that summer.', 'Put it down ▸');
/** The back of the picture, and a line that was not there before. */
export const openBack = (host: HTMLElement) => open(host, 'The back of the kitchen picture', draw(400, 260, 'Brown cardboard, and one line in a careful hand.', (a) => { a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#a98d63' }); a('path', { d: 'M6 6h388v248h-388z', fill: 'none', stroke: '#8a6f49', 'stroke-width': 4 }); }), 'Ask them who drew the other half.', 'Turn it round ▸');
export const openDrawing = (host: HTMLElement) => open(host, 'A drawing', fish(), 'Me and Grandpa', 'Leave it on the wall ▸');

/** A page of the hero's own sketchbook: the black door, and its sign big beside it. All in pencil. */
const door = () => draw(400, 260, 'A pencil drawing: a door without a handle, and beside it a sign with a ring, three waves and a star.', (a) => {
  const pen = (d: string, w = 2.4, o = 0.9) => a('path', { d, fill: 'none', stroke: '#4b4642', 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: o }); a('rect', { x: 0, y: 0, width: 400, height: 260, fill: '#f6efdc' });
  pen('M62 232 L60 62 Q104 24 150 60 L151 231'); pen('M50 233 L48 58 Q104 8 162 56 L164 232', 1.6, 0.6); pen('M34 234 Q110 229 186 235', 2, 0.7); for (let i = 0; i < 15; i++) pen(`M${68 + i * 5} ${228 - (i % 3) * 4} L${74 + i * 5} ${60 + Math.abs(7 - i) * 3 + (i % 4) * 5}`, 3.4, 0.32); a('circle', { cx: 106, cy: 116, r: 17, fill: '#f6efdc', stroke: '#4b4642', 'stroke-width': 2 }); pen('M96 118 q3 -4 7 0 t7 0 t6 0', 1.6);
  a('circle', { cx: 284, cy: 118, r: 72, fill: 'none', stroke: '#4b4642', 'stroke-width': 5 }); a('circle', { cx: 285, cy: 119, r: 75, fill: 'none', stroke: '#4b4642', 'stroke-width': 1.4, opacity: 0.6 }); for (let i = 0; i < 3; i++) pen(`M${236 + i * 3} ${132 + i * 17} q12 -13 24 0 t24 0 t24 0 t${20 - i * 5} 0`, 4.2);
  pen(`M${Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 9 : 23, q = (i * Math.PI) / 5; return `${(284 + Math.sin(q) * r).toFixed(1)} ${(88 - Math.cos(q) * r).toFixed(1)}`; }).join(' L')}z`, 3.6); pen('M128 112 Q170 88 204 104', 1.4, 0.6); pen('M196 98 L205 104 L196 111', 1.4, 0.6); a('path', { d: 'M8 0 V260', stroke: '#c96a5a', 'stroke-width': 1.5, opacity: 0.6 });
});
export const openSketch = (host: HTMLElement) => open(host, 'My sketchbook', door(), 'The black door. I looked once.', 'Close the book ▸');
