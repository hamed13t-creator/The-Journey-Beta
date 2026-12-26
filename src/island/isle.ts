/** What the screen and the story share: who plays, and how far they are. Everything is saved at once. */
import type { Skill, Stage } from './placement';
import type { Profile } from './profile';
import type { Story } from '../story/save';

export interface Isle {
  /** The layer for whole pages (menu, setting up). */
  readonly pages: HTMLElement;
  profile: Profile; story: Story;
  setProfile(p: Profile): void; setStory(s: Partial<Story>): void;
  stage(): Stage; easy(): boolean; age(): number; name(): string; dog(): string;
  /** Quiet evidence for the hidden level: what the player just did made sense, or not yet. */
  noticed(skill: Skill, ok: boolean): void;
}
