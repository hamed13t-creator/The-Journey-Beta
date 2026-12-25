/** The old map as a drawing: the coast, the hills and the woods of the real island in brown ink, and nothing at all in the north. */
import type { IslandData } from '../terrain/load';
import { HOUSE_AT, LIGHTHOUSE_AT, PIER, type Spot2 } from '../terrain/places';
import { EMPTY, SHEET, onSheet } from './chartrules';

const INK = '#5a3f27', soft = (k: number) => { const c = Math.min(1, Math.max(0, k)); return c * c * (3 - 2 * c); };
export function drawSheet(d: IslandData): HTMLCanvasElement {
  const { w, h } = d.plan, W = w * 2, H = h * 2, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d')!, out = g.createImageData(W, H), px = d.pixels.data, z = d.heights, at = (i: number, j: number) => z[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  const smooth = (i: number, j: number) => { const u = i / 2 - 0.25, v = j / 2 - 0.25, a = Math.floor(u), b = Math.floor(v), p = u - a, q = v - b; return (at(a, b) * (1 - p) + at(a + 1, b) * p) * (1 - q) + (at(a, b + 1) * (1 - p) + at(a + 1, b + 1) * p) * q; };
  for (let j = 0; j < H; j++) {
    const known = soft((SHEET.z0 + j / 2 - EMPTY.from + EMPTY.soft) / EMPTY.soft); for (let i = 0; i < W; i++) {
      const k = (j * W + i) * 4, grain = ((i * 7919 + j * 104729) % 97) / 97 - 0.5; let r = 238 + grain * 8, G = 222 + grain * 8, b = 184 + grain * 9;
      if (known > 0) {
        const y = smooth(i, j), slope = smooth(i + 2, j) - smooth(i - 2, j) + (smooth(i, j + 2) - smooth(i, j - 2)); let ink = 0;
        if (y > 0) { const lum = (px[k] * 0.3 + px[k + 1] * 0.6 + px[k + 2] * 0.1) / 255; ink = 0.12 + Math.max(0, 0.55 - lum) * 0.5 + Math.max(-0.1, Math.min(0.42, slope * 0.16)); const line = Math.abs(((y + 4) % 8) - 4); if (y > 6 && line < 0.18) ink += 0.16; }
        else if (y > -2.6) ink = 0.16 * Math.max(0, 1 - Math.abs(((y + 3.2) % 0.8) - 0.4) * 5);
        if (Math.abs(y) < 0.32) ink = 0.85; ink = Math.min(0.9, Math.max(0, ink)) * known; r += (90 - r) * ink; G += (63 - G) * ink; b += (39 - b) * ink;
      }
      out.data[k] = r; out.data[k + 1] = G; out.data[k + 2] = b; out.data[k + 3] = 255;
    }
  }
  g.putImageData(out, 0, 0); g.strokeStyle = g.fillStyle = INK; g.lineWidth = 2; g.lineJoin = g.lineCap = 'round'; const p = (s: Spot2): [number, number] => { const [a, b] = onSheet(s); return [a * W, b * H]; };
  d.plan.trees.forEach(([, x, y], i) => { if (i % 3 || y < EMPTY.from + 8) return; const [a, b] = p({ x, z: y }); g.globalAlpha = 0.6; g.beginPath(); g.arc(a, b - 5, 4.5, 0, 7); g.moveTo(a, b); g.lineTo(a, b + 4); g.stroke(); }); g.globalAlpha = 1;
  g.strokeStyle = '#4f7d8c'; g.lineWidth = 4; g.beginPath(); d.plan.stream.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...p({ x, z: y }))); g.stroke(); g.strokeStyle = INK;
  { const [a, b] = p(HOUSE_AT); g.lineWidth = 3; g.fillStyle = '#b5603f'; g.beginPath(); g.moveTo(a - 17, b - 4); g.lineTo(a, b - 20); g.lineTo(a + 17, b - 4); g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#f0e2bf'; g.fillRect(a - 13, b - 4, 26, 16); g.strokeRect(a - 13, b - 4, 26, 16); }
  { const [a, b] = p(LIGHTHOUSE_AT); g.fillStyle = '#f0e2bf'; g.fillRect(a - 7, b - 34, 14, 40); g.strokeRect(a - 7, b - 34, 14, 40); g.fillStyle = '#d49a3a'; g.fillRect(a - 5, b - 46, 10, 12); g.strokeRect(a - 5, b - 46, 10, 12); }
  { const [a, b] = p(PIER); g.beginPath(); for (let i = 0; i < 6; i++) { g.moveTo(a - 5, b + i * 5); g.lineTo(a + 5, b + i * 5); } g.stroke(); }
  g.fillStyle = INK; g.font = '700 30px Caveat, cursive'; g.textAlign = 'center'; g.fillText('N', W - 60, 52); g.beginPath(); g.moveTo(W - 60, 60); g.lineTo(W - 70, 92); g.lineTo(W - 50, 92); g.closePath(); g.fill(); g.lineWidth = 3; g.strokeRect(14, 14, W - 28, H - 28);
  return c;
}
