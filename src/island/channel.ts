/**
 * The ditch that brings stream water to the farm: which of its tiles are wet. A channel must slope downhill all the way
 * (or run along flat ground); where it drops steeply, running water digs it out, so it is lined with stones. Pure.
 */
import { N, idx, inside, flowsTo, type Terrain, type Placed } from './world';

export interface ChannelNet { wet: Set<number>; uphill: Set<number> }
/** Water enters a channel tile next to the stream and runs on through joined channel tiles, never uphill. */
export function channelNet(t: Terrain, items: Placed[]): ChannelNet {
  const ch = new Set(items.filter((p) => p.kind === 'channel').map((p) => idx(p.x, p.z)));
  const wet = new Set<number>(), todo: number[] = [];
  const D: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const i of ch) {
    const x = i % N, z = (i / N) | 0;
    if (D.some(([a, b]) => inside(x + a, z + b) && t.river[idx(x + a, z + b)] && flowsTo(t, idx(x + a, z + b), i))) { wet.add(i); todo.push(i); }
  }
  while (todo.length) {
    const i = todo.pop()!, x = i % N, z = (i / N) | 0;
    for (const [a, b] of D) { const j = idx(x + a, z + b); if (inside(x + a, z + b) && ch.has(j) && !wet.has(j) && flowsTo(t, i, j)) { wet.add(j); todo.push(j); } }
  }
  const uphill = new Set([...ch].filter((i) => !wet.has(i) && D.some(([a, b]) => { const x = (i % N) + a, z = ((i / N) | 0) + b; const j = idx(x, z); return inside(x, z) && (wet.has(j) || t.river[j]) && t.h[i] > t.h[j]; })));
  return { wet, uphill };
}
