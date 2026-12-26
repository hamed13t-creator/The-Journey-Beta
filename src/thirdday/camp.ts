/** Behind the old ship: somebody lives here. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { BOX, CONE, CYL, M, SPH, add, bake, grp } from '../island/kit';
import { choose } from '../stage/hands';
import { glow } from '../stage/light';
import { chance, plantsOf } from '../stage/outdoors';
import { hear } from '../stage/sound';
import { did, type Camp } from '../story/tale';
import type { Spot2 } from '../terrain/places';
import { Sailboat } from '../crossing/sailboat';
import { moored } from './hill';

const AT: Spot2 = { x: 73, z: -130.6 }, WAY: Spot2[] = [{ x: 62.5, z: -131 }, { x: 70.4, z: -132 }];
/** An old sail over a pole, stones around ashes, fish in a row, and everything in its place. `warm`: she has only just gone, and the book still lies there. */
function camp(warm: boolean): THREE.Group {
  const g = grp(), wood = M('#8A6B49'), sail = M('#CDBB95', { side: THREE.DoubleSide }), stone = M('#7E7A72'), steel = M('#8B9296', { metalness: 0.5, roughness: 0.4 });
  const cloth = new THREE.PlaneGeometry(2.3, 1.75, 6, 4); cloth.userData.own = true; const v = cloth.attributes.position; for (let i = 0; i < v.count; i++) v.setZ(i, Math.sin(v.getX(i) * 4) * 0.03 - (1 - (v.getY(i) * 1.14) ** 2) * 0.08); cloth.computeVertexNormals();
  for (const k of [-1, 1]) { const m = new THREE.Mesh(cloth, sail); m.position.set(0.5, 0.68, 1.5 + k * 0.52); m.rotation.set(k * -0.66, 0, 0); m.castShadow = m.receiveShadow = true; g.add(m); } for (const x of [-0.62, 1.62]) add(CYL(0.03, 0.035, 1.5, 7), wood, x, 0.72, 1.5, g); add(CYL(0.028, 0.028, 2.5, 7), wood, 0.5, 1.42, 1.5, g).rotation.z = Math.PI / 2; add(BOX(1.7, 0.08, 0.6), M('#5E6F66'), 0.55, 0.05, 1.5, g);
  for (let i = 0; i < 9; i++) { const a = (i / 9) * Math.PI * 2; add(SPH(0.1, 7, 5), stone, -1.0 + Math.cos(a) * 0.36, 0.04, -0.2 + Math.sin(a) * 0.36, g); } add(CYL(0.3, 0.34, 0.05, 14), M('#4B4744'), -1.0, 0.04, -0.2, g); for (const a of [0.4, 2.2]) add(CYL(0.035, 0.04, 0.4, 7), M('#2C2826'), -1.0, 0.1, -0.2, g).rotation.set(Math.PI / 2, 0, a);
  // the fish: one is missing at the end of the row
  for (const x of [0.4, 2.5]) add(CYL(0.025, 0.03, 1.35, 7), wood, x, 0.66, -0.5, g); add(CYL(0.012, 0.012, 2.1, 6), M('#CDB98C'), 1.45, 1.28, -0.5, g).rotation.z = Math.PI / 2; for (let i = 0; i < 5; i++) { const f = grp(0.65 + i * 0.32, 1.08, -0.5, g); add(CONE(0.055, 0.27, 6), M(i % 2 ? '#9A8C74' : '#8A7F6C'), 0, 0, 0, f).scale.z = 0.4; add(CONE(0.05, 0.08, 4), M('#7D705C'), 0, -0.16, 0, f).scale.z = 0.3; }
  add(CYL(0.045, 0.04, 0.1, 12), M('#C9D2D0'), -0.35, 0.06, 0.35, g); const row = grp(1.05, 0, 0.35, g); add(BOX(0.75, 0.03, 0.34), M('#D8D2C2'), 0, 0.03, 0, row); for (let i = 0; i < 3; i++) add(CYL(0.05, 0.05, 0.09, 12), M('#F3EFE4'), -0.27 + i * 0.14, 0.09, 0, row); for (const k of [-1, 1]) { add(BOX(0.012, 0.012, 0.2), steel, 0.24 + k * 0.02, 0.055, -0.03, row).rotation.y = k * 0.16; add(CYL(0.026, 0.026, 0.01, 10), steel, 0.24 - k * 0.035, 0.055, 0.1, row); }
  if (warm) { const b = grp(-0.1, 0.02, 0.72, g); add(BOX(0.24, 0.05, 0.32), M('#5A3B4E'), 0, 0.03, 0, b); add(BOX(0.22, 0.012, 0.3), M('#EFE6CC'), 0, 0.06, 0, b); }
  bake(g); if (warm) { const l = glow('#FF7A2E', 0.7, 0.5); l.position.set(-1.0, 0.14, -0.2); g.add(l); } return g;
}
export async function theCamp(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, { film, hero } = isle, dog = isle.pal.dog, g = isle.ground, tale = ctx.tale(), warm = !did(tale, 'home'), cap = did(tale, 'cap'), F = g.land(AT.x, AT.z), hide = () => hud.mentor.hide(), c = camp(warm), at = (x: number, y: number, z: number): [number, number, number] => [AT.x + x, F + y, AT.z + z]; moored(o);
  c.position.set(AT.x, F, AT.z); isle.scene.add(c); const boat = new Sailboat().furl(), B = { x: AT.x + 6.4, z: AT.z - 0.6 }; boat.mast.visible = false; boat.obj.scale.setScalar(0.72); boat.obj.position.set(B.x, g.land(B.x, B.z) + 0.12, B.z); boat.obj.rotation.set(0, 0.5, 0.16); const leaves = plantsOf(Array.from({ length: 7 }, (_, i) => ({ m: 'bush' as const, x: B.x + (chance(i) - 0.5) * 1.8, y: g.land(B.x, B.z) + 0.25 + chance(i + 9) * 0.4, z: B.z - 1.6 + i * 0.52, ry: i * 2, s: 0.55 }))); isle.scene.add(boat.obj, leaves);
  isle.buildings.light.renew(); hud.air.set({ sea: 0.5, wind: 0.15 }); isle.put(56.5, -130.4, 0); isle.pal.put(57.6, -129.8, 0); hero.face(AT.x, AT.z); void film.shot({ eye: [51.5, g.land(51.5, -128) + 2.7, -128], look: [64, 2, -131.4], s: 0 }); void hud.dim(false, 1200); await o.wait(1.6); hear.whine();
  await o.say(`What do you smell, ${ctx.dog}?`, `The nose of ${ctx.dog} goes up into the wind, and it does not point at the boat.`); hide(); film.release(1.4);
  await o.reach({ id: 'the-camp', icon: '👃', text: `Follow ${ctx.dog}!`, sign: 'Behind the old ship', at: at(-1, 1.7, 0), way: WAY, reach: 1.7, hint: o.by('Behind the ship!', 'Behind the ship, where nobody sees it from the sea.') });
  isle.pal.free = false; hero.face(AT.x, AT.z); const wide = (s = 1.6) => void film.shot({ eye: narrow ? at(-3.6, 3.4, -5.6) : at(-3.2, 2.5, -4.4), look: at(0.5, 0.5, 0.4), s }); wide(); await o.wait(1.6); await o.say('A tent! Somebody lives here!', 'A tent, made of an old sail. Somebody lives here.'); hide();
  const LOOK: Record<string, [[number, number, number], [number, number, number], string, string]> = {
    ash: [at(-2.1, 1.3, -1.8), at(-1, 0.1, -0.2), warm ? 'The ashes are still warm!' : 'The ashes are cold.', warm ? 'I hold my hand over the ashes. Still warm. A few minutes earlier, and we would have shaken hands.' : 'Cold ashes, two or three days old. Whoever lives here had time to go.'],
    fish: [at(0.4, 1.7, -2.9), at(1.5, 0.95, -0.5), 'Fish in a row. One is missing!', 'Fish, dried in the wind, all of them the same distance apart. Only at the end one is missing. Dinner.'],
    aid: [at(0.6, 1.2, -0.9), at(1.05, 0.05, 0.35), 'Bandages. So tidy!', 'Bandages, rolled tightly, and a small pair of scissors, in one straight row. Nobody taught a thief to be so tidy.'],
    ...(warm ? { book: [at(-0.7, 1.1, -0.3), at(-0.1, 0.05, 0.72), 'A notebook, full of our sign!', 'One cup. And a notebook. A ring, three waves, a star. On every page, again and again, in a careful hand.'] as [[number, number, number], [number, number, number], string, string] } : {}),
    boat: [at(3.2, 2.3, -3.4), [B.x, F + 0.4, B.z], 'A boat under branches!', 'Under the branches lies a small boat. So nobody swims here, and nobody has to stay.'],
  }, seen = new Set<string>(), ICON: Record<string, [string, string, [number, number, number]]> = { ash: ['🔥', 'Feel the ashes', at(-1, 0.5, -0.2)], fish: ['🐟', 'Look at the fish', at(1.5, 1.5, -0.5)], aid: ['🩹', 'Look at the white rolls', at(1.05, 0.4, 0.35)], book: ['📓', 'Look into the notebook', at(-0.1, 0.4, 0.72)], boat: ['🌿', 'Look under the branches', [B.x, F + 1.4, B.z]] };
  while (seen.size < 3) { const id = await o.signs(Object.keys(LOOK).filter((k) => !seen.has(k)).map((k) => { const [icon, label, [x, y, z]] = ICON[k]; return { id: k, icon, label, x, y, z }; }), o.by('Who lives here? I look around!', 'Things talk about the people who own them.')); seen.add(id); const [eye, look, a, b] = LOOK[id]; void film.shot({ eye, look, s: 1.1 }); await o.wait(1.1); await o.say(a, b); hide(); wide(1.1); await o.wait(0.8); }
  dog.put(AT.x - 1.7, AT.z - 0.5, 1.2, g.land(AT.x - 1.7, AT.z - 0.5)); dog.dogRest('eat'); hear.whine(); await o.wait(0.5); await o.say('Here sleeps our thief!', 'So this is where our thief sleeps.'); await o.say(`${ctx.dog} lies down by the fire. As if this was home!`, `And ${ctx.dog} lies down beside the fire, as if this was not the first time.`); hide();
  const done = await choose<Camp>(o, 'hero', o.by('What do I do now?', 'Nobody is here. Nobody would see it. What do I do?'), [{ id: 'wait', icon: '⏳', name: 'Sit down and wait' }, ...(warm ? [{ id: 'take' as const, icon: '📓', name: 'Take the notebook' }] : []), { id: 'leave', icon: '👣', name: 'Touch nothing and go' }, { id: 'thanks', icon: '🎁', name: cap ? 'Leave something as thanks for the cap' : 'Leave something here' }]);
  ctx.tell({ camp: done }); const SAY: Record<Camp, [string, string]> = {
    wait: ['Nobody comes. But somebody looks at us!', 'I wait until my foot falls asleep. Nobody comes. But the whole time somebody is looking at my back.'], take: ['I take it. Is that right?', 'I put it into my bag. It is very light, and it does not feel good at all.'],
    leave: ['I touch nothing.', 'I touch nothing. Somebody was in my house and took nothing either. Now we are even.'], thanks: cap ? ['Thank you for the cap!', 'My last good bread, wrapped in a clean cloth. For the cap. And I fold the cloth as well as I can.'] : ['Bread, for you!', 'My last good bread, wrapped in a clean cloth. Whoever sleeps here is a guest too.'],
  };
  if (done === 'wait') { isle.pose = 'sit'; await hud.dim(true, 900); await o.wait(0.8); await hud.dim(false, 900); hear.crack(); hear.whine(); await o.wait(0.8); isle.pose = null; } else if (done !== 'leave') { isle.pose = 'pick'; hear.paper(); await o.wait(1); isle.pose = null; }
  await o.say(...SAY[done]); hide(); await hud.dim(true, 1100);
}
