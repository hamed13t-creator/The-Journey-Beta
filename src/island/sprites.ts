/** Small painted pictures for the 3D view: a soft round glow, the shadow under someone, a paper label. Each is made once. */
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
let BLOB: THREE.MeshBasicMaterial | null = null;
/** The soft contact shadow under people and animals. */
export const blobMat = () => (BLOB ??= new THREE.MeshBasicMaterial({ map: haloTex(), color: '#0d1a10', transparent: true, opacity: 0.55, depthWrite: false }));

const TEXTS = new Map<string, THREE.SpriteMaterial>();
/** A small paper label in the 3D view. */
export function textSprite(text: string): THREE.Sprite {
  let m = TEXTS.get(text);
  if (!m) {
    const c = document.createElement('canvas'); c.width = 128; c.height = 64;
    const g = c.getContext('2d')!; g.fillStyle = '#fff6df'; g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; g.beginPath(); g.roundRect(6, 6, 116, 52, 16); g.fill(); g.stroke();
    g.fillStyle = '#3a2c18'; g.font = 'bold 34px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, 34);
    m = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true, toneMapped: false }); TEXTS.set(text, m);
  }
  const s = new THREE.Sprite(m); s.scale.set(0.6, 0.3, 1); s.renderOrder = 6;
  return s;
}
