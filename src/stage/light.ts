/** Small helpers for light and softness on the stage: round shadows, glows, light that falls through a window. */
import * as THREE from 'three';

let ROUND: THREE.Texture | null = null;
/** A soft round spot, white in the middle (made once). */
export function softRound(): THREE.Texture {
  if (ROUND) return ROUND;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.3, 'rgba(255,255,255,.55)'); r.addColorStop(0.65, 'rgba(255,255,255,.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return (ROUND = new THREE.CanvasTexture(c));
}
const PLANE = new THREE.PlaneGeometry(1, 1);
let SHADE: THREE.MeshBasicMaterial | null = null;
/** The soft dark spot under somebody's feet. */
export function blobShadow(w: number, d: number): THREE.Mesh {
  SHADE ??= new THREE.MeshBasicMaterial({ map: softRound(), color: '#0b0f12', transparent: true, opacity: 0.55, depthWrite: false, toneMapped: false });
  const m = new THREE.Mesh(PLANE, SHADE); m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.scale.set(w, d, 1); m.renderOrder = 1; return m;
}
/** A glow that always faces the camera (a flame, a lamp, the moon). */
export function glow(colour: string, size: number, opacity = 0.7): THREE.Sprite {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: softRound(), color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  s.scale.setScalar(size); s.renderOrder = 6; return s;
}
/** A flat patch of light on the floor (under a hole in the roof, in front of the fire). */
export function lightPatch(colour: string, w: number, d: number, opacity = 0.4): THREE.Mesh {
  const m = new THREE.Mesh(PLANE, new THREE.MeshBasicMaterial({ map: softRound(), color: colour, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }));
  m.rotation.x = -Math.PI / 2; m.scale.set(w, d, 1); m.renderOrder = 2; return m;
}
/** A slanted beam of light, brightest at its start; `to` is where it lands. */
export function beam(from: THREE.Vector3, to: THREE.Vector3, w0: number, w1: number, colour: string, opacity: number): THREE.Mesh {
  const len = from.distanceTo(to), g = new THREE.CylinderGeometry(w0, w1, len, 4, 1, true); g.translate(0, -len / 2, 0); g.rotateY(Math.PI / 4); g.userData.own = true;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color(colour) }, uK: { value: opacity } },
    vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
    fragmentShader: 'uniform vec3 uC; uniform float uK; varying vec2 vU; varying float vF; void main(){ gl_FragColor = vec4(uC, uK * smoothstep(0.0, 0.25, vU.y) * (0.35 + 0.65 * vU.y) * vF); }' }));
  m.position.copy(from); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), to.clone().sub(from).normalize()); m.renderOrder = 5; return m;
}
