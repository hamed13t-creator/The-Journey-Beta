/**
 * S5 screens: the evening campfire (recap + feelings check) and the photo album.
 * Rules are in rhythm.ts. Feelings and photos stay on this phone.
 */
import { h } from '../game/dom';
import type { Mentor } from './mentor';
import { sfx } from './sfx';
import { FEELS, type Photo } from './rhythm';

/** "How did today on the island feel?" One tap (or skip). Voice reads it for the youngest. */
export function feelingsCheck(root: HTMLElement, m: Mentor, nick: string): Promise<number | null> {
  return new Promise((done) => {
    const q = `How did today on the island feel, ${nick}?`;
    m.speak(q, 'mira');
    const close = (v: number | null) => { page.remove(); m.hush(); if (v) sfx.tap(); done(v); };
    const page = h('div.ob-page.fc-page', h('div.ob-card.center',
      h('h2', q),
      h('div.fc-row', ...FEELS.map((f) => h('button.fc-btn', { type: 'button', 'data-feel': String(f.id), 'aria-label': f.name, onclick: () => close(f.id) },
        h('span.fc-emoji', f.emoji), h('small', f.name)))),
      h('button.ob-btn.fc-skip', { type: 'button', onclick: () => close(null) }, 'Skip'),
      h('p.small.muted', 'Only your grown-up can see this, on this phone.')));
    root.append(page);
  });
}

/** The island chronicle: photos taken at big moments. */
export function albumPage(root: HTMLElement, photos: Photo[], onClose: () => void): void {
  const page = h('div.ob-page.al-page', h('div.ob-card',
    h('div.row.between', h('h1', '📷 My island album'), h('button.ob-btn', { type: 'button', onclick: () => { page.remove(); onClose(); } }, 'Close')),
    photos.length
      ? h('div.al-grid', ...[...photos].reverse().map((p) => h('figure.al-photo', { 'data-photo': p.id },
        h('img', { src: p.src, alt: p.caption }), h('figcaption', h('strong', p.caption), h('small', `Day ${p.day}`)))))
      : h('p.muted', 'Photos appear here at big moments: your shelter, your hut, new friends, water and more.')));
  root.append(page);
}
