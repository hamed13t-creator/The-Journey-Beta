/** Repairing the windmill: cloth for the missing sail. Too little or too much, and the wheel is out of balance. */
import type { Mentor } from './mentor';
import type { Stage } from './placement';
import type { IslandView } from './view';
import { FIND, type Quest } from './explore';
import { idx } from './world';
import { dial } from './act';
import { sfx } from './sfx';

export interface MillCtx { mentor: Mentor; view: () => IslandView; stage: () => Stage; easy: () => boolean; quest: () => Quest; setQuest: (q: Quest) => void; walkKid: (tile: number) => Promise<void> }
export interface Amount { need: number; max: number; text: string; after: string; unit: string }
export const SAIL: Record<Stage, Amount> = {
  helper: { need: 4, max: 8, unit: 'pieces', text: 'Three sails are fine. Each has 🟨🟨🟨🟨. Make the last one just like them.', after: 'Four, like its sisters!' },
  builder: { need: 8, max: 14, unit: 'squares', text: 'One sail is torn off. The others are 2 m long and 1 m wide. Our cloth comes in squares of 50 cm by 50 cm. Sew the missing one.', after: '4 squares along, 2 squares across: 4 × 2 = 8.' },
  engineer: { need: 12, max: 18, unit: 'squares', text: 'One sail is torn off. The others are 2 m long and 1.5 m wide. Our cloth comes in squares of 50 cm. Sew the missing one.', after: '2 m is 4 squares, 1.5 m is 3 squares: 4 × 3 = 12.' },
  planner: { need: 10, max: 18, unit: 'squares', text: 'One sail is torn off. The others are 2 m long, 1 m wide at the hub and 1.5 m wide at the tip. Our cloth comes in squares of 50 cm. Cut and sew the missing one.', after: 'A trapezium: (1 + 1.5) ÷ 2 × 2 = 2.5 m². Each square is 0.25 m², so 10.' },
};

export async function fixMill(c: MillCtx): Promise<void> {
  const m = c.mentor, w = FIND.windmill, a = SAIL[c.easy() ? 'helper' : c.stage()];
  m.hide(); await c.walkKid(idx(w.x - 1, w.z + 1)); c.view().flyTo(w.x, w.z, 7);
  for (let k = 0; ; k++) {
    const n = await dial(m, 'tamo', k ? 'What do we change?' : a.text, { icon: '🟨', min: 0, max: a.max, start: 0, unit: a.unit, pictures: c.easy(), go: '🧵 Sew it on ▸' });
    if (n === a.need) { sfx.right(); break; }
    await m.say('tamo', n < a.need ? 'It turns… wobble… wobble… and stops with the small sail on top. That side is too light.' : 'It flaps like a wet shirt and hits the wall. That side is too heavy.', ['Try again ▸']);
    if (k >= 3) { await m.say('tamo', `Let's do it together. ${a.after}`, ['Together ▸']); break; }
  }
  c.setQuest({ ...c.quest(), mill: true }); c.view().setMill(true); sfx.place();
  await m.say('tamo', `${a.after} Now it is in balance. Look at it go! The mill turns, the stone turns, and olives become oil.`, ['Great ▸']);
}
