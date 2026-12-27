/** A hot afternoon, an empty bottle, and a thin line of water that comes out of nowhere. */
import * as THREE from 'three';
import type { DayCtx } from '../firstday';
import type { OnOpen, Outside } from '../firstday/outside';
import { hear } from '../stage/sound';
import { sfx } from '../island/sfx';
import { Play } from '../stage/play';
import { did, note } from '../story/tale';
import { BEFORE, CRAG, GRIPS, HOLE, ROWS } from '../terrain/crag';
import type { Spot2 } from '../terrain/places';
import { GAP, Green, POOL, TREE, WALL, loadHollow } from './green';
import { moored } from './hill';

/** Where the water runs, from the rock down to the sea. */
const RUN: Spot2[] = [{ x: 43.4, z: -114.4 }, { x: 44.2, z: -120 }, { x: 46.6, z: -125.6 }, { x: 51.5, z: -129.6 }, { x: 57, z: -132.6 }, { x: 61.5, z: -136 }, { x: 64.5, z: -141 }];
/** The way up beside it. */
export const UP: Spot2[] = [{ x: 59, z: -132 }, { x: 53, z: -128.6 }, { x: 47.6, z: -125 }, { x: 43.2, z: -117.2 }];
export async function theRock(o: Outside): Promise<void> {
  loadHollow().catch(() => {});      // it comes while the player climbs
  const { isle, hud, ctx, narrow } = o, { film, hero } = isle, dog = isle.pal.dog, g = isle.ground, hide = () => hud.mentor.hide(), curve = new THREE.CatmullRomCurve3(RUN.map((p) => new THREE.Vector3(p.x, 0, p.z))), P: number[] = [], I: number[] = [], N = 120; moored(o);
  for (let i = 0; i <= N; i++) { const p = curve.getPoint(i / N), t = curve.getTangent(i / N), w = 0.09 + 0.05 * Math.sin(i * 0.9); for (const k of [-1, 1]) { const x = p.x - t.z * w * k, z = p.z + t.x * w * k; P.push(x, g.land(x, z) + 0.05, z); } if (i) { const q = i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } }
  const run = new THREE.BufferGeometry(); run.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); run.setIndex(I); run.computeVertexNormals(); const water = new THREE.MeshStandardMaterial({ color: '#8FD3D6', roughness: 0.1, transparent: true, opacity: 0.85, side: THREE.DoubleSide }); isle.scene.add(new THREE.Mesh(run, water));
  isle.buildings.light.renew(); hud.air.set({ sea: 0.5, wind: 0.1, birds: 0.4 }); isle.put(63.5, -134.5, 0); isle.pal.put(62.2, -133.6, 0); hero.face(62, -137); void film.shot({ eye: narrow ? [68.5, 4.2, -139.5] : [68, 3.6, -138.6], look: [61, 1.6, -134], s: 0 }); void hud.dim(false, 1200); await o.wait(1.6);
  hear.bottle(1); await o.say('My bottle is empty. And it is so hot!', 'I turn the bottle round. One drop. It thinks about it, and falls into the sand.'); hero.face(60, -134.8); void film.shot({ eye: [64.6, 3.4, -138], look: [58, 1.4, -132.8], s: 1.6 }); await o.wait(1.4); await o.say('Water! Where does it come from?', 'And here runs water. A line as thin as my finger, across the whole beach. There is no stream on this side. Where does it come from?'); hide(); film.release(1.4);
  await o.reach({ id: 'the-water', icon: '💧', text: o.by('Follow the water!', 'The thin line of water'), sign: 'Where the water comes from', at: [UP[2].x, g.land(UP[2].x, UP[2].z) + 1.4, UP[2].z], way: UP.slice(0, 3), reach: 1.6, hint: o.by('Up along the water!', 'Water always comes from above.') });
  const { crag } = isle, F = crag.foot; isle.pal.free = false; void film.shot({ eye: narrow ? [50, F + 4.4, CRAG.z - 17] : [49.5, F + 3.6, CRAG.z - 14.6], look: [CRAG.x - 0.8, F + 2.9, CRAG.z], s: 1.5 }); hero.face(CRAG.x, CRAG.z); dog.put(43.6, -118, 0, g.land(43.6, -118)); dog.face(CRAG.x + 6, CRAG.z); await o.wait(1.5);
  await o.say('It comes out from under the rock!', 'The water comes out from under the mountain. Rock, moss and ivy, three times as high as I am. Here it ends.'); hide(); hear.bark(1); for (let k = 0; k < 1; k += 0.04) { const x = 43.6 + 7.4 * k, z = -118 + 3 * k; dog.put(x, z, 1.4, g.land(x, z)); await o.wait(0.03); } dog.obj.visible = false; hear.step('sand'); await o.wait(1.4);
  await o.say(`... ${ctx.dog}?`, `... ${ctx.dog}?`); hide(); await o.wait(0.6); dog.put(41.9, -111.9, Math.PI, crag.top); dog.obj.visible = true; void film.shot({ eye: [43, F + 2, CRAG.z - 8], look: [41.8, crag.top, CRAG.z], s: 1.2 }); hear.bark(3); hud.word('WOOF!', dog.at.clone().setY(dog.at.y + 0.9), { big: true }); await o.wait(1.2);
  await o.say('How did you get up there?', `Up there! How did you do that? ${ctx.dog} has a way of ${ctx.dog}'s own, and it is only as high as a dog.`); hide(); film.release(1.2);
  await o.reach({ id: 'the-rock', icon: '🧗', text: o.by('To the rock!', 'To the foot of the rock'), sign: 'Under the ivy', at: [40.6, F + 1.8, CRAG.z - 1.4], way: [...UP.slice(3), { x: 40.8, z: -115.4 }], reach: 1.3, hint: o.by('To the rock!', 'The rock has steps, if one looks at it long enough.') });
  await climb(o); await onTheShelf(o); await hud.dim(true, 1100);
}

/** Up the rock: from stone to stone. Whoever looks first sees which ones have a crack; whoever does not, hears it. */
async function climb(o: Outside): Promise<void> {
  const { isle, hud, narrow } = o, { hero, film, crag } = isle, F = crag.foot, at = new THREE.Vector3(40.7, F, CRAG.z - 1.2), hide = () => hud.mentor.hide(); let told = false, fell = 0;
  const wide = (y: number, s = 1.2) => void film.shot({ eye: narrow ? [42.6, F + y + 1.6, CRAG.z - 7.8] : [43.4, F + y + 1.5, CRAG.z - 6.2], look: [40.8, F + y + 0.9, CRAG.z], s }); isle.carried = () => { hero.at.copy(at); }; hero.face(at.x, CRAG.z + 2); wide(0.6);
  await o.say('I look for good stones. The light ones have a crack!', 'Three points always stay on the rock: two feet and one hand, or two hands and one foot. And I trust no stone that I have not tested. The light ones have a crack.'); hide();
  for (let row = 0; row < ROWS; row++) {
    const left = GRIPS.filter((q) => q.row === row), to = new THREE.Vector3();
    for (;;) {
      const id = await o.signs(left.map((q) => { const p = crag.at(q); return { id: q.id, icon: '✋', label: q.loose ? 'A light stone with a crack' : 'A dark stone, one piece with the wall', x: p.x, y: p.y, z: p.z - 0.15 }; }), o.by('A dark stone holds!', 'Dark, and without a crack: that one has grown together with the wall.')), q = left.find((e) => e.id === id)!; hear.click();
      if (!q.loose) { to.copy(crag.at(q)); break; }
      left.splice(left.indexOf(q), 1); fell++; hero.hold('use'); await o.wait(0.4); hear.crack(); for (let k = 0; k < 1; k += 0.05) { crag.drop(q.id, k); await o.wait(0.02 + row * 0.005); } crag.drop(q.id, 1); hear.thud(); hero.hold(null); hud.word(['one', 'one, two', 'one, two, three', 'one, two, th...'][row], crag.at(q).setY(F + 0.6), { ms: 900 });
      if (!told) { told = true; await o.say('It fell! Good that I tested it!', row ? 'It breaks off, and I count until it lands. Then I decide not to count any more.' : 'It breaks off in my hand. That is why one pulls first and trusts later.'); hide(); }
    }
    const from = at.clone(); to.set(to.x, Math.max(F, to.y - 0.85), to.z - 0.5); wide(Math.min(3.6, to.y - F + 0.5)); hero.hold('use'); hear.scratch(); for (let k = 0; k <= 1; k += 0.05) { at.lerpVectors(from, to, k * k * (3 - 2 * k)); await o.wait(0.035); } at.copy(to); hero.hold(null); await o.wait(0.25);
  }
  o.ctx.noticed('logic', fell < 2); hero.hold('use'); const edge = at.clone(), up = new THREE.Vector3(at.x, crag.top, CRAG.z + 1.6); for (let k = 0; k <= 1; k += 0.05) { at.set(edge.x + (up.x - edge.x) * k, edge.y + (up.y - edge.y) * Math.min(1, k * 1.5), edge.z + (up.z - edge.z) * Math.max(0, k * 2 - 1)); await o.wait(0.04); } hero.hold(null); isle.carried = null; isle.put(up.x, up.z, 0.3, crag.top + 1); hear.step('sand');
}
/** On top of the wall: a shelf, and a curtain of ivy that moves although there is no wind. Behind it a wide hollow, a white hand on the stone, and at the very end a gap. */
async function onTheShelf(o: Outside): Promise<void> {
  const { isle, hud, ctx, narrow } = o, { film, hero, crag } = isle, dog = isle.pal.dog, T = crag.top, hide = () => hud.mentor.hide(), hand = whiteHand(), IVY = -108.6;
  isle.fence = { x: CRAG.x, z: -107.5, r: 5.4 }; o.stay = ['Not down there!', 'Down is easy. It is only over too fast.']; dog.put(HOLE.x + 1.7, -110.1, 0, T); dog.face(HOLE.x + 1.2, IVY); hero.face(HOLE.x, HOLE.z); void film.shot({ eye: narrow ? [43.4, T + 3.2, -119] : [45.2, T + 2.6, -116.6], look: [40.6, T + 1.5, IVY], s: 1.4 }); await o.wait(1.5);
  await o.say('Up! But here is only ivy.', 'I lie on my stomach and breathe. Then I look up. A shelf, as big as our kitchen, and behind it ivy. Nothing but ivy, from the rock down to the ground.'); hide(); hear.bark(3); dog.joy(1.2); hud.word('WOOF!', dog.at.clone().setY(dog.at.y + 0.9), { big: true }); for (let k = 0; k <= 1; k += 0.05) { crag.open(Math.sin(k * Math.PI * 3) ** 2 * 0.09); await o.wait(0.05); } crag.open(0);
  await o.say(`${ctx.dog} barks at the ivy. It moves!`, `${ctx.dog} barks at the ivy. And the ivy moves. There is no wind up here.`); hide(); hero.face(HOLE.x, IVY); await isle.film.shot({ eye: narrow ? [42.2, T + 2.2, -115.6] : [43.2, T + 1.9, -114.4], look: [HOLE.x + 0.3, T + 1.2, IVY], s: 1.2 });
  { const from = hero.at.clone(), to = new THREE.Vector3(HOLE.x + 0.2, T, IVY - 0.9); hero.drive = 1; isle.carried = () => {}; for (let k = 0; k <= 1; k += 0.06) { hero.at.lerpVectors(from, to, k); await o.wait(0.04); } hero.drive = 0; isle.carried = null; isle.put(to.x, to.z, 0, T + 0.5); hero.face(HOLE.x, HOLE.z); }
  let held = 0; await o.press('ivy', '🌿', o.by('Push the ivy away!', 'Push the ivy aside'), async (n) => { isle.pose = 'use'; hear.drag(); hear.scratch(); const to = n >= 2 ? 1 : 0.45, was = held; for (let k = 0; k <= 1; k += 0.08) { held = was + (to - was) * k; crag.open(held); await o.wait(0.04); } held = to; crag.open(held); isle.pose = null; return n >= 2; });
  hear.drop('water', 0.5); void film.shot({ eye: narrow ? [41, T + 1.75, -112.2] : [41.2, T + 1.65, -111.4], look: [HOLE.x + 0.1, T + 1.0, HOLE.z], s: 1.6 }); await o.wait(1.4); await o.say('It is open behind the ivy!', 'Behind the ivy the mountain is open. A wide, dark hollow, with a roof of stone. From below one sees nothing of it, and from the sea nothing at all.'); hide();
  isle.put(BEFORE.x, BEFORE.z, 0, T + 0.5); hero.face(HOLE.x, HOLE.z); dog.put(BEFORE.x + 1.2, BEFORE.z + 0.5, 0, T); dog.face(HOLE.x, HOLE.z); hand.position.set(HOLE.x - 1.3, T + 1.2, HOLE.z - 0.6);
  { const hit = new THREE.Raycaster(new THREE.Vector3(HOLE.x - 1.35, T + 1.25, HOLE.z - 4), new THREE.Vector3(0, 0, 1), 0, 8).intersectObject(crag.rock)[0]; if (hit?.face) { hand.position.copy(hit.point).addScaledVector(hit.face.normal, 0.03); hand.lookAt(hit.point.clone().add(hit.face.normal)); } } isle.scene.add(hand);
  const wide = (s = 1.4) => void film.shot({ eye: narrow ? [41.4, T + 2.1, -110.2] : [41.9, T + 1.9, -109], look: [HOLE.x - 0.2, T + 0.7, HOLE.z], s }); wide(); await o.wait(1.4); hear.crack(); hud.word('tick... tick', new THREE.Vector3(HOLE.x + 2, T + 2.4, HOLE.z - 2), { cold: true, ms: 1400 }); hear.whine(); await o.wait(1.2); await o.say('A small stone falls outside. Who is there?', 'Outside a small stone rolls down. I have not touched it. And the wind does not throw stones.'); hide();
  const seen = new Set<string>(); for (;;) {
    const id = await o.signs([...(seen.has('hand') ? [] : [{ id: 'hand', icon: '✋', label: 'Look at the white spot', x: hand.position.x, y: hand.position.y + 0.25, z: hand.position.z }]), { id: 'hole', icon: '🕳️', label: 'Slide down through the gap', x: HOLE.x, y: T + 0.5, z: HOLE.z - 0.3 }], o.by('Into the gap!', 'At the very end there is a gap. As wide as I am, if I breathe out.')); if (id === 'hole') break;
    seen.add(id); void film.shot({ eye: [hand.position.x + 0.5, T + 1.4, hand.position.z - 1.8], look: [hand.position.x, hand.position.y, hand.position.z], s: 1.1 }); await o.wait(1.2); await o.say('A white hand! Bigger than mine!', 'The mark of a hand, in white powder. It is not old: a few wet days would wash it away. Somebody has held on here. Somebody who can climb.'); ctx.tell(note(ctx.tale(), 'hand')); hide(); wide(1); await o.wait(0.6);
  }
  hero.face(HOLE.x, HOLE.z); void film.shot({ eye: [BEFORE.x + 0.6, T + 0.9, BEFORE.z - 1.7], look: [HOLE.x, T + 0.4, HOLE.z], s: 1.2 }); isle.pose = 'pick'; await o.wait(1); await o.say('Breathe out, and slide down!', `One person fits through it, no more. ${ctx.dog} is already inside. I lie down flat, breathe out, and slide.`); hide(); hear.drag();
}
/** Five fingers in white powder. */
function whiteHand(): THREE.Group { const g = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#E9E6DC', transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), put = (x: number, y: number, w: number, h: number, a: number) => { const q = new THREE.CircleGeometry(1, 14); q.userData.own = true; const o = new THREE.Mesh(q, m); o.position.set(x, y, 0); o.scale.set(w, h, 1); o.rotation.z = a; g.add(o); }; put(0, 0, 0.05, 0.055, 0); for (const [x, y, a] of [[-0.05, 0.085, 0.3], [-0.018, 0.105, 0.08], [0.018, 0.105, -0.08], [0.05, 0.085, -0.28]]) put(x, y, 0.012, 0.045, a); put(0.078, 0.01, 0.013, 0.04, -1.0); return g; }

/** Where one stands beside the straight wall: the bank is dry up to there. */
const AT_WALL: [number, number] = [-3.1, -5.0];
/** Cool air, green light, and nobody who says what to do. The player goes when the player wants to go. */
export async function behindTheRock(ctx: DayCtx, onOpen: OnOpen): Promise<void> {
  const room = await loadHollow().catch(() => loadHollow()).catch((e) => { console.warn(e); return null; }); if (!room) return;      // no net: the story goes on outside
  const s = new Green(ctx.look, room), p = new Play<Green, DayCtx>(ctx, s, 'sand'), done = new Set<string>(), hide = () => p.hud.mentor.hide(); onOpen(p); await p.hud.dim(true, 0); p.hud.air.set({}); let over = false, out: () => void = () => {}; const gone = new Promise<void>((r) => { out = r; });
  s.look({ x: 0.2, y: 1.9, z: -1.4, dist: 10.5, pitch: 0.24 }); s.cut(); void p.hud.dim(false, 2200); void (async () => { while (!over) { await p.wait(1.7 + Math.random() * 1.6); if (!over) hear.drop('water', 0.3, 0, 0.35); } })();
  await p.wait(2.8); await s.walk(-1.9, 2.4, [0.6, -2]); await p.wait(1); await p.say('hero', p.by('A garden inside the mountain!', 'Nobody told me about this.'), ['...']); hide(); s.look(null); void p.hud.mentor.note('hero', p.by('Look around! Look up!', 'Where does the light come from? I look around, and up.'));
  p.list = () => [{ id: 'drink', icon: '💧', label: 'Drink', x: POOL.x, y: 0.5, z: POOL.z, stand: [POOL.x - 0.5, POOL.z + 0.3], next: !done.has('drink') }, { id: 'fig', icon: '🌳', label: 'Pick a fig', x: TREE.x, y: 2, z: TREE.z, stand: [TREE.x - 0.6, TREE.z + 0.4] }, { id: 'rest', icon: '🍃', label: 'Rest in the shade', x: 1.4, y: 0.7, z: 2.6, stand: [1.4, 2.6] },
    { id: 'wall', icon: '👁️', label: 'Look at the straight wall', x: WALL.x, y: WALL.y, z: WALL.z, stand: AT_WALL }, ...(done.has('wall') ? [{ id: 'push', icon: '✋', label: 'Push the stones', x: WALL.x - 1, y: 0.8, z: WALL.z, stand: AT_WALL }, { id: 'ear', icon: '👂', label: 'Put an ear on the wall', x: WALL.x + 0.3, y: 1.7, z: WALL.z, stand: AT_WALL }] : []),
    { id: 'out', icon: '☀️', label: 'Crawl back out to the light', x: GAP.x - 0.3, y: 1.1, z: GAP.z + 0.2, stand: [GAP.x, GAP.z], next: done.has('drink') }];
  p.help = () => (done.has('drink') ? { x: AT_WALL[0], z: AT_WALL[1], think: p.by('This wall is so straight...', 'Everything here is round and crooked, as rock is. One wall is straight.'), radio: '...' } : { x: POOL.x - 0.5, z: POOL.z + 0.3, think: 'I am so thirsty.', radio: '...' });
  p.act = async (id) => {
    const again = done.has(id); done.add(id);
    if (id === 'out') { over = true; await p.say('hero', p.by('I will come back here.', 'I know now where I will sit when I have to think.')); hide(); out(); await p.wait(2); return; }
    if (id === 'drink') { s.hero.hold('pick'); s.look({ x: POOL.x + 0.4, y: 0.7, z: POOL.z, dist: 4.6 }, 1.6); hear.pour(); await p.wait(1.2); hear.bottle(0.6); s.hero.hold(null); if (!again) await p.say('hero', p.by('So cold! So good!', 'The water falls out of the rock, high above me. Cold, and sweet, and it tastes a little of stone. I drink until my teeth hurt, and then I fill the bottle.')); }
    if (id === 'fig') { s.hero.hold('use'); s.look({ x: TREE.x - 0.3, y: 1.5, z: TREE.z, dist: 4.6 }, 1.6); await p.wait(0.7); hear.munch(); sfx.right(); s.hero.hold(null); await p.say('hero', again ? p.by('One more!', 'One more. Nobody counts.') : p.by('A fig! It is warm from the sun.', 'A fig, warm from the sun, and as sweet as jam. Somebody has planted this tree. Figs do not swim.')); ctx.tell(note(ctx.tale(), 'fig')); }
    if (id === 'rest') { s.sitDown(1.4, 2.6); void s.dogTo(0.6, 2.7, false, [1.4, 2.6]); s.look({ x: 0.9, y: 1.4, z: 0, dist: 7.4 }, 0.8); await p.wait(3.4); await p.say('hero', p.by('Only the water talks here.', '...'), ['...']); s.hero.hold(null); s.hero.put(1.4, 2.7, -0.9); }
    if (id === 'wall') { s.look({ x: WALL.x - 1.1, y: 1.5, z: WALL.z + 0.4, dist: 5.6, yaw: 0.28, pitch: 0.1 }, 1.6); s.hero.hold('use'); await p.wait(1); hear.scratch(); await p.say('hero', p.by('These are stones! Somebody cut them.', 'This is not rock. These are stones, big ones, and somebody has cut them so well that my knife does not fit between them.')); s.hero.hold(null); }
    if (id === 'push') { s.hero.hold('use'); hear.drag(); await p.wait(0.8); hear.drop('water'); await p.say('hero', p.by('It does not move. My hands are wet.', 'I push with everything I have. Nothing moves. The stones are wet and cold, as if they had been under water for a hundred years.')); s.hero.hold(null); }
    if (id === 'ear') {
      s.look({ x: WALL.x - 1.4, y: 1.4, z: WALL.z + 0.6, dist: 4.8, yaw: 0.45, pitch: 0.1 }, 1.6); s.hero.hold('use'); await p.wait(2.6); s.hero.hold(null);
      await p.say('hero', p.by('I hear nothing. The wall is too thick!', 'Nothing. I hold my breath and listen again. Nothing. The wall is too thick to hear anything through it.')); if (!did(ctx.tale(), 'wall')) await p.say('hero', p.by('Somebody closed this. That was hard work!', 'Somebody closed this. With a lot of work. Nobody carries stones like that for nothing.')); ctx.tell(note(ctx.tale(), 'wall'));
    }
    hide(); s.look(null);
  };
  p.free(true); await gone; await p.hud.dim(true, 1200); p.end();
}
