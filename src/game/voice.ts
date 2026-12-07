/**
 * Optional "AI voice": rewords creature lines so they feel less repetitive.
 * The built-in tutor still decides everything (answers, hints, next order).
 *
 * Privacy: only the template id, hint kind and the order's numbers are sent, to OUR proxy
 * (a Cloudflare Worker that holds the API keys). Never names, typed text, voice or the log.
 * Safety: if the reply is slow, missing, too long, or contains a number that was not in the
 * request, the pre-written line is used instead.
 */
import { load } from './store';

export const AI_PROXY_URL: string = (import.meta.env.VITE_AI_PROXY_URL as string | undefined) ?? '';
export const aiAvailable = (): boolean => !!AI_PROXY_URL;

export type VoiceKind = 'order' | 'correct' | 'hint_check' | 'hint_ghost' | 'moved_on';

export interface VoiceRequest {
  kind: VoiceKind;
  templateId: string;
  values: Record<string, number>;
}

const TIMEOUT_MS = 1800;

/** True if every number in `text` was allowed (so the AI cannot change or leak an answer). */
export function numbersAllowed(text: string, allowed: number[]): boolean {
  const found = text.match(/\d+/g) ?? [];
  return found.every((n) => allowed.includes(Number(n)));
}

/** True if every allowed number that must appear does appear (orders must keep their numbers). */
export function numbersPresent(text: string, required: number[]): boolean {
  const found = (text.match(/\d+/g) ?? []).map(Number);
  return required.every((n) => found.includes(n));
}

export function isSafeLine(text: string, req: VoiceRequest): boolean {
  if (!text || text.length > 160 || /[<>{}]|https?:/i.test(text)) return false;
  const nums = Object.values(req.values);
  if (!numbersAllowed(text, nums)) return false;
  if (req.kind === 'order' && !numbersPresent(text, nums)) return false;
  return true;
}

/** The AI line if enabled, fast and safe; otherwise the pre-written fallback. */
export async function voiceLine(req: VoiceRequest, fallback: string): Promise<string> {
  if (!AI_PROXY_URL || !load().settings.aiVoice || !navigator.onLine) return fallback;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(AI_PROXY_URL.replace(/\/$/, '') + '/v1/line', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(req),
      signal: ctrl.signal,
    });
    if (!res.ok) return fallback;
    const { text } = (await res.json()) as { text?: string };
    const line = (text ?? '').trim();
    return isSafeLine(line, req) ? line : fallback;
  } catch {
    return fallback;
  } finally {
    clearTimeout(timer);
  }
}
