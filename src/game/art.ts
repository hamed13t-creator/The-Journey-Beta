/** Original placeholder art drawn in SVG: creatures and buildings that grow in 5 stages. */

export const CREATURE_COLORS: Record<string, [string, string]> = {
  PV2: ['#f4a259', '#d9822b'], // Sawmill helper: orange
  ADDR: ['#5fa8d3', '#3d7ea6'], // Bridge helper: blue
  ARR: ['#e98fb4', '#c96a92'], // Garden helper: pink
};

export type Mood = 'happy' | 'think' | 'cheer';

export function creatureSvg(templateId: string, mood: Mood = 'happy'): string {
  const [body, dark] = CREATURE_COLORS[templateId] ?? CREATURE_COLORS.PV2;
  const mouth =
    mood === 'think' ? '<ellipse cx="60" cy="78" rx="5" ry="6" fill="#5a2a1a"/>'
    : mood === 'cheer' ? '<path d="M45 72 Q60 92 75 72 Z" fill="#5a2a1a"/><path d="M52 80 Q60 86 68 80" fill="#ff8a8a"/>'
    : '<path d="M48 74 Q60 86 72 74" stroke="#5a2a1a" stroke-width="4" fill="none" stroke-linecap="round"/>';
  const arms = mood === 'cheer'
    ? `<path d="M22 62 L8 36" stroke="${dark}" stroke-width="9" stroke-linecap="round"/><path d="M98 62 L112 36" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`
    : `<path d="M22 70 L10 84" stroke="${dark}" stroke-width="9" stroke-linecap="round"/><path d="M98 70 L110 84" stroke="${dark}" stroke-width="9" stroke-linecap="round"/>`;
  return `<svg class="creature mood-${mood}" viewBox="0 0 120 120" aria-hidden="true">
    <ellipse cx="60" cy="114" rx="34" ry="5" fill="#0002"/>
    ${arms}
    <path d="M60 10 Q72 0 80 8 Q70 14 62 20 Z" fill="#6cc070"/>
    <path d="M60 22 C98 22 104 56 104 76 C104 102 86 112 60 112 C34 112 16 102 16 76 C16 56 22 22 60 22 Z" fill="${body}"/>
    <ellipse cx="60" cy="88" rx="26" ry="18" fill="#fff6"/>
    <circle cx="44" cy="56" r="10" fill="#fff"/><circle cx="76" cy="56" r="10" fill="#fff"/>
    <circle cx="46" cy="58" r="5.5" fill="#2b2b2b"/><circle cx="74" cy="58" r="5.5" fill="#2b2b2b"/>
    <circle cx="48" cy="55" r="2" fill="#fff"/><circle cx="76" cy="55" r="2" fill="#fff"/>
    <circle cx="34" cy="72" r="5" fill="#ff9e9e88"/><circle cx="86" cy="72" r="5" fill="#ff9e9e88"/>
    ${mouth}
    <rect x="38" y="106" width="14" height="8" rx="4" fill="${dark}"/><rect x="68" y="106" width="14" height="8" rx="4" fill="${dark}"/>
  </svg>`;
}

/** Building drawings in a 120x100 box. Stage 0 = empty plot, 5 = finished. */
export function buildingInner(id: string, stage: number): string {
  const p: string[] = [];
  if (id === 'Sawmill') {
    p.push('<ellipse cx="60" cy="90" rx="52" ry="9" fill="#a5d36b"/>');
    if (stage === 0) p.push('<rect x="30" y="78" width="60" height="10" rx="3" fill="#c9a26b"/><rect x="56" y="58" width="4" height="26" fill="#8a5a2b"/><rect x="44" y="52" width="28" height="12" rx="2" fill="#e8c48f"/>');
    if (stage >= 1) p.push('<rect x="24" y="78" width="72" height="10" rx="2" fill="#9aa3ad"/>');
    if (stage >= 2) p.push('<rect x="30" y="48" width="60" height="32" fill="#b97a3f"/><g stroke="#8a5a2b" stroke-width="2"><line x1="30" y1="58" x2="90" y2="58"/><line x1="30" y1="68" x2="90" y2="68"/></g><rect x="54" y="60" width="12" height="20" fill="#6b4020"/>');
    if (stage >= 3) p.push('<polygon points="24,50 60,22 96,50" fill="#d9534f"/>');
    if (stage >= 4) p.push('<circle cx="100" cy="66" r="12" fill="#cfd8dc" stroke="#78909c" stroke-width="3" stroke-dasharray="3 2"/><circle cx="100" cy="66" r="3" fill="#78909c"/>');
    if (stage >= 5) p.push('<rect x="74" y="20" width="8" height="18" fill="#6d4c41"/><circle cx="80" cy="12" r="5" fill="#eee"/><circle cx="86" cy="6" r="4" fill="#eee"/><line x1="40" y1="34" x2="40" y2="12" stroke="#555" stroke-width="2"/><polygon points="40,12 54,16 40,20" fill="#ffd54f"/>');
  } else if (id === 'Bridge') {
    p.push('<ellipse cx="60" cy="90" rx="56" ry="9" fill="#a5d36b"/><path d="M38 100 Q48 80 60 84 Q72 88 82 70 L96 70 Q84 92 70 96 Q58 100 52 100 Z" fill="#6ec6ff"/>');
    if (stage === 0) p.push('<rect x="20" y="74" width="8" height="12" fill="#8a5a2b"/><rect x="92" y="74" width="8" height="12" fill="#8a5a2b"/>');
    if (stage >= 1) p.push('<rect x="22" y="62" width="12" height="28" fill="#9aa3ad"/><rect x="86" y="62" width="12" height="28" fill="#9aa3ad"/>');
    if (stage >= 2) p.push('<rect x="14" y="56" width="92" height="8" rx="2" fill="#b97a3f"/>');
    if (stage >= 3) p.push('<g stroke="#8a5a2b" stroke-width="3"><line x1="16" y1="56" x2="16" y2="42"/><line x1="38" y1="56" x2="38" y2="42"/><line x1="60" y1="56" x2="60" y2="42"/><line x1="82" y1="56" x2="82" y2="42"/><line x1="104" y1="56" x2="104" y2="42"/><line x1="14" y1="44" x2="106" y2="44"/></g>');
    if (stage >= 4) p.push('<path d="M34 64 Q60 84 86 64" stroke="#78909c" stroke-width="5" fill="none"/>');
    if (stage >= 5) p.push('<circle cx="16" cy="36" r="5" fill="#ffd54f"/><circle cx="104" cy="36" r="5" fill="#ffd54f"/><line x1="60" y1="42" x2="60" y2="22" stroke="#555" stroke-width="2"/><polygon points="60,22 74,26 60,30" fill="#5fa8d3"/>');
  } else {
    p.push('<ellipse cx="60" cy="88" rx="54" ry="11" fill="#a5d36b"/>');
    if (stage === 0) p.push('<rect x="56" y="62" width="4" height="22" fill="#8a5a2b"/><rect x="44" y="56" width="28" height="12" rx="2" fill="#e8c48f"/>');
    if (stage >= 1) p.push('<g stroke="#fff" stroke-width="3"><line x1="12" y1="86" x2="108" y2="86"/><line x1="12" y1="78" x2="108" y2="78"/></g><g fill="#fff">' + [12, 32, 52, 72, 92, 108].map((x) => `<rect x="${x - 2}" y="72" width="4" height="16"/>`).join('') + '</g>');
    if (stage >= 2) p.push('<rect x="20" y="58" width="36" height="14" rx="6" fill="#8d6e63"/><rect x="64" y="58" width="36" height="14" rx="6" fill="#8d6e63"/>');
    if (stage >= 3) p.push('<g stroke="#43a047" stroke-width="3">' + [28, 38, 48, 72, 82, 92].map((x) => `<line x1="${x}" y1="60" x2="${x}" y2="50"/>`).join('') + '</g>');
    if (stage >= 4) p.push([28, 38, 48, 72, 82, 92].map((x, i) => `<circle cx="${x}" cy="48" r="5" fill="${['#e98fb4', '#ffd54f', '#ba68c8'][i % 3]}"/><circle cx="${x}" cy="48" r="2" fill="#fff"/>`).join(''));
    if (stage >= 5) p.push('<rect x="56" y="22" width="8" height="34" fill="#6d4c41"/><circle cx="60" cy="20" r="18" fill="#66bb6a"/><circle cx="52" cy="14" r="3" fill="#e53935"/><circle cx="68" cy="22" r="3" fill="#e53935"/>');
  }
  return p.join('');
}

export function buildingSvg(id: string, stage: number, locked = false): string {
  return `<svg class="building${locked ? ' locked' : ''}" viewBox="0 0 120 100" aria-hidden="true">${buildingInner(id, stage)}${
    locked ? '<g><circle cx="60" cy="50" r="16" fill="#0006"/><rect x="52" y="48" width="16" height="12" rx="2" fill="#fff"/><path d="M55 48 V43 a5 5 0 0 1 10 0 V48" stroke="#fff" stroke-width="3" fill="none"/></g>' : ''
  }</svg>`;
}

export function starRow(n: number): string {
  return n > 0 ? '★'.repeat(Math.min(n, 5)) + (n > 5 ? ` ×${n}` : '') : '';
}
