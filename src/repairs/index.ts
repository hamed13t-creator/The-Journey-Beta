/** The repairs, each one a place on the stage where the player works with their hands. True when the work was finished. */
import { loadBeasts } from '../island/beasts';
import { loadPeople } from '../island/people';
import { loadNature } from '../stage/outdoors';
import type { Play, PlayCtx } from '../stage/play';
import type { Place } from '../stage/place';
import { loadVillage } from '../stage/village';
import type { RepairId } from '../story/repairs';

export type RepairPlay = Play<Place>;
/** A long repair is saved in parts: `part` is where it goes on. */
export interface RepairCtx extends PlayCtx { part: number; savePart: (n: number) => void }
export type Scene = (ctx: RepairCtx, onOpen: (p: RepairPlay) => void) => Promise<boolean>;
const SCENES: Partial<Record<RepairId, () => Promise<Scene>>> = { well: async () => (await import('./well')).playWell, roof: async () => (await import('./roof')).playRoof, field: async () => (await import('./field')).playField, workshop: async () => (await import('./workshop')).playWorkshop, port: async () => (await import('./port')).playPort, tower: async () => (await import('./tower')).playTower };

/** Later days in the tower: nothing to repair, everything to see. */
export async function loadTower() { const [m] = await Promise.all([import('./tower/visit'), loadVillage(), loadPeople(), loadBeasts(), loadNature()]); return m.visitTower; }
/** Fetch everything that a repair needs. It fails when the phone is offline and has not kept it. */
export async function loadRepair(id: RepairId): Promise<Scene | null> {
  const [scene] = await Promise.all([SCENES[id]?.(), loadVillage(), loadPeople(), loadBeasts(), loadNature()]);
  return scene ?? null;
}
