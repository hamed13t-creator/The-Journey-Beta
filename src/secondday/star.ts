/** The evening: the big light turns over the island. Then Grandma's letter: find the star that never moves, look under it, and draw on the map where something answers. */
import * as THREE from 'three';
import { Chart } from '../firstday/chart';
import type { Outside } from '../firstday/outside';
import { CORE, out } from '../firstday/places';
import { FarGlow, Sweep, TURNS } from '../repairs/tower/beams';
import { glow } from '../stage/light';
import { hear } from '../stage/sound';
import { ROOM, TOWER } from '../terrain/lighthouse';
import { loadIsland } from '../terrain/load';
import { DUSK, NIGHT } from '../terrain/mood';
import { LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';
import { ANSWER, LINE, START, STEP, aimed } from './bearing';
import { Heaven } from './heaven';
import { EVENING, LAT, POLE, star, wanders } from './stars';

const Y = TOWER.top, RAD = Math.PI / 180;
export async function starNight(o: Outside): Promise<void> {
  const { isle, hud, ctx } = o, { film } = isle, dog = ctx.dog, data = await loadIsland(), narrow = o.narrow, lampAt = out(0, CORE), floor = o.at(0, Y, CORE).y, door = CORE + ROOM.r;
  const head = o.at(0, Y + 1.55, CORE), sweep = new Sweep(head), sky = new Heaven(hud.el, hud.stage), answer = new FarGlow(new THREE.Vector3(ANSWER.x, 31, ANSWER.z), 3.4), WAY = Math.atan2(ANSWER.x - head.x, ANSWER.z - head.z); isle.scene.add(sweep.group, sky.group, answer.group);
  /** 0 = nobody looks there yet, 1 = the beam makes it flash, 2 = all the little stars fly. */ let watch = 0, met = 0; const was = o.onTick;
  o.onTick = (dt) => { was(dt); const t = hud.stage.time; sweep.update(dt); sky.update(t, isle.camera.position); if (watch && sweep.power && sweep.off(WAY) < 0.06) { if (answer.bright < 0.6) met++; answer.meet(1, watch > 1); } answer.update(dt, t, isle.camera); };
  const stand = (x: number, z: number, to: Spot2) => { const p = out(x, z); isle.put(p.x, p.z, Math.atan2(p.x - to.x, p.z - to.z), floor + 0.3); const d = out(x - 0.9, z + 0.2); isle.pal.free = false; isle.pal.dog.put(d.x, d.z, 0, floor); isle.pal.dog.face(to.x, to.z); };
  const north: Spot2 = { x: lampAt.x, z: -400 };

  /* ---- the evening ---- */
  isle.hour(DUSK, NIGHT, 0.35); isle.buildings.light.renew(); isle.buildings.light.shine(false); stand(-0.75, CORE + 0.85, lampAt); hud.air.set({ wind: 0.1, sea: 0.7 }); void film.shot({ eye: o.point(narrow ? -0.05 : 0.5, Y + 1.75, door + (narrow ? 1.2 : -0.15)), look: o.point(narrow ? -0.17 : 0, Y + 1.2, CORE), s: 0 }); void hud.dim(false, 1200); await o.wait(1.6);
  await o.say('It gets dark. Now!', `The first evening on which I do not wait for the light to go. Tonight it stays, ${dog}.`); hud.mentor.hide();
  await o.press('light', '💡', o.by('Light!', 'Turn the light on'), async () => { isle.pose = 'use'; await o.wait(0.35); hear.click(); isle.pose = null; return true; }); await o.wait(0.6); hear.hum(); isle.buildings.light.shine(true); sweep.inside = true; sweep.power = 1; sweep.angle = 0.4; hear.star(4); isle.pal.dog.joy(1.2); hear.bark(); void turnOn(); await o.wait(1.8);
  async function turnOn() { for (let k = 0; k < 1; k += 0.03) { sweep.speed = TURNS * k; await o.wait(0.08); } sweep.speed = TURNS; }

  // from the bay, and from the house
  await hud.dim(true, 400); sweep.inside = false; isle.hour(NIGHT); sky.bright = 1; void film.shot({ eye: [LIGHTHOUSE_AT.x + 74, 5, LIGHTHOUSE_AT.z + 34], look: [head.x + (narrow ? 0 : 12), head.y - (narrow ? 4 : 8), head.z - 4], s: 0 }); void film.shot({ eye: [LIGHTHOUSE_AT.x + 62, 7, LIGHTHOUSE_AT.z + 26], look: [head.x + (narrow ? 0 : 10), head.y - (narrow ? 3 : 7), head.z - 4], s: 9 }); await hud.dim(false, 500); for (const n of [0, 2, 4, 5]) { await o.wait(1.2); hear.star(n); }
  await o.wait(2); hear.hiss(); await hud.mentor.say('mira', o.by('Adam! Come to the window!', '(very quietly) Adam. Come to the window. ... Adam, come.'), ['▸']); await o.say('You can see it? From there?', 'You can see it? From there?'); hud.mentor.hide(); await o.wait(1.6);
  await hud.mentor.say('tamo', o.by('Eleven years! Good work. Now look at your stars.', 'Eleven years. ... Good work. Now go and look at your stars.'), ['▸']); hear.hiss(); hud.mentor.hide();

  /* ---- the star that never moves ---- */
  await hud.dim(true, 500); stand(2.75, CORE + 2.85, north); const eye: [number, number, number] = [isle.body.x, floor + 2.3, isle.body.z], view = narrow ? { az: -21, alt: 38 } : { az: -12, alt: 40 }, aimAt = (az: number, alt: number): [number, number, number] => [eye[0] + Math.sin(az * RAD) * Math.cos(alt * RAD) * 50, eye[1] + Math.sin(alt * RAD) * 50, eye[2] - Math.cos(az * RAD) * Math.cos(alt * RAD) * 50], ZOOM = narrow ? 0.52 : 0.74, gaze = (s = 0) => void film.shot({ eye, look: aimAt(view.az, view.alt), s, zoom: ZOOM });
  gaze(); sweep.power = 0.5; await hud.dim(false, 900); await o.wait(0.8); await o.say('So many stars! Grandma wrote: look under the star that never moves.', `"Look under the star that never moves." So one of them stands still, and all the others walk. But which one?`); hud.mentor.hide();
  const offs = drag(); let tries = 0;
  for (;;) {
    void hud.mentor.note('hero', o.by(tries ? 'Another star. Which one stays?' : 'Tap a star! Does it stay?', tries ? 'Another one. I take one, and wait.' : 'I take one star and wait. If it walks, it was the wrong one. (Pull at the sky to look around.)'), 6); sky.open(true); const id = await new Promise<string>((r) => { sky.onStar = r; }); sky.open(false); hud.mentor.hide(); sky.chosen = id; hear.star(3); tries++; await o.wait(0.5);
    const from = sky.hour, hours = 2; hud.word(`${hours} h`, isle.eyes.add(new THREE.Vector3(...aimAt(view.az, view.alt - 12)).sub(isle.eyes).multiplyScalar(0.2)), { cold: true, ms: 1500 }); for (let k = 0; k < 1; k = Math.min(1, k + 0.0125)) { sky.hour = from + hours * (k * k * (3 - 2 * k)); sky.trail = sky.hour - from; sky.drawn = 1; await o.wait(0.04); if (Math.floor(k * 8) !== Math.floor((k + 0.0125) * 8)) hear.step('sand'); if (k + 0.0125 >= 1) break; } sky.hour = from + hours; sky.trail = hours;
    if (id === POLE) break; const far = Math.round(wanders(star(id), from, hours)); ctx.noticed('logic', false); await o.wait(0.3);
    await o.say('It has walked away! All of them turn!', tries === 1 ? `Two hours, and it has walked ${far} degrees. And the others with it, all in circles. A circle has a middle.` : `${far} degrees. That one walks too.`, 'Another one ▸'); hud.mentor.hide(); sky.chosen = null; void fade((k) => { sky.drawn = 1 - k; });
    if (tries === 1) { void fade((k) => { sky.lines = k; }); await o.say('Look, a big pan!', `Those seven there look like a pan. In the notebook the front edge of the pan has an arrow.`); hud.mentor.hide(); }
    else { void fade((k) => { sky.ahead = k; }); await o.say('The pan points at a star!', 'From the front edge of the pan straight on, five times as far. The pan turns, but it always points at the same one.'); hud.mentor.hide(); }
    if (sky.hour > 20.5) { await hud.dim(true, 400); sky.hour = EVENING; await hud.dim(false, 400); }      // the next night, at the same hour
  }
  offs(); if (tries < 2) ctx.noticed('logic', true); hear.star(7); hear.star(4, 0.6); void fade((k) => { sky.lines = Math.max(sky.lines, k); sky.ahead = Math.max(sky.ahead, k); }); await o.wait(0.6);
  await o.say('It stays! All the others dance around it!', `It has not moved. Everything turns around it. And it stands ${LAT} degrees high, exactly as far as we are from the equator. That is the pole star. Under it is north, always.`); hud.mentor.hide();

  /* ---- under it ---- */
  void fade((k) => { sky.drawn = 1 - k; sky.lines = Math.min(sky.lines, 1 - k); sky.ahead = Math.min(sky.ahead, 1 - k); }); view.az = 13; view.alt = narrow ? 10 : 1; void film.shot({ eye, look: aimAt(view.az, view.alt), s: 2.6, zoom: narrow ? 0.95 : 1.25 }); sweep.power = 1; await o.wait(2.6); await o.say('Under it are the mountains.', 'Under it: the mountains, and the empty part of the map. "Something of ours will answer you", she wrote.'); hud.mentor.hide();
  const come = (s: number) => { sweep.angle = WAY - s * TURNS * Math.PI * 2; met = 0; }; sky.chosen = null; watch = 1; come(3); while (!met) await o.wait(0.05); hear.star(7); hear.star(4, 0.6); await o.wait(0.5); hear.bark(2); isle.pal.dog.joy(1); await o.wait(1);
  await o.say('There! Something shines!', `There! Between the two mountains! Did you see that, ${dog}? It only shines when the light passes over it.`); hud.mentor.hide(); watch = 2; come(2.4); while (!met) await o.wait(0.05); for (let i = 0; i < 9; i++) { hear.star([0, 2, 4, 5, 7, 4, 5, 6, 7][i], 1 - i * 0.05); await o.wait(0.3); } await o.wait(1.4);
  await o.say('Little stars! The star ball! It is out there.', "Hundreds of tiny lights, like the ceiling of a children's room. The star ball. It's out there.", '…'); hud.mentor.hide(); await o.wait(1.2);

  /* ---- a lantern that nobody expected ---- */
  watch = 0; const small = glow('#FFB45E', 5, 0.95), SEA: Spot2 = { x: -150, z: -62 }, to = Math.atan2(SEA.x - head.x, SEA.z - head.z); small.position.set(SEA.x, 3, SEA.z); isle.scene.add(small); void film.shot({ eye, look: [SEA.x, 4, SEA.z], s: 2, zoom: narrow ? 1.1 : 1.5 }); sweep.angle = to - 1.1 * TURNS * Math.PI * 2 * 3; await o.wait(1.6); hear.growl(); hud.word('grrrr', isle.pal.dog.at.clone().setY(isle.pal.dog.at.y + 0.9), { cold: true, ms: 1600 });
  await o.say(`A small light on the sea! ${dog} growls.`, `Down there on the black sea burns a small lantern. ${dog} growls. I have never heard ${dog} growl.`); hud.mentor.hide(); for (let w = 0; sweep.off(to) > 0.06 && w < 400; w++) await o.wait(0.05); small.visible = false; hear.click(); await o.wait(1.4);
  await o.say('It is out! Somebody does not want to be seen.', 'The beam came round and touched it, and it went out. Nobody turns off a lantern on the open sea at night. Except somebody who does not want to be seen.'); hud.mentor.hide();

  /* ---- a line on the map ---- */
  isle.pose = 'use'; const chart = new Chart(hud.el, data, { easy: ctx.easy, way: 0, mentor: hud.mentor, ready: true });
  let first = true; await chart.line(LIGHTHOUSE_AT, START, STEP, 'I draw a line from the tower to the little stars!', 'From the tower to where it shone: one straight line. It went through the gap between the two mountains.', (deg) => { const a = aimed(deg, ctx.easy); if (first) { first = false; ctx.noticed('number', a === 'good'); } return a === 'good' ? null : o.by('No. It was between the two mountains!', a === 'west' ? 'Too far to the left. There is only rock and sea. It shone through the gap.' : 'Too far to the right. That line runs over the high mountain, and no light goes through a mountain.'); });
  await o.wait(0.5); chart.mark(ANSWER, '✨'); hear.star(5); await chart.last('Nobody has drawn anything there!', `${Math.round(LINE)} degrees from north, and there the paper is empty. In all those years they have never drawn one single line there. Why?`, 'Fold the map ▸'); chart.end(); isle.pose = null; hud.mentor.hide();
  await o.say(`To the north, by sea! What do you think, ${dog}?`, `Behind the mountains, and there it only goes by sea. What do you think, ${dog}?`); hud.mentor.hide(); hear.bark(3); isle.pal.dog.joy(1.6); hud.word('WOOF!', isle.pal.dog.at.clone().setY(isle.pal.dog.at.y + 0.9), { big: true }); await o.wait(2); await hud.dim(true, 1500); sky.dispose(); answer.dispose();

  async function fade(f: (k: number) => void) { for (let k = 0; k <= 1; k += 0.05) { f(k); await o.wait(0.05); } }
  /** A finger pulls the sky, the arrow keys turn the head. */
  function drag(): () => void {
    let last: [number, number] | null = null, pulled = 0; const by = (x: number, y: number) => { view.az = Math.max(-75, Math.min(75, view.az + x)); view.alt = Math.max(10, Math.min(72, view.alt + y)); gaze(); }, k = (Math.tan(26 * RAD) / ZOOM / RAD) * 2 / innerHeight /* degrees for a pixel */, el = hud.el;
    const down = (e: PointerEvent) => { last = [e.clientX, e.clientY]; pulled = 0; }, move = (e: PointerEvent) => { if (!last) return; pulled += Math.hypot(e.clientX - last[0], e.clientY - last[1]); by((last[0] - e.clientX) * k, (e.clientY - last[1]) * k); last = [e.clientX, e.clientY]; }, up = () => { last = null; }, key = (e: KeyboardEvent) => { const d = ({ ArrowLeft: [-4, 0], ArrowRight: [4, 0], ArrowUp: [0, 4], ArrowDown: [0, -4] } as Record<string, [number, number]>)[e.key]; if (d) { e.preventDefault(); by(...d); } };
    const tap = (e: MouseEvent) => { if (pulled > 9 && e.detail) { e.stopPropagation(); e.preventDefault(); } pulled = 0; };      // whoever pulls the sky does not choose the star under the finger
    el.addEventListener('pointerdown', down); el.addEventListener('click', tap, true); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up); window.addEventListener('keydown', key); return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('click', tap, true); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('keydown', key); };
  }
}
