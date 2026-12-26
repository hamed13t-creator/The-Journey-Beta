/**
 * The child's profile and onboarding progress, stored on the device only (localStorage).
 * No real name: a nickname. Parent notes never go into the answer log.
 */
import type { Look } from './people';
import type { Pet } from './animals';
import type { StartPoint, TaskId, TaskRun } from './placement';

/** Setting up, the way to the island, and then the open island. */
export type Step = 'profile' | 'favour' | 'sea' | 'shore' | 'house' | 'day' | 'free';
export const STEPS: Step[] = ['profile', 'favour', 'sea', 'shore', 'house', 'day', 'free'];

export interface Profile {
  v: 1;
  step: Step;
  /** The group the player chose (placement.ts BANDS), and the age the game reckons with. */
  band?: string;
  age?: number;
  grade?: string;
  readsAlone?: 'yes' | 'no' | 'unsure';
  /** Minutes a day, set in the parent area; 0 = no limit. */
  limitMin: number;
  nickname?: string;
  look?: Look;
  /** The dog that comes along; the player gives the name. */
  pet?: { kind: Pet; name: string };
  voice: boolean;
  sound: boolean;
  runs: Partial<Record<TaskId, TaskRun>>;
  start?: StartPoint;
  sessions: number;
  today: { date: string; ms: number; extraMin: number };
}

const KEY = 'journey.profile.v3';
export const blank = (): Profile => ({ v: 1, step: 'profile', limitMin: 0, voice: true, sound: true, runs: {}, sessions: 0, today: { date: '', ms: 0, extraMin: 0 } });

export function loadProfile(st: Pick<Storage, 'getItem'> = localStorage): Profile {
  try {
    const p = JSON.parse(st.getItem(KEY) || 'null') as Partial<Profile> | null;
    if (!p || p.v !== 1) return blank();
    const b = blank();
    const pet = p.pet && p.pet.kind === 'dog' && typeof p.pet.name === 'string' ? p.pet : undefined;
    const known = STEPS.includes(p.step as Step);               // earlier versions had a page for grown-ups first; who stopped there chose nothing yet, also no play time
    return { ...b, ...p, pet, step: known ? (p.step as Step) : 'profile', limitMin: known ? p.limitMin ?? b.limitMin : b.limitMin, today: { ...b.today, ...p.today }, runs: p.runs ?? {} };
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

/** Everything the game ever saved on this device: only a grown-up deletes it, in the parent area. The older names belong to the first betas, which are never touched otherwise. */
export const KEYS_TO_DELETE = [KEY, 'journey.story.v1', 'journey.free.v1', 'journey.island.v3', 'journey.look', 'journey.farm.v3', 'journey.island.log.v3', 'journey.quest.v2', 'journey.album.v2', 'journey.feelings.v2', 'journey.mybook.v2',
  'journey.profile.v1', 'journey.profile.v2', 'journey.island.v1', 'journey.island.v2', 'journey.farm.v1', 'journey.farm.v2', 'journey.island.log', 'journey.island.log.v2', 'journey.quest.v1', 'journey.album.v1', 'journey.feelings.v1', 'journey.mybook.v1'];
