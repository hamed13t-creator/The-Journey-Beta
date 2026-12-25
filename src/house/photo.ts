/** The old photo from the letter: the children's room by night, stars on every wall, and two lamps that belong together. */
import { h, svg } from '../game/dom';
import { hear } from '../stage/sound';

const INK = '#4a3423', PAPER = '#e9d5ab', MID = '#b08f61', DARK = '#5d4430';
function picture(): HTMLElement {
  let out = ''; const a = (tag: string, attrs: Record<string, string | number>) => { out += `<${tag} ${Object.entries(attrs).map(([k, v]) => `${k}="${v}"`).join(' ')}/>`; };
  a('rect', { x: 0, y: 0, width: 400, height: 280, fill: DARK }); a('polygon', { points: '0,0 400,0 330,52 70,52', fill: '#6d5138' }); a('rect', { x: 70, y: 52, width: 260, height: 150, fill: '#7b5d40' }); a('polygon', { points: '0,280 400,280 330,202 70,202', fill: '#4d3826' });
  for (const x of [120, 200, 280]) a('line', { x1: x, y1: 52, x2: x + (x - 200) * 0.7, y2: 0, stroke: INK, 'stroke-width': 5 });
  // the window, and far behind it the big lamp on its hill
  a('rect', { x: 214, y: 78, width: 76, height: 72, fill: '#2a1f17', stroke: MID, 'stroke-width': 5 }); a('polygon', { points: '258,103 214,88 214,112', fill: PAPER, opacity: 0.55 }); a('polygon', { points: '258,103 290,94 290,110', fill: PAPER, opacity: 0.55 });
  a('path', { d: 'M214 150 q38 -20 76 -4 v4z', fill: '#171009' }); a('path', { d: 'M253 142 l3 -34 h5 l3 34z', fill: '#171009' }); a('circle', { cx: 258.5, cy: 103, r: 5, fill: '#fff6da' }); a('line', { x1: 252, y1: 78, x2: 252, y2: 150, stroke: MID, 'stroke-width': 2, opacity: 0.6 });
  // two beds with two children who point up
  for (const [x, turn] of [[84, 1], [318, -1]] as const) { a('rect', { x: turn > 0 ? x : x - 62, y: 178, width: 62, height: 26, rx: 5, fill: MID }); const m = x + turn * 40; a('circle', { cx: m, cy: 158, r: 10, fill: PAPER }); a('path', { d: `M${m - 9} 188 q9 -26 18 0z`, fill: '#8d6f4b' }); a('line', { x1: m + turn * 3, y1: 172, x2: m + turn * 18, y2: 148, stroke: PAPER, 'stroke-width': 4, 'stroke-linecap': 'round' }); }
  // the small lamp on its stool, its beam, and the ball
  a('polygon', { points: '196,214 186,84 208,84', fill: PAPER, opacity: 0.4 }); a('rect', { x: 184, y: 224, width: 26, height: 5, fill: INK }); for (const x of [188, 206]) a('line', { x1: x, y1: 229, x2: x + (x < 197 ? -3 : 3), y2: 246, stroke: INK, 'stroke-width': 3 }); a('rect', { x: 191, y: 210, width: 12, height: 14, rx: 3, fill: '#fff6da' });
  a('line', { x1: 197, y1: 40, x2: 197, y2: 62, stroke: INK, 'stroke-width': 1.5 }); a('circle', { cx: 197, cy: 73, r: 11, fill: '#d9c08c', stroke: INK, 'stroke-width': 1 });
  for (let i = 0; i < 90; i++) { const x = (i * 137.5) % 400, y = (i * 61.8) % 200, r = 1.1 + (i % 4) * 0.7; if (x > 208 && x < 296 && y > 72 && y < 156) continue; a('path', { d: `M${x} ${y - r * 2.4} L${x + r * 0.6} ${y - r * 0.6} L${x + r * 2.4} ${y} L${x + r * 0.6} ${y + r * 0.6} L${x} ${y + r * 2.4} L${x - r * 0.6} ${y + r * 0.6} L${x - r * 2.4} ${y} L${x - r * 0.6} ${y - r * 0.6}Z`, fill: '#fff6da', opacity: 0.85 }); }
  return svg(`<svg viewBox="0 0 400 280" role="img" aria-label="An old photo of the children's room at night. Stars cover the walls. A small lamp stands on a stool, and far behind the window shines the lamp of the tower.">${out}</svg>`);
}
export function openPhoto(host: HTMLElement): Promise<void> {
  return new Promise((done) => {
    const close = () => { hear.paper(); page.remove(); done(); };
    const page = h('div.letter', { role: 'dialog', 'aria-label': 'An old photo' }, h('div.old-photo', picture(), h('p', 'Our two lamps.')), h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: close }, 'Put it back ▸')));
    host.append(page); hear.paper();
  });
}
