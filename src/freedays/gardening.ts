/** Work on one row: feel the earth, water it, lay seeds, harvest. How many plants stand well beside each other is found out by trying. */
import * as THREE from 'three';
import { dial } from '../island/act';
import { sfx } from '../island/sfx';
import { choose, holdUntil } from '../stage/hands';
import { hear } from '../stage/sound';
import type { Beds } from './beds';
import { once, type Free } from './free';
import { ROW, SORTS, apart, best, feel, harvest, plant, ripe, size, sort, type Crop, type Row } from './garden';
import type { Wander } from './wander';

/** What the hero can do with a row now. */
export type Job = 'harvest' | 'sow' | 'water' | 'look';
export const job = (r: Row): Job => (ripe(r) ? 'harvest' : !r.crop ? 'sow' : !r.watered ? 'water' : 'look');
export const JOBS: Record<Job, { icon: string; label: string }> = { harvest: { icon: '🧺', label: 'Harvest' }, sow: { icon: '🌱', label: 'Sow something' }, water: { icon: '💧', label: 'Feel the earth' }, look: { icon: '👀', label: 'Look at the row' } };
const put = (f: Free, i: number, r: Row): Partial<Free> => ({ rows: f.rows.map((q, k) => (k === i ? r : q)) });

export async function workOn(o: Wander, beds: Beds, i: number): Promise<void> {
  const { isle, hud } = o, m = beds.mid(i), { film } = isle, low = !o.narrow && innerHeight < 500; isle.body.put(m.x + 0.2, m.z - 0.95); isle.hero.face(m.x, m.z); isle.pal.free = false; isle.pal.dog.put(m.x + 1.75, m.z - 0.55, 0, isle.ground.land(m.x + 1.75, m.z - 0.55)); isle.pal.dog.face(m.x, m.z);
  void film.shot(o.narrow ? { eye: [m.x + 0.6, m.y + 2.3, m.z + 3.9], look: [m.x + 0.1, m.y - 0.15, m.z - 0.3], s: 1.1 } : { eye: [m.x + 0.45, m.y + 1.85, m.z + 3.05], look: [m.x + 0.1, m.y + (low ? -0.5 : 0.14), m.z - 0.3], s: 1.1 }); await o.wait(0.7);
  const what = job(o.f.rows[i]); if (what === 'harvest') await pickAll(o, beds, i); if (what === 'sow') await sow(o, beds, i); if (what === 'look') { const r = o.f.rows[i], s = sort(r.crop!), left = Math.ceil(s.nights - r.grown); await o.say(`They grow! ${left} more ${left > 1 ? 'nights' : 'night'}.`, `${s.name}, ${r.n} in a row. ${size(r) < 0.7 ? 'They stand very close together. ' : ''}About ${left * 2} weeks still, if they get their water.`); }
  if (what === 'water' || (what === 'sow' && o.f.rows[i].crop)) await water(o, beds, i);
  hud.mentor.hide(); beds.bucket(null); isle.pose = null; isle.pal.free = true; film.release(0.9); o.spend(0.03);
}

async function sow(o: Wander, beds: Beds, i: number): Promise<void> {
  const { ctx, hud, isle } = o, { mentor } = hud, before = o.f.rows[i], tired = before.food < 0.45, list = SORTS.filter((s) => s.id !== 'strawberry' || o.f.berries), said = !o.f.seen.includes('seeds') ? o.by('Grandma\'s seeds! What do I plant?', 'Grandma\'s seed tin, every little bag with a name on it. What goes into this row?') : tired ? o.by('The earth looks tired and grey.', 'This earth has become pale and light. It has given a lot. Who gives something back?') : o.by('What do I plant here?', 'Dark earth, a free row. What now?');
  const crop = (await choose(o, 'hero', said, list.map((s) => ({ id: s.id, icon: s.icon, name: s.name })))) as Crop, s = sort(crop), old = o.f.record[crop]; o.save(once(o.f, 'seeds')); isle.pose = 'pick';
  if (tired && crop === 'bean') { o.think(o.by('Beans feed the earth!', '"Beans bring food down from the air", says a note in the bag. We will see what the earth says.'), 3.2); await o.wait(1.6); }
  const show = (n: number) => beds.show(i, { ...before, crop, n, grown: 0 }, 1), start = Math.max(2, Math.round(best(crop) * (old ? 1 : 0.4)));
  const n = await dial(mentor, 'hero', old ? o.by(`Last time: ${old.n} plants gave ${old.got}.`, `My best row so far: ${old.n} plants, and ${old.got} ${s.many}. How many this time?`) : o.by('How many in this row?', `The row is ${ROW * 100} centimetres long. This is how big they will be one day. How many do I put into it?`), { icon: s.icon, min: 1, max: s.max, start: old?.n ?? start, unit: 'plants', pictures: false, bare: true, live: (k) => { show(k); return ctx.easy ? '' : `one every ${Math.round(apart(k))} cm`; }, go: 'Plant them ▸' });
  mentor.hide(); ctx.noticed('number', Math.abs(n - best(crop)) <= Math.max(1, best(crop) * 0.25)); const r = plant(before, crop, n); for (let k = 1; k > 0.02; k -= 0.12) { beds.show(i, r, k); await o.wait(0.04); } hear.scratch(); await o.wait(0.4); hear.scratch(); beds.show(i, r); isle.pose = null; o.save({ ...put(o.f, i, { ...r, watered: false }), seen: once(o.f, 'sown').seen }); sfx.right();
}

async function water(o: Wander, beds: Beds, i: number): Promise<void> {
  const { isle, hud } = o, row = o.f.rows[i], how = feel(row.wet); isle.pose = 'pick'; hear.scratch(); await o.wait(0.7);
  if (how === 'good') { await o.say('The earth is wet. The rain was here!', 'I push my finger in: cool, and dark to the second joint. The rain has already done my work.'); isle.pose = null; o.save(put(o.f, i, { ...row, watered: true })); return; }
  o.think(o.by('Dry! Pour, but not too much.', 'Dust, down to the second joint. Water, until the earth is dark. Not until it shines.'), 3.6); const m = beds.mid(i), pail = new THREE.Vector3(m.x - 0.9, m.y + 0.45, m.z - 0.34); beds.bucket(pail); isle.pose = 'use'; let wet = row.wet, begun = false, last = 0, drip = 0;
  await holdUntil(o, '💧', o.by('Pour', 'Pour water'), 'pour', (dt) => { if (dt) { begun = true; last = o.clock; wet = Math.min(1, wet + dt * 0.2); pail.x = m.x - 0.9 + (Math.sin(wet * 14) * 0.5 + 0.5) * 1.7; beds.bucket(pail); if ((drip += dt) > 0.34) { drip = 0; hear.pour(); } beds.soil(i, { ...row, wet }); } return begun && o.clock - last > 0.4; });
  hud.mentor.close(); beds.bucket(null); isle.pose = null; const now = feel(wet); o.save(put(o.f, i, { ...row, wet, watered: now !== 'dry' })); o.ctx.noticed('logic', now === 'good');
  if (now === 'good') { sfx.right(); hud.word('Ahhh', m.setY(m.y + 0.5), { ms: 900 }); await o.wait(0.8); } else if (now === 'dry') { await o.say('Only a little is wet. They will grow slowly.', 'I scratch with my finger: wet on top, and dust below. That is not enough for two weeks of sun.', 'More ▸'); hud.mentor.hide(); await water(o, beds, i); }
  else { hear.bubble(); hud.word('BLUB', m.setY(m.y + 0.4), { big: true, cold: true }); await o.wait(0.5); await o.say('Oh no, a lake! Roots need air too.', 'A lake, and the little plants have wet feet. Roots breathe too. They will need more time now.'); }
}

async function pickAll(o: Wander, beds: Beds, i: number): Promise<void> {
  const { isle, hud } = o, r = o.f.rows[i], s = sort(r.crop!), { row, got } = harvest(r), old = o.f.record[s.id], better = !old || got > old.got; isle.pose = 'pick'; for (let k = 0; k < 3; k++) { hear.munch(); hear.scratch(); hud.word(s.icon, beds.mid(i).add(new THREE.Vector3((k - 1) * 0.6, 0.5, 0)), { ms: 600 }); await o.wait(0.45); } isle.pose = null;
  const small = size(r) < 0.7, record = better ? { ...o.f.record, [s.id]: { got, n: r.n } } : o.f.record; o.save({ ...put(o.f, i, row), crops: { ...o.f.crops, [s.id]: (o.f.crops[s.id] ?? 0) + got }, record, basket: { ...o.f.basket, green: o.f.basket.green + got } }); beds.show(i, row); if (better) { sfx.badge(); isle.pal.dog.joy(1); } else sfx.right();
  const note = !old ? '' : better ? o.by(' My best row!', ` More than ever before: it was ${old.got} from ${old.n} plants.`) : o.by(` Last time I had ${old.got}.`, ` My best row had ${old.n} plants and gave ${old.got}.`);
  await o.say(`${got} ${s.many}!${small ? ' But so small.' : ''}${note}`, small ? `${got} ${s.many} from ${r.n} plants, and all of them small. They have fought for every drop and every bit of light.${note}` : r.food < 0.45 && s.eats > 0 ? `${got} ${s.many} from ${r.n} plants. They had room and water, and still they stayed small. The earth is tired.${note}` : `${got} ${s.many} from ${r.n} plants.${r.crop === 'bean' ? ' And the earth under them is darker than before.' : ''}${note}`);
}
