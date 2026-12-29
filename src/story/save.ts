/** Where the player is in the story: what happened at sea, on the first night and on the days after. Pure, saved on the device. */
import { cleanMorning, newMorning, type Morning } from '../house/morning';
import { cleanNight, newNight, type Night } from '../house/night';
import { cleanDay, fromOld } from '../firstday/day';
import { cleanTale, newTale, type Tale } from './tale';

export interface Story { v: 3; night: Night; morning: Morning; tale: Tale; /** How many parts of the days are finished. */ day: number }
export const STORY_KEY = 'journey.story.v1';
export const newStory = (): Story => ({ v: 3, night: newNight(), morning: newMorning(), tale: newTale(), day: 0 });
/** Broken or strange saves become a good one: the player never gets stuck. */
export function cleanStory(raw: unknown): Story {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  if (o.v === 1) { const day = o.riddle === 'understood' && typeof o.day === 'number' && o.day > 0 ? fromOld(Math.floor(o.day), 'first') : 0; return { ...newStory(), night: cleanNight(o.night), morning: day ? cleanMorning({ woke: true, called: true, looked: 'all' }) : newMorning(), day }; }
  const day = typeof o.day === 'number' && o.v === 2 ? fromOld(Math.max(0, Math.floor(o.day) || 0), (o.tale as { first?: unknown } | undefined)?.first) : cleanDay(o.day);
  return { v: 3, night: cleanNight(o.night), morning: cleanMorning(o.morning), tale: cleanTale(o.tale), day };
}
export function loadStory(st: Pick<Storage, 'getItem'> = localStorage): Story {
  try { return cleanStory(JSON.parse(st.getItem(STORY_KEY) || 'null')); } catch { return newStory(); }
}
export function saveStory(s: Story, st: Pick<Storage, 'setItem'> = localStorage): void {
  try { st.setItem(STORY_KEY, JSON.stringify(s)); } catch { /* storage blocked: the play goes on this visit */ }
}
