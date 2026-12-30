/** The morning after: the hero looks for the four books, and finds only the gap where they stood. Pure. */
export interface Morning { woke: boolean; /** The gap in the shelf was seen. */ looked: boolean; /** The grandparents were asked on the radio. */ called: boolean }
export const newMorning = (): Morning => ({ woke: false, looked: false, called: false });
export function cleanMorning(raw: unknown): Morning {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>, looked = o.looked === true || o.called === true;      // older saves had a list of five places
  return { woke: o.woke === true, looked, called: o.called === true };
}
