/** The boat on the beach. What she needs depends on the evening of the storm: logs under her, a board, tar, a mast between ropes, or only a push. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { choose } from '../stage/hands';
import { hear } from '../stage/sound';
import { did, note } from '../story/tale';
import { PIER } from '../terrain/places';
import { BOARDS, LEVELS, NEEDS, RINGS, ROPES, START, ashore, covers, drips, falls, lay, moves, pull, sizes, type Ring } from './mending';
import { LANE, Slipway } from './shore';

export async function mendTheBoat(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film, hero } = isle, dog = isle.pal.dog, name = ctx.dog, narrow = o.narrow, need = NEEDS[ctx.tale().boat], s = new Slipway(isle.ground, !!need.hole, !!need.mast), was = o.onTick, X = LANE.x, land = (x: number, z: number) => isle.ground.land(x, z);
  o.berth.group.visible = false; isle.scene.add(s.group); o.onTick = (dt) => { was(dt); s.update(dt, hud.stage.time); };
  const stand = (x: number, z: number, tx: number, tz: number) => { isle.put(x, z, 0, land(x, z) + 0.6); hero.face(tx, tz); }, pal = (x: number, z: number) => { isle.pal.free = false; dog.put(x, z, 0, land(x, z)); dog.face(s.boat.obj.position.x, s.z); }, hide = () => hud.mentor.hide();
  const side = (t = 1.6, zoom = 1) => film.shot(narrow ? { eye: [X + 8.2, 3.6, s.z - 0.6], look: [X + 0.5, 0.75, s.z - 0.2], s: t, zoom } : { eye: [X + 7.4, 3.1, s.z - 0.8], look: [X + 0.6, 0.85, s.z - 0.4], s: t, zoom });
  /** The pile of logs in front, the boat behind it. */
  const both = (t = 1.6) => film.shot(narrow ? { eye: [X + 6.4, 4.6, 86.4], look: [X + 1.5, 0.3, 97], s: t } : { eye: [X + 6.6, 3.3, 88.4], look: [X + 1.3, 0.5, 96.4], s: t });
  /** Along the boat from her bow: the logs under her, the rope, and the hero. */
  const along = (t = 1.5) => (narrow ? film.shot({ eye: [X + 6.6, 4.4, s.z - 11.6], look: [X - 0.5, 0.5, s.z - 1.2], s: t }) : side(t));
  /** The hole, and the three boards on the sand in front of it. */
  const choice = (t = 0.9) => film.shot(narrow ? { eye: [X + 10.2, 5.2, 96.6], look: [X + 2.2, 0.3, 95], s: t } : { eye: [X + 7.6, 3.1, 96.4], look: [X + 2, 0.45, 94.9], s: t });
  const near = (t = 1.5, zoom = 1) => { const h = s.hole; return film.shot({ eye: [h.x + (narrow ? 3.9 : 2.7), h.y + 1.15, h.z + (narrow ? 0.5 : 0.7)], look: [h.x, h.y + (narrow ? -0.35 : -0.05), h.z + (narrow ? 0 : 0.15)], s: t, zoom }); };

  /* ---- a boat that lies there ---- */
  if (!need.haul) { s.up(); if (need.turn) s.turn(1); }
  isle.buildings.light.renew(); hud.air.set({ sea: 0.8, wind: 0.2, birds: 0.6 }); stand(PIER.x + 0.6, 98.6, X, 103); isle.put(PIER.x + 0.6, 99.4, 0, PIER.y + 0.1); hero.face(X, 104); pal(X - 1.2, 95.8); void film.shot(narrow ? { eye: [-19.2, 3, 97], look: [-24, 0.6, 102.4], s: 0 } : { eye: [-18.6, 2.6, 97.4], look: [-23.4, 0.7, 102], s: 0 }); void hud.dim(false, 1200); await o.wait(1.8);
  if (need.haul && did(ctx.tale(), 'left')) { await o.say('I have pulled her around the pier.', 'First the easy part: around the end of the pier, on her rope. In the water she follows me like a tired horse.'); hide(); }
  if (need.haul) await o.say('Poor boat! First she must come out of the water.', need.mast ? 'A hole in her side, a broken mast. The storm did thorough work. And nobody mends a boat that is under water.' : 'The mast is whole. In her side is a hole that a rock has made. She has to come up on the beach, or every tide works against me.');
  else if (need.turn) await o.say('She lies on her side. But nothing is broken!', 'She lies on her side like a sleeping cow. The mast is whole, the hull too. Only the seams have opened a little.');
  else await o.say('Our boat is whole! I pulled her up in time.', 'High on the sand, whole, and dry. That evening I thought: only one more metre. Now that metre is worth a week.'); hide();

  /* ---- up the beach ---- */
  if (need.haul) {
    await hud.dim(true, 350); isle.put(X, LANE.floats - 4.6, 0, land(X, 99.8) + 0.4); const hand = new THREE.Vector3(); s.rope(() => hero.hand(hand)); void side(0); await hud.dim(false, 350);
    /** Pull her `d` metres: the hero walks, and she follows. */
    const haul = async (d: number, t: number) => { const from = isle.body.z; void isle.walk([{ x: X, z: from - d }]); for (let k = 0, w = 0; w < t; w += 0.04) { await o.wait(0.04); const q = Math.min(1, (w + 0.04) / t), e = q * q * (3 - 2 * q); s.move((e - k) * d); k = e; } hero.face(X, s.z); };
    await o.press('pull-the-rope', '🪢', o.by('Pull!', 'Pull her in'), async () => { hear.rope(); void side(1.8); await haul(LANE.floats - LANE.stuck, 1.7); hear.splash(); return true; }); hear.drag(); hud.word('KRRR', s.bow, { ms: 900 });
    o.think(o.by('In the water she was light!', 'As long as she swims, a finger is enough. The water carries her.'), 3); 
    await o.press('pull-the-rope', '🪢', o.by('Pull!', 'Pull harder'), async (n) => { if (moves(false)) throw new Error('she must not slide'); isle.pose = 'use'; hear.rope(); hear.drag(); hud.word(['Hnnng!', 'HNNNG!'][Math.min(1, n - 1)], isle.eyes.setY(isle.eyes.y + 0.45), { big: n > 1, cold: true, ms: 800 }); await o.wait(1); isle.pose = null; return n >= 2; });
    await o.say('She is stuck! Sand holds her.', 'Not a hand wide. On the sand her whole weight rubs, and the sand does not let go.'); hide();
    // the dog plays with a log, and the log rolls
    const pile = s.pile.clone(); dog.put(pile.x + 0.9, pile.z + 0.2, 0, land(pile.x + 0.9, pile.z + 0.2)); dog.face(pile.x, pile.z); void film.shot({ eye: [pile.x + 2.6, pile.y + 1.7, pile.z + (narrow ? 3.4 : 2.8)], look: [pile.x + 0.2, pile.y + (narrow ? 0 : 0.2), pile.z], s: 1.3 }); await o.wait(1.4); hear.bark(2); dog.joy(1.2); const log = s.last, x0 = log.position.x; for (let k = 0; k < 1; k += 0.04) { log.position.x = x0 + Math.sin(k * Math.PI) * 0.55; log.rotation.x += 0.2 * Math.cos(k * Math.PI); await o.wait(0.04); } hear.thud(); hud.word('Woof!', dog.at.clone().setY(dog.at.y + 0.8)); await o.wait(0.6);
    await o.say(`${name} plays with a log. It rolls!`, `Look at that. The log is heavier than ${name}, and one push of a nose is enough. Because it rolls.`); hide(); let way = START, wrong = 0; pal(X + 1.9, s.z - 1.5); void both(1.4);
    while (!ashore(way)) {
      const first = way.pulled === 0, l = first ? s.pile : s.last.position, b = s.bow, id = await o.signs([{ id: 'log', icon: '🪵', label: first ? 'Put the logs under the boat' : 'Carry the last log to the front', x: l.x, y: l.y + 0.35, z: l.z, next: !way.ready }, { id: 'pull', icon: '🪢', label: 'Pull the rope', x: b.x, y: b.y + 0.35, z: b.z - 1, next: way.ready }], way.ready ? o.by('Now pull!', 'A log lies in front of her. Now I pull.') : o.by('A log must lie in front of the boat!', 'She needs something round in front of her.'));
      if (id === 'log') { if (way.ready) { o.think(o.by('It lies there. Pull!', 'It lies ready. Now the rope.'), 2); continue; } isle.pose = 'pick'; hear.drag(); await o.wait(0.6); s.layLogs(); hear.thud(); isle.pose = null; way = lay(way); void along(1.3); if (first) o.think(o.by('Now pull!', 'One under the bow, one behind it, and one more. And now?'), 2.6); continue; }
      if (!way.ready) { wrong++; isle.pose = 'use'; hear.drag(); hud.word('Hnnng!', isle.eyes.setY(isle.eyes.y + 0.45), { cold: true, ms: 800 }); await o.wait(0.9); isle.pose = null; o.think(first ? o.by('Put the logs under her!', 'The logs! They have to go under her.') : o.by('She sits on the sand again. A log in front!', 'Her bow is on the sand again, and one log lies free behind her. It belongs in front.'), 3.2); continue; }
      hear.rope(); hear.creak(0.3); void along(1.5); await haul((LANE.stuck - LANE.up) / 4, 1.3); way = pull(way); hud.word(['Rrroll!', 'Rrrroll!', 'RRROLL!', 'HA!'][way.pulled - 1], s.bow, { big: true, ms: 900 }); hear.thud(); if (way.pulled === 1) o.think(o.by('She rolls!', 'She comes! As if she weighed nothing. And look, one log has come out behind her.'), 3.2);
    }
    ctx.noticed('logic', wrong < 2); o.well(); dog.joy(); hear.bark(); s.rope(null); await o.say('Out of the water! The logs did the work.', 'High and dry. The same boat, the same rope, the same arms. Only that now nothing rubs, it rolls.'); hide();
  }

  /* ---- upright ---- */
  if (need.turn) {
    const side0 = () => { stand(X + 2.2, s.z - 0.6, X, s.z); pal(X + 2.6, s.z + 1.8); void side(1.2); }; await hud.dim(true, 350); side0(); await hud.dim(false, 350);
    await o.press('turn-her', '💪', o.by('Up with her!', 'Lift her upright'), async (n) => { isle.pose = 'use'; hear.creak(0.6); const from = s.over; for (let k = 0; k < 1; k += 0.08) { s.turn(from - 0.25 * k); await o.wait(0.05); } isle.pose = null; if (n >= 4) { s.turn(0); hear.thud(); } return n >= 4; });
    await o.say('She stands! But is she still tight?', 'She stands. Days on her side in the sun, and wood that dries makes gaps.'); hide();
  }

  /* ---- a board for the hole ---- */
  if (need.hole) {
    const beside = () => { const h = s.hole; stand(h.x + 1.5, h.z - 1.55, h.x, h.z); pal(h.x + 1.9, h.z + 1.9); }; await hud.dim(true, 350); s.boat.tidy(); beside(); void near(0); await hud.dim(false, 350); await o.wait(0.5);
    await o.say('What a big hole! Which board fits?', `I have sawn off the splinters, and it is as wide as my arm is long. ${sizes(ctx.stage) ? 'The hole is 52 by 38 centimetres, and the nails need 5 centimetres of good wood on every side.' : ''} I have three boards left.`); hide(); void choice();
    for (let first = true; ; first = false) {
      const id = await o.signs(BOARDS.map((b) => { const p = s.boards.get(b.id)!.position; return { id: b.id, icon: '🪵', label: `The board of ${b.w} by ${b.h} centimetres`, x: p.x, y: p.y + 0.3, z: p.z }; }), o.by('Try a board!', 'I hold them over the hole, one after the other.')), b = BOARDS.find((q) => q.id === id)!, fit = covers(b); isle.pose = 'use'; hear.drag(); s.hold(b); void near(0.8, 1.25); await o.wait(1); isle.pose = null; if (first) ctx.noticed('number', fit === 'good'); if (fit === 'good') break;
      await o.say(fit === 'gap' ? 'I can still see the hole!' : 'It covers the hole. But the nails have no place!', fit === 'gap' ? `${b.w} by ${b.h}. Long enough for two holes, and yet the hole looks out at the top and at the bottom.` : `${b.w} by ${b.h}. It covers the hole, but only just. The nails would go into thin air, or into broken wood.`, 'Another one ▸'); hide(); s.hold(null); void choice(0.8);
    }
    const good = BOARDS.find((b) => b.id === 'right')!; o.think(o.by('This one!', `${good.w} by ${good.h}: the hole is gone, and all around there is room for the nails.`), 2.6);
    await o.press('hammer', '🔨', o.by('Hammer!', 'Nail it on'), async (n) => { isle.pose = 'fix'; for (let i = 0; i < 3; i++) { hear.thud(); hear.drop('wood', 0.9); s.nails(((n - 1) * 3 + i + 1) / 9, good); hud.word(i % 2 ? 'TOK!' : 'Tok!', s.hole, { ms: 260 }); await o.wait(0.28); } isle.pose = null; return n >= 3; });
  }

  /* ---- where does it still leak? ---- */
  if (need.hole || need.turn) {
    const plan = await choose(o, 'hero', o.by('Is she tight?', need.hole ? 'It looks tight. It also looked tight before the storm.' : 'Is she tight? I can find out here, or out there.'), [{ id: 'water' as const, icon: '🪣', name: o.by('Water INTO the boat!', 'Pour water into the boat and see where it comes out') }, { id: 'look' as const, icon: '👀', name: o.by('She looks good', 'It looks good. Into the sea with her') }]); hide();
    if (plan === 'water') await fillHer();
  }

  /* ---- the mast ---- */
  if (need.mast) {
    await hud.dim(true, 400); s.pole0(); const tall = (t: number) => film.shot(narrow ? { eye: [X + 11.2, 4.9, s.z + 2.8], look: [X + 0.2, 2.3, s.z], s: t } : { eye: [X + 8.6, 4.2, s.z + 3.6], look: [X, 2.35, s.z - 0.6], s: t }); void tall(0); stand(X + 1.9, s.z - 1.2, X, s.z - 0.8); pal(X + 2.6, s.z + 1.7); hud.air.set({ sea: 0.6, wind: 0.6, birds: 0.4 }); await hud.dim(false, 400);
    await o.say('A new mast! What holds it?', 'The longest pole from the workshop, and it stands in the hole of the old one. As long as I hold it. A mast has to stand in the wind, and all I have is rope.'); hide(); let tied: Ring[] = [];
    const lean = async (to: number, by: number, t: number) => { const from = s.lean.by; s.lean.to = to; for (let k = 0; k < 1; k = Math.min(1, k + 0.05 / t)) { s.lean.by = from + (by - from) * k * k; await o.wait(0.05); if (k + 0.05 / t >= 1) break; } s.lean.by = by; };
    for (;;) {
      const id = (await o.signs(RINGS.filter((r) => !tied.includes(r.id)).map((r) => { const p = s.ring(r.id); return { id: r.id, icon: '🪢', label: { bow: 'Tie a rope to the bow', right: 'Tie a rope to the right side', left: 'Tie a rope to the left side', stern: 'Tie a rope to the stern' }[r.id], x: p.x, y: p.y + 0.2, z: p.z }; }), o.by('Tie a rope to a ring!', tied.length ? 'Where did it fall? There was no rope against it.' : 'From the top of the mast down to a ring. To which one?'))) as Ring;
      tied = [...tied, id]; isle.pose = 'use'; hear.rope(); s.tie(id); await o.wait(0.8); isle.pose = null; hud.word('Fffhhh', s.top, { cold: true, ms: 1100 }); hear.howl(0.35); await o.wait(0.5); const to = falls(tied); if (to === null) break;
      await lean(to, 0.32, 0.5); hear.creak(0.9); await lean(to, 1.05, 0.35); hear.thud(); hud.word('WHOA!', isle.eyes.setY(isle.eyes.y + 0.4), { big: true }); hear.whine(); await o.wait(0.6);
      await o.say(tied.length === 1 ? 'One rope only holds one side!' : 'It falls where no rope holds it!', tied.length === 1 ? 'A rope can pull, but it cannot push. One rope holds it from one side, and it falls to the other.' : tied.length === 2 ? 'Two ropes. Against them it leans in vain, but between them there is a side that nobody guards.' : 'All of them pull to the same half. On the other half nobody holds it.', o.by('Up again ▸', 'Up again ▸')); hide(); await lean(to, 0, 0.7); s.lean.by = 0;
    }
    for (const a of [0.03, -0.02, 0.01, 0]) { s.lean = { to: 90, by: a }; await o.wait(0.16); } hear.star(5); ctx.noticed('logic', tied.length === ROPES); o.well(); await o.say('It stands! Ropes to all sides.', `It stands, and the wind may blow from where it likes. ${tied.length} ropes, and whichever way it wants to fall, one of them says no.`); hide();
  }

  /* ---- and back into the water ---- */
  void film.shot(narrow ? { eye: [X + 7.5, 3.2, 109.5], look: [X, 1.2, 98.4], s: 1.8 } : { eye: [X + 8.2, 3, 108], look: [X - 0.4, 1.3, 99], s: 1.8 }); stand(X, s.z - 3.4, X, s.z); pal(X + 1.7, 97.5);
  s.whole = true; await o.press('push-the-boat', '🙌', o.by('Push!', 'Push her into the sea'), async () => { isle.pose = 'push'; hear.creak(0.5); await o.wait(0.5); isle.pose = null; const from = s.z; for (let k = 0; k < 1; k = Math.min(1, k + 0.022)) { s.move(-(from + (LANE.floats - from) * k * k - s.z)); await o.wait(0.04); if (k > 0.55 && k < 0.58) { hear.splash(); hud.word('SPLASH!', s.stern, { big: true, cold: true }); } if (k + 0.022 >= 1) break; } hear.splash(); hear.bark(3); dog.joy(2); return true; }); await o.wait(1.2);
  await o.say('She swims!', need.hole ? 'She swims. Our boat, with a scar on her side. Now she belongs to this island, like us.' : 'She swims. Now the whole sea is a road again.'); hide(); await hud.dim(true, 900);
  /** Where water can come in, it can also go out. */
  async function fillHer() {
    let shut: string[] = []; void near(1, 0.92);
    for (const [i, level] of LEVELS.entries()) {
      await o.press('pour', '🪣', o.by(i ? 'More water!' : 'Water in!', i ? 'Fill it higher' : 'Pour it in'), async () => { isle.pose = 'use'; hear.pour(); await o.wait(0.6); s.fill(level, drips(level, shut)); hear.splash(); isle.pose = null; return true; }); await o.wait(0.8); hear.drop('water'); hud.word('plip', s.spot(drips(level, shut)[0]), { cold: true }); o.think(i ? o.by('One more, up there!', 'There! It was dry as long as the water stood lower. A boat that is only tested half full is only half tested.') : o.by('It drips! Tar on it!', `It runs out in ${drips(level, shut).length} places. From outside I would never have found them. Tar on it!`), 4);
      for (let left = drips(level, shut); left.length; left = drips(level, shut)) { const id = await o.signs(left.map((l) => { const p = s.spot(l); return { id: l.id, icon: '💧', label: 'Put tar on this leak', x: p.x + 0.1, y: p.y - 0.05, z: p.z }; }), o.by('Touch the drops!', 'Tar on every place where it drips.')); isle.pose = 'use'; hear.scratch(); await o.wait(0.35); s.tar(left.find((l) => l.id === id)!); shut = [...shut, id]; isle.pose = null; hear.drop('wood', 0.5); }
    }
    o.well(); hud.word('...', s.hole, { ms: 900 }); await o.wait(0.8); await o.say('No more drops! She is tight.', 'Full to the edge, and not one drop outside. The water has shown me its own ways, and I have closed them.'); s.fill(0, []); hear.pour(); hide();
    ctx.tell(note(ctx.tale(), 'tested'));
  }
}
