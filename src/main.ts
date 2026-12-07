import './styles.css';
import { consentScreen, islandScreen, parentArea, parentGate, type Nav } from './game/screens';
import { load } from './game/store';
import { workshopScreen } from './game/workshop';

const root = document.getElementById('app')!;
let cleanup: (() => void) | null = null;

const nav: Nav = {
  island() { stop(); islandScreen(root, nav); },
  play() { stop(); cleanup = workshopScreen(root, nav.island); },
  parents() { stop(); parentGate(root, () => parentArea(root, nav), nav.island); },
  consent() { stop(); consentScreen(root, nav); },
};

function stop() { cleanup?.(); cleanup = null; }

if (load().consentAt) nav.island();
else nav.consent();

// Offline support: register the service worker (built by scripts/build-sw.mjs).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(import.meta.env.BASE_URL + 'sw.js').catch(() => { /* offline support unavailable */ });
  });
}
