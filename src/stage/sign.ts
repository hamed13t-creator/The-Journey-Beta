/** A sign that somebody carved: a ring, three waves in it, and a small star above them. Flat, looking to +z, one metre wide. */
import * as THREE from 'three';

export function carvedSign(colour = '#1E1610'): THREE.Mesh {
  const shapes: THREE.Shape[] = [], ring = new THREE.Shape(); ring.absarc(0, 0, 0.5, 0, Math.PI * 2); const hole = new THREE.Path(); hole.absarc(0, 0, 0.43, 0, Math.PI * 2, true); ring.holes.push(hole); shapes.push(ring);
  for (const y of [-0.02, -0.15, -0.28]) {                                         // each wave as wide as the ring is there
    const w = Math.sqrt(0.36 ** 2 - y * y), s = new THREE.Shape(), n = 28, at = (i: number) => -w + (i / n) * 2 * w, up = (x: number) => y + Math.sin(x * 17) * 0.035;
    for (let i = 0; i <= n; i++) s[i ? 'lineTo' : 'moveTo'](at(i), up(at(i)) + 0.024); for (let i = n; i >= 0; i--) s.lineTo(at(i), up(at(i)) - 0.024); shapes.push(s);
  }
  const star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, r = i % 2 ? 0.045 : 0.115; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, 0.2 + Math.cos(a) * r); } shapes.push(star);
  const g = new THREE.ShapeGeometry(shapes, 20); g.userData.own = true; const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: colour, roughness: 1 })); m.receiveShadow = true; return m;
}

/** The same sign on paper, in the middle of the page: `r` = half as wide as the ring. */
export function drawSign(g: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string) {
  const k = r / 0.5; g.save(); g.translate(x, y); g.scale(k, k); g.strokeStyle = g.fillStyle = colour; g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0, 0.465, 0, Math.PI * 2); g.stroke(); g.lineWidth = 0.05; g.lineCap = 'round';
  for (const h of [0.02, 0.15, 0.28]) { const w = Math.sqrt(0.36 ** 2 - h * h); g.beginPath(); for (let i = 0; i <= 28; i++) { const u = -w + (i / 28) * 2 * w; g[i ? 'lineTo' : 'moveTo'](u, h - Math.sin(u * 17) * 0.035); } g.stroke(); }
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, q = i % 2 ? 0.045 : 0.115; g[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, -0.2 - Math.cos(a) * q); } g.closePath(); g.fill(); g.restore();
}
