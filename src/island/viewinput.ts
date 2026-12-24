/**
 * Fingers and mouse on the island: one finger pans or taps, two fingers pinch and turn, the wheel zooms, the right
 * mouse button turns, a finger on the thing being placed drags it, and while a hut is drawn one finger paints.
 */
export interface Point { x: number; z: number }
export interface Hands {
  /** A point of the ground under the finger, in the camera's own measure (null = the sky). */
  ground(x: number, y: number): Point | null;
  tile(x: number, y: number): [number, number] | null;
  onGhost(tile: [number, number]): boolean;
  /** Does one finger paint now? Then it gets the point under it and whether the finger just went down. */
  painting(): boolean;
  paint(x: number, y: number, down: boolean): void;
  mayTurn(): boolean;
  turn(by: number): void;
  zoom(k: number): void;
  /** The ground under the finger moved by this much. */
  pan(dx: number, dz: number): void;
  dragGhost(tile: [number, number]): void;
  tap(tile: [number, number]): void;
  touched(): void;
}

export function bindHands(el: HTMLElement, h: Hands): void {
  const pts = new Map<number, { x: number; y: number }>();
  let start: { x: number; y: number; t: number } | null = null, moved = false, grab: Point | null = null, dragging = false;
  let pinch = 0, twist = 0, twisting = false, spin: number | null = null;
  const pair = () => { const [a, b] = [...pts.values()]; return { d: Math.hypot(a.x - b.x, a.y - b.y), w: Math.atan2(b.y - a.y, b.x - a.x) }; };

  const down = (e: PointerEvent) => {
    el.setPointerCapture(e.pointerId); h.touched();
    if (e.button === 2) { spin = e.clientX; h.turn(0); return; }
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1) {
      start = { x: e.clientX, y: e.clientY, t: performance.now() }; moved = false; grab = null; dragging = false;
      if (h.painting()) { h.paint(e.clientX, e.clientY, true); return; }
      const tile = h.tile(e.clientX, e.clientY);
      dragging = !!tile && h.onGhost(tile);
      if (!dragging) grab = h.ground(e.clientX, e.clientY);
    } else if (pts.size === 2) { const p = pair(); pinch = p.d; twist = p.w; twisting = false; grab = null; dragging = false; moved = true; }
  };
  const move = (e: PointerEvent) => {
    if (spin !== null) { h.turn((spin - e.clientX) * 0.008); spin = e.clientX; return; }
    if (!pts.has(e.pointerId)) return;
    pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) {
      const p = pair();
      if (pinch > 0 && p.d > 0) { h.zoom(pinch / p.d); pinch = p.d; }
      if (h.mayTurn()) {                                                       // two fingers turning: the island turns with them
        const by = Math.atan2(Math.sin(p.w - twist), Math.cos(p.w - twist));
        if (twisting || Math.abs(by) > 0.14) { if (twisting) h.turn(by); twisting = true; twist = p.w; }
      }
      return;
    }
    if (!start || (!moved && Math.hypot(e.clientX - start.x, e.clientY - start.y) < 8)) return;
    moved = true;
    if (h.painting()) { h.paint(e.clientX, e.clientY, false); return; }
    if (dragging) { const tile = h.tile(e.clientX, e.clientY); if (tile) h.dragGhost(tile); return; }
    const now = grab && h.ground(e.clientX, e.clientY);
    if (now) h.pan(now.x - grab!.x, now.z - grab!.z);
  };
  const up = (e: PointerEvent) => {
    if (spin !== null && e.button === 2) { spin = null; return; }
    if (!pts.delete(e.pointerId)) return;
    if (pts.size === 0) {
      if (start && !moved && !h.painting() && performance.now() - start.t < 600) { const tile = h.tile(e.clientX, e.clientY); if (tile) h.tap(tile); }
      start = null; grab = null; dragging = false;
    } else if (pts.size === 1) { const [p] = [...pts.values()]; grab = h.ground(p.x, p.y); start = { x: p.x, y: p.y, t: 0 }; moved = true; }
  };
  el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', (e) => { spin = null; up(e); });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  el.addEventListener('wheel', (e) => { e.preventDefault(); h.zoom(e.deltaY > 0 ? 1.1 : 1 / 1.1); }, { passive: false });
  el.style.touchAction = 'none';
}
