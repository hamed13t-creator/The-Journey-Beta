/**
 * Phase 1, M5: the answer log, kept on the device only. Each entry: time, problem family, level, right or not,
 * seconds taken. No name, nickname, age or device id. Parents can read a summary or download it.
 */
const KEY = 'journey.island.log.v2';
export const LOG_KEY = KEY;
export interface Entry { t: string; fam: string; lvl: number; ok: boolean; s: number }
const MAX = 3000;

export function readLog(st: Pick<Storage, 'getItem'> = localStorage): Entry[] {
  try { const v = JSON.parse(st.getItem(KEY) || '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
export function logAnswer(e: Entry, st: Pick<Storage, 'getItem' | 'setItem'> = localStorage) {
  try { const all = readLog(st); all.push(e); st.setItem(KEY, JSON.stringify(all.slice(-MAX))); } catch { /* storage full or blocked */ }
}
/** Per family over the last `days` days: how many problems, and how many right. */
export function summary(log: Entry[], days: number, now = new Date()): Record<string, { n: number; right: number }> {
  const since = now.getTime() - days * 86400000, out: Record<string, { n: number; right: number }> = {};
  for (const e of log) {
    if (Date.parse(e.t) < since) continue;
    const r = (out[e.fam] ??= { n: 0, right: 0 });
    r.n++; if (e.ok) r.right++;
  }
  return out;
}
