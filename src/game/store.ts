/**
 * Everything is stored on this device only (localStorage). No account, no server, no tracking.
 * The attempt log has no name, birth date or device id (spec §8).
 */
import { recordToJson, type AttemptRecord, type AttemptSink } from '../core/record';

const KEY = 'journey.v1';
const LOG_KEY = 'journey.v1.log';
const MAX_LOG_LINES = 20000; // ~6 MB worst case is too much for some phones; trim oldest beyond this

export interface Settings {
  dailyMinutes: number; // 0 = no limit
  readAloud: boolean;
  sound: boolean;
  aiVoice: boolean;
}

export interface SaveData {
  consentAt: string | null;
  settings: Settings;
  stages: Record<string, number>;
  tiers: Record<string, number>;
  deliveries: Record<string, number>; // correct deliveries per building, for stars after completion
  playDay: string; // YYYY-MM-DD (local)
  playedMsToday: number;
  sessions: number;
  player: string; // random local pseudonym, e.g. "p-4f2a9c"
}

function defaults(): SaveData {
  const r = new Uint8Array(3);
  crypto.getRandomValues(r);
  return {
    consentAt: null,
    settings: { dailyMinutes: 20, readAloud: true, sound: true, aiVoice: false },
    stages: {}, tiers: {}, deliveries: {},
    playDay: today(), playedMsToday: 0, sessions: 0,
    player: 'p-' + [...r].map((b) => b.toString(16).padStart(2, '0')).join(''),
  };
}

export function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

let cache: SaveData | null = null;

export function load(): SaveData {
  if (cache) return cache;
  const base = defaults();
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<SaveData>;
      cache = { ...base, ...p, settings: { ...base.settings, ...(p.settings ?? {}) } };
    }
  } catch { /* corrupted save: start fresh */ }
  cache ??= base;
  if (cache.playDay !== today()) { cache.playDay = today(); cache.playedMsToday = 0; }
  return cache;
}

export function save(): void {
  if (!cache) return;
  try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch { /* storage full: keep playing */ }
}

export function update(fn: (d: SaveData) => void): SaveData {
  const d = load();
  fn(d);
  save();
  return d;
}

/** Deletes everything this app stored on the device. */
export function wipeAll(): void {
  localStorage.removeItem(KEY);
  localStorage.removeItem(LOG_KEY);
  cache = null;
}

export function resetProgress(): void {
  update((d) => { d.stages = {}; d.tiers = {}; d.deliveries = {}; d.sessions = 0; });
}

// ---------- attempt log (JSON Lines) ----------

export function readLogLines(): string[] {
  const raw = localStorage.getItem(LOG_KEY);
  return raw ? raw.split('\n').filter(Boolean) : [];
}

export function readLog(): Array<Record<string, unknown>> {
  return readLogLines().map((l) => { try { return JSON.parse(l); } catch { return {}; } });
}

export const localLogSink: AttemptSink = {
  write(r: AttemptRecord) {
    let lines = readLogLines();
    lines.push(recordToJson(r));
    if (lines.length > MAX_LOG_LINES) lines = lines.slice(-MAX_LOG_LINES);
    try { localStorage.setItem(LOG_KEY, lines.join('\n')); } catch { /* full */ }
  },
};

/** Minutes left today, or Infinity when there is no limit. */
export function minutesLeftToday(): number {
  const d = load();
  if (!d.settings.dailyMinutes) return Infinity;
  return d.settings.dailyMinutes - d.playedMsToday / 60000;
}
