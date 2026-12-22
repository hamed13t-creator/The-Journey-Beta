/**
 * The child's profile and onboarding progress, stored on the device only (localStorage).
 * No real name: a nickname. Parent notes never go into the answer log.
 */
import type { Look } from './people';
import type { Pet } from './animals';
import type { StartPoint, TaskId, TaskRun } from './placement';

export type Step = 'parent' | 'profile' | 'story' | 'explore' | 'shelter' | 'tasks1' | 'night' | 'tasks2' | 'report' | 'hut' | 'free';
export const STEPS: Step[] = ['parent', 'profile', 'story', 'explore', 'shelter', 'tasks1', 'night', 'tasks2', 'report', 'hut', 'free'];
export const INTERESTS: [string, string][] = [['animals', '🐾'], ['machines', '⚙️'], ['plants', '🌱'], ['space', '🚀'], ['building', '🧱'], ['art', '🎨']];

export interface Profile {
  v: 1;
  step: Step;
  consentAt?: string;
  age?: number;
  grade?: string;
  readsAlone?: 'yes' | 'no' | 'unsure';
  limitMin: number;
  nickname?: string;
  look?: Look;
  interests: string[];
  /** The animal friend chosen at profile creation (story beta S1). */
  pet?: { kind: Pet; name: string };
  voice: boolean;
  sound: boolean;
  runs: Partial<Record<TaskId, TaskRun>>;
  start?: StartPoint;
  sessions: number;
  today: { date: string; ms: number; extraMin: number };
}

const KEY = 'journey.profile.v2';
export const blank = (): Profile => ({ v: 1, step: 'parent', limitMin: 20, interests: [], voice: true, sound: true, runs: {}, sessions: 0, today: { date: '', ms: 0, extraMin: 0 } });

export function loadProfile(st: Pick<Storage, 'getItem'> = localStorage): Profile {
  try {
    const p = JSON.parse(st.getItem(KEY) || 'null') as Partial<Profile> | null;
    if (!p || p.v !== 1) return blank();
    const b = blank();
    const pet = p.pet && ['dog', 'goat', 'cat'].includes(p.pet.kind) && typeof p.pet.name === 'string' ? p.pet : undefined;
    return { ...b, ...p, pet, step: STEPS.includes(p.step as Step) ? (p.step as Step) : 'parent', today: { ...b.today, ...p.today }, runs: p.runs ?? {}, interests: Array.isArray(p.interests) ? p.interests : [] };
  } catch { return blank(); }
}
export function saveProfile(p: Profile, st: Pick<Storage, 'setItem'> = localStorage): void {
  try { st.setItem(KEY, JSON.stringify(p)); } catch { /* storage blocked: play goes on this visit */ }
}

/** A nickname: letters, numbers, spaces, 2 to 12 characters. Returns the cleaned name or null. */
export function cleanNickname(s: string): string | null {
  const t = s.replace(/\s+/g, ' ').trim();
  return /^[\p{L}\p{N} ]{2,12}$/u.test(t) ? t : null;
}

/** Local date (not UTC) for the daily play-time limit. */
export const localDate = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Add play time; a new day starts again from zero. Returns the profile with today's minutes. */
export function addPlay(p: Profile, ms: number, now = new Date()): Profile {
  const date = localDate(now);
  const today = p.today.date === date ? p.today : { date, ms: 0, extraMin: 0 };
  return { ...p, today: { ...today, ms: today.ms + Math.max(0, ms) } };
}
export const minutesLeft = (p: Profile, now = new Date()): number =>
  p.today.date !== localDate(now) ? p.limitMin : p.limitMin + p.today.extraMin - p.today.ms / 60000;

/** Grown-up check: a times question in words ("seven times eight"), so small children cannot read it out. */
const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
export function grownUpQuestion(r = Math.random): { text: string; answer: number } {
  const a = 6 + Math.floor(r() * 4), b = 6 + Math.floor(r() * 4);
  return { text: `${WORDS[a]} times ${WORDS[b]}`, answer: a * b };
}

export const KEYS_TO_DELETE = [KEY, 'journey.island.v2', 'journey.look', 'journey.farm.v2', 'journey.island.log.v2', 'journey.quest.v1', 'journey.album.v1', 'journey.feelings.v1', 'journey.mybook.v1'];
/** Phase 1 saves: the story beta starts every tester fresh (Ak, 2026-12-09), so these are removed on first start. */
export const OLD_KEYS = ['journey.profile.v1', 'journey.island.v1', 'journey.farm.v1', 'journey.island.log'];
export function dropOldSaves(st: Pick<Storage, 'removeItem'> = localStorage): void { for (const k of OLD_KEYS) try { st.removeItem(k); } catch { /* ignore */ } }
