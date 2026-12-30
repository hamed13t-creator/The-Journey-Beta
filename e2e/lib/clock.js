// Virtual time for the play-throughs: the page's clock only moves when the player's robot steps it. While `__blind` is
// true nothing is drawn (but small portraits), so a scene of five minutes is played in seconds on a machine without a graphics card.
(() => {
  let now = 1000, id = 1; const raf = new Map(), timers = new Map(), real = window.setTimeout.bind(window), day = Date.now();
  performance.now = () => now; Date.now = () => day + now;
  window.requestAnimationFrame = (f) => { raf.set(++id, f); return id; }; window.cancelAnimationFrame = (i) => { raf.delete(i); };
  window.setTimeout = (f, ms = 0, ...a) => { timers.set(++id, { at: now + Math.max(0, +ms || 0), f, a }); return id; }; window.clearTimeout = (i) => { timers.delete(i); };
  window.setInterval = (f, ms = 0) => { timers.set(++id, { at: now + ms, f, a: [], every: Math.max(10, ms) }); return id; }; window.clearInterval = (i) => { timers.delete(i); };
  const step = (ms) => {
    now += ms;
    for (const [i, t] of [...timers]) if (timers.has(i) && t.at <= now) { if (t.every) t.at = now + t.every; else timers.delete(i); if (typeof t.f === 'function') t.f(...t.a); }
    for (const a of document.getAnimations?.() ?? []) { a.pause(); const end = a.effect?.getComputedTiming().endTime ?? 0; if ((a.currentTime ?? 0) + ms >= end) a.finish(); else a.currentTime = (a.currentTime ?? 0) + ms; }       // CSS moves on the same clock
    const list = [...raf.values()]; raf.clear(); for (const f of list) f(now);
  };
  window.__step = async (ms, dt = 50) => { for (let t = 0; t < ms; t += dt) { step(dt); if (((t / dt) & 3) === 0) await new Promise((r) => real(r, 0)); else await null; } };
  for (const k of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) { const draw = WebGL2RenderingContext.prototype[k]; WebGL2RenderingContext.prototype[k] = function (...a) { if (!window.__blind || !this.canvas.isConnected) draw.apply(this, a); }; }
})();
