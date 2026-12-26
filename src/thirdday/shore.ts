/** The boat on her way up the beach: logs that roll under the keel, boards beside her, water that runs out of her, and a new mast between ropes. */
import * as THREE from 'three';
import { blot, plank, skin, waterline } from '../crossing/hull';
import { Sailboat } from '../crossing/sailboat';
import { BOX, CYL, M, add, bake, grp } from '../island/kit';
import { Rope } from '../stage/rope';
import type { Ground } from '../terrain/ground';
import { BOARDS, HOLE, LEAKS, LOGS, RINGS, type Board, type Leak, type Ring } from './mending';

/** She is pulled up beside the pier. `floats` = still in the water, `stuck` = her keel sits on the sand, `up` = here she is mended. */
export const LANE = { x: -21.6, floats: 104.4, stuck: 100.9, up: 95.3 };
const R = 0.11, KEEL = 0.3, SIDE = -1 /* the hole is on her left side, which looks to the east */, HOLE_AT = { u: 0.6, v: 0.66 }, FOOT = new THREE.Vector3(0, 0.2, 0.8), TALL = 4.6;
/** Boards are sawn in centimetres, the hull is measured from 0 to 1. */
const along = (cm: number) => cm / 500, upward = (cm: number) => cm / 76;
const own = <T extends THREE.BufferGeometry>(g: T): T => { g.userData.own = true; return g; };

export class Slipway {
  readonly group = new THREE.Group(); readonly boat = new Sailboat().furl(); /** 1 = she lies on her side, 0 = upright. */ over = 0; readonly boards = new Map<Board['id'], THREE.Object3D>();
  z = LANE.floats; private logs: THREE.Mesh[] = []; private tried: THREE.Object3D | null = null; private inside: THREE.Mesh | null = null; private jets: { leak: Leak; at: THREE.Vector3; ground: number }[] = []; private drops: THREE.InstancedMesh; private lead = new Rope(12); private pull: (() => THREE.Vector3) | null = null; private pole: THREE.Group | null = null; private stays = new Map<Ring, Rope>(); private m = new THREE.Matrix4();
  /** Which way the mast leans (degrees from the bow), and how far (radians). */ lean = { to: 0, by: 0 };

  constructor(private g: Ground, hole = true, mast = true) {
    this.boat.hurt(hole ? 1 : 0, SIDE, mast ? 1 : 0); this.group.add(this.boat.obj, this.lead.mesh);
    for (let i = 0; i < LOGS; i++) { const l = new THREE.Mesh(own(new THREE.CylinderGeometry(R, R * 0.92, 2.1, 11)), M(['#8A6A48', '#7C5E40', '#947350'][i])); l.castShadow = l.receiveShadow = true; l.rotation.order = 'YXZ'; const cut = new THREE.Mesh(own(new THREE.CylinderGeometry(R * 0.8, R * 0.8, 2.11, 11)), M('#D9B98A')); l.add(cut); this.logs.push(l); this.group.add(l); const x = LANE.x + 3.6 + i * 0.32, z = 92.4 + i * 0.12; l.position.set(x, this.g.land(x, z) + R * 0.8, z); l.rotation.set(0, 0.25, Math.PI / 2); }
    BOARDS.forEach((b, i) => { const x = LANE.x + 3.1 + i * 0.25, z = 96.2 - i * 1.15, o = grp(x, 0, z), n = b.h > 40 ? 2 : 1; for (let k = 0; k < n; k++) add(BOX(b.w / 100, 0.03, b.h / 100 / n - 0.008), M(k ? '#D9BB86' : '#CFAF78'), 0, 0, (k - (n - 1) / 2) * (b.h / 100 / n), o); bake(o); o.position.y = this.g.land(x, z) + 0.05; o.rotation.set(0.12, 0.35, 0.05); this.boards.set(b.id, o); this.group.add(o); });
    this.drops = new THREE.InstancedMesh(own(new THREE.SphereGeometry(0.03, 7, 5)), new THREE.MeshStandardMaterial({ color: '#BFE3EA', roughness: 0.1, emissive: '#5E98A6', emissiveIntensity: 0.45 }), LEAKS.length * 7); this.drops.frustumCulled = false; this.drops.count = 0; this.group.add(this.drops); this.place();
  }
  /* ---- up the beach ---- */
  /** A point of the boat in the world. */
  at(x: number, y: number, z: number): THREE.Vector3 { this.boat.obj.updateMatrixWorld(); return this.boat.obj.localToWorld(new THREE.Vector3(x, y, z)); }
  get bow() { return this.at(0, 0.95, 2.35); } get stern() { return this.at(0, 0.5, -2.6); }
  private get dry() { return Math.min(1, Math.max(0, (LANE.floats - this.z) / (LANE.floats - LANE.stuck))); }
  /** Tight, with a mast: from now on she floats upright. */ whole = false;
  private place() {
    const o = this.boat.obj, k = this.whole ? 1 : this.dry, on = this.logs[0].userData.under ? R * 2 : 0, x = LANE.x - (1 - k) * 2, front = this.g.land(x, this.z - 1.9), back = this.g.land(x, this.z + 1.9), y = (front + back) / 2 + KEEL + on, up = Math.atan((front - back) / 3.8);
    o.position.set(x, Math.max(this.whole ? 0.03 : -0.14, y), this.z); o.rotation.set(-up * this.dry, Math.PI + 0.05 * (1 - k), -0.3 * (1 - k) + this.over * 1.45, 'YXZ'); o.position.y += this.over * 0.45;
  }
  /** Pulled by a rope from here (or let go). */
  rope(hand: (() => THREE.Vector3) | null) { this.pull = hand; if (!hand) this.lead.hide(); }
  /** She moves inland; the logs under her come only half as far, because they roll. */
  move(dz: number) { this.z -= dz; for (const l of this.logs) if (l.userData.under) { l.position.z -= dz / 2; l.rotation.x -= dz / 2 / R; l.position.y = this.g.land(l.position.x, l.position.z) + R * 0.9; } this.place(); }
  /** The first time all logs go under her, later the last one goes to the front. */
  layLogs() { const first = !this.logs[0].userData.under, list = first ? this.logs : [this.last]; list.forEach((l, i) => { l.userData.under = true; const z = this.z - 1.9 + (first ? i * 1.7 : -0.15); l.position.set(LANE.x, this.g.land(LANE.x, z) + R * 0.9, z); l.rotation.set(l.rotation.x, 0, Math.PI / 2); }); this.place(); }
  /** The log that lies farthest behind. */
  get last() { return this.logs.reduce((a, b) => (b.position.z > a.position.z ? b : a)); }
  get pile() { return this.logs[1].position; }
  turn(k: number) { this.over = k; this.place(); }
  /** She stands on her logs already. */
  up() { this.layLogs(); this.z = LANE.up; this.logs.forEach((l, i) => { l.position.z = LANE.up - 1.6 + i * 1.6; l.position.y = this.g.land(LANE.x, l.position.z) + R * 0.9; }); this.place(); }

  /* ---- the hole ---- */
  get hole() { const [x, y, z] = skin(HOLE_AT.u, HOLE_AT.v, SIDE); return this.at(x, y, z); }
  /** Hold a board over the hole, or take it away again (null). */
  hold(b: Board | null) { this.tried?.removeFromParent(); this.tried = null; for (const [id, o] of this.boards) o.visible = id !== b?.id; if (!b) return; const o = new THREE.Mesh(plank(HOLE_AT.u, HOLE_AT.v, along(b.w), upward(b.h), SIDE), M('#DDBE8B', { side: THREE.DoubleSide })); o.castShadow = true; this.tried = o; this.boat.obj.add(o); }
  /** Nails all around, one after the other (0..1). */
  nails(k: number, b: Board) { const n = 10, now = Math.round(k * n), o = this.tried!; while (o.children.length < now) { const i = o.children.length, a = (i / n) * Math.PI * 2, [x, y, z] = skin(HOLE_AT.u + Math.cos(a) * along(b.w) * 0.44, HOLE_AT.v + Math.sin(a) * upward(b.h) * 0.42, SIDE); add(own(new THREE.SphereGeometry(0.013, 6, 5)), M('#4A4744'), x + SIDE * 0.034, y, z, o); } }

  /* ---- water in the boat ---- */
  spot(l: Leak) { const [x, y, z] = skin(l.u, l.v, SIDE); return this.at(x + SIDE * 0.05, y, z); }
  /** The water stands so high in the boat (0 = nothing in it), and runs out here. */
  fill(level: number, out: Leak[]) {
    this.inside?.removeFromParent(); this.inside?.geometry.dispose(); this.inside = null; if (level) { const y = skin(0.5, level, 1)[1]; this.inside = new THREE.Mesh(waterline(y), M('#4E8C94', { roughness: 0.12, side: THREE.DoubleSide })); this.boat.obj.add(this.inside); }
    this.jets = out.map((leak) => { const at = this.spot(leak); return { leak, at, ground: this.g.land(at.x + 0.12, at.z) }; });
  }
  /** Black tar on a leak. */
  tar(l: Leak) { const blob = add(blot(l.u, l.v, 0.022, 0.085, SIDE, 0.036), M('#241E1A', { roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, this.boat.obj); blob.castShadow = false; this.jets = this.jets.filter((j) => j.leak.id !== l.id); }

  /* ---- the mast ---- */
  /** The broken mast is gone, and a new pole stands in its place. */
  pole0() { if (this.pole) return; this.boat.mast.visible = this.boat.stump.visible = false; const p = (this.pole = grp(FOOT.x, FOOT.y, FOOT.z)); add(CYL(0.045, 0.065, TALL, 10), M('#C39A66'), 0, TALL / 2, 0, p); add(CYL(0.05, 0.05, 0.07, 10), M('#6B4A2E'), 0, TALL - 0.2, 0, p); bake(p); this.boat.obj.add(p); }
  /** A ring on the edge of the boat. */
  ring(id: Ring): THREE.Vector3 { const a = (RINGS.find((r) => r.id === id)!.at * Math.PI) / 180; return id === 'bow' ? this.at(0, 0.95, 2.4) : id === 'stern' ? this.at(0, 0.85, -2.42) : this.at(-Math.sign(Math.sin(a)) * 0.84, 0.62, 0.8 + Math.cos(a) * 0.85); }
  get top() { const v = new THREE.Vector3(0, TALL - 0.2, 0); if (this.pole) { this.pole.updateMatrix(); v.applyMatrix4(this.pole.matrix); } return this.at(v.x, v.y, v.z); }
  tie(id: Ring) { const r = new Rope(6, 0.014, '#E2CF9E'); this.stays.set(id, r); this.group.add(r.mesh); }

  update(dt: number, time: number) {
    if (this.dry < 1) this.boat.obj.position.y += Math.sin(time * 1.9) * 0.02 * (1 - this.dry); if (this.pull) this.lead.hang(this.bow, this.pull(), 0.05); void dt;
    if (this.pole) { const a = (this.lean.to * Math.PI) / 180, axis = new THREE.Vector3(Math.cos(a), 0, Math.sin(a)); this.pole.quaternion.setFromAxisAngle(axis, this.lean.by); const top = this.top; for (const [id, r] of this.stays) { const end = this.ring(id), d = top.distanceTo(end); r.hang(top, end, d < 3.4 ? 0.5 : 0.02); } }
    let n = 0; for (const j of this.jets) for (let i = 0; i < 7; i++) { const k = (time * 1.15 + i / 7 + j.leak.u * 9) % 1, fall = Math.max(0.1, j.at.y - j.ground), s = 0.7 + ((i * 7) % 5) * 0.12; this.drops.setMatrixAt(n++, this.m.compose(new THREE.Vector3(j.at.x + k * 0.16, j.at.y - fall * k * k, j.at.z + ((i % 3) - 1) * 0.012), IDLE, new THREE.Vector3(s, s * (1 + k * 1.4), s))); }
    this.drops.count = n; this.drops.instanceMatrix.needsUpdate = true;
  }
}
const IDLE = new THREE.Quaternion();
/** How wide the hole is, for the words of the hero. */
export const WIDE = `${HOLE.w} by ${HOLE.h}`;
/** The boat as she sails from now on: whole again, with a board of light wood and black tar on her left side. */
export function mended(scarred = true): Sailboat {
  const b = new Sailboat(); if (!scarred) return b; const right = BOARDS.find((q) => q.id === 'right')!, scar = grp(); add(own(plank(HOLE_AT.u, HOLE_AT.v, along(right.w), upward(right.h), SIDE)), M('#DDBE8B', { side: THREE.DoubleSide }), 0, 0, 0, scar); for (const l of LEAKS) add(blot(l.u, l.v, 0.022, 0.085, SIDE, 0.036), M('#241E1A', { roughness: 0.35, side: THREE.DoubleSide }), 0, 0, 0, scar);
  b.obj.add(bake(scar)); return b;
}
