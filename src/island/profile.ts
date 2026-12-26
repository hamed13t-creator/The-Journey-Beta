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
  nickname?: string;
  look?: Look;
  /** The dog that comes along; the player gives the name. */
  pet?: { kind: Pet; name: string };
  voice: boolean;
  sound: boolean;
  runs: Partial<Record<TaskId, TaskRun>>;
  start?: StartPoint;
  sessions: number;
}

const KEY = 'journey.profile.v3';
export const blank = (): Profile => ({ v: 1, step: 'profile', voice: true, sound: true, runs: {}, sessions: 0 });

export function loadProfile(st: Pick<Storage, 'getItem'> = localStorage): Profile {
  try {
    const p = JSON.parse(st.getItem(KEY) || 'null') as Partial<Profile> | null;
    if (!p || p.v !== 1) return blank();
    const b = blank();
    const pet = p.pet && p.pet.kind === 'dog' && typeof p.pet.name === 'string' ? p.pet : undefined;
    const known = STEPS.includes(p.step as Step);               // earlier versions had a page for grown-ups first; who stopped there chose nothing yet
    return { ...b, ...p, pet, step: known ? (p.step as Step) : 'profile', runs: p.runs ?? {} };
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

/** Everything the game ever saved on this device: "Start again" in the menu deletes it. The older names belong to the first betas, which are never touched otherwise. */
export const KEYS_TO_DELETE = [KEY, 'journey.story.v1', 'journey.free.v1', 'journey.island.v3', 'journey.look', 'journey.farm.v3', 'journey.island.log.v3', 'journey.quest.v2', 'journey.album.v2', 'journey.feelings.v2', 'journey.mybook.v2',
  'journey.profile.v1', 'journey.profile.v2', 'journey.island.v1', 'journey.island.v2', 'journey.farm.v1', 'journey.farm.v2', 'journey.island.log', 'journey.island.log.v2', 'journey.quest.v1', 'journey.album.v1', 'journey.feelings.v1', 'journey.mybook.v1'];
