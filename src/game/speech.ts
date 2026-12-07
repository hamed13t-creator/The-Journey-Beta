/** Reads text aloud with the phone's own voice (works offline on most Android phones). */
import { load } from './store';

export function speak(text: string, force = false): void {
  if (!('speechSynthesis' in window)) return;
  if (!force && !load().settings.readAloud) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text.replace(/\n/g, '. ').replace(/×/g, ' times '));
    u.lang = 'en-US';
    u.rate = 0.9;
    u.pitch = 1.15;
    speechSynthesis.speak(u);
  } catch { /* ignore */ }
}

export function stopSpeaking(): void {
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
