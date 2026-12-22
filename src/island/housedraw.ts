/**
 * Draw the hut on the real land (Ak, 2026-12-22): paint floor squares of 1 m on the ground, any joined shape, then put
 * the door and the windows on its walls. The explorer stands inside the rope for scale and the materials count live.
 * And, once the hut is built, go inside: the roof lifts off and furniture is made to measure.
 */
import { h } from '../game/dom';
import type { Mentor } from './mentor';
import type { Stage } from './placement';
import type { IslandView } from './view';
import { TOP } from './view';
import { sfx } from './sfx';
import { N, idx, inside, whyNot, WHY_TEXT, turnedSize, type Terrain, type Placed } from './world';
import { shapeOf, joined, edgesOf, edgeKey, cellsOf, defaultDoor, STEP, MIN_AREA, MAX_AREA, MAX_SPAN, type Edge, type Shape } from './shape';
import { PITCHES, area, perimeter, logsNeeded, thatchNeeded, newHouse, daysLeft, type Plan, type Pitch, type Rates } from './shelter';
import { PIECES, PIECE_ORDER, NOFIT_TEXT, fits, footOf, spotFor, comfort, bedFor, heightCm, type Piece, type PieceKind } from './interior';
import { dial } from './act';

export interface DrawCtx {
  root: HTMLElement;
  view: () => IslandView;
  terrain: Terrain;
  items: () => Placed[];
  mentor: Mentor;
  stage: () => Stage;
  /** Pictures instead of numbers (ages 5 to 7, or not reading alone yet). */
  easy: () => boolean;
  age: () => number;
  petName: () => string;
  spot: () => { x: number; z: number };
  /** Put the explorer on a tile (to feel the size). */
  stand: (x: number, z: number) => void;
  say: (text: string) => void;
  rates: () => Rates;
}

const PRESETS: [string, string, string[]][] = [
  ['square', '⬛ Square', ['11', '11']],
  ['long', '▬ Long', ['111', '111']],
  ['ell', '◣ L shape', ['100', '111', '111']],
  ['tee', '┻ T shape', ['010', '111', '111']],
];

/** Which wall is nearest to a point (map metres), if it is close enough to mean it. */
export function nearestEdge(p: Shape, x: number, z: number): Edge | null {
  let best: Edge | null = null, bd = 0.75;
  for (const e of edgesOf(p)) {
    const [sx, sz] = STEP[e.s], d = Math.hypot(e.i + 0.5 + sx * 0.5 - x, e.j + 0.5 + sz * 0.5 - z);
    if (d < bd) { bd = d; best = e; }
  }
  return best;
}

export async function drawOnLand(c: DrawCtx): Promise<{ x: number; z: number; plan: Plan }> {
  const v = c.view(), t = c.terrain, easy = c.easy(), stg = c.stage();
  const tiles = new Set<number>();
  let door: Edge | null = null, wins: Edge[] = [], step: 'floor' | 'door' | 'windows' | 'roof' = 'floor', pitch: Pitch = 45, layers = stg === 'helper' ? 2 : 1;
  const spot = c.spot();
  v.flyTo(spot.x + 1, spot.z + 2, 9);
  v.setClearing(spot.x + 1, spot.z + 1, 5.5);
  c.mentor.hide();

  const why = (i: number): string | null => {
    const x = i % N, z = (i / N) | 0;
    if (!inside(x, z)) return WHY_TEXT.edge;
    const no = whyNot(t, c.items(), { id: '-', kind: 'hut', x, z, r: 0, w: 1, d: 1 });
    if (no) return WHY_TEXT[no];
    const first = tiles.values().next().value;
    if (first !== undefined && t.h[first] !== t.h[i]) return WHY_TEXT.slope;
    return null;
  };
  const canAdd = (i: number): string | null => {
    const no = why(i); if (no) return no;
    if (tiles.size >= MAX_AREA) return `${MAX_AREA} squares is a big hut already. More would take weeks.`;
    const s = shapeOf([...tiles, i]).shape;
    return s.w > MAX_SPAN || s.d > MAX_SPAN ? `Our longest poles span ${MAX_SPAN} m. Keep it closer together.` : null;
  };

  return new Promise((done) => {
    const info = h('div.dw-info', { role: 'status' }), hint = h('p.dw-hint'), row = h('div.dw-row');
    const panel = h('div.dw-panel', { 'data-step': 'floor' }, hint, info, row);
    c.root.append(panel);
    const now = () => shapeOf(tiles);
    const plan = (): Plan => ({ ...now().shape, pitch, layers, door: door ? edgeKey(door) : undefined, wins: wins.map(edgeKey) });

    const show = () => {
      if (!tiles.size) { v.setDraft(null); info.textContent = ''; return; }
      const { x, z, shape } = now();
      v.setDraft({ x, z, shape, door: door ? edgeKey(door) : undefined, wins: wins.map(edgeKey), labels: !easy });
      const mid = cellsOf(shape).sort((a, b) => Math.hypot(a[0] + 0.5 - shape.w / 2, a[1] + 0.5 - shape.d / 2) - Math.hypot(b[0] + 0.5 - shape.w / 2, b[1] + 0.5 - shape.d / 2))[0];
      c.stand(x + mid[0], z + mid[1]);
      const p = plan(), L = logsNeeded(p), R = thatchNeeded(p);
      info.replaceChildren(...(easy
        ? [h('span', '🪵'.repeat(Math.max(1, Math.round(L / 20)))), h('span', '🌾'.repeat(Math.max(1, Math.round(R / 6))))]
        : [h('span', `⬛ floor ${area(p)} m²`), h('span', `📏 walls ${perimeter(p)} m`), h('span', `🪵 ${L} m of poles`), h('span', `🌾 ${R} m² of reeds`), h('span', `📅 about ${daysLeft(newHouse(p), c.rates())} days`)]));
    };
    const btn = (label: string, act: string, on: () => void, cls = '') => h('button.is-btn' + cls, { type: 'button', 'data-act': act, onclick: on }, label);
    const say = (text: string) => { hint.textContent = text; if (easy) c.mentor.speak(text, 'tamo'); };

    const go = (to: typeof step) => {
      step = to; panel.dataset.step = to;
      if (to === 'floor') {
        say(easy ? 'Paint the floor of your hut with your finger! Any shape you like.' : 'Paint the floor on the ground: 1 square = 1 metre. Any shape. Paint a square again to remove it.');
        row.replaceChildren(...PRESETS.map(([id, name, map]) => h('button.is-btn.dw-shape', { type: 'button', 'data-shape': id, onclick: () => preset(map) }, name)),
          btn('🧹 Clear', 'clear', () => { tiles.clear(); door = null; wins = []; show(); }), btn('🚪 Next: the door ▸', 'floor-done', floorDone, '.ok'));
      } else if (to === 'door') {
        door ??= edgesOf(now().shape).find((e) => edgeKey(e) === defaultDoor(now().shape)) ?? null;
        say('Where is the door? Tap a wall.');
        row.replaceChildren(btn('◂ Floor', 'back', () => go('floor')), btn('🪟 Next: windows ▸', 'door-done', () => go('windows'), '.ok'));
      } else if (to === 'windows') {
        say(easy ? 'Tap the walls to add windows!' : 'Tap walls to add windows: light and fresh air. Which way do you want to look?');
        row.replaceChildren(btn('◂ Door', 'back', () => go('door')), stg === 'helper' ? btn('🔨 Build it here! ▸', 'draw-done', finish, '.ok') : btn('🏠 Next: the roof ▸', 'windows-done', () => go('roof'), '.ok'));
      } else {
        const slope = stg === 'engineer' || stg === 'planner';
        say(`How thick is the roof${slope ? ', and how steep' : ''}? You decide. The first storm will tell us if it works.`);
        const chips = (vals: readonly number[], name: (n: number) => string, attr: string, get: () => number, set: (n: number) => void) => {
          const r = h('div.ob-chips', ...vals.map((n) => h('button.ob-chip', { type: 'button', [attr]: n, onclick: () => { set(n); r.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.getAttribute(attr)) === get()))); sfx.tap(); show(); } }, name(n))));
          r.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.getAttribute(attr)) === get())));
          return r;
        };
        row.replaceChildren(chips([1, 2, 3], (n) => `${'🌾'.repeat(n)} ${n} layer${n > 1 ? 's' : ''}`, 'data-layers', () => layers, (n) => { layers = n; }),
          ...(slope ? [chips(PITCHES, (n) => `${n}°`, 'data-pitch', () => pitch, (n) => { pitch = n as Pitch; })] : []),
          btn('◂ Windows', 'back', () => go('windows')), btn('🔨 Build it here! ▸', 'draw-done', finish, '.ok'));
      }
      show();
    };
    const preset = (map: string[]) => {
      // the nearest free ground to the camp where the whole shape fits
      let best: number[] | null = null, bd = Infinity;
      for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
        const d = Math.hypot(x - spot.x, z - spot.z); if (d >= bd) continue;
        const a = map.flatMap((r, j) => [...r].flatMap((k, i) => (k === '1' ? [inside(x + i, z + j) ? idx(x + i, z + j) : -1] : [])));
        const keep = [...tiles]; tiles.clear();
        const ok = a.every((i) => i >= 0 && why(i) === null && t.h[i] === t.h[a[0]]);
        keep.forEach((i) => tiles.add(i));
        if (ok) { best = a; bd = d; }
      }
      if (!best) return;
      tiles.clear(); best.forEach((i) => tiles.add(i)); door = null; wins = []; sfx.place(); show();
      const s = now(); v.flyTo(s.x + s.shape.w / 2 - 0.5, s.z + s.shape.d / 2 + 1, 9, 500); v.setClearing(s.x + 1, s.z + 1, 5.5);
    };
    const floorDone = () => {
      if (tiles.size < MIN_AREA) { c.say(`Too small to lie down in. Paint at least ${MIN_AREA} squares.`); return; }
      if (!joined(tiles)) { c.say('The squares must touch side by side, so it is one hut.'); return; }
      const left = new Set(edgesOf(now().shape).map(edgeKey));
      if (door && !left.has(edgeKey(door))) door = null;
      wins = wins.filter((e) => left.has(edgeKey(e)));
      go('door');
    };
    const finish = () => {
      const { x, z } = now(), p = plan();
      p.door ??= defaultDoor(p);
      v.paint = null; v.setDraft(null); panel.remove(); sfx.place();
      done({ x, z, plan: p });
    };

    let mode: 'add' | 'del' = 'add', last = -1;
    v.paintY = TOP[t.h[idx(spot.x, spot.z)]];
    v.paint = (px, pz, down) => {
      const x = Math.floor(px), z = Math.floor(pz);
      if (step === 'floor') {
        if (!inside(x, z)) return;
        const i = idx(x, z);
        if (down) { mode = tiles.has(i) ? 'del' : 'add'; last = -1; }
        if (i === last) return; last = i;
        if (mode === 'del') { if (tiles.delete(i)) { door = null; wins = []; sfx.tap(); show(); } return; }
        if (tiles.has(i)) return;
        const no = canAdd(i);
        if (no) { if (down) c.say(no); return; }
        tiles.add(i); door = null; wins = []; sfx.tap(); show();
      } else if (down && (step === 'door' || step === 'windows')) {
        const s = now(), e = nearestEdge(s.shape, px - s.x, pz - s.z); if (!e) return;
        if (step === 'door') { door = e; wins = wins.filter((w) => edgeKey(w) !== edgeKey(e)); }
        else if (door && edgeKey(e) === edgeKey(door)) { c.say('That is the door.'); return; }
        else if (wins.some((w) => edgeKey(w) === edgeKey(e))) wins = wins.filter((w) => edgeKey(w) !== edgeKey(e));
        else if (wins.length < 6) wins = [...wins, e];
        sfx.tap(); show();
      }
    };
    go('floor');
  });
}

/** What Tamo notices about the finished drawing: the numbers come after the doing, in the words of each age. */
export function aboutPlan(p: Plan, stage: Stage, days: number): string {
  const A = area(p), P = perimeter(p), L = logsNeeded(p), best = Math.min(...Array.from({ length: A }, (_, i) => i + 1).map((w) => 2 * (w + Math.ceil(A / w))));
  if (stage === 'helper') return `What a hut! I count ${A} floor squares. ${A >= 9 ? 'So big! We will need many logs.' : 'Small and cosy.'}`;
  const shape = P > best ? ` A plain block with ${A} m² of floor needs only ${best} m of wall. Yours has corners: more work, more character.` : ` You packed ${A} m² of floor behind the shortest wall possible. Clever.`;
  if (stage === 'builder') return `I walked round your rope: ${P} steps of 1 m. That is the perimeter. Inside are ${A} squares: the area.${shape} About ${days} days of work.`;
  if (stage === 'engineer') return `Your wall is ${P} m round, and we stack 10 rows of poles: 10 × ${P} = ${L} m.${shape} About ${days} days of work.`;
  return `${P} m of wall × 10 rows = ${L} m of poles. The roof is bigger than the floor: ${A} ÷ cos ${p.pitch}° ≈ ${Math.ceil(A / Math.cos((p.pitch * Math.PI) / 180) - 1e-9)} m² for each layer.${shape} About ${days} days of work.`;
}

/* ====================================================================== inside the hut */
export interface RoomCtx extends DrawCtx {
  hut: () => Placed;
  door: () => string | undefined;
  pieces: () => Piece[];
  setPieces: (p: Piece[]) => void;
  learn: (id: string) => void;
}

/** From a point on the map to a half-metre square of the hut (the hut may have been turned). */
export function toHalf(hut: Placed, px: number, pz: number): [number, number] {
  const t = turnedSize('hut', hut.r, hut), a = hut.r * (Math.PI / 2), wx = px - hut.x - t.w / 2, wz = pz - hut.z - t.d / 2, co = Math.round(Math.cos(a)), si = Math.round(Math.sin(a));
  return [Math.floor((wx * co - wz * si + (hut.w ?? 2) / 2) * 2), Math.floor((wx * si + wz * co + (hut.d ?? 2) / 2) * 2)];
}

export async function goInside(c: RoomCtx): Promise<void> {
  const v = c.view(), hut = c.hut(), shape: Shape = { w: hut.w ?? 2, d: hut.d ?? 2, cells: hut.cells }, easy = c.easy(), m = c.mentor, tz = turnedSize('hut', hut.r, hut);
  m.hide();
  v.flyTo(hut.x + tz.w / 2 - 0.5, hut.z + tz.d / 2 - 0.3, 3.6 + Math.max(tz.w, tz.d) * 0.75, 900);
  const [ci, cj] = cellsOf(shape)[0]; c.stand(hut.x + Math.min(ci, tz.w - 1), hut.z + Math.min(cj, tz.d - 1));
  await v.enter(hut.id);
  v.setRoom(hut, c.pieces());
  let held: Piece | null = null, busy = false;
  await new Promise<void>((leave) => {
    const hearts = h('div.dw-info', { role: 'status' }), hint = h('p.dw-hint'), row = h('div.dw-row');
    const panel = h('div.dw-panel', { 'data-step': 'inside' }, hint, hearts, row);
    c.root.append(panel);
    const no = () => (held ? fits(shape, c.door(), c.pieces(), held) : null);
    const draw = () => {
      const bad = no();
      v.setRoom(hut, held && !bad ? [...c.pieces(), held] : c.pieces(), held ? footOf(held) : [], !bad);
      const cm = comfort(shape, c.pieces(), c.age());
      hearts.replaceChildren(h('span', `Comfort ${'❤️'.repeat(cm.hearts)}${'🤍'.repeat(5 - cm.hearts)}`));
      hint.textContent = held ? (bad ? NOFIT_TEXT[bad] : 'It fits! Drag it where you like.') : cm.next ?? 'A real home. Everyone wants to stay here!';
      if (held) row.replaceChildren(
        h('button.is-btn', { type: 'button', 'data-act': 'turn', onclick: () => { held = { ...held!, r: held!.r ? 0 : 1 }; sfx.tap(); draw(); } }, '⟳ Turn'),
        h('button.is-btn', { type: 'button', 'data-act': 'drop', onclick: () => { held = null; sfx.tap(); draw(); } }, '⤓ Put away'),
        h('button.is-btn.ok', { type: 'button', 'data-act': 'put', disabled: !!bad, onclick: put }, '✓ Here'));
      else row.replaceChildren(...PIECE_ORDER.map((k) => {
        const left = PIECES[k].max - c.pieces().filter((p) => p.kind === k).length;
        return h('button.is-btn.dw-piece', { type: 'button', 'data-piece': k, disabled: left <= 0, 'aria-label': PIECES[k].name, onclick: () => make(k) }, `${PIECES[k].emoji} ${PIECES[k].name}`);
      }), h('button.is-btn.ok', { type: 'button', 'data-act': 'leave', onclick: () => { panel.remove(); leave(); } }, '🚪 Go outside'));
    };
    const make = async (k: PieceKind) => {
      if (busy) return; busy = true;
      const i = PIECES[k]; let l = i.l[0];
      if (i.l[1] > i.l[0]) {
        panel.hidden = true; v.paint = null;
        l = await dial(m, 'tamo', k === 'bed' ? (easy ? 'We make a bed! How long should it be? You must fit in it.' : `We saw planks for a bed. How long? You are about ${heightCm(c.age())} cm tall, and it must fit between the walls.`) : `${i.say} How long do we make it?`,
          { icon: '🟫', min: i.l[0], max: i.l[1], start: i.l[0], pictures: easy, live: easy ? undefined : (n) => `${n * 50} cm long, ${i.w * 50} cm wide`, go: '🪚 Make it ▸' });
        m.hide(); panel.hidden = false; v.paint = drag;
      }
      const at = spotFor(shape, c.door(), c.pieces(), k, l);
      held = at ?? { kind: k, x: 0, z: 0, l, w: i.w, r: 0 };
      busy = false; sfx.place(); draw();
      if (!at) c.say('We carried it in… and it does not fit anywhere. Shorter next time, or move something.');
    };
    const put = () => {
      if (!held || no()) return;
      const p = held; held = null; c.setPieces([...c.pieces(), p]); sfx.place(); draw();
      if (p.kind === 'bed') {
        c.learn('measure');
        const need = bedFor(c.age());
        c.say(p.l < need ? `You lie down… and your feet stick out! ${easy ? 'A longer bed next time.' : `${p.l * 50} cm is shorter than you.`}` : p.l > need ? `Room to stretch!${easy ? '' : ` ${p.l * 50} cm for ${heightCm(c.age())} cm of you.`}` : 'Just right. You measured well.');
      } else if (p.kind === 'petbed') { v.petJoy(); c.say(`${c.petName()} turns round three times and lies down. Good bed!`); }
    };
    let off: [number, number] = [0, 0];
    const drag = (px: number, pz: number, down: boolean) => {
      const [x, z] = toHalf(hut, px, pz);
      if (down) {
        const hit = [...(held ? [held] : []), ...[...c.pieces()].reverse()].find((p) => footOf(p).some(([a, b]) => a === x && b === z));
        if (hit && hit !== held && !held) { held = hit; c.setPieces(c.pieces().filter((p) => p !== hit)); sfx.tap(); }
        if (!held) return;
        off = hit === held ? [x - held.x, z - held.z] : [0, 0];
      }
      if (!held) return;
      const nx = x - off[0], nz = z - off[1];
      if (nx !== held.x || nz !== held.z || down) { held = { ...held, x: nx, z: nz }; draw(); }
    };
    v.paintY = TOP[c.terrain.h[idx(hut.x, hut.z)]] + 0.1;
    v.paint = drag;
    draw();
    if (easy) m.speak('Welcome home! What shall we make first?', 'tamo');
  });
  if (held) c.setPieces([...c.pieces(), held].filter((p, i, a) => fits(shape, c.door(), a.slice(0, i), p) === null));
  v.paint = null; v.setRoom(null);
  await v.enter(null);
}
