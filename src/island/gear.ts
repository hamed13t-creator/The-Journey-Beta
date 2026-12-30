/**
 * What a traveller wears over their clothes: a scarf whose ends wave in the wind, and a backpack.
 * The scarf itself is a piece of clothing (wardrobe.ts); the loose ends and the pack are meshes of their own on the back.
 */
import * as THREE from 'three';
import { RB, CYL, SPH, TOR, M, grp, add, bake } from './kit';

/** Seconds, for everything made of cloth; whoever draws the picture moves it on. `gust` 0..1 is how hard the wind blows. */
export const wind = { time: { value: 0 }, gust: { value: 0.35 } };
type Joints = number[][];
const NECK = 4, CHEST = 3;

/** A canvas backpack with a rolled blanket on top and two straps, from the chest bone: the bag that the player packs. It hangs on the back, or lies somewhere on its own. */
export const PACK = 'pack';
export function backpack(): THREE.Object3D {
  const all = grp(), g = grp(0, 0.02, -0.2, all), canvas = M('#8A5A34'), flap = M('#6E4527'), strap = M('#5A3A22');
  add(RB(0.36, 0.42, 0.18, 0.06), canvas, 0, -0.04, -0.03, g);
  add(RB(0.38, 0.16, 0.2, 0.05), flap, 0, 0.13, -0.035, g);
  add(RB(0.2, 0.15, 0.06, 0.03), flap, 0, -0.12, -0.135, g);
  const roll = add(CYL(0.062, 0.062, 0.42, 10), M('#B9A57C'), 0, 0.255, -0.02, g); roll.rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) { add(TOR(0.064, 0.012, 5, 12), strap, s * 0.12, 0.255, -0.02, g).rotation.y = Math.PI / 2; add(RB(0.045, 0.34, 0.03, 0.012), strap, s * 0.13, 0.04, 0.31, g).rotation.z = s * 0.1; add(RB(0.045, 0.03, 0.34, 0.012), strap, s * 0.135, 0.215, 0.14, g); }
  all.name = PACK; return bake(all);
}

const CLOTH = new Map<string, THREE.MeshStandardMaterial>();
function cloth(colour: string): THREE.MeshStandardMaterial {
  let m = CLOTH.get(colour); if (m) return m;
  m = new THREE.MeshStandardMaterial({ color: colour, roughness: 0.9, side: THREE.DoubleSide });
  m.userData.keep = true;                                       // stays on its own: baking would stop the wind
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uTime = wind.time; sh.uniforms.uGust = wind.gust;
    sh.vertexShader = 'uniform float uTime, uGust;\n' + sh.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
      float along = 1.0 - uv.y, lift = along * along;
      float flap = sin(uTime * (5.0 + 4.0 * uGust) - along * 5.0 + uv.x * 0.8 + position.x * 9.0);
      transformed.z -= lift * (0.10 + 0.42 * uGust) + flap * along * (0.02 + 0.07 * uGust);
      transformed.y += lift * 0.34 * uGust;
      transformed.x += sin(uTime * 3.1 - along * 4.0) * along * 0.05 * (0.4 + uGust);`);
  };
  CLOTH.set(colour, m); return m;
}
/** The two loose ends, hanging down the back from the chest bone. */
export function scarfTail(bones: Joints, colour: string, back = 0.135): THREE.Object3D {
  const n = bones[NECK], c = bones[CHEST], g = grp(0.05, n[1] - c[1] + 0.05, n[2] - c[2] - back);
  for (const [x, len, turn] of [[-0.045, 0.6, 0.1], [0.045, 0.46, -0.12]]) {
    const p = new THREE.PlaneGeometry(0.1, len, 2, 9); p.translate(x, -len / 2, 0); p.userData.own = true;
    const m = new THREE.Mesh(p, cloth(colour)); m.rotation.z = turn; m.castShadow = true; m.frustumCulled = false; g.add(m);
  }
  g.userData.part = true;
  return g;
}
/** The cap that the sea takes, and that comes back. */
export function capModel(): THREE.Object3D { const g = grp(), cloth = M('#C4553A'); const top = add(SPH(0.115, 16, 10), cloth, 0, 0.02, 0, g); top.scale.set(1, 0.72, 1.12); const peak = add(CYL(0.1, 0.1, 0.014, 18), cloth, 0, -0.02, 0.1, g); peak.scale.set(0.95, 1, 1.05); add(SPH(0.014, 8, 6), M('#8C3A28'), 0, 0.105, 0, g); return bake(g); }
