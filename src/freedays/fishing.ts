/** At the end of the pier: a throw to where the rings are, a float that lies, a fish that pulls. The player's eyes and one button. */
import * as THREE from 'three';
import { sfx } from '../island/sfx';
import { holdButton, holdUntil } from '../stage/hands';
import { hear } from '../stage/sound';
import { ease } from '../stage/stage';
import { PIER } from '../terrain/places';
import { measure } from './board';
import { NEAR_SHOAL, after, bite, fight, kind, patience, small, startFight, swing, thrown, type Fish } from './fish';
import { friendNow, once } from './free';
import { ANGLER } from './places';
import { Tackle } from './tackle';
import type { Wander } from './wander';

/** Seconds that a real bite lasts before the bait is gone. */
const QUICK = { easy: 2.6, full: 1.5 };

export async function goFishing(o: Wander): Promise<void> {
  const { isle, hud, ctx } = o, { hero, film } = isle, dog = isle.pal.dog, t = new Tackle(), hand = new THREE.Vector3(), was = o.onTick, r = Math.random, out = (m: number, side = 0) => new THREE.Vector3(ANGLER.x + side, 0, PIER.end + m), first = !o.f.seen.includes('fished');
  const word = (text: string, at: THREE.Vector3, big = false) => hud.word(text, at.clone().setY(0.9), { cold: true, big, ms: 800 });
  isle.put(ANGLER.x, ANGLER.z, Math.PI, PIER.y + 0.1); hero.face(ANGLER.x, 130); isle.pal.free = false; dog.put(ANGLER.x + 0.72, ANGLER.z - 0.7, 0, PIER.y); dog.face(ANGLER.x + 1.5, 130); isle.scene.add(t.group); o.onTick = (dt) => { was(dt); hero.hand(hand); t.update(hud.stage.time, hand); };
  const view = (s: number, zoom = 1) => film.shot(o.narrow ? { eye: [ANGLER.x - 1.3, 4.1, ANGLER.z - 5.2], look: [ANGLER.x - 0.1, 0.7, ANGLER.z + 5], s, zoom } : { eye: [ANGLER.x - 2.8, 3.1, ANGLER.z - 3.8], look: [ANGLER.x + 0.1, innerHeight < 500 ? 1.75 : 0.7, ANGLER.z + 6], s, zoom }); void view(1.2); isle.pose = 'use'; hear.creak(0.2);
  if (first) { await o.say('Rings on the water! There are fish.', 'Grandpa\'s rod hung behind the door all these years. And out there, rings on the water: somebody is having breakfast.'); hud.mentor.hide(); }

  for (let go = true, n = 0; go; n++) {
    /* ---- the throw ---- */
    t.at = null; t.dip = t.bend = 0; t.lean = 0.25; isle.pose = 'use'; const where = 5 + r() * 12; t.shoal = out(where, (r() - 0.5) * 1.4); let k = 0, s = 0, held = false; if (!n) o.think(o.by('Hold, and let go!', 'Hold, and the rod goes back. Let go when the ring lies on the rings.'), 4);
    await holdUntil(o, '🎣', o.by('Throw!', 'Hold and throw'), 'throw', (dt) => { if (dt) { held = true; s += dt; k = swing(s, ctx.easy ? 3.6 : 2.6); t.lean = 0.25 + k * 0.75; t.aim = out(thrown(k), t.shoal!.x - ANGLER.x); } return held && !dt; });
    hud.mentor.close(); t.aim = null; const metres = thrown(k), to = out(metres, t.shoal.x - ANGLER.x), off = Math.abs(metres - where); hear.rope(); for (let q = 0; q < 1; q += 0.1) { t.lean = 0.25 + k * 0.75 * (1 - q) ** 2; t.at = new THREE.Vector3().lerpVectors(out(0), to, q); t.slack = 0.2 - Math.sin(q * Math.PI) * 1.4; await o.wait(0.05); } t.at = to; t.slack = 0.5; hear.bubble(); word('plop', to); o.spend(0.012);
    if (off > NEAR_SHOAL && n < 3) o.think(o.by('A bit far from the rings.', off > 5 ? 'A lonely place. Fish may come here, but they will take their time.' : 'Nearly. The rings are a little further along.'), 2.6);

    /* ---- the float ---- */
    const got = await waitForIt(o, t, off, metres, word); if (!got) { t.at = null; hear.splash(); go = await again(o); continue; }
    const old = friendNow(o.f), f: Fish = old && metres > 8 && r() < 0.5 ? old : bite(metres, o.f.stock, r(), r()), q = kind(f.id);

    /* ---- the fish pulls ---- */
    hear.rope(); sfx.tap(); if (!o.f.seen.includes('hooked')) { o.save(once(o.f, 'hooked')); o.think(o.by('It pulls! Let go when the rod bends!', 'It pulls! When the rod bends I give it line. When it rests, I wind.'), 5); }
    let g = startFight(metres), wag = 0, tick = 0; const b = holdButton(o, '🌀', o.by('Wind!', 'Wind the line in'), 'wind'); let last = o.clock;
    while (!g.over) { await o.wait(1 / 60); const now = o.clock, dt = now - last; last = now; g = fight(g, q, f.cm, b.held(), dt, ctx.easy); wag += dt * (g.wild ? 5 : 1.6); t.at = out(g.out, Math.sin(wag) * (g.wild ? 1.5 : 0.5)); t.dip = 1; t.slack = 0.05; t.side = Math.sin(wag); t.bend = ease(t.bend, g.wild ? 0.45 + g.tight * 0.55 : 0.15 + g.tight * 0.2, 7, dt); b.el.classList.toggle('hot', g.tight > 0.72); b.el.style.setProperty('--tight', g.tight.toFixed(2)); isle.pose = g.wild ? 'push' : 'use'; if ((tick += dt) > (g.wild ? 0.55 : 0.32)) { tick = 0; if (g.wild) { hear.splash(); word('splish', t.at); } else if (b.held()) hear.click(); } }
    b.end(); hud.mentor.close(); t.bend = 0; t.side = 0; t.dip = 0;
    if (g.over === 'broken') { hear.crack(); t.at = null; word('SNAP!', out(4), true); isle.pose = null; dog.face(ANGLER.x, 130); await o.wait(0.6); await o.say('The line is broken! I must let it pull.', 'Gone, with my hook. A line holds only so much. While it pulls, I have to give, and only when it is tired is it my turn.'); hud.mentor.hide(); go = await again(o); continue; }

    /* ---- on the pier ---- */
    const fish = t.hang(q, f.cm)!; t.at = out(0.6); hear.splash(); for (let i = 0; i < 1; i += 0.08) { fish.position.lerpVectors(out(0.8), new THREE.Vector3(ANGLER.x + 0.5, PIER.y + 1.25, ANGLER.z + 0.7), i); fish.rotation.z = Math.PI / 2 + Math.sin(i * 26) * 0.4; t.lean = 0.25 + i * 0.4; await o.wait(0.05); } sfx.right(); hear.bark(); dog.joy(1); o.spend(0.02);
    const tiny = small(f), record = f.cm > (o.f.best[f.id] ?? 0), what = f.spot ? o.by('The fish with the white spot! Hello!', `The white spot! It is you again. ${f.cm.toFixed(0)} centimetres now, and still hungry.`) : tiny ? (o.f.seen.includes('line') ? o.by('A small one.', 'A small one. It does not reach the line.') : o.by('Grandpa has cut a line into the board. This one is smaller.', '"Shorter than the line: has never had young ones", Grandpa has written on the board. This one does not reach the line.')) : record && o.f.best[f.id] ? o.by('My biggest one!', `My longest one so far. Before it was ${o.f.best[f.id]!.toFixed(1)}.`) : o.by('What a fish!', 'A fine one. And over the line.');
    const did = await measure(hud.mentor, f, what, ctx.easy), kept = did === 'keep', marks = !kept && tiny && !o.f.friend && f.id === 'gilthead' && !f.spot; t.hang(null); t.at = null;
    let next = { ...once(once(o.f, 'fished'), tiny ? 'line' : 'fished'), best: record ? { ...o.f.best, [f.id]: f.cm } : o.f.best, stock: after(o.f.stock, f, kept), basket: kept ? { ...o.f.basket, fish: o.f.basket.fish + 1 } : o.f.basket }; if (marks) next = { ...next, friend: { cm: f.cm, day: o.f.day } }; if (f.spot) next = { ...next, friend: kept ? null : { cm: f.cm, day: o.f.day } }; ctx.noticed('logic', !(kept && tiny)); o.save(next);
    if (kept) hear.thud(); else { hear.splash(); word('splash', out(2.2)); }
    if (kept && tiny) await o.say('It is so small. It will be a very small supper.', 'Two bites, not more. And it will never have young ones now. If I do that every day, one day no rings will be on this water.'); else if (marks) await o.say('Look, it has a white spot! See you!', 'It has a white spot on its side, like a drop of paint. Swim. I will know you again when you are big.'); else if (!kept && f.spot) await o.say('Swim, my friend!', 'Swim. We know each other now.'); else if (o.f.stock < 0.35 && !o.f.seen.includes('empty')) { o.save(once(o.f, 'empty')); await o.say('There are not many fish here any more.', 'It is quiet out there. Fewer rings than on the first day. Perhaps I should let the small ones grow.'); }
    hud.mentor.hide(); go = await again(o);
  }
  t.group.removeFromParent(); t.group.traverse((q) => { const m = q as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); o.onTick = was; isle.pose = null; isle.pal.free = true; film.release(1.1); o.save(once(o.f, 'fished'));
}
async function again(o: Wander): Promise<boolean> { o.isle.pose = null; const id = await o.signs([{ id: 'throw-again', icon: '🎣', label: 'Throw again', x: ANGLER.x + 0.5, y: 2.1, z: ANGLER.z + 1.2, next: true }, { id: 'stop-fishing', icon: '👣', label: 'Go on', x: ANGLER.x - 1.1, y: 1.9, z: ANGLER.z - 0.6 }], o.by('Once more?', 'The sea is patient. And I?')); return id === 'throw-again'; }

/** The float bobs. It is nibbled at, and then it is gone: only then is it time. */
async function waitForIt(o: Wander, t: Tackle, off: number, metres: number, word: (text: string, at: THREE.Vector3, big?: boolean) => void): Promise<boolean> {
  const r = Math.random, easy = o.ctx.easy; let wait = patience(off, o.f.time, o.f.stock, r()), nibbles = 1 + Math.floor(r() * (easy ? 1.5 : 3)), state: 'still' | 'nibble' | 'bite' = 'still', left = wait * 0.6, early = 0, missed = 0, result: boolean | null = null;
  const pull = () => { if (result !== null) return; if (state === 'bite') result = true; else { early++; hear.click(); if (early >= 3) { result = false; return; } o.think(state === 'nibble' ? o.by('Too early! It only tastes.', 'Too early. It only tasted. It takes the bait when the float goes under and stays there.') : o.by('Not yet...', 'Nothing there yet. The float lies quite still.'), 2.6); state = 'still'; left = 1.5 + r() * 2; t.dip = 0; } };
  const b = holdButton(o, '⤴️', o.by('Pull!', 'Pull up'), 'strike'); let was = false, last = o.clock; if (!o.f.seen.includes('waited')) { o.save(once(o.f, 'waited')); o.think(o.by('Wait until the red ball is gone!', 'And now the hard part: wait. When the float goes right under, then.'), 4); }
  while (result === null) {
    await o.wait(1 / 60); const now = o.clock, dt = now - last; last = now; left -= dt; o.spend(dt / 600); if (b.held() && !was) pull(); was = b.held(); if (result !== null) break;
    t.dip = ease(t.dip, state === 'bite' ? 1 : state === 'nibble' ? 0.25 + 0.2 * Math.sin(now * 22) : 0, 14, dt); o.isle.pal.dog.face(t.at!.x, t.at!.z); if (left > 0) continue;
    if (state === 'still') { state = nibbles-- > 0 ? 'nibble' : 'bite'; left = state === 'bite' ? (easy ? QUICK.easy : QUICK.full) : 0.55; if (state === 'bite') { hear.bubble(); hear.splash(); word('BLUB!', t.at!, true); b.el.classList.add('now'); } else { hear.bubble(); word('tip', t.at!); } }
    else if (state === 'nibble') { state = 'still'; left = 0.7 + r() * (wait * 0.35); }
    else { state = 'still'; b.el.classList.remove('now'); if (++missed >= 3) { result = false; break; } nibbles = 1; left = 1.6 + r() * 2; wait *= 0.7; o.think(o.by('Gone! Faster next time.', 'It was there, and I was dreaming. It has left half of the bait.'), 2.4); }
  }
  b.end(); o.hud.mentor.close(); if (!result && metres) { t.dip = 0; o.think(early >= 3 ? o.by('I pulled too often. No bait.', 'I pulled the bait away three times. Nobody trusts it any more.') : o.by('The bait is gone.', 'The hook is empty. Somebody down there has eaten well.'), 2.6); } return !!result;
}
