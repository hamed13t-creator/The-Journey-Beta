/** Where the player is in the story: what happened at sea, on the first night and on the morning after. Pure, saved on the device. */
import { cleanMorning, newMorning, type Morning } from '../house/morning';
import { cleanNight, newNight, type Night } from '../house/night';

/** `shut`: the kitchen window got its push with the foot. */
export interface Story { v: 1; night: Night; morning: Morning; shut: boolean }
export const STORY_KEY = 'journey.story.v1';
export const newStory = (): Story => ({ v: 1, night: newNight(), morning: newMorning(), shut: false });
/** Broken or strange saves become a good one: the player never gets stuck. */
export function cleanStory(raw: unknown): Story {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return { v: 1, night: cleanNight(o.night), morning: cleanMorning(o.morning), shut: o.shut === true };
}
export function loadStory(st: Pick<Storage, 'getItem'> = localStorage): Story {
  try { return cleanStory(JSON.parse(st.getItem(STORY_KEY) || 'null')); } catch { return newStory(); }
}
export function saveStory(s: Story, st: Pick<Storage, 'setItem'> = localStorage): void {
  try { st.setItem(STORY_KEY, JSON.stringify(s)); } catch { /* storage blocked: the play goes on this visit */ }
}
