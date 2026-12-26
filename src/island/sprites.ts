/** Small painted pictures for the 3D view: a soft round glow, made once. */
import * as THREE from 'three';

let HALO: THREE.Texture | null = null;
/** A soft round glow. */
export function haloTex(): THREE.Texture {
  if (HALO) return HALO;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d')!, r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  return (HALO = new THREE.CanvasTexture(c));
}
