/** Up the hill in the north: a boat tied to an old post, stones that somebody carved long ago, the thing that answered the light, and what the old wood on the beach is when one sees it from above. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { StarBall } from '../memory/ball';
import { Rope } from '../stage/rope';
import { hear } from '../stage/sound';
import { COLUMNS, LOOKOUT, lookoutFeet, onFloor } from '../terrain/columns';
import { LATE } from '../terrain/mood';
import { onward } from '../terrain/heading';
import type { Spot2 } from '../terrain/places';
import { WRECK } from '../terrain/wreck';
import { brokenBoat } from './broken';
import { CORNERS, InkShip, quarters, type Corner } from './inkship';
import { NEEDS } from './mending';
import { mended } from './shore';
import { samy } from './voyage';
import { did } from '../story/tale';

/** Where the boat lies on the sand, and the way from there up to the columns. */
const BERTH = { x: 66.6, z: -146.1 }, SHORE: Spot2 = { x: 63.4, z: -140.6 };
export const UPHILL: Spot2[] = [{ x: 59.8, z: -133.2 }, { x: 53, z: -132 }, { x: 47, z: -137 }, { x: 42, z: -142.6 }, { x: 36, z: -147.2 }, { x: 29, z: -154 }, { x: 19, z: -165.6 }, { x: 11, z: -166.4 }, { x: 8, z: -165.6 }];
export const TO_LOOKOUT: Spot2[] = [{ x: 11, z: -166.4 }, { x: 14.6, z: -163 }, { x: 17.4, z: -158.6 }, { x: 21.1, z: -158.6 }];
/** The way to the last step from anywhere: whoever stands beside the steps (their feet are `low`) first goes around to where they begin. Pure. */
export function toLookout(at: Spot2, low: boolean): Spot2[] {
  const L = LOOKOUT, foot = TO_LOOKOUT[2], end = TO_LOOKOUT[3]; if (!low) return [end]; if (at.x > 17.9 || Math.hypot(at.x - foot.x, at.z - foot.z) < 3) { const s = at.z > L.z ? 1 : -1, ways: Spot2[] = [{ x: 23, z: L.z + s * 2.1 }, { x: 17.4, z: L.z + s * 2.1 }]; return at.x > 22.2 && Math.abs(at.z - L.z) < 1.9 ? [...ways, foot, end] : at.x > 17.9 ? [ways[1], foot, end] : [foot, end]; }
  return onward(TO_LOOKOUT, at);
}
const TO_SUN = new THREE.Vector3(...LATE.from).normalize(), BIG = 1.5, CHAIN = 1.5;
/** Half of a small blue boat lies on the rocks of the bay. */
export const BROKEN = { x: 84.4, z: -160.2 };
/** The boat in the small bay: her bow is on the sand, and a rope holds her at an old post. */
export function moored(o: Outside): { bow: THREE.Vector3; post: THREE.Vector3; rope: Rope } {
  const { isle } = o, boat = mended(!!NEEDS[o.ctx.tale().boat].hole).furl(), rope = new Rope(18, 0.024), post = isle.wreck.post; o.berth.group.visible = false; boat.obj.position.set(BERTH.x, 0.14, BERTH.z); boat.obj.rotation.set(-0.05, 0.12, 0.05, 'YXZ'); boat.settle(); const half = brokenBoat(); half.position.set(BROKEN.x, Math.max(0, isle.ground.land(BROKEN.x, BROKEN.z)) + 0.35, BROKEN.z); half.rotation.set(-0.12, 2.2, 0.75, 'YXZ'); half.scale.setScalar(0.85); isle.scene.add(boat.obj, rope.mesh, half); if (did(o.ctx.tale(), 'home')) { const f = samy(); boat.obj.updateMatrixWorld(); f.at.copy(boat.obj.localToWorld(new THREE.Vector3(0, 0.06, 0.1))); f.heading = boat.obj.rotation.y; isle.scene.add(f.obj); const was = o.onTick; o.onTick = (dt) => { was(dt); f.update(dt, o.hud.stage.time); }; } isle.ground.addWall({ x: BERTH.x, z: BERTH.z, w: 1.7, d: 4.9, turn: 0.12, y: -2, y1: 1.2 }); boat.obj.updateMatrixWorld();
  return { bow: boat.obj.localToWorld(new THREE.Vector3(0, 0.72, 2.3)), post, rope };
}
/** Links of steel from the beam down to the ball, and the hook on which they hang. */
function chain(nail: THREE.Vector3, long: number): THREE.Object3D {
  const steel = new THREE.MeshStandardMaterial({ color: '#8E9499', metalness: 0.75, roughness: 0.4 }), own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; }, n = Math.round(long / 0.062), links = new THREE.InstancedMesh(own(new THREE.TorusGeometry(0.03, 0.009, 5, 10).scale(0.75, 1.35, 1)), steel, n), m = new THREE.Matrix4(), g = new THREE.Group(); for (let i = 0; i < n; i++) links.setMatrixAt(i, m.makeRotationY((i % 2) * (Math.PI / 2) + 0.4).setPosition(nail.x, nail.y - 0.17 - i * 0.062, nail.z)); links.castShadow = true;
  const bend = new THREE.CatmullRomCurve3([[0, 0.03, 0], [0, -0.07, 0], [0.055, -0.13, 0], [0, -0.19, 0], [-0.055, -0.14, 0], [-0.05, -0.11, 0], [-0.075, -0.1, 0], [-0.09, -0.125, 0], [-0.07, -0.14, 0]].map(([x, y, z]) => new THREE.Vector3(nail.x + x, nail.y + y, nail.z + z))); g.add(links, new THREE.Mesh(own(new THREE.TubeGeometry(bend, 40, 0.013, 6)), steel)); return g;
}
/** The star ball on its chain between the columns, in the low sun: every small mirror throws a spot on the floor. */
export class Hanging {
  readonly group = new THREE.Group(); readonly ball: StarBall; readonly at: THREE.Vector3; /** How much sun reaches it (0..1). */ sun = 1; private lamp: [number, number, number]; private room;
  constructor(nail: THREE.Vector3, floor: number) {
    this.at = nail.clone().setY(nail.y - CHAIN - 0.17 * BIG); this.ball = new StarBall([nail.x, this.at.y + 0.17 + CHAIN / BIG, nail.z], CHAIN / BIG); this.ball.obj.scale.setScalar(BIG); this.ball.floor = onFloor; this.ball.speed = 0.02; this.group.add(this.ball.obj, this.ball.stars, chain(nail, CHAIN)); const s = this.at.clone().addScaledVector(TO_SUN, 90); this.lamp = [s.x, s.y, s.z]; this.room = { x0: nail.x - 90, x1: nail.x + 90, y0: floor + 0.015, y1: floor + 200, z0: nail.z - 90, z1: nail.z + 90 };
  }
  update(dt: number, eye: THREE.Vector3) { this.ball.speed += (0.02 - this.ball.speed) * Math.min(1, dt * 0.16); this.ball.update(dt, this.lamp, this.sun, this.room, eye); }
  dispose() { this.ball.dispose(); }
}
/** White shells on the floor: somebody laid an arrow. */
function shells(floor: number, from: Spot2, to: Spot2): THREE.InstancedMesh {
  const a = Math.atan2(to.z - from.z, to.x - from.x), P = Array.from({ length: 10 }, (_, i) => [i * 0.1, 0]).concat([1, 2, 3, 4].flatMap((i) => [[0.9 - i * 0.085, i * 0.085], [0.9 - i * 0.085, -i * 0.085]])), g = new THREE.SphereGeometry(0.066, 8, 5); g.scale(1, 0.45, 0.8); g.userData.own = true;
  const m = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ color: '#FBF6EA', roughness: 0.5 }), P.length), M = new THREE.Matrix4(); P.forEach(([u, v], i) => m.setMatrixAt(i, M.makeRotationY(i * 1.9).setPosition(from.x + Math.cos(a) * u * 1.35 - Math.sin(a) * v * 1.35, floor + 0.02, from.z + Math.sin(a) * u * 1.35 + Math.cos(a) * v * 1.35))); m.castShadow = m.receiveShadow = true; return m;
}

export async function upTheHill(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero, columns, wreck } = isle, name = ctx.dog, dog = isle.pal.dog, narrow = o.narrow, C = COLUMNS, F = columns.floor, tie = moored(o), hung = new Hanging(columns.nail, F), arrow = shells(F, { x: C.x + 3.1, z: C.z - 0.9 }, LOOKOUT), ink = new InkShip(wreck.plan, wreck.foot), was = o.onTick, hide = () => hud.mentor.hide(), hand = new THREE.Vector3(); let tied = false;
  /** When the player walks again, the way lies in front of them. */
  const look = (to: Spot2) => { isle.follow.yaw = Math.atan2(isle.body.x - to.x, isle.body.z - to.z); isle.follow.cut(); hero.face(to.x, to.z); };
  isle.scene.add(hung.group, arrow, ink.group); isle.fence = { x: 34, z: -150, r: 48 }; o.stay = ['Not that way!', 'Not that way. First I want to know what shone up there.']; o.onTick = (dt) => { was(dt); hung.group.visible = isle.camera.position.z < -100; if (hung.group.visible) hung.update(dt, isle.camera.position); if (!tied) tie.rope.hang(tie.bow, hero.hand(hand), 0.35); };

  /* ---- ashore ---- */
  isle.hour(LATE); hud.air.set({ sea: 0.6, wind: 0.2, birds: 0.7 }); isle.put(SHORE.x, SHORE.z, 0.9); hero.face(tie.post.x, tie.post.z); isle.pal.put(SHORE.x + 1.3, SHORE.z + 0.7, 2.6); void film.shot(narrow ? { eye: [71.4, 4, -128], look: [64, 0.9, -144.4], s: 0 } : { eye: [70.6, 2.9, -135.4], look: [61.2, 0.7, -143], s: 0 }); void hud.dim(false, 1200); await o.wait(1.6);
  await o.say('A small beach! And old wood in the sand.', 'A small beach behind the rocks. Old wood sticks out of the sand, a post, a few boards. The sea brings such things. The post looks strong.'); hide();
  await o.press('tie', '🪢', o.by('Tie the boat!', 'Tie the boat to the old post'), async () => { isle.pose = 'use'; hear.rope(); await o.wait(0.7); tied = true; tie.rope.hang(tie.bow, tie.post, 0.22); isle.pose = null; hear.creak(0.4); return true; }); o.well(); await o.wait(0.5); hear.bark(2); void isle.pal.show(56, -132, 5);
  o.think(o.by(`Up there it shone! Come, ${name}!`, `Up there it shone, over the hill. ${name} is already on the way.`), 3.6); look(UPHILL[1]); film.release(1.5);
  o.passing('crag', { x: 50, z: -133.5 }, 5, 'What is there?', `${name} barks at the mountain over there. I see rock, ivy and a few trees. What do you see, ${name}?`, () => { hear.bark(2); dog.joy(1); }); o.passing('flat', { x: 30, z: -153 }, 5, 'Look! Stones up there!', 'The hill is flat on top. No hill is that flat by itself.');
  await o.reach({ id: 'the-hill', icon: '✨', text: o.by('Up to the little stars!', 'Up to where it shone'), sign: 'Up the hill', at: [C.x, F + 5.2, C.z], way: UPHILL, reach: 1.8, hint: o.by('Up the hill, left of the big rock!', 'Past the old post, and then up the grass to the flat top of the hill.') });

  /* ---- the thing that answered ---- */
  hide(); hero.face(hung.at.x, hung.at.z); isle.pal.come(); hear.star(4); void film.shot(narrow ? { eye: [C.x + 6.5, F + 1.5, C.z + 7.8], look: [C.x + 0.1, F + 2.9, C.z - 2.6], s: 2.2 } : { eye: [C.x + 7.4, F + 1.7, C.z + 6], look: [C.x - 0.4, F + 2.5, C.z - 2.4], s: 2.2 }); for (const n of [2, 4, 7]) { await o.wait(0.7); hear.star(n, 0.7); }
  await o.say('The star ball! Our star ball!', 'The star ball. The one from our room, from the summer when I was six. It hangs here, between stones that are older than everything I know.'); hide(); hear.bark(2); dog.joy(1);
  const LOOK: Record<string, () => Promise<unknown>> = {
    ball: async () => { void film.shot({ eye: [hung.at.x + (narrow ? 2.3 : 2), hung.at.y + 0.55, hung.at.z + 3.2], look: [hung.at.x, hung.at.y - (narrow ? 0.4 : 0.15), hung.at.z], s: 1.2 }); await o.wait(1.2); await o.press('turn', '🪩', o.by('Turn it!', 'Turn the ball'), async (n) => { hung.ball.speed = 0.13 + n * 0.07; for (const k of [0, 2, 4, 5, 7]) hear.star(k + n, 0.8); void film.shot({ eye: [C.x + (narrow ? 5.4 : 6), F + 3.6, C.z + (narrow ? 6.4 : 4.6)], look: [C.x - 0.6, F + 0.7, C.z - 1.8], s: 2 }); await o.wait(1.7); return n >= 2; }); await o.say('It makes no light. It gives it back!', 'It has no lamp and no battery. It only gives back what comes to it: by day the sun, and at night a big light that turns. If somebody has repaired it.'); },
    chain: async () => { void film.shot({ eye: [columns.nail.x + 1.5, columns.nail.y - 0.3, columns.nail.z + 2.6], look: [columns.nail.x, columns.nail.y - (narrow ? 0.9 : 0.65), columns.nail.z], s: 1.2 }); await o.wait(1.3); await o.say('The chain is not old. Grandpa made that hook!', 'The stones are old, the chain is not. And that hook has a little loop at the end. I know only one man who bends his hooks like that. Grandpa.'); },
    stones: async () => { void film.shot({ eye: [C.x + 4.3, F + 1.6, C.z + 0.6], look: [C.x + 1.55, F + (narrow ? 1.5 : 1.9), C.z - 2.9], s: 1.2 }); await o.wait(1.3); await o.say('Lines from top to bottom, all the same!', 'Grooves from top to bottom. I count them once around: twenty, and one is like the other. Cut by hand, without one machine. In the books such columns are more than two thousand years old.'); },
  }, seen = new Set<string>(), wide = () => void film.shot(narrow ? { eye: [C.x + 6.5, F + 1.5, C.z + 7.8], look: [C.x + 0.1, F + 2.9, C.z - 2.6], s: 1 } : { eye: [C.x + 7.4, F + 1.7, C.z + 6], look: [C.x - 0.4, F + 2.5, C.z - 2.4], s: 1 });
  while (seen.size < 3) {
    const pins = [{ id: 'ball', icon: '🪩', label: 'Look at the star ball', x: hung.at.x, y: hung.at.y - 0.1, z: hung.at.z }, { id: 'chain', icon: '⛓️', label: 'Look at the chain', x: columns.nail.x, y: columns.nail.y - 0.15, z: columns.nail.z }, { id: 'stones', icon: '🏛️', label: 'Look at the old columns', x: C.x + 1.55, y: F + 0.9, z: C.z - 2.9 }].filter((p) => !seen.has(p.id));
    const id = await o.signs(pins, o.by('I look at everything!', 'I look at everything from near.')); seen.add(id); await LOOK[id](); hide(); wide(); await o.wait(1);
  }
  await o.say('They hung it here for me. They knew it!', 'They hung it here. For me. They knew the whole time.'); hide();
  // the dog has found an arrow
  const a: Spot2 = { x: C.x + 3.7, z: C.z - 0.9 }; isle.pal.free = false; dog.put(a.x - 1.2, a.z + 0.7, 0, F); dog.face(a.x, a.z); void film.shot({ eye: [a.x - 1.5, F + 2.1, a.z + (narrow ? 3.2 : 2.5)], look: [a.x + 0.3, F + (narrow ? -0.4 : 0.1), a.z], s: 1.4 }); await o.wait(1.1); hear.bark(3); hud.word('WOOF!', new THREE.Vector3(dog.at.x, F + 0.95, dog.at.z), { big: true }); dog.joy(1); await o.wait(0.7);
  await o.say('Shells! An arrow!', 'White shells, up here, so far from the beach. No bird does that. It is an arrow, and it points at the old steps.'); hide(); isle.pal.free = true; look({ x: 15, z: -165.8 }); film.release(1.4);
  await o.reach({ id: 'the-steps', icon: '🐚', text: o.by('Follow the arrow!', 'Where the arrow points'), sign: 'Up the old steps', at: [LOOKOUT.x + 0.8, lookoutFeet(isle.ground) + 1.7, LOOKOUT.z], way: TO_LOOKOUT, from: (p) => toLookout(p, isle.body.y < isle.ground.land(LOOKOUT.x, LOOKOUT.z) + 0.12), reach: 0.9, hint: o.by('Up the steps!', 'The steps that lead nowhere. I climb up to the last one.') });

  /* ---- the same ship, from above ---- */
  hide(); const M = { x: WRECK.x + 2.8, z: WRECK.z - 6.8 }; hero.face(M.x, M.z); await o.wait(0.4); hud.air.set({ sea: 0.7, wind: 0.35, birds: 0.4 }); void film.shot({ eye: [23, 24.5, -156.5], look: [M.x - (narrow ? 0 : 1), narrow ? -2 : 1.5, M.z], s: 4, zoom: narrow ? 0.98 : 1.55 }); await o.wait(4);
  await o.say('The old wood! From here it has a shape!', 'There is my boat. And there is the old wood. But from up here it is not just wood: one long dark line under the water, and small dots on both sides of it, two and two.'); await o.say('I draw it!', 'I can draw what is there. So I can draw what is missing, too.'); hide();
  let last: Corner | null = null; const drawn = new Set<number>(), left = new Set<Corner>(CORNERS), quarter = async (q: number, back: boolean) => { if (drawn.has(q)) return; drawn.add(q); hear.star(drawn.size + 1); for (let k = 0; k < 1; k += 0.07) { ink.quarter(q, k, back); await o.wait(0.04); } ink.quarter(q, 1); };
  const to = async (c: Corner) => { const way = quarters(last, c), a0 = last && CORNERS.indexOf(last); for (const q of way) await quarter(q, way.length === 1 && q !== a0); last = c; };
  while (left.size) { const c = (await o.signs([...left].map((id) => { const p = InkShip.corner(id, wreck.foot); return { id, icon: '✏️', label: { stern: 'The post on the beach', left: 'The dots near to me', bow: 'The end of the line, under the rocks', right: 'The dots on the other side' }[id], x: p.x, y: p.y, z: p.z }; }), o.by('I draw it! Tap the pencils!', 'My notebook, my pencil. I draw one line, from dot to dot, once around.'))) as Corner; left.delete(c); hear.click(); await to(c); }
  for (const q of [0, 1, 2, 3]) await quarter(q, false);
  await o.wait(0.5); hear.howl(0.4); hud.air.set({ sea: 0.9, wind: 0.6, birds: 0.2 }); for (let k = 0; k <= 1; k += 0.012) { ink.rise(k); if (Math.round(k / 0.012) % 9 === 0) hear.star(2 + Math.round(k * 9), 0.7); await o.wait(0.045); } ink.rise(1); await o.wait(0.6); hear.bark(3); dog.joy(1.5);
  await o.say('A ship! That is a ship!', "A ship. The line is her keel, and the rocks fell on her front. She was not sailing. She was parked here."); await o.say('And our boat is tied to her!', "Three masts. That was no fishing boat. ... And I have tied our boat to her."); hide(); for (let k = 0; k <= 1; k += 0.05) { ink.fade(k); await o.wait(0.05); } ink.fade(1);
  await hud.dim(true, 900); hung.dispose();
}
