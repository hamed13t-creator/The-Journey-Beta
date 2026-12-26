/** A bridge over the stream: nine metres of water, and boards of five. Every wrong idea may be tried, and falls into the stream. */
import * as THREE from 'three';
import { M } from '../island/kit';
import { choose } from '../stage/hands';
import { hear } from '../stage/sound';
import { sfx } from '../island/sfx';
import { loadIsland } from '../terrain/load';
import { once } from './free';
import { BANK, GAP_FROM, OVER, closed } from './places';
import { BOARD, DOG_KG, GAP, HERO_KG, PLACES, holds, reaches, sag, type Lie, type PlaceId } from './span';
import { Stonework } from './stonework';
import type { Wander } from './wander';

export async function buildBridge(o: Wander): Promise<void> {
  const { isle, hud, ctx } = o, { hero, film } = isle, name = ctx.dog, pal = isle.pal, s = new Stonework(isle.ground, (await loadIsland()).nature, M('#A49D8E', { roughness: 1 })), hide = () => hud.mentor.hide(), ready = () => { const p = s.at(-0.4, -1.15), d = s.at(-0.5, 1.5), g = isle.ground; isle.put(p.x, p.z, 0); hero.face(GAP_FROM.x + 5, GAP_FROM.z - 5); pal.dog.put(d.x, d.z, 0, g.land(d.x, d.z)); pal.dog.face(GAP_FROM.x + 5, GAP_FROM.z - 5); }, side = (t = 1.2, zoom = 1) => film.shot({ ...s.view(o.narrow, zoom), s: t }), half = GAP / 2;
  isle.scene.add(s.group); pal.free = false; ready(); hud.air.set({ sea: 0.15, birds: 0.7, wind: 0.1 }); void side(1.4); await o.wait(1);
  if (!o.f.seen.includes('stream')) { await o.say('Here stood the bridge. My board is too short!', `Here stood the old bridge. ${GAP} metres of water, and the longest boards in the workshop have ${BOARD}. Two boards, then. But two boards need something to lie on.`); o.save(once(o.f, 'stream')); } else await o.say('Once more: a bridge!', `${GAP} metres of water, boards of ${BOARD}. Once more.`);
  await o.say('Stones! I can put stones into the water.', 'Stones lie here enough. I could pile up a heap in the water, and both boards end on top of it.'); hide();

  /* ---- where do the stones go? ---- */
  let where: PlaceId = 'middle';
  for (let first = true; ; first = false) {
    where = (await o.signs(PLACES.map((p) => { const v = s.at(p.at); return { id: p.id, icon: '🪨', label: { near: 'Stones near our side', middle: 'Stones in the middle', far: 'Stones near the other side' }[p.id], x: v.x, y: 2.75, z: v.z }; }), o.by('Where do the stones go?', 'Near our side, in the middle, or over there?'))) as PlaceId; const p = PLACES.find((q) => q.id === where)!, fit = reaches(where);
    await o.press('stones', '🪨', o.by('Stones!', 'Pile up stones'), async (n) => { isle.pose = 'pick'; hear.drag(); await o.wait(0.35); isle.pose = 'use'; s.stones(p.at, n / 3); hear.splash(); hear.thud(); hud.word(['splash', 'plonk', 'PLONK'][n - 1], s.at(p.at, 0, -0.6), { cold: true, big: n === 3, ms: 700 }); await o.wait(0.4); isle.pose = null; return n >= 3; });
    if (first) ctx.noticed('logic', fit.ok); if (fit.ok) break;
    // the longer side is too long for a board
    const over = where === 'near'; hear.drag(); const b = s.board(over ? p.at : -0.05, 'flat'); await o.wait(0.8); for (let k = 0; k < 1; k += 0.07) { b.rotation.z = (over ? -1 : -1) * k * 0.42; b.position.y = s.top - k * k * 0.95; await o.wait(0.04); } hear.splash(); hud.word('PLATSCH!', s.at(over ? p.at + BOARD : BOARD, 0, -0.8), { big: true, cold: true }); hear.bark(2); await o.wait(0.7);
    await o.say('Too short! The stones must go somewhere else.', `${over ? 'From the stones to the other side' : 'From our side to the stones'} it is still ${fit.long.toFixed(1)} metres. My board has ${BOARD}. The stones have to lie where both ways are short enough.`, 'Again ▸'); hide(); s.clear(); s.stones(0, 0); hear.splash();
  }
  o.well(); o.think(o.by('In the middle! Now a board.', `In the middle. ${half} metres to it, and ${half} metres from it. Both boards reach.`), 3); await o.wait(1.2);

  /* ---- how does the board lie? ---- */
  const run = async (lie: Lie, kg: number, who: 'dog' | 'hero', b: THREE.Mesh) => {
    const low = sag(kg, half, lie), ok = holds(kg, half, lie), a = who === 'dog' ? pal.dog : hero, h = lie === 'edge' ? 0.2 : 0.03, end = ok ? half : half * 0.5, long = who === 'dog' ? 1.6 : 2.2; if (who === 'hero') hero.hold('walk'); const from = a.at.clone(); let foot = 0; isle.carried = who === 'hero' ? () => { /* placed below */ } : null;
    for (let t = 0; t <= long; t += 0.04) { const q = Math.min(1, t / long), x = q * end, v = s.at(x, 0, h - (ok ? low * Math.min(1, 4 * (x / half) * (1 - x / half)) : 0)); s.sag(b, low * Math.min(1.2, 4 * (x / half) * (1 - x / half))); a.at.lerpVectors(from, v, Math.min(1, q * 5)); if (q * 5 < 1) a.at.y = from.y + (v.y - from.y) * q * 5; a.face(a.at.x + 6.5, a.at.z - 6.2); if ((foot += 0.04) > 0.36) { foot = 0; hear.step('wood'); if (lie === 'flat') hear.creak(0.25); } await o.wait(0.04); } return ok;
  };
  for (let first = true; ; first = false) {
    const lie = (await choose(o, 'hero', first ? o.by('How do I lay the board?', 'One and the same board, 20 centimetres wide and 3 thick. I can lay it down flat, or stand it on its narrow side.') : o.by('And now?', 'The same board, once more. How this time?'), [{ id: 'flat', icon: '▬', name: 'Flat' }, { id: 'edge', icon: '▮', name: 'On its narrow side' }])) as Lie; hide(); hear.drag(); const b = s.board(0, lie); await o.wait(0.5); hear.thud(); void side(1.2, 1.2);
    if (lie === 'flat') {
      o.think(o.by(`${name} goes first!`, `${name} goes first. Nobody asked, ${name} is already on the way.`), 2.6); await run('flat', DOG_KG, 'dog', b); s.sag(b, 0); hear.bark(); pal.dog.joy(0.6); await o.wait(0.4); await o.say(`It holds ${name}. Now me!`, `It bends a little, and it holds. ${name} weighs ${DOG_KG} kilos. And I...`, '👣 ▸'); hide(); await run('flat', HERO_KG, 'hero', b); hear.crack(); s.snap(b); hud.word('CRACK!', s.at(half / 2, 0, 0.6), { big: true }); for (let k = 0; k < 1; k += 0.12) { hero.at.y -= 0.2; await o.wait(0.04); } hear.splash(); hud.word('SPLASH!', s.at(half / 2, 0, -0.7), { big: true, cold: true, ms: 1200 }); hear.bark(2); hero.hold('jump'); await o.wait(1);
      await hud.dim(true, 450); s.clear(); isle.carried = null; hero.hold(null); ready(); void side(0); await hud.dim(false, 450); await o.say('Brrr! Cold! The board broke.', `Brrr. The water comes from the top of the mountain, and one feels it. ${name} it carries, me it does not. The same board. Is there another way to lay it?`); hide(); if (first) ctx.noticed('logic', false); continue;
    }
    if (first) ctx.noticed('logic', true); const b2 = s.board(0, 'edge', 0.7, '#D9BB86'); b.position.addScaledVector(s.at(0, 1).sub(s.at(0, 0)), -0.7); await o.wait(0.5); hear.thud(); const over = [s.board(half + 0.02, 'edge', 0.7), s.board(half + 0.02, 'edge', -0.7, '#D9BB86')]; await o.wait(0.4); hear.thud(); void b2; void over; o.think(o.by('They stand like a wall! They do not bend.', 'Two and two, on their narrow sides. I lean on them with all I have, and they do not even creak.'), 4); break;
  }

  /* ---- boards across, and over ---- */
  await o.press('hammer', '🔨', o.by('Hammer!', 'Nail boards across'), async (n) => { isle.pose = 'fix'; for (let i = 0; i < 3; i++) { for (let j = 0; j < 4; j++) { const k = ((n - 1) * 12 + i * 4 + j) * 0.25; if (k > GAP) break; const p = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.04, 2.1), M(j % 2 ? '#C9A872' : '#D9BB86')); p.geometry.userData.own = true; p.castShadow = p.receiveShadow = true; p.position.copy(s.at(k + 0.1, 0, 0.23)); p.rotation.y = s.turn; s.group.add(p); } hear.thud(); hear.drop('wood', 0.9); hud.word(i % 2 ? 'TOK!' : 'Tok!', s.at(((n - 1) * 12 + i * 4) * 0.25, 0, 0.6), { ms: 280 }); await o.wait(0.3); } isle.pose = null; return n >= 3; });
  await hud.dim(true, 500); s.clear(); s.group.children.slice(1).forEach((c) => c.removeFromParent()); isle.buildings.addBridge(); isle.not = closed(true); o.save({ ...once(o.f, 'bridge'), bridge: true }); o.spend(0.12); isle.put(BANK.x, BANK.z, Math.atan2(BANK.x - OVER.x, BANK.z - OVER.z)); pal.free = true; pal.dog.put(BANK.x - 1.3, BANK.z + 0.4, 0, isle.ground.land(BANK.x - 1.3, BANK.z + 0.4)); void side(0, 0.92); await hud.dim(false, 600); sfx.badge(); hear.bark(2);
  void isle.walk([OVER]); await o.wait(2.2); await o.say('A bridge! My bridge! It holds!', `It holds. Nine metres, a heap of stones, and the same boards that broke under me. Only turned a little. Come, ${name}. Nobody has been over there for eleven years.`); hide(); film.release(1.4);
}
