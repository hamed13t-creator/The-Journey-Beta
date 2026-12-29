/** The little wind wheel on the railing of the tower: it fills the two batteries of the lamp. Three wooden blades, a dynamo in an iron box, a tail that keeps it in the wind. */
import { BOX, CONE, CYL, M, add, bake, grp, part } from '../island/kit';

export const HUB = 1.82;
/** Stands at zero and looks along +z; `wheel` turns around z. */
export function windWheel() {
  const obj = grp(), iron = M('#59615F'), dark = M('#33393A'), paint = M('#8FA79C'), wood = M('#B08B5C'), tip = M('#C4553A'), wheel = part(grp(0, HUB, 0.36)); wheel.name = 'wheel'; obj.add(wheel);
  add(BOX(0.24, 0.025, 0.24), iron, 0, 0.013, 0, obj); add(CYL(0.032, 0.042, HUB - 0.1, 10), iron, 0, (HUB - 0.1) / 2, 0, obj); for (const y of [0.55, 0.92]) add(BOX(0.12, 0.05, 0.16), dark, 0, y, 0.03, obj);
  add(CYL(0.055, 0.055, 0.1, 12), dark, 0, HUB - 0.09, 0, obj); add(CYL(0.095, 0.095, 0.4, 16), paint, 0, HUB, 0.09, obj).rotation.x = Math.PI / 2; for (const z of [-0.1, 0.28]) add(CYL(0.104, 0.104, 0.025, 16), dark, 0, HUB, z, obj).rotation.x = Math.PI / 2;
  add(CYL(0.013, 0.013, 0.62, 6), iron, 0, HUB, -0.4, obj).rotation.x = Math.PI / 2; add(BOX(0.012, 0.3, 0.3), paint, 0, HUB + 0.02, -0.78, obj); add(BOX(0.014, 0.07, 0.3), tip, 0, HUB + 0.13, -0.78, obj);
  add(CONE(0.07, 0.12, 14), dark, 0, 0, 0.06, wheel).rotation.x = Math.PI / 2; add(CYL(0.075, 0.075, 0.05, 14), iron, 0, 0, -0.02, wheel).rotation.x = Math.PI / 2;
  // every blade is broad at its root and stands a little across the wind
  for (let i = 0; i < 3; i++) { const b = grp(0, 0, 0, wheel); b.rotation.z = (i * Math.PI * 2) / 3; [[0.13, 0.16, 0.085, 0.5], [0.28, 0.16, 0.1, 0.36], [0.43, 0.16, 0.085, 0.24]].forEach(([y, h, w, a]) => { add(BOX(w, h, 0.018), wood, 0, y, 0, b).rotation.y = a; }); add(BOX(0.07, 0.07, 0.016), tip, 0, 0.54, 0, b).rotation.y = 0.18; }
  bake(obj); return { obj, wheel };
}
