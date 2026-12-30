/** The little sailing boat of the family: five metres, one mast, a cream sail, a lantern at the stern. The bow points to +z. She is built in Blender (scripts/art/boat.py). */
import * as THREE from 'three';
import { drop, grp } from '../island/kit';
import { OAR, oarModel } from '../house/props';
import type { Actor } from '../stage/actor';
import { stuff } from '../stage/village';
import { zone } from '../stage/zone';
import { lid } from './hull';

/** What is drawn from this order on stays outside of the boat. */
export const OUTSIDE = 2;
/** The post on her small deck, where the rope is tied. */
export const BOW = new THREE.Vector3(0, 0.87, 2.3);
const AHEAD = new THREE.Vector3(0, 0, 1);
/** The mast breaks at this height over the keel. */
const BREAK = 1.35;
/** A piece of the boat that turns around this point. */
export const hinge = (x: number, y: number, z: number, ...parts: string[]): THREE.Group => { const g = grp(x, y, z), o = zone('boat', (p) => parts.includes(p)); o.position.set(-x, -y, -z); g.add(o); return g; };
export class Sailboat {
  readonly obj = new THREE.Group(); readonly mast = hinge(0, BREAK, 0.8, 'mast'); private rig = hinge(0, BREAK, 0.8, 'rig'); private wood = ''; readonly tiller = hinge(0, 0, -2.55, 'tiller'); readonly boom: THREE.Group; private hoops = hinge(0, 1, 0.75, 'hoops');
  private has = new Set(['hull', 'whole', 'stump', 'gear']); private body = new THREE.Group(); private main = cloth([[0, 0.08, -0.12], [0, 0.08, -2.62], [0, 3.55, -0.05]], false); private jib = cloth([[0, 1.06, 2.44], [0, 1.08, 0.97], [0, 4.2, 0.96]], true);
  constructor() { this.boom = hinge(0, 1, 0.75, 'boom'); this.hoops.position.set(0, 0, 0); this.boom.add(this.main.mesh, this.hoops); this.obj.add(lid(), this.mast, this.rig, this.tiller, this.boom, this.jib.mesh); this.wear([]); }
  /** These parts of her are here from now on, and those are not. */
  wear(on: string[], off: string[] = []) {
    if (this.body.parent && on.every((p) => this.has.has(p)) && !off.some((p) => this.has.has(p))) return; for (const p of off) this.has.delete(p); for (const p of on) this.has.add(p); drop(this.body); this.obj.add((this.body = zone('boat', (p) => this.has.has(p))));
  }
  /** At rest by the pier: the sails are down and rolled up on the boom, the fenders are out. */
  furl(): this { this.main.mesh.removeFromParent(); this.jib.mesh.removeFromParent(); drop(this.hoops); this.boom.add((this.hoops = hinge(0, 1, 0.75, 'roll'))); this.hoops.position.set(0, 0, 0); this.wear(['moored']); return this; }
  /** The sails go up from the boom, out of their rolls (0 = still rolled up, 1 = at the top). */
  hoist(k: number) {
    if (!this.main.mesh.parent) { drop(this.hoops); this.boom.add((this.hoops = hinge(0, 1, 0.75, 'hoops')), this.main.mesh); this.hoops.position.set(0, 0, 0); this.obj.add(this.jib.mesh); }
    const u = Math.max(0.03, k); this.main.mesh.scale.y = this.hoops.scale.y = this.jib.mesh.scale.y = u; this.jib.mesh.position.y = 1.06 * (1 - u);
  }
  /** Her two oars. */ readonly oars = [oarModel(), oarModel()];
  /** They are between the hands of the rower and the irons on the edge of the boat; null = they lie inside. */
  row(who: Actor | null) {
    const o = this.obj, b = who?.adult?.bone; if (!this.oars[0].parent) o.add(...this.oars); o.updateMatrixWorld(true);
    this.oars.forEach((r, i) => { const s = i ? -1 : 1; if (!b) { r.position.set(s * 0.3, 0.2, -1.1); r.rotation.set(0, 0, 0); return; } const hand = o.worldToLocal((i ? b.hand_l : b.hand_r).getWorldPosition(new THREE.Vector3())), iron = new THREE.Vector3(s * 0.84, 0.66, -0.04), way = iron.clone().sub(hand).normalize(); r.position.copy(hand).addScaledVector(way, -0.06); r.quaternion.setFromUnitVectors(AHEAD, way); });
  }
  /** Somebody stands in her and holds one oar in both hands, its blade at this point of the world. */
  pole(who: Actor, tip: THREE.Vector3) { const o = this.obj, b = who.adult?.bone, r = this.oars[0]; if (!b) return; o.updateMatrixWorld(true); const hands = b.hand_l.getWorldPosition(new THREE.Vector3()).add(b.hand_r.getWorldPosition(new THREE.Vector3())).multiplyScalar(0.5), at = o.worldToLocal(tip.clone()), way = at.clone().sub(o.worldToLocal(hands)).normalize(); r.position.copy(at).addScaledVector(way, -OAR); r.quaternion.setFromUnitVectors(AHEAD, way); }
  /** 0 = whole; up to 1 = the mast has broken and hangs over the side, and there is a hole in her left side. A rock makes only the hole (mast = 0). */
  hurt(k: number, side = 1, mast = k) {
    this.mast.rotation.set(mast * 0.35, 0, -side * mast * mast * 1.86); this.mast.position.set(side * mast * 0.12, BREAK - mast * 0.25, 0.8); this.rig.visible = mast < 0.1;
    if (k > 0) this.wear(['torn'], ['whole', ...(mast ? ['gear', 'moored'] : [])]); else this.wear(['whole'], ['torn', ...(mast ? ['gear', 'moored'] : [])]);
  }
  /** The sail comes down the mast in small steps (0 = all of it is up, 1 = as small as it gets). */
  reef(k: number) { this.boom.scale.y = 1 - 0.5 * k; this.jib.mesh.scale.y = 1 - 0.55 * k; this.jib.mesh.position.y = 1.06 * 0.55 * k; }
  /** The mast is gone, and so are the sails. */
  strike() { this.main.mesh.visible = this.jib.mesh.visible = this.hoops.visible = false; }
  /** With the pole from the workshop as her mast. */
  remast() { this.wood = 'new-'; this.mast.clear(); this.mast.add(...hinge(0, BREAK, 0.8, 'new-mast').children); this.wear(['new-stump'], ['stump']); }
  /** The broken mast is cut loose, and the splinters around the hole are sawn off. */
  tidy() { this.mast.visible = this.rig.visible = false; this.wear(['sawn'], ['torn', 'whole']); }
  /** For a boat that only lies there: rolled up, all of her is one piece, which is much less to draw. Nothing of it moves alone after this. */
  settle(): this { for (const o of [this.mast, this.rig, this.tiller, this.boom]) drop(o); this.wear([`${this.wood}mast`, 'rig', 'tiller', 'boom', 'roll']); return this; }
  /** Wind in the sails: side = which way the sail is blown (-1..1). */
  blow(t: number, side: number) {
    this.boom.rotation.y = -side * 0.5; for (const [s, deep] of [[this.main, 0.42], [this.jib, 0.34]] as const) { const a = s.mesh.geometry.attributes.position, f = s.flat; for (let i = 0; i < a.count; i++) a.setX(i, f[i * 4] + side * deep * f[i * 4 + 3] + Math.sin(t * 5 + f[i * 4 + 1] * 2.2 + f[i * 4 + 2]) * 0.014); a.needsUpdate = true; s.mesh.geometry.computeVertexNormals(); }
  }
}
/** A three-cornered cloth in small squares. Its picture holds both sails, each in one half. */
function cloth(c: number[][], jib: boolean) {
  const n = 14, P: number[] = [], f: number[] = [], U: number[] = [], I: number[] = [];
  for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const a = i / n, b = j / n, w = 1 - a - b; P.push(...[0, 1, 2].map((k) => c[0][k] * w + c[1][k] * b + c[2][k] * a)); U.push(...(jib ? [1 - b, 1 - a] : [b, a])); f.push(...P.slice(-3), 4 * (w * b + w * a + a * b)); }
  const at = (i: number, j: number) => i * (n + 1) - (i * (i - 1)) / 2 + j; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { I.push(at(i, j), at(i, j + 1), at(i + 1, j)); if (j < n - i - 1) I.push(at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(P.length).fill(1), 3)); g.setIndex(I); g.computeVertexNormals(); g.userData.own = true;
  const mesh = new THREE.Mesh(g, stuff('sail')); mesh.castShadow = true; mesh.frustumCulled = false; return { mesh, flat: new Float32Array(f) };
}
