/** The lighthouse as it stands on the island, and the light in its lamp room. */
import * as THREE from 'three';
import { BOX, CONE, CYL, M, RB, SPH, TOR, add, bake, grp, hash, part } from './kit';
import { haloTex } from './sprites';

/**
 * The old lighthouse on the hill: a weathered stone tower with a red band, a gallery and a glass lamp room.
 * The lamp itself and its beam are separate parts, so that they can be lit.
 */
export type Tower = THREE.Group & { userData: { lamp: THREE.Mesh; beam: THREE.Group } };
export function lighthouse(): Tower {
  const g = grp(), S = '#E9E2D0', S2 = '#CFC6B0', R = '#B5483A', D = '#4A4038';
  add(CYL(0.6, 0.72, 0.16, 12), M('#8F8878'), 0, 0.04, 0, g);
  for (let i = 0; i < 11; i++) { const a = i * 0.571; add(SPH(0.12 + hash(i + 40) * 0.09, 6, 4), M(i % 2 ? '#8B8578' : '#9C9588'), Math.cos(a) * 0.7, 0.05, Math.sin(a) * 0.7, g); }
  const at = (y: number) => 0.46 - y * 0.075;                                       // the tower narrows upwards
  for (let i = 0; i < 6; i++) { const y = 0.1 + i * 0.44; add(CYL(at(y + 0.44), at(y), 0.44, 14), M(i === 2 || i === 4 ? R : i % 2 ? S : S2), 0, y + 0.22, 0, g); }
  for (let i = 0; i < 14; i++) { const y = 0.25 + hash(i + 9) * 2.2, a = hash(i + 77) * 6.28; add(BOX(0.13, 0.07, 0.05), M(i % 3 ? S2 : '#B9AF98'), Math.cos(a) * at(y), y, Math.sin(a) * at(y), g).rotation.y = -a + Math.PI / 2; }
  add(RB(0.24, 0.42, 0.08, 0.03), M('#6B4426'), 0.27, 0.34, 0.36, g).rotation.y = 0.64;     // door
  for (const [y, a] of [[1.05, 0.3], [1.75, 1.1]] as const) { add(BOX(0.13, 0.18, 0.06), M(D), Math.sin(a) * at(y), y, Math.cos(a) * at(y), g).rotation.y = a; }
  add(CYL(0.44, 0.36, 0.1, 14), M(S2), 0, 2.78, 0, g);                                 // gallery
  for (let i = 0; i < 10; i++) { const a = (i / 10) * 6.283; add(CYL(0.012, 0.012, 0.2, 4), M(D), Math.cos(a) * 0.4, 2.92, Math.sin(a) * 0.4, g); }
  add(TOR(0.4, 0.014, 5, 20), M(D), 0, 3.02, 0, g).rotation.x = Math.PI / 2;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; add(CYL(0.018, 0.018, 0.42, 4), M(D), Math.cos(a) * 0.22, 3.04, Math.sin(a) * 0.22, g); }
  add(CONE(0.34, 0.3, 14), M(R), 0, 3.4, 0, g); add(SPH(0.05, 8, 6), M(D), 0, 3.57, 0, g);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 8), new THREE.MeshBasicMaterial({ color: '#3B3A38' })); lamp.position.y = 3.04; lamp.userData.keep = true;
  const beam = part(grp(0, 3.04, 0));
  bake(g);
  g.add(lamp, beam);
  g.userData = { lamp, beam };
  g.name = 'lighthouse';
  return g as Tower;
}

/** Light the lamp: 0 is dark, a little is a glow in the lamp room, from 0.3 on two beams turn over the sea. */
export function shine(t: Tower, k: number, night: { value: number }): void {
  const { lamp, beam } = t.userData;
  (lamp.material as THREE.MeshBasicMaterial).color.set('#3B3A38').lerp(new THREE.Color('#FFE9A8'), Math.min(1, k * 2.5));
  for (const c of beam.children.slice()) { (c as THREE.Mesh).geometry.dispose(); c.removeFromParent(); }
  if (k <= 0) return;
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color: '#FFDf90', transparent: true, opacity: 0.35 + k * 0.6, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
  halo.scale.setScalar(0.8 + k * 2.4); beam.add(halo);
  if (k < 0.3) return;
  for (const s of [0, Math.PI]) {
    const len = 4 + k * 16, g = new THREE.CylinderGeometry(0.1, 0.25 + k * 1.5, len, 18, 1, true); g.translate(0, -len / 2, 0); g.rotateX(-Math.PI / 2 + 0.05); g.rotateY(s);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.AdditiveBlending, uniforms: { uL: { value: len }, uK: { value: k }, uN: night },
      vertexShader: 'varying float vD; varying float vF; void main(){ vD = length(position.xz); vec4 mv = modelViewMatrix * vec4(position, 1.0); vF = abs(dot(normalize(normalMatrix * normal), normalize(-mv.xyz))); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'uniform float uL, uK, uN; varying float vD; varying float vF; void main(){ float a = pow(1.0 - clamp(vD / uL, 0.0, 1.0), 1.6); gl_FragColor = vec4(1.0, 0.88, 0.58, a * uK * vF * vF * (0.12 + uN * 0.38)); }' }));
    m.renderOrder = 5; beam.add(m);
  }
}
