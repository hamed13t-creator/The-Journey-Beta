/** A hot afternoon, an empty bottle, and a thin line of water that comes out of nowhere. */
import * as THREE from 'three';
import type { DayCtx } from '../firstday';
import type { OnOpen, Outside } from '../firstday/outside';
import { hear } from '../stage/sound';
import { sfx } from '../island/sfx';
import { Play } from '../stage/play';
import { did, note } from '../story/tale';
import { CRAG } from '../terrain/crag';
import type { Spot2 } from '../terrain/places';
import { GAP, Green, POOL, TREE, WALL } from './green';
import { moored } from './hill';

/** Where the water runs, from the rock down to the sea. */
const RUN: Spot2[] = [{ x: 43.4, z: -114.4 }, { x: 44.2, z: -120 }, { x: 46.6, z: -125.6 }, { x: 51.5, z: -129.6 }, { x: 57, z: -132.6 }, { x: 61.5, z: -136 }, { x: 64.5, z: -141 }];
/** The way up beside it. */
export const UP: Spot2[] = [{ x: 59, z: -132 }, { x: 53, z: -128.6 }, { x: 47.6, z: -125 }, { x: 43.2, z: -117.2 }];
export async function theRock(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, { film, hero } = isle, dog = isle.pal.dog, g = isle.ground, hide = () => hud.mentor.hide(), curve = new THREE.CatmullRomCurve3(RUN.map((p) => new THREE.Vector3(p.x, 0, p.z))), P: number[] = [], I: number[] = [], N = 120; moored(o);
  for (let i = 0; i <= N; i++) { const p = curve.getPoint(i / N), t = curve.getTangent(i / N), w = 0.09 + 0.05 * Math.sin(i * 0.9); for (const k of [-1, 1]) { const x = p.x - t.z * w * k, z = p.z + t.x * w * k; P.push(x, g.land(x, z) + 0.05, z); } if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
  const run = new THREE.BufferGeometry(); run.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); run.setIndex(I); run.computeVertexNormals(); const water = new THREE.MeshStandardMaterial({ color: '#8FD3D6', roughness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }); isle.scene.add(new THREE.Mesh(run, water));
  isle.buildings.light.renew(); hud.air.set({ sea: 0.5, wind: 0.1, birds: 0.4 }); isle.put(63.5, -134.5, 0); isle.pal.put(62.2, -133.6, 0); hero.face(62, -137); void film.shot({ eye: narrow ? [68.5, 4.2, -139.5] : [68, 3.6, -138.6], look: [61, 1.6, -134], s: 0 }); void hud.dim(false, 1200); await o.wait(1.6);
  hear.bottle(1); await o.say('My bottle is empty. And it is so hot!', 'I turn the bottle round. One drop. It thinks about it, and falls into the sand.'); hero.face(60, -134.8); void film.shot({ eye: [64.6, 3.4, -138], look: [58, 1.4, -132.8], s: 1.6 }); await o.wait(1.4); await o.say('Water! Where does it come from?', 'And here runs water. A line as thin as my finger, across the whole beach. There is no stream on this side. Where does it come from?'); hide(); film.release(1.4);
  await o.reach({ id: 'the-water', icon: '💧', text: o.by('Follow the water!', 'The thin line of water'), sign: 'Where the water comes from', at: [UP[2].x, g.land(UP[2].x, UP[2].z) + 1.4, UP[2].z], way: UP.slice(0, 3), reach: 1.6, hint: o.by('Up along the water!', 'Water always comes from above.') });
  const F = g.land(CRAG.x, CRAG.z - 4); isle.pal.free = false; void film.shot({ eye: narrow ? [48.5, F + 3.4, CRAG.z - 14] : [48, F + 2.8, CRAG.z - 12.4], look: [CRAG.x, F + 1.7, CRAG.z], s: 1.5 }); hero.face(CRAG.x, CRAG.z); dog.put(43.6, -119, 0, g.land(43.6, -119)); dog.face(CRAG.x + 1.4, CRAG.z); await o.wait(1.5);
  await o.say('Only a black rock.', 'Here it ends. Nothing but a black, curved rock.'); hide(); hear.bark(1); for (let k = 0; k < 1; k += 0.04) { const x = 43.6 + 0.6 * k, z = -119 + 4.6 * k; dog.put(x, z, 0.12, g.land(x, z)); await o.wait(0.04); } dog.obj.visible = false; hear.step('sand'); await o.wait(1.6);
  await o.say(`... ${ctx.dog}?`, `... ${ctx.dog}?`); hide(); film.release(1.2);
  await o.reach({ id: 'the-rock', icon: '🪨', text: `Where is ${ctx.dog}?`, sign: 'The black rock', at: [CRAG.x + 1.4, F + 1.8, CRAG.z - 0.6], way: UP.slice(3), reach: 1.3, hint: o.by('To the black rock!', 'A dog does not walk through stone. I look at it from the side.') });
  hero.face(CRAG.x + 2, CRAG.z + 0.4); void film.shot({ eye: [CRAG.x - 2.6, F + 1.9, CRAG.z - 3.4], look: [CRAG.x + 1.7, F + 1.2, CRAG.z], s: 1.4 }); await o.wait(1.3); await o.say('A gap! I fit in from the side!', 'From the front it is one rock. From the side there is a gap, just as wide as I am.'); hide(); await hud.dim(true, 1100);
}

/** Cool air, green light, and nobody who says what to do. The player goes when the player wants to go. */
export async function behindTheRock(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  const s = new Green(ctx.look), p = new Play<Green, DayCtx>(ctx, s, 'sand'), done = new Set<string>(), hide = () => p.hud.mentor.hide(); onOpen(p); await p.hud.dim(true, 0); p.hud.air.set({}); let over = false, out: () => void = () => {}; const gone = new Promise<void>((r) => { out = r; });
  s.look({ x: 0, y: 1.2, z: -0.6, dist: 8 }); s.cut(); void p.hud.dim(false, 2200); void (async () => { while (!over) { await p.wait(1.7 + Math.random() * 1.6); if (!over) hear.drop('water', 0.3, 0, 0.35); } })();
  await p.wait(2.8); await s.walk(-1.2, 0.6, [0.4, -1]); await p.wait(1); await p.say('hero', p.by('Nobody told me about this...', 'Nobody told me about this.'), ['...']); hide(); s.look(null);
  p.list = () => [{ id: 'drink', icon: '💧', label: 'Drink', x: POOL.x, y: 0.4, z: POOL.z, stand: [POOL.x + 0.25, -0.62], next: !done.has('drink') }, { id: 'fig', icon: '🌳', label: 'Pick a fig', x: TREE.x, y: 1.5, z: TREE.z, stand: [TREE.x - 0.55, TREE.z + 0.4] }, { id: 'rest', icon: '🍃', label: 'Rest in the shade', x: 1.75, y: 0.4, z: 0.75, stand: [1.55, 0.6] },
    { id: 'wall', icon: '👁️', label: 'Look at the back wall', x: WALL.x, y: WALL.y, z: WALL.z, stand: [WALL.x, WALL.z + 0.55] }, ...(done.has('wall') ? [{ id: 'push', icon: '✋', label: 'Push the stones', x: WALL.x - 0.75, y: 0.75, z: WALL.z, stand: [WALL.x - 0.45, WALL.z + 0.55] as [number, number] }, { id: 'ear', icon: '👂', label: 'Put an ear on the wall', x: WALL.x + 0.85, y: 1.3, z: WALL.z, stand: [WALL.x + 0.7, WALL.z + 0.55] as [number, number] }] : []),
    { id: 'out', icon: '☀️', label: 'Go back to the beach', x: GAP.x - 0.3, y: 1.1, z: GAP.z + 0.2, stand: [GAP.x, GAP.z], next: done.has('drink') }];
  p.help = () => (done.has('drink') ? { x: WALL.x, z: WALL.z + 0.6, think: p.by('This wall is so straight...', 'Three walls are crooked, as rock is. The fourth is straight.'), radio: '...' } : { x: POOL.x + 0.25, z: -0.62, think: 'I am so thirsty.', radio: '...' });
  p.act = async (id) => {
    const again = done.has(id); done.add(id);
    if (id === 'out') { over = true; await p.say('hero', p.by('I will come back here.', 'I know now where I will sit when I have to think.')); hide(); out(); await p.wait(2); return; }
    if (id === 'drink') { s.hero.hold('pick'); s.look({ x: POOL.x, y: 0.6, z: POOL.z + 0.5, dist: 3.6 }, 1.6); hear.pour(); await p.wait(1.2); hear.bottle(0.6); s.hero.hold(null); if (!again) await p.say('hero', p.by('So cold! So good!', 'Cold, and sweet, and it tastes a little of stone. I drink until my teeth hurt, and then I fill the bottle.')); }
    if (id === 'fig') { s.hero.hold('use'); s.look({ x: TREE.x - 0.3, y: 1.1, z: TREE.z, dist: 3.8 }, 1.6); await p.wait(0.7); hear.munch(); sfx.right(); s.hero.hold(null); await p.say('hero', again ? p.by('One more!', 'One more. Nobody counts.') : p.by('A fig! It is warm from the sun.', 'A fig, warm from the sun, and as sweet as jam. Somebody has planted this tree. Figs do not swim.')); ctx.tell(note(ctx.tale(), 'fig')); }
    if (id === 'rest') { s.sitDown(1.55, 0.6); void s.dogTo(0.9, 0.7, false, [1.6, 0.6]); s.look({ x: 1, y: 0.7, z: 0, dist: 5.2 }, 0.8); await p.wait(3.4); await p.say('hero', p.by('Only the water talks here.', '...'), ['...']); s.hero.hold(null); s.hero.put(1.55, 0.7, -0.9); }
    if (id === 'wall') { s.look({ x: WALL.x, y: WALL.y, z: WALL.z + 0.4, dist: 2.9, yaw: -0.25, pitch: 0.12 }, 1.6); s.hero.hold('use'); await p.wait(1); hear.scratch(); await p.say('hero', p.by('These are stones! Somebody cut them.', 'This is not rock. These are stones, big ones, and somebody has cut them so well that my knife does not fit between them.')); s.hero.hold(null); }
    if (id === 'push') { s.hero.hold('use'); hear.drag(); await p.wait(0.8); hear.drop('water'); await p.say('hero', p.by('It does not move. My hands are wet.', 'I push with everything I have. Nothing moves. Only the water comes through, and now it runs into my sleeves.')); s.hero.hold(null); }
    if (id === 'ear') {
      s.look({ x: WALL.x + 0.4, y: 1.25, z: WALL.z + 0.4, dist: 2.7, yaw: 0.3, pitch: 0.1 }, 1.6); s.hero.hold('use'); const at = new THREE.Vector3(WALL.x + 0.6, 1.5, WALL.z + 0.3); await p.wait(0.9); for (const w of ['hhhhhh...', '...hhhhhh', 'hhhhhh...']) { hear.breath(w.startsWith('h')); p.hud.word(w, at, { cold: true, ms: 1300 }); await p.wait(1.5); } s.hero.hold(null);
      if (!did(ctx.tale(), 'wall')) { await p.say('hero', p.by('It breathes! Like the door at home.', 'Far away, behind the stones. In. Out. The same breath as behind the door under our house.')); await p.say('hero', p.by('Somebody closed this. From the inside!', 'Somebody closed this. And whoever closed it was on the inside.')); } ctx.tell(note(ctx.tale(), 'wall'));
    }
    hide(); s.look(null);
  };
  p.free(true); await gone; await p.hud.dim(true, 1200); p.end();
}
