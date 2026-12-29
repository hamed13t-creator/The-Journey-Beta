/** What is left of the old ship, from near: sand that has to go, three pieces that somebody has to find, and lines that a pencil finds again. And later the way home in the dark, under the big light. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { CORE } from '../firstday/places';
import { FarGlow, Sweep, TURNS } from '../repairs/tower/beams';
import { hear } from '../stage/sound';
import { ease, easeTurn } from '../stage/stage';
import { chance } from '../stage/outdoors';
import { starPicture } from '../memory/ball';
import { COLUMNS } from '../terrain/columns';
import { TOWER } from '../terrain/lighthouse';
import { DUSK, LATE, NIGHT } from '../terrain/mood';
import { LIE, WRECK, type PieceId } from '../terrain/wreck';
import { moored, wrecked } from './hill';
import { IDS, putTogether } from './pieces';
import { rub } from './rubbing';
import { mended } from './shore';
import { floats, offRocks } from './voyage';
import { Wake } from './water';
import { DOOR, MARKS, type Boat } from './wind';

const DIGS = 5, RAD = Math.PI / 180, GATE = MARKS[DOOR];
export async function theOldShip(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero, wreck } = isle, dog = isle.pal.dog, narrow = o.narrow, S = wreck.sign, N = wreck.face, side = new THREE.Vector3(-N.z, 0, N.x).normalize(), tie = moored(o), hide = () => hud.mentor.hide(), land = (x: number, z: number) => Math.max(0, isle.ground.land(x, z));
  /** A place in front of the boards: so far away, so far to the side (metres), so high above the sand. */
  const front = (d: number, s: number, y = 0): [number, number, number] => { const x = S.x + N.x * d + side.x * s, z = S.z + N.z * d + side.z * s; return [x, land(x, z) + y, z]; };
  tie.rope.hang(tie.bow, tie.post, 0.22); isle.buildings.light.renew();

  /* ---- sand ---- */
  isle.hour(LATE, DUSK, 0.3); hud.air.set({ sea: 0.6, wind: 0.25 }); const [hx, , hz] = front(1.25, 0.95), [px, , pz] = front(1.15, -0.75); isle.put(hx, hz, 0); hero.face(S.x, S.z); isle.pal.free = false; dog.put(px, pz, 0, land(px, pz)); dog.face(S.x, S.z); const wide = (s: number) => void film.shot({ eye: front(narrow ? 6.4 : 5.4, narrow ? 1.2 : 2.6, 2.1), look: [S.x, S.y + (narrow ? 0.2 : 0.35), S.z], s });
  void film.shot({ eye: front(2.5, 7.5, 3.4), look: [WRECK.x + 1.4, S.y + 0.6, WRECK.z - 4], s: 0 }); void hud.dim(false, 1200); await o.wait(1.8);
  hide(); wide(1.8); await o.wait(1.5); hear.scratch(); hear.bark(); hud.word('krsch krsch', dog.at.clone().setY(dog.at.y + 0.8), { ms: 1000 }); await o.wait(0.9);
  hide(); let k = 0;
  await o.press('dig', '🐾', 'Dig!', async (n) => { isle.pose = 'pick'; dog.joy(0.8); hear.scratch(); hear.drag(); hud.word(['krsch', 'krsch!', 'KRSCH', 'KRSCH!', 'KNOCK!'][n - 1] ?? 'krsch', new THREE.Vector3(S.x, S.y + 1, S.z), { ms: 800, big: n === DIGS }); const to = n / DIGS, from = k; for (let q = 0; q < 1; q += 0.08) { k = from + (to - from) * q; wreck.dug(k); await o.wait(0.05); } k = to; wreck.dug(k); if (n === DIGS) hear.thud(); isle.pose = null; return n >= DIGS; });
  void film.shot({ eye: front(narrow ? 3.4 : 2.5, narrow ? 0.1 : -0.35, 1.25), look: [S.x, S.y - (narrow ? 0.1 : 0), S.z], s: 1.5 }); await o.wait(1.5);
  hide();

  /* ---- three pieces ---- */
  isle.pal.free = true; isle.fence = { x: 60, z: -139, r: 15.5 }; o.stay = 'Not so far! The sea brings things to the beach.'; hero.face(LIE.high.x, LIE.high.z); isle.follow.yaw = Math.atan2(hero.at.x - 62, hero.at.z + 146); isle.follow.cut(); film.release(1.4);
  await o.seek((n) => `Find the boards: ${n}`, IDS.map((id) => ({ id, icon: '🪵', label: 'A piece of a board', x: LIE[id].x, y: land(LIE[id].x, LIE[id].z) + 0.5, z: LIE[id].z })), async (id) => { hero.face(LIE[id as PieceId].x, LIE[id as PieceId].z); isle.pose = 'pick'; await o.wait(0.6); wreck.take(id as PieceId); hear.drag(); isle.pose = null; o.well(); hide(); });
  await hud.dim(true, 400); isle.put(hx, hz, 0); hero.face(S.x, S.z); isle.pal.free = false; dog.put(px, pz, 0, land(px, pz)); dog.face(S.x, S.z); void film.shot({ eye: front(narrow ? 3.4 : 2.7, narrow ? 0.1 : -0.35, 1.25), look: [S.x, S.y, S.z], s: 0 }); await hud.dim(false, 400);
  await putTogether(hud.el, { ask: 'Turn the pieces until they fit!', no: 'No, not like that.', done: 'It fits! The ring is closed!', go: 'Lean them against the post ▸', piece: 'Piece of a board', gap: 'The broken boards' }, ctx.easy); wreck.mend(); hear.drag(); hear.thud(); await o.wait(0.8);
  hide();

  /* ---- the sign ---- */
  await rub(hud.el, { ask: 'Rub the pencil over the paper!', more: 'There comes something!', what: 'There is something!', same: 'A ring, three waves, a star.', go: 'Fold the paper ▸' }, (q) => wreck.clear(q));
  hear.whine(); hero.face(dog.at.x, dog.at.z); await o.talk('our-door'); await hud.dim(true, 900);
}

/** Night. Black water and white noise between the rocks; only when the beam touches the star ball, everything is there for three seconds. */
const LIT = 3, OUT: Boat = { x: 66.5, z: -152, head: 345, speed: 0 }, PACE = 2.3;
export async function homeInTheDark(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero, columns, follow, ground: g } = isle, dog = isle.pal.dog, was = o.onTick;
  const head = o.at(0, TOWER.top + 1.55, CORE), sweep = new Sweep(head, 420), ball = new THREE.Vector3(COLUMNS.x, columns.floor + 3, COLUMNS.z - 2.9), answer = new FarGlow(ball, 1.7), WAY = Math.atan2(ball.x - head.x, ball.z - head.z), boat = mended(), wake = new Wake(); isle.scene.add(sweep.group, answer.group, boat.obj, wake.mesh);
  let b: Boat = { ...OUT }, heel = 0, playing = false, lit = 0, shown = -1, stuck = 0; const glints = lights(), free = (q: Boat) => floats(g, q, true); isle.scene.add(glints);
  o.berth.group.visible = false; wrecked(o); isle.buildings.light.renew(); isle.fence = null; isle.onTap = () => { /* nobody walks on the sea */ }; isle.pal.free = false; hud.el.classList.add('sailing'); hud.el.querySelector('.cp-walk .cp-knob')!.textContent = '⛵'; hero.hold('sit');
  isle.carried = (dt, t) => { heel = ease(heel, Math.sin(t * 0.7) * 0.05, 2, dt); boat.obj.position.set(b.x, 0.04 + Math.sin(t * 1.6) * 0.06, b.z); boat.obj.rotation.set(Math.sin(t * 1.8) * 0.03, Math.PI - b.head * RAD, heel, 'YXZ'); boat.blow(t, 0.5); boat.tiller.rotation.y = ease(boat.tiller.rotation.y, playing ? isle.tiller * 0.5 : 0, 6, dt); boat.obj.updateMatrixWorld(); for (const [a, sx, y, sz] of [[hero, -0.3, 0.06, -1.5], [dog, 0.1, 0.13, -0.7]] as const) { a.at.copy(boat.obj.localToWorld(new THREE.Vector3(sx, y, sz))); a.heading = a.obj.rotation.y = boat.obj.rotation.y; } wake.update(b.x, b.z, b.head, Math.min(1, b.speed / 4)); isle.ride = b.speed; };
  o.onTick = (dt) => {
    was(dt); sweep.update(dt); lit = Math.max(0, lit - dt); if (sweep.off(WAY) < 0.05) { if (!lit) hear.hum(); lit = LIT; answer.meet(1, true); } answer.update(dt, hud.stage.time, isle.camera);
    const k = Math.min(1, lit / 0.8), step = Math.round(k * 12); if (step !== shown) { shown = step; isle.hour(NIGHT, DUSK, k * 0.75); } glints.material.opacity = k * 0.8; glints.position.set(b.x, 0.12, b.z);
    if (!playing) return; stuck = Math.max(0, stuck - dt); const turned = { ...b, head: (b.head + isle.tiller * 42 * dt + 360) % 360, speed: ease(b.speed, PACE, 0.8, dt) }, a = turned.head * RAD, next = { ...turned, x: b.x + Math.sin(a) * turned.speed * dt, z: b.z - Math.cos(a) * turned.speed * dt };
    if (free(next)) b = next; else { if (!stuck) { hear.thud(); hud.word('BONK!', isle.eyes.setY(2.6), { ms: 700 }); } stuck = 1.2; b = offRocks(g, b, dt); } follow.yaw = easeTurn(follow.yaw, -b.head * RAD, 0.7, dt);
  };

  /* ---- between the rocks ---- */
  isle.hour(NIGHT); isle.buildings.light.shine(true); sweep.speed = TURNS; sweep.power = 1; sweep.angle = WAY - 1.35 * TURNS * Math.PI * 2 * 2; hud.air.set({ sea: 1, wind: 0.35 }); follow.far = 11; follow.pitch = 0.42; follow.yaw = -b.head * RAD; follow.cut(); film.release(0); void hud.dim(false, 1400); await o.wait(1.2); hear.whine(); await o.wait(2.2);
  while (!lit) await o.wait(0.05); await o.wait(LIT); o.hint('Steer from light to light!', 4.5); hud.setPins([{ id: 'mark', icon: '✨', label: 'The gap', x: GATE.x, y: 1.4, z: GATE.z, next: true }]); o.free(true); playing = true;
  for (let t = 0; Math.hypot(b.x - GATE.x, b.z - GATE.z) > GATE.r && b.z > GATE.z - 10; t += 0.1) { await o.wait(0.1); if (t > 25 && t % 20 < 0.1) o.hint('Wait for the light, then steer!', 3); }
  playing = false; o.free(false); hud.setPins([]); hear.bark(2); ctx.noticed('logic', true); await hud.dim(true, 900);

  /* ---- home ---- */
  hud.el.classList.remove('sailing'); b = { x: -156, z: 62, head: 180, speed: 3.6 }; const tick = o.onTick; o.onTick = (dt) => { tick(dt); b = { ...b, z: b.z + b.speed * dt }; }; const narrow = o.narrow, X = b.x, z = b.z;
  hud.air.set({ sea: 0.9, wind: 0.35 }); await o.wait(0.1); void film.shot({ eye: [X - 7, 3.6, z - 9], look: narrow ? [X + 12.4, 8.5, z + 27] : [X + 7, 5, z + 26], s: 0 }); void film.shot({ eye: [X - 11, 4.4, z + 16], look: narrow ? [X + 17, 11, z + 51] : [X + 10, 7, z + 58], s: 18 }); await hud.dim(false, 900); await o.wait(1.6);
  hear.hiss(); await o.talk('way-home'); hear.hiss(); await o.wait(1.6); await hud.dim(true, 1200); answer.dispose();
}
/** Hundreds of small lights on the black water around the boat. */
function lights(): THREE.Points<THREE.BufferGeometry, THREE.PointsMaterial> {
  const P: number[] = []; for (let i = 0; i < 260; i++) { const a = chance(i) * Math.PI * 2, r = 3 + Math.sqrt(chance(i + 0.4)) * 24; P.push(Math.cos(a) * r, chance(i + 0.7) * 0.1, Math.sin(a) * r); } const g = new THREE.BufferGeometry(); g.userData.own = true; g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFEFC4', size: 0.22, map: starPicture(), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); p.frustumCulled = false; return p;
}
