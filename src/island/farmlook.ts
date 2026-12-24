/** How the placed things look today, worked out from the farm's rules: water in tanks and pipes, dry fields, the hut as far as it is built. */
import { needs, overloaded, pipeNet, seasonOf, type Farm } from './farm';
import type { Quest } from './explore';
import type { ModelOpts } from './models';
import { channelNet } from './channel';
import { progress } from './shelter';
import { footprint, idx, inside, type Placed, type Terrain } from './world';

export interface FarmState { terrain: Terrain; items: Placed[]; farm: Farm; quest: Quest }

export function modelOpts({ terrain, items, farm, quest }: FarmState): Record<string, ModelOpts> {
  const n = needs(items, farm.day), net = pipeNet(terrain, items, farm), o: Record<string, ModelOpts> = {}, at = new Map<number, string>();
  for (const q of items) for (const [x, z] of footprint(q.kind, q.x, q.z, q.r, q)) at.set(idx(x, z), q.kind);
  const kind = (x: number, z: number) => at.get(idx(x, z)), around = (q: Placed, f: (x: number, z: number) => boolean): [boolean, boolean, boolean, boolean] => [f(q.x + 1, q.z), f(q.x - 1, q.z), f(q.x, q.z + 1), f(q.x, q.z - 1)];
  const first = items.find((f) => f.kind === 'field')?.id;
  for (const q of items) switch (q.kind) {
    case 'hut':
      if (quest.house?.id === q.id) { const hs = quest.house, pr = progress(hs); o[q.id] = { house: { w: hs.w, d: hs.d, cells: hs.cells, door: hs.door, wins: hs.wins, stone: quest.made?.includes('stonehouse'), pitch: hs.pitch, layers: hs.layers, walls: pr.walls, roof: pr.done ? 1 : pr.roof } }; }
      break;
    case 'channel': o[q.id] = { wet: channelNet(terrain, items).wet.has(idx(q.x, q.z)), arms: around(q, (x, z) => inside(x, z) && (terrain.river[idx(x, z)] || kind(x, z) === 'channel')) }; break;
    case 'pen': o[q.id] = { trough: n.goats + n.hens ? farm.trough / (n.goats + n.hens) : 0 }; break;
    case 'field': { const need = n.fields.find((f) => f.id === q.id)?.L ?? 10; o[q.id] = { ...(quest.crop && q.id === first ? { crop: quest.crop } : {}), dry: farm.doneToday ? 1 - (farm.field[q.id] ?? 0) / need : seasonOf(farm.day) === 'dry' ? 0.55 : 0.2 }; break; }
    case 'tank': { const tk = farm.tanks[q.id] ?? { cap: 100, stand: 'short', L: 0, over: 0, broken: false }; o[q.id] = { tank: { cap: tk.cap, tall: tk.stand === 'tall', fill: tk.L / tk.cap, lean: overloaded(tk) ? 1 : 0, broken: tk.broken } }; break; }
    case 'pipe': o[q.id] = { wet: net.wet.has(idx(q.x, q.z)), arms: around(q, (x, z) => ['pipe', 'tank', 'pen', 'field'].includes(kind(x, z) ?? '')) }; break;
  }
  return o;
}

/** Small labels over things; while pipes or channels are laid, every piece says whether water arrives. */
export function badges({ terrain, items, farm }: FarmState, laying: 'pipe' | 'channel' | null): Record<string, string> {
  const n = needs(items, farm.day), net = pipeNet(terrain, items, farm), b: Record<string, string> = {};
  for (const q of items) {
    const i = idx(q.x, q.z);
    if (q.kind === 'pen') b[q.id] = !farm.doneToday ? '🐐 thirsty' : farm.trough >= n.goats + n.hens ? '🐐 😊' : '🐐 😟';
    if (q.kind === 'tank') { const tk = farm.tanks[q.id]; if (tk) b[q.id] = tk.broken ? '💥 broken stand' : `${overloaded(tk) ? '⚠️ ' : ''}${tk.L}/${tk.cap} L`; }
    if (q.kind === 'channel' && laying === 'channel') { const cn = channelNet(terrain, items); b[q.id] = cn.wet.has(i) ? '💧' : cn.uphill.has(i) ? '⬆️✖' : '·'; }
    if (q.kind === 'pipe' && laying === 'pipe') b[q.id] = net.wet.has(i) ? '💧' : net.why.get(i) === 'uphill' ? '⬆️✖' : '·';
  }
  return b;
}
