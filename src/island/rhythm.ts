/**
 * S5: the day rhythm. Pure rules (no DOM, no 3D): what the child did today (for the campfire recap),
 * the morning plan, milestones that go into the photo album, the "story so far" on return,
 * and the local feelings check. Everything stays on this phone (§16: no child data leaves the device).
 */
import type { Quest, SiteId } from './explore';
import { RECIPES } from './resources';

/* ---------- today's notes (campfire recap) ---------- */
export interface Today { day: number; did: string[] }
/** Add a note to today's list (a new day starts a new list; no repeats; at most 8 notes). */
export function noteDid(t: Today | undefined, day: number, text: string): Today {
  const base = t && t.day === day ? t : { day, did: [] };
  if (base.did.includes(text)) return base;
  return { day, did: [...base.did, text].slice(-8) };
}

/** What changed between two quest saves: notes for today and milestones worth a photo. */
export interface Change { notes: string[]; photos: { id: string; caption: string }[] }
export function changes(a: Quest, b: Quest): Change {
  const notes: string[] = [], photos: { id: string; caption: string }[] = [];
  const ha = a.house, hb = b.house;
  if (b.shelter >= 1 && a.shelter < 1) { notes.push('built the lean-to'); photos.push({ id: 'leanto', caption: 'Our first shelter: the lean-to' }); }
  if (hb && (hb.logs > (ha?.logs ?? 0))) notes.push(`carried logs for the hut (${hb.logs} so far)`);
  if (hb && (hb.thatch > (ha?.thatch ?? 0))) notes.push('cut reeds for the roof');
  if (hb?.tested && !ha?.tested) { notes.push('kept the hut dry in the storm'); photos.push({ id: 'hut', caption: 'Our hut stayed dry in the storm' }); }
  if (b.tools > a.tools) notes.push(b.tools === 1 ? 'made a rope from plant fibre' : 'made a stone axe');
  if (b.donkey && !a.donkey) { notes.push('met Dusty the donkey'); photos.push({ id: 'donkey', caption: 'Dusty the donkey joined us' }); }
  if (b.petJob && !a.petJob) notes.push('found a job for our animal friend');
  if ((b.clothes?.length ?? 0) > (a.clothes?.length ?? 0)) notes.push('made a sun hat');
  if (b.water && !a.water) notes.push('chose how to bring water');
  if (b.waterDone && !a.waterDone) { notes.push('brought water closer'); photos.push({ id: 'water', caption: 'Water close to home' }); }
  if (b.path && !a.path) notes.push(b.path === 'land' ? 'chose to farm the land' : 'chose to go to sea');
  if ((b.pathStep ?? 0) > (a.pathStep ?? 0)) {
    notes.push(b.path === 'land' ? (b.pathStep === 2 ? 'sowed the field' : 'ploughed the field') : (b.pathStep === 2 ? 'built a raft' : 'went fishing at the right tide'));
    if (b.pathStep === 2) photos.push({ id: 'path', caption: b.path === 'land' ? 'Our first field is sown' : 'Our raft floats!' });
  }
  if (b.mill && !a.mill) { notes.push('repaired the windmill'); photos.push({ id: 'mill', caption: 'The windmill turns again' }); }
  if (b.relit && !a.relit) { notes.push('lit the lighthouse'); photos.push({ id: 'light', caption: 'The light is back' }); }
  if (b.ending && !a.ending) { notes.push('welcomed Lio'); photos.push({ id: 'lio', caption: 'Lio, on the first day' }); }
  if ((b.room?.length ?? 0) > (a.room?.length ?? 0)) notes.push('made furniture for our house');
  if ((b.room?.length ?? 0) >= 3 && (a.room?.length ?? 0) < 3) photos.push({ id: 'room', caption: 'Our house from the inside' });
  if (b.keepsake && !a.keepsake) notes.push('left our first mark at the camp');
  if (b.finds.includes('lookout') && !a.finds.includes('lookout')) photos.push({ id: 'lookout', caption: 'The view from the high lookout' });
  for (const m of b.made ?? []) if (!a.made?.includes(m)) notes.push(`made ${RECIPES.find((r) => r.id === m)?.name.toLowerCase() ?? m}`);
  if (b.made?.includes('stonehouse') && !a.made?.includes('stonehouse')) photos.push({ id: 'stonehouse', caption: 'Our stone house' });
  if (Object.keys(b.gathered ?? {}).some((k) => b.gathered![k as SiteId] !== a.gathered?.[k as SiteId])) notes.push('gathered on the far side of the island');
  return { notes, photos };
}

export const CARD_NOTE = 'found a Field Journal card';
/** Tamo's campfire recap: what we did today, said simply (helpers get the short version). */
export function recap(did: string[], nick: string, short: boolean): string {
  if (!did.length) return `A quiet day, ${nick}. Resting is part of surviving too.`;
  const cards = did.filter((d) => d.startsWith(CARD_NOTE)).length;   // many cards = one line, so the recap stays short
  const rest = did.filter((d) => !d.startsWith(CARD_NOTE));
  const all = cards ? [...rest, cards === 1 ? 'found a new Field Journal card' : `found ${cards} new Field Journal cards`] : rest;
  const list = all.slice(short ? -3 : -4);
  const said = list.length === 1 ? list[0] : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  return `What a day, ${nick}! Today we ${said}.`;
}

/* ---------- the morning plan ---------- */
export interface PlanItem { text: string; done: boolean }
/** The day's plan: up to 3 jobs, then the campfire. */
export function morningPlan(jobs: PlanItem[]): PlanItem[] {
  return [...jobs.slice(0, 3), { text: 'Campfire and sleep', done: false }];
}

/* ---------- the story so far (on return) ---------- */
export function storySoFar(q: Quest, nick: string, petName?: string): string {
  const bits: string[] = ['we washed up on this island', `explored ${q.finds.length} places`];
  if (q.shelter >= 1) bits.push('built a lean-to');
  if (q.house?.tested) bits.push('built a hut that stays dry');
  else if (q.house?.id) bits.push('started our hut');
  if (q.donkey) bits.push('met Dusty the donkey');
  if (q.waterDone) bits.push('brought water closer');
  if (q.path === 'land') bits.push((q.pathStep ?? 0) >= 2 ? 'sowed our first field' : 'started a farm');
  if (q.path === 'sea') bits.push((q.pathStep ?? 0) >= 2 ? 'built a raft' : 'learned the tides');
  if (q.mill) bits.push('repaired the mill');
  if (q.relit) bits.push(q.ending ? 'brought Noor home' : 'lit the lighthouse');
  const said = `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}`;
  return `Welcome back, ${nick}! The story so far: ${said}.${petName ? ` ${petName} missed you!` : ''}`;
}

/* ---------- photo album (journey.album.v1) ---------- */
export const ALBUM_KEY = 'journey.album.v1';
export const ALBUM_MAX = 12;
export interface Photo { id: string; caption: string; day: number; src: string }
export function loadAlbum(st: Pick<Storage, 'getItem'> = localStorage): Photo[] {
  try { const a = JSON.parse(st.getItem(ALBUM_KEY) || '[]'); return Array.isArray(a) ? a.filter((p) => p && typeof p.src === 'string' && p.src.startsWith('data:image/')) : []; } catch { return []; }
}
/** One photo per milestone; the oldest goes when the album is full. */
export function addPhoto(a: Photo[], p: Photo): Photo[] {
  if (a.some((x) => x.id === p.id)) return a;
  return [...a, p].slice(-ALBUM_MAX);
}
export function saveAlbum(a: Photo[], st: Pick<Storage, 'setItem'> = localStorage): void {
  for (let n = a.length; n >= 0; n--) {                       // phone storage full: drop the oldest photos
    try { st.setItem(ALBUM_KEY, JSON.stringify(a.slice(a.length - n))); return; } catch { /* try fewer */ }
  }
}

/* ---------- feelings check (journey.feelings.v1, parent download only) ---------- */
export const FEEL_KEY = 'journey.feelings.v1';
export const FEELS = [
  { id: 5, emoji: '😀', name: 'Great' },
  { id: 4, emoji: '🙂', name: 'Good' },
  { id: 3, emoji: '😐', name: 'So-so' },
  { id: 2, emoji: '🙁', name: 'Not fun' },
] as const;
export interface Feeling { date: string; day: number; f: number }
export function loadFeelings(st: Pick<Storage, 'getItem'> = localStorage): Feeling[] {
  try { const a = JSON.parse(st.getItem(FEEL_KEY) || '[]'); return Array.isArray(a) ? a.filter((x) => x && typeof x.f === 'number') : []; } catch { return []; }
}
/** One answer per date (the newest wins); keep the last 60. */
export function addFeeling(a: Feeling[], x: Feeling): Feeling[] {
  return [...a.filter((y) => y.date !== x.date), x].slice(-60);
}
export const askedToday = (a: Feeling[], date: string) => a.some((y) => y.date === date);

/* ---------- night as the stop point ---------- */
/** Warn when about 3 minutes are left; after the campfire, stop for the day if 5 minutes or less are left. */
export const WARN_MIN = 3, STOP_MIN = 5;
export function timeState(limitMin: number, left: number): 'free' | 'soon' | 'stop' {
  if (limitMin <= 0) return 'free';
  return left <= 0 ? 'stop' : left <= WARN_MIN ? 'soon' : 'free';
}
export const sleepAfterCampfire = (limitMin: number, left: number) => limitMin > 0 && left <= STOP_MIN;
