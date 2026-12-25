/** The map in the corner while the boat sails: the island as it is known, and the way that the boat really took. */
import { SHEET, onSheet } from '../firstday/chartrules';
import { drawSheet } from '../firstday/sheet';
import { h } from '../game/dom';
import type { IslandData } from '../terrain/load';
import type { Spot2 } from '../terrain/places';

/** The sea around the sheet belongs to the picture too: the boat sails wide around the rocks. */
const WIDE = { x: 56, z: 14 }, W = 420, D = SHEET.w + WIDE.x, H = SHEET.d + WIDE.z;
export class Log {
  readonly el: HTMLElement; private ink: CanvasRenderingContext2D; private last: Spot2 | null = null; private boat = h('i.lg-boat', '⛵');
  constructor(data: IslandData) {
    const pic = h('canvas') as HTMLCanvasElement, k = W / D; pic.width = W; pic.height = Math.round(H * k); const g = (this.ink = pic.getContext('2d')!); g.fillStyle = '#eedeb8'; g.fillRect(0, 0, pic.width, pic.height); g.drawImage(drawSheet(data), 0, 0, SHEET.w * k, SHEET.d * k); g.strokeStyle = '#27466f'; g.lineWidth = 5; g.lineCap = g.lineJoin = 'round';
    this.el = h('div.lg', { 'aria-hidden': 'true' }, pic, this.boat);
  }
  private at(p: Spot2): [number, number] { const [a, b] = onSheet(p); return [(a * SHEET.w) / D, (b * SHEET.d) / H]; }
  /** The boat is here now. */
  move(p: Spot2) {
    const [a, b] = this.at(p); this.boat.style.left = `${(a * 100).toFixed(1)}%`; this.boat.style.top = `${(b * 100).toFixed(1)}%`; if (this.last && Math.hypot(p.x - this.last.x, p.z - this.last.z) < 5) return;
    if (this.last) { const g = this.ink, c = g.canvas, [x, y] = this.at(this.last); g.beginPath(); g.moveTo(x * c.width, y * c.height); g.lineTo(a * c.width, b * c.height); g.stroke(); } this.last = { x: p.x, z: p.z };
  }
}
