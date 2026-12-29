import './island/island.css';
import { islandGame } from './island/game';
import { loadVoices } from './island/voices';

void loadVoices(); islandGame(document.getElementById('app')!);
document.getElementById('splash')?.classList.add('go');

// Offline support: register the service worker (built by scripts/build-sw.mjs).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { /* offline support unavailable */ });
  });
}
