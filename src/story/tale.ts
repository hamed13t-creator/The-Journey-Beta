/** Small things that were seen or done on the way. Later parts of the story look them up here. Pure. */
export const FACTS = ['clock', 'marble', 'chalk', 'letter', 'awake', 'cap', 'fig', 'wall', 'hand'] as const;
export type Fact = (typeof FACTS)[number];
export interface Tale { facts: Fact[] }
export const newTale = (): Tale => ({ facts: [] });
export function cleanTale(raw: unknown): Tale { const f = (raw as { facts?: unknown } | null)?.facts; return { facts: Array.isArray(f) ? FACTS.filter((x) => f.includes(x)) : [] }; }
/** Did this happen? */
export const did = (t: Tale, f: Fact) => t.facts.includes(f);
export const note = (t: Tale, f: Fact): Tale => ({ facts: did(t, f) ? t.facts : [...t.facts, f] });
