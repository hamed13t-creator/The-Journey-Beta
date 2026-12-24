/** What the parts of the island screen share: the saved state, the view, and the few things every part may ask for. */
import type { Builder } from './builder';
import type { Farm } from './farm';
import type { Jobs } from './jobs';
import type { Mentor } from './mentor';
import type { Skill, Stage } from './placement';
import type { Profile } from './profile';
import type { Quest } from './explore';
import type { IslandView } from './view';
import type { Walker } from './walker';
import type { Placed, Terrain } from './world';
import type { RepairId } from '../story/repairs';
import type { Story } from '../story/save';

export interface Isle {
  readonly terrain: Terrain;
  /** The layer for whole pages (map, journal, setting up). */
  readonly pages: HTMLElement;
  readonly mentor: Mentor;
  view: IslandView | null;
  profile: Profile; items: Placed[]; quest: Quest; farm: Farm; story: Story;
  /** A scene is playing: nothing else may start. */
  busy: boolean;
  walk: Walker; build: Builder; jobs: Jobs;

  /** Change something, save it, and show it. */
  setProfile(p: Profile): void; setItems(items: Placed[]): void; setQuest(q: Quest): void; setFarm(f: Farm): void; setStory(s: Partial<Story>): void;

  stage(): Stage; easy(): boolean; age(): number; name(): string; dog(): string;
  /** Quiet evidence for the hidden level: what the player just did made sense, or not yet. */
  noticed(skill: Skill, ok: boolean, ms?: number): void;
  /** A short message at the top. */
  say(text: string): void;
  /** The line that says what to do now, and an arrow over a place. */
  goal(text: string | null, at?: { x: number; z: number } | null): void;
  /** A new card for the Field Journal. */
  learn(id: string): void;
  /** A picture of this moment for the album. */
  photo(id: string, caption: string): void;
  /** Something for the recap in the evening. */
  note(text: string): void;
  /** Into the old house, and back out to its door. */
  enter(place: 'house' | 'tower'): Promise<void>;
  /** Play one repair on the stage; the island shows it afterwards. */
  repair(id: RepairId): Promise<void>;
  /** Play a scene; afterwards the island is free again. */
  run(task: () => Promise<unknown>): Promise<void>;
  refresh(): void;
}
