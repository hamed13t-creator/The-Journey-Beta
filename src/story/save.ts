/** Where the player is in the story: what happened at sea, on the first night and on the morning after. Pure, saved on the device. */
import { cleanMorning, newMorning, type Morning } from '../house/morning';
import { cleanNight, newNight, type Night } from '../house/night';
import { cleanRepairs, type RepairId } from './repairs';
import { cleanDay, gained } from '../firstday/day';
import { cleanChapter } from '../repairs/tower/rules';

/** The family riddle of the letter: not touched yet, the night of long ago came back, or its meaning was found. */
export type Riddle = 'open' | 'remembered' | 'understood';
/** `shut`: the kitchen window got its push with the foot. */
export interface Story { v: 1; night: Night; morning: Morning; shut: boolean; riddle: Riddle; /** How many parts of the first days are finished. */ day: number; /** The open island was already lived on before the third day was built. */ out: boolean; /** The repairs that are finished, in their order. */ done: RepairId[]; /** How far the work in the tower is (its parts are saved one by one). */ tower: number }
export const STORY_KEY = 'journey.story.v1';
export const newStory = (): Story => ({ v: 1, night: newNight(), morning: newMorning(), shut: false, riddle: 'open', day: 0, out: false, done: [], tower: 0 });
/** Broken or strange saves become a good one: the player never gets stuck. */
export function cleanStory(raw: unknown): Story {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const morning = cleanMorning(o.morning), riddle: Riddle = morning.called && (o.riddle === 'remembered' || o.riddle === 'understood') ? o.riddle : 'open';
  return { v: 1, night: cleanNight(o.night), morning, shut: o.shut === true, riddle, day: riddle === 'understood' ? cleanDay(o.day) : 0, out: o.out === true,
    done: riddle === 'understood' ? cleanRepairs(o.done) : [], tower: riddle === 'understood' ? cleanChapter(o.tower) : 0 };
}
/** So many parts of the first two days are finished: what that leaves on the island. A lamp that burns needs no other one that comes with a boat. */
export function afterPart(s: Story, day: number): Story {
  const g = gained(day), done = cleanRepairs([...s.done, ...(g.workshop ? ['workshop'] : []), ...(g.roof ? ['roof'] : []), ...(g.well ? ['well'] : []), ...(g.light ? ['port', 'tower'] : [])]); return { ...s, day, riddle: g.found ? 'understood' : s.riddle, done, tower: Math.max(s.tower, g.tower) };
}
export function loadStory(st: Pick<Storage, 'getItem'> = localStorage): Story {
  try { return cleanStory(JSON.parse(st.getItem(STORY_KEY) || 'null')); } catch { return newStory(); }
}
export function saveStory(s: Story, st: Pick<Storage, 'setItem'> = localStorage): void {
  try { st.setItem(STORY_KEY, JSON.stringify(s)); } catch { /* storage blocked: the play goes on this visit */ }
}
