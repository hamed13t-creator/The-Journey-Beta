/** What is left of the old ship, from near: sand that has to go, three pieces that somebody has to find, and lines that a pencil finds again. And later the way home in the dark, under the big light. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { CORE } from '../firstday/places';
import { FarGlow, Sweep, TURNS } from '../repairs/tower/beams';
import { hear } from '../stage/sound';
import { ease } from '../stage/stage';
import { COLUMNS } from '../terrain/columns';
import { TOWER } from '../terrain/lighthouse';
import { DUSK, LATE, NIGHT } from '../terrain/mood';
import { LIE, WRECK, type PieceId } from '../terrain/wreck';
import { moored } from './hill';
import { NEEDS } from './mending';
import { IDS, putTogether } from './pieces';
import { rub } from './rubbing';
import { mended } from './shore';
import { Wake } from './water';

const DIGS = 5;
export async function theOldShip(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero, wreck } = isle, name = ctx.dog, dog = isle.pal.dog, narrow = o.narrow, S = wreck.sign, N = wreck.face, side = new THREE.Vector3(-N.z, 0, N.x).normalize(), tie = moored(o), hide = () => hud.mentor.hide(), land = (x: number, z: number) => Math.max(0, isle.ground.land(x, z));
  /** A place in front of the boards: so far away, so far to the side (metres), so high above the sand. */
  const front = (d: number, s: number, y = 0): [number, number, number] => { const x = S.x + N.x * d + side.x * s, z = S.z + N.z * d + side.z * s; return [x, land(x, z) + y, z]; };
  tie.rope.hang(tie.bow, tie.post, 0.22); isle.buildings.light.renew();

  /* ---- sand ---- */
  isle.hour(LATE, DUSK, 0.3); hud.air.set({ sea: 0.6, wind: 0.25 }); const [hx, , hz] = front(1.25, 0.95), [px, , pz] = front(1.15, -0.75); isle.put(hx, hz, 0); hero.face(S.x, S.z); isle.pal.free = false; dog.put(px, pz, 0, land(px, pz)); dog.face(S.x, S.z); const wide = (s: number) => void film.shot({ eye: front(narrow ? 6.4 : 5.4, narrow ? 1.2 : 2.6, 2.1), look: [S.x, S.y + (narrow ? 0.2 : 0.35), S.z], s });
  void film.shot({ eye: front(2.5, 7.5, 3.4), look: [WRECK.x + 1.4, S.y + 0.6, WRECK.z - 4], s: 0 }); void hud.dim(false, 1200); await o.wait(1.8);
  await o.say('From here it is only wood again.', 'From above she was a ship. Down here it is a post, a few boards and a beam in the water. A piece of a mast lies over there, thrown away like a match.'); hide(); wide(1.8); await o.wait(1.5); hear.scratch(); hear.bark(); hud.word('krsch krsch', dog.at.clone().setY(dog.at.y + 0.8), { ms: 1000 }); await o.wait(0.9);
  await o.say(`${name} digs! There is something under the sand!`, `${name} has found something. The boards go on under the sand. Wait, I will help you.`); hide(); let k = 0;
  await o.press('dig', '🐾', o.by('Dig!', 'Dig with both hands'), async (n) => { isle.pose = 'pick'; dog.joy(0.8); hear.scratch(); hear.drag(); hud.word(['krsch', 'krsch!', 'KRSCH', 'KRSCH!', 'KNOCK!'][n - 1] ?? 'krsch', new THREE.Vector3(S.x, S.y + 1, S.z), { ms: 800, big: n === DIGS }); const to = n / DIGS, from = k; for (let q = 0; q < 1; q += 0.08) { k = from + (to - from) * q; wreck.dug(k); await o.wait(0.05); } k = to; wreck.dug(k); if (n === DIGS) hear.thud(); isle.pose = null; return n >= DIGS; });
  void film.shot({ eye: front(narrow ? 3.4 : 2.5, narrow ? 0.1 : -0.35, 1.25), look: [S.x, S.y - (narrow ? 0.1 : 0), S.z], s: 1.5 }); await o.wait(1.5);
  await o.say('Half a ring! Where is the other half?', 'This was the back of the ship. Somebody has carved something into it, half a ring. The other half is broken off.'); await o.say('It cannot be far!', 'Boards swim. So the sea has them, or the beach has them. I look on the beach.', '🔎 ▸'); hide();

  /* ---- three pieces ---- */
  isle.pal.free = true; isle.fence = { x: 60, z: -139, r: 15.5 }; o.stay = ['Not so far! The sea brings things to the beach.', 'Not so far. What swims ends on the beach.']; hero.face(LIE.high.x, LIE.high.z); isle.follow.yaw = Math.atan2(hero.at.x - 62, hero.at.z + 146); isle.follow.cut(); film.release(1.4);
  const SAY: Record<PieceId, [string, string]> = { low: ['A board! With a line on it!', 'A piece of a board, half in the water. And there is a line on it that is no crack.'], middle: ['Here! The same wood!', 'The same wood, and the same old nails. It has lain here so long that a small crab lives under it. Sorry, crab.'], high: ['This one has little points!', 'And this one has two small points, side by side. Like a piece of a star.'] };
  await o.seek((n) => o.by(`Find the boards: ${n}`, n > 1 ? `${n} pieces are missing` : 'One piece is missing'), IDS.map((id) => ({ id, icon: '🪵', label: 'A piece of a board', x: LIE[id].x, y: land(LIE[id].x, LIE[id].z) + 0.5, z: LIE[id].z })), async (id) => { hero.face(LIE[id as PieceId].x, LIE[id as PieceId].z); isle.pose = 'pick'; await o.wait(0.6); wreck.take(id as PieceId); hear.drag(); isle.pose = null; o.well(); await o.say(...SAY[id as PieceId]); hide(); });
  await hud.dim(true, 400); isle.put(hx, hz, 0); hero.face(S.x, S.z); isle.pal.free = false; dog.put(px, pz, 0, land(px, pz)); dog.face(S.x, S.z); void film.shot({ eye: front(narrow ? 3.4 : 2.7, narrow ? 0.1 : -0.35, 1.25), look: [S.x, S.y, S.z], s: 0 }); await hud.dim(false, 400);
  await putTogether(hud.el, hud.mentor, { ask: o.by('Turn the pieces until they fit!', 'Three pieces, three gaps. I take one, tap it again to turn it, and then tap the gap where it belongs.'), no: o.by('No, not like that.', 'It does not fit like that. I look at the lines.'), done: o.by('It fits! The ring is closed!', 'Every crack finds its other half. The ring is closed again.'), go: 'Lean them against the post ▸', piece: 'Piece of a board', gap: 'The broken boards' }, ctx.easy); wreck.mend(); hear.drag(); hear.thud(); await o.wait(0.8);
  await o.say('But what is in the ring?', 'There is something in the ring. But salt and sand have rubbed it away, and my eye sees almost nothing.'); await o.say('Paper and a pencil! I rub over it!', 'What the finger feels, a pencil can draw. Paper over it, the pencil laid flat, and rub.', '📄 ▸'); hide();

  /* ---- the sign ---- */
  await rub(hud.el, hud.mentor, { ask: o.by('Rub over the paper with your finger!', 'Rub over the whole paper. Where the wood is deep, it stays white.'), more: o.by('There comes something!', 'A curve. No, a ring! And something is in it.'), what: o.by('A ring, waves and a star!', 'A ring. Three waves in it. And one star above them. I know this. Where do I know this from?'), same: o.by('Our door! The same sign!', 'Our door. Under our kitchen. On a ship that is older than all of us together.'), go: 'Fold the paper ▸' }, (q) => wreck.clear(q));
  hear.whine(); await hud.dim(true, 900);
}

/** Night. The wind comes from behind, and the beam comes over the water. */
export async function homeInTheDark(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero, columns } = isle, dog = isle.pal.dog, narrow = o.narrow, was = o.onTick, hide = () => hud.mentor.hide(); moored(o);
  const head = o.at(0, TOWER.top + 1.55, CORE), sweep = new Sweep(head, 420), ball = new THREE.Vector3(COLUMNS.x, columns.floor + 3, COLUMNS.z - 2.9), answer = new FarGlow(ball, 1.7), WAY = Math.atan2(ball.x - head.x, ball.z - head.z); let shine = 0, met = 0; isle.scene.add(sweep.group, answer.group); 
  isle.buildings.light.renew(); o.onTick = (dt) => { was(dt); sweep.update(dt); if (shine && sweep.off(WAY) < 0.05) { if (answer.bright < 0.6) met++; answer.meet(1, shine > 1); } answer.update(dt, hud.stage.time, isle.camera); };

  /* ---- the big light ---- */
  isle.put(64, -141.5, 0); isle.pal.put(65.2, -141, 0); hud.air.set({ sea: 0.6, wind: 0.25 }); isle.hour(DUSK, NIGHT, 0.1); void film.shot(narrow ? { eye: [68.5, 3.2, -134.5], look: [40, 9.5, -150], s: 2.6 } : { eye: [69.5, 3, -135.5], look: [38, 8.4, -149.5], s: 2.6 }); void hud.dim(false, 1000); for (let q = 0.1; q <= 1; q += 0.02) { isle.hour(DUSK, NIGHT, Math.min(1, q)); await o.wait(0.05); } isle.hour(NIGHT); isle.buildings.light.shine(true); sweep.angle = WAY - 2.2 * TURNS * Math.PI * 2; sweep.speed = TURNS; sweep.power = 1; shine = 2; hear.hum(); for (let w = 0; !met && w < 200; w++) await o.wait(0.05); for (let i = 0; i < 9; i++) { hear.star([0, 2, 4, 5, 7, 4, 5, 6, 7][i], 1 - i * 0.05); await o.wait(0.32); } hear.bark(2); dog.joy(1); await o.wait(0.8);
  await o.say('Our light! It finds us here too!', 'There it comes over the mountain, all the way from our tower.', '⛵ ▸'); hide(); await hud.dim(true, 700); shine = 0;

  /* ---- home ---- */
  const boat = mended(!!NEEDS[ctx.tale().boat].hole), wake = new Wake(); isle.scene.add(boat.obj, wake.mesh); let z = 62, heel = 0; const X = -156; isle.onTap = () => { /* nobody walks on the sea */ }; hero.hold('sit'); isle.ride = 4;
  isle.carried = (dt, t) => { z += 3.6 * dt; const x = X + Math.sin(z * 0.05) * 1.5; heel = ease(heel, Math.sin(t * 0.7) * 0.05, 2, dt); boat.obj.position.set(x, 0.04 + Math.sin(t * 1.6) * 0.06, z); boat.obj.rotation.set(Math.sin(t * 1.8) * 0.03, 0.12, heel, 'YXZ'); boat.blow(t, 0.9); boat.obj.updateMatrixWorld(); for (const [a, sx, y, sz] of [[hero, -0.3, 0.06, -1.5], [dog, 0.1, 0.13, 1.7]] as const) { a.at.copy(boat.obj.localToWorld(new THREE.Vector3(sx, y, sz))); a.heading = a.obj.rotation.y = boat.obj.rotation.y; } wake.update(x, z, 172, 0.8); };
  hud.air.set({ sea: 0.9, wind: 0.35 }); await o.wait(0.1); void film.shot({ eye: [X - 7, 3.6, z - 9], look: narrow ? [X + 12.4, 8.5, z + 27] : [X + 7, 5, z + 26], s: 0 }); void film.shot({ eye: [X - 11, 4.4, z + 16], look: narrow ? [X + 17, 11, z + 51] : [X + 10, 7, z + 58], s: 18 }); await hud.dim(false, 900); await o.wait(1.4);
  await o.say('It is dark, and I know the way home!', 'I learned everything about lighthouses at school. How high, how far, how many seconds. Nobody told me what it feels like.', '…'); hide(); await o.wait(1.2); await hud.dim(true, 1200); answer.dispose();
}
