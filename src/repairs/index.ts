/** The repairs, each one a place on the stage where the player works with their hands. True when the work was finished. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import type { Play, PlayCtx } from '../stage/play';
import type { Place } from '../stage/place';
import { loadVillage } from '../stage/village';
import type { RepairId } from '../story/repairs';

export type RepairPlay = Play<Place>;
type Scene = (ctx: PlayCtx, onOpen: (p: RepairPlay) => void) => Promise<boolean>;
const SCENES: Partial<Record<RepairId, () => Promise<Scene>>> = { well: async () => (await import('./well')).playWell, roof: async () => (await import('./roof')).playRoof, field: async () => (await import('./field')).playField, workshop: async () => (await import('./workshop')).playWorkshop, port: async () => (await import('./port')).playPort };

export async function playRepair(id: RepairId, ctx: PlayCtx, onOpen: (p: RepairPlay) => void): Promise<boolean> {
  const [scene] = await Promise.all([SCENES[id]?.(), loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  return scene ? scene(ctx, onOpen) : false;
}
