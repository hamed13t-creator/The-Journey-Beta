/**
 * Story beta S1: the child's map, drawn from what they have seen (fog stays blank paper).
 * Grid squares of 1 m, a compass rose (north up) and a scale that matches the age stage.
 */
import { h } from '../game/dom';
import { N, OLD_N, idx, type Terrain } from './world';
import { FINDS, isSeen, seenShare, FORD, type Quest } from './explore';
import type { Stage } from './placement';

const COL = ['#9CC9E0', '#EED9A4', '#A9D47F', '#86B860'];

export function drawMap(cv: HTMLCanvasElement, t: Terrain, q: Quest, stage: Stage, kidAt: number) {
  // until the far lands are found, the map shows the first part of the island, larger
  const S = [...q.fog].some((c, i) => c === '1' && (i % N >= OLD_N || ((i / N) | 0) >= OLD_N)) ? N : OLD_N;
  const px = Math.max(8, Math.floor(Math.min(cv.width, cv.height) / S));
  const g = cv.getContext('2d'); if (!g) return;
  g.fillStyle = '#F6EBCF'; g.fillRect(0, 0, cv.width, cv.height);
  for (let z = 0; z < S; z++) for (let x = 0; x < S; x++) {
    const i = idx(x, z);
    if (!isSeen(q.fog, i)) continue;
    g.fillStyle = t.river[i] && i !== FORD ? '#4FA8D8' : COL[t.h[i]];
    g.fillRect(x * px, z * px, px, px);
  }
  if (stage !== 'helper') {                                   // 1 m squares
    g.strokeStyle = '#0000001A'; g.lineWidth = 1;
    for (let k = 0; k <= S; k++) { g.beginPath(); g.moveTo(k * px + 0.5, 0); g.lineTo(k * px + 0.5, S * px); g.moveTo(0, k * px + 0.5); g.lineTo(S * px, k * px + 0.5); g.stroke(); }
  }
  g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${Math.round(px * 1.1)}px system-ui, sans-serif`;
  for (const f of FINDS) if (q.finds.includes(f.id) && !f.page) g.fillText(f.emoji, (f.x + 0.5) * px, (f.z + 0.5) * px);
  if (isSeen(q.fog, t.boat)) g.fillText('⛵', ((t.boat % N) + 0.5) * px, (((t.boat / N) | 0) + 0.5) * px);
  // you are here
  const kx = ((kidAt % N) + 0.5) * px, kz = (((kidAt / N) | 0) + 0.5) * px;
  g.fillStyle = '#E53935'; g.beginPath(); g.arc(kx, kz, px * 0.42, 0, Math.PI * 2); g.fill();
  g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke();
  // compass rose (top right)
  const cx = S * px - px * 2.2, cy = px * 2.4, r = px * 1.6;
  g.fillStyle = '#fffdf6cc'; g.beginPath(); g.arc(cx, cy, r + px * 0.5, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#C62828'; g.beginPath(); g.moveTo(cx, cy - r); g.lineTo(cx - r * 0.3, cy); g.lineTo(cx + r * 0.3, cy); g.fill();
  g.fillStyle = '#37474F'; g.beginPath(); g.moveTo(cx, cy + r); g.lineTo(cx - r * 0.3, cy); g.lineTo(cx + r * 0.3, cy); g.fill();
  g.font = `bold ${Math.round(px * 0.8)}px system-ui, sans-serif`; g.fillStyle = '#2d3142';
  g.fillText('N', cx, cy - r - px * 0.45);
  if (stage === 'engineer' || stage === 'planner') { g.fillText('E', cx + r + px * 0.35, cy); g.fillText('S', cx, cy + r + px * 0.4); g.fillText('W', cx - r - px * 0.35, cy); }
  // scale bar (bottom left): 5 squares = 5 m
  if (stage !== 'helper') {
    const y = S * px - px * 1.2, x0 = px * 0.8;
    g.fillStyle = '#2d3142'; g.fillRect(x0, y, px * 5, px * 0.25);
    for (let k = 0; k <= 5; k++) g.fillRect(x0 + k * px - 1, y - px * 0.25, 2, px * 0.75);
    g.font = `${Math.round(px * 0.7)}px system-ui, sans-serif`; g.textAlign = 'left';
    g.fillText(stage === 'builder' ? '5 m (1 square = 1 m)' : '5 m · scale 1 : 200 on paper', x0, y - px * 0.7);
  }
}

/** The map page. `extra` holds a question under the map when there is one. */
export function mapPage(t: Terrain, q: Quest, stage: Stage, kidAt: number, onClose: () => void): { el: HTMLElement; extra: HTMLElement } {
  const side = Math.min(520, Math.floor(Math.min(innerWidth - 40, innerHeight * 0.62)));
  const cv = h('canvas.map-cv', { width: side * 2, height: side * 2, style: { width: side + 'px', height: side + 'px' }, role: 'img', 'aria-label': 'Your map of the island' }) as HTMLCanvasElement;
  drawMap(cv, t, q, stage, kidAt);
  const pct = Math.round(seenShare(t, q.fog) * 100);
  const found = FINDS.filter((f) => q.finds.includes(f.id) && !f.page);
  const extra = h('div.map-extra');
  const el = h('div.ob-page.map-page', h('div.ob-card.center',
    h('div.row.between', h('h1', '🗺️ My map'), h('button.ob-btn', { type: 'button', 'data-act': 'close-map', onclick: () => { el.remove(); onClose(); } }, 'Close')),
    cv,
    h('p.small.muted', `You have explored ${pct}% of the island. ${found.length ? found.map((f) => `${f.emoji} ${f.name}`).join(' · ') : 'Walk around to fill the map.'}`),
    extra));
  return { el, extra };
}
