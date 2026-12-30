/** Around the rib of the mountain, behind branches: a small hollow, and somebody lives here. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { BOX, CONE, CYL, M, SPH, add, bake, grp } from '../island/kit';
import { glow } from '../stage/light';
import { h } from '../game/dom';
import { drawSign } from '../stage/sign';
import { hear } from '../stage/sound';
import type { Spot2 } from '../terrain/places';
import { BRANCHES, NOOK } from '../terrain/crag';
import { BROKEN, moored } from './hill';

const AT: Spot2 = { x: NOOK.x - 0.3, z: NOOK.z + 0.2 }, WAY: Spot2[] = [{ x: 33, z: -122.6 }, { x: 28.6, z: -124.6 }, { x: 24.6, z: -121.6 }, { x: BRANCHES.x + 0.3, z: BRANCHES.z - 1.5 }];
/** It stands there from the first day in the north. Nobody sees it who does not walk around the rib. */
export function campStands(o: Outside): void { const c = camp(); c.position.set(AT.x, o.isle.ground.land(AT.x, AT.z), AT.z); o.isle.crag.behind.add(c); }
/** An old sail over a pole, stones around ashes, fish in a row, and everything in its place. Somebody has only just gone. */
function camp(): THREE.Group {
  const g = grp(), wood = M('#8A6B49'), sail = M('#CDBB95', { side: THREE.DoubleSide }), stone = M('#7E7A72'), steel = M('#8B9296', { metalness: 0.5, roughness: 0.4 });
  const cloth = new THREE.PlaneGeometry(2.3, 1.75, 6, 4); cloth.userData.own = true; const v = cloth.attributes.position; for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin(v.getX(i) * 4) * 0.03 - (1 - (v.getY(i) * 1.14) ** 2) * 0.08); cloth.computeVertexNormals();
  for (const k of [-1, 1]) { const m = new THREE.Mesh(cloth, sail); m.position.set(0.5, 0.68, 1.5 + k * 0.52); m.rotation.set(k * -0.66, 0, 0); m.castShadow = m.receiveShadow = true; g.add(m); } for (const x of [-0.62, 1.62]) add(CYL(0.03, 0.035, 1.5, 7), wood, x, 0.72, 1.5, g); add(CYL(0.028, 0.028, 2.5, 7), wood, 0.5, 1.42, 1.5, g).rotation.z = Math.PI / 2; add(BOX(1.7, 0.08, 0.6), M('#5E6F66'), 0.55, 0.05, 1.5, g);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(SPH(0.1, 7, 5), stone, -1.0 + Math.cos(a) * 0.36, 0.04, -0.2 + Math.sin(a) * 0.36, g); } add(CYL(0.3, 0.34, 0.05, 14), M('#4B4744'), -1.0, 0.04, -0.2, g); for (const a of [0.4, 2.2]) add(CYL(0.035, 0.04, 0.4, 7), M('#2C2826'), -1.0, 0.1, -0.2, g).rotation.set(Math.PI / 2, 0, a);
  // the fish: one is missing at the end of the row
  for (const x of [0.4, 2.5]) add(CYL(0.025, 0.03, 1.35, 7), wood, x, 0.66, -0.5, g); add(CYL(0.012, 0.012, 2.1, 6), M('#CDB98C'), 1.45, 1.28, -0.5, g).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const f = grp(0.65 + i * 0.32, 1.08, -0.5, g); add(CONE(0.055, 0.27, 6), M(i % 2 ? '#9A8C74' : '#8A7F6C'), 0, 0, 0, f).scale.z = 0.4; add(CONE(0.05, 0.08, 4), M('#7D705C'), 0, -0.16, 0, f).scale.z = 0.3; }
  add(CYL(0.045, 0.04, 0.1, 12), M('#C9D2D0'), -0.35, 0.06, 0.35, g); const row = grp(1.05, 0, 0.35, g); add(BOX(0.75, 0.03, 0.34), M('#D8D2C2'), 0, 0.03, 0, row); for (let i = 0; i < 3; i++) add(CYL(0.05, 0.05, 0.09, 12), M('#F3EFE4'), -0.27 + i * 0.14, 0.09, 0, row); for (const k of [-1, 1]) { add(BOX(0.012, 0.012, 0.2), steel, 0.24 + k * 0.02, 0.055, -0.03, row).rotation.y = k * 0.16; add(CYL(0.026, 0.026, 0.01, 10), steel, 0.24 - k * 0.035, 0.055, 0.1, row); }
  { const b = grp(-0.1, 0.02, 0.72, g); add(BOX(0.24, 0.05, 0.32), M('#5A3B4E'), 0, 0.03, 0, b); add(BOX(0.22, 0.012, 0.3), M('#EFE6CC'), 0, 0.06, 0, b); }
  bake(g); const l = glow('#FF7A2E', 1.1, 0.8); l.position.set(-1.0, 0.14, -0.2); g.add(l); return g;
}
export async function theCamp(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, { film, hero } = isle, dog = isle.pal.dog, g = isle.ground, F = g.land(AT.x, AT.z), hide = () => hud.mentor.hide(), at = (x: number, y: number, z: number): [number, number, number] => [AT.x + x, F + y, AT.z + z]; moored(o);
  isle.buildings.light.renew(); hud.air.set({ sea: 0.5, wind: 0.15 }); isle.put(37, -119.4, 0); isle.pal.put(35.6, -120, 0); hero.face(30, -121); void film.shot({ eye: narrow ? [44, 11.6, -126] : [43.4, 10.6, -124.6], look: [34, 8.6, -118.4], s: 0 }); void hud.dim(false, 1200); await o.wait(1.6); hear.whine();
  hide(); isle.follow.yaw = Math.atan2(8, 3); isle.follow.cut(); film.release(1.4);
  await o.reach({ id: 'the-camp', icon: '👃', text: `Follow ${ctx.dog}!`, sign: 'Around the rock', at: [BRANCHES.x, g.land(BRANCHES.x, BRANCHES.z) + 1.7, BRANCHES.z], way: WAY, reach: 1.3, hint: 'Around the rock, behind the trees!' });
  hero.face(BRANCHES.x, BRANCHES.z); void film.shot({ eye: [BRANCHES.x + 1.6, g.land(BRANCHES.x, BRANCHES.z - 4) + 1.7, BRANCHES.z - 5], look: [BRANCHES.x - 0.8, F + 1.4, BRANCHES.z + 1], s: 1 }); hear.bark(1); await o.wait(1);
  await o.press('branches', '🌿', 'Push the branches away!', async () => { isle.pose = 'use'; hear.drag(); hear.scratch(); await o.wait(0.6); isle.crag.part(); isle.pose = null; return true; }); await hud.dim(true, 350); isle.put(AT.x + 0.4, AT.z - 3.4, 0); hero.face(AT.x, AT.z); isle.pal.put(AT.x - 1, AT.z - 3, 0); void film.shot({ eye: narrow ? at(-1.9, 3.2, -6.4) : at(-1.7, 2.3, -5.2), look: at(0.3, 0.6, 0.3), s: 0 }); void hud.dim(false, 350);
  isle.pal.free = false; hero.face(AT.x, AT.z); const wide = (s = 1.6) => void film.shot({ eye: narrow ? at(-1.9, 3.2, -6.4) : at(-1.7, 2.3, -5.2), look: at(0.3, 0.6, 0.3), s }); wide(); await o.wait(1.6); hide();
  const LOOK: Record<string, { eye: [number, number, number]; look: [number, number, number]; icon: string; label: string; at: [number, number, number] }> = {
    ash: { eye: at(-2.1, 1.3, -1.8), look: at(-1, 0.1, -0.2), icon: '🔥', label: 'Feel the ashes', at: at(-1, 0.5, -0.2) }, aid: { eye: at(0.6, 1.2, -0.9), look: at(1.05, 0.05, 0.35), icon: '🩹', label: 'White bandages', at: at(1.05, 0.4, 0.35) },
    book: { eye: at(-0.7, 1.1, -0.3), look: at(-0.1, 0.05, 0.72), icon: '📓', label: 'A notebook, and one cup', at: at(-0.1, 0.4, 0.72) }, boat: { eye: [57, 9, -126], look: [BROKEN.x, 0.8, BROKEN.z], icon: '👁️', label: 'Look down at the bay', at: at(0.6, 1, -2.2) },
  }, seen = new Set<string>();
  dog.put(AT.x - 1.7, AT.z - 0.5, 1.2, g.land(AT.x - 1.7, AT.z - 0.5)); dog.dogRest('idle');
  while (seen.size < 4) { const id = await o.signs(Object.entries(LOOK).filter(([k]) => !seen.has(k)).map(([k, q]) => ({ id: k, icon: q.icon, label: q.label, x: q.at[0], y: q.at[1], z: q.at[2] })), 'Who lives here?'), q = LOOK[id], far = id === 'boat'; seen.add(id); void film.shot({ eye: q.eye, look: q.look, s: far ? 0 : 1.1, zoom: far ? 3 : 1 }); await o.wait(1.1); if (id === 'book') await openNotes(hud.el); else await o.wait(1.9); wide(far ? 0 : 1.1); await o.wait(0.8); }
  void film.shot({ eye: at(0.9, 1.3, -1.6), look: at(-0.35, 0.1, 0.35), s: 1.2 }); await o.wait(1.2);
  await o.press('bread', '🍞', 'Bread, in the white cloth', async () => { isle.pose = 'pick'; hear.paper(); await o.wait(0.9); isle.pose = null; const b = bundle(); b.position.set(...at(-0.62, 0.02, 0.42)); isle.scene.add(b); return true; }); await o.wait(1.6);
  wide(1.4); await o.wait(1); hear.crack(); hear.drop('wood', 0.3); hero.face(AT.x + 3, AT.z + 8); isle.pal.dog.dogRest('idle'); await o.wait(3.2);
  await hud.dim(true, 1100);
}
/** Bread in a white cloth, tied with a knot that somebody knows. */
function bundle(): THREE.Group { const g = grp(), c = M('#F1ECDD'); add(SPH(0.13, 14, 10), c, 0, 0.09, 0, g).scale.set(1.15, 0.75, 1); add(SPH(0.032, 8, 6), c, 0, 0.2, 0, g); for (const a of [0.4, 2.0, 3.6, 5.2]) { const q = add(CONE(0.035, 0.13, 6), c, Math.cos(a) * 0.07, 0.215, Math.sin(a) * 0.07, g); q.rotation.set(Math.sin(a) * 1.2, 0, -Math.cos(a) * 1.2); } return g; }
/** The last page of the notebook. */
function openNotes(host: HTMLElement): Promise<void> {
  return new Promise((done) => { const sign = h('canvas', { width: 120, height: 120 }) as HTMLCanvasElement; drawSign(sign.getContext('2d')!, 60, 60, 46, '#4b4642');
    const el = h('div.letter', { role: 'dialog', 'aria-label': 'The last page of the notebook' }, h('div.letter-paper.notes', sign, h('p', 'mast'), h('p', 'rope'), h('p', '14 boards'), h('p', h('s', 'Ask them?'))), h('div.letter-btns', h('button.mt-btn.go', { type: 'button', 'data-act': 'fold', onclick: () => { hear.paper(); el.remove(); done(); } }, 'Leave it as it was ▸'))); host.append(el); hear.paper(); });
}
