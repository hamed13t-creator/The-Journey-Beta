/** Old nets on the beach, and somebody who comes back when they are gone: a Mediterranean monk seal, 2.4 metres long (NOAA Fisheries: 7 to 9 feet; only a few hundred are left). */
import * as THREE from 'three';
import { hear } from '../stage/sound';
import { sfx } from '../island/sfx';
import { chance } from '../stage/outdoors';
import type { Ground } from '../terrain/ground';
import { once } from './free';
import { NET_AT, SEAL } from './places';
import { joined, tinted } from './tackle';
import type { Wander } from './wander';
import { NETS } from './wishes';

/** Pieces of net with a few corks, half in the sand. */
export class Nets {
  readonly group = new THREE.Group(); private all: { i: number; geo: THREE.BufferGeometry }[]; private mesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }));
  constructor(g: Ground, gone: number[]) { this.all = NET_AT.map((p, i) => ({ i, geo: heap(i).rotateY(i * 1.3).translate(p.x, g.land(p.x, p.z) + 0.02, p.z) })).filter((n) => !gone.includes(n.i)); this.mesh.castShadow = this.mesh.receiveShadow = true; this.group.add(this.mesh); this.draw(); }
  /** All that is left is one drawing. */
  private draw() { this.mesh.geometry.dispose(); this.mesh.visible = this.all.length > 0; if (this.all.length) this.mesh.geometry = joined(this.all.map((n) => n.geo.clone())); }
  take(i: number) { this.all = this.all.filter((n) => n.i !== i); this.draw(); }
}
function heap(seed: number): THREE.BufferGeometry {
  const r = (i: number) => chance(i * 13 + seed * 97), parts: THREE.BufferGeometry[] = []; for (let i = 0; i < 11; i++) { const pts = Array.from({ length: 6 }, (_, k) => { const a = r(i) * 6.28 + k * (0.7 + r(i + 40) * 0.6), d = 0.12 + r(i * 7 + k) * 0.5; return new THREE.Vector3(Math.cos(a) * d * 1.3, 0.03 + r(i * 3 + k + 9) * 0.24 * (1 - d), Math.sin(a) * d); }); parts.push(tinted(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.011, 4), i % 3 ? '#3E8C86' : '#5BA79A')); }
  for (let i = 0; i < 4; i++) parts.push(tinted(new THREE.SphereGeometry(0.06, 9, 7).scale(1.35, 1, 1).translate((r(i + 60) - 0.5) * 0.9, 0.07, (r(i + 70) - 0.5) * 0.7), i % 2 ? '#E08A3C' : '#E9E2CF')); return joined(parts);
}

/** She lies on the sand and looks, or swims with only her head above the water. */
export class Seal {
  readonly obj = new THREE.Group(); private body = new THREE.Group(); private head: THREE.Mesh; private back: THREE.Mesh; /** 1 = on the beach, 0 = in the water. */ out = 1; look = 0;
  constructor() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42 }), turned = (r: [number, number][], c: string) => tinted(new THREE.LatheGeometry(r.map(([x, z]) => new THREE.Vector2(x, z)), 16).rotateX(Math.PI / 2), c), grey = '#5E5650', pale = '#C9BBA4', fin = (x: number, z: number, a: number, l = 0.36) => tinted(new THREE.SphereGeometry(l, 9, 6).scale(1, 0.13, 0.42).translate(l * 0.8, 0, 0).rotateY(a).translate(x, 0.05, z), '#4C4540');
    this.back = new THREE.Mesh(joined([turned([[0.001, -1.12], [0.07, -1.08], [0.13, -0.85], [0.25, -0.4], [0.33, 0.05], [0.32, 0.38], [0.24, 0.68], [0.17, 0.84], [0.001, 0.9]], grey).scale(1, 0.86, 1).translate(0, 0.27, 0), turned([[0.001, -0.7], [0.19, -0.45], [0.335, 0], [0.33, 0.33], [0.22, 0.68], [0.001, 0.86]], pale).scale(1, 0.68, 1).translate(0, 0.17, 0.02), fin(0.2, 0.42, 0.5), fin(-0.2, 0.42, Math.PI - 0.5), fin(0.04, -1.08, Math.PI / 2 - 0.35, 0.24), fin(-0.04, -1.08, Math.PI / 2 + 0.35, 0.24)]), m);
    const eye = (s: number) => [tinted(new THREE.SphereGeometry(0.034, 10, 8).translate(s * 0.095, 0.05, 0.12), '#14100E'), tinted(new THREE.SphereGeometry(0.009, 6, 5).translate(s * 0.108, 0.066, 0.147), '#FFFFFF')];
    this.head = new THREE.Mesh(joined([tinted(new THREE.SphereGeometry(0.17, 16, 12).scale(1, 0.92, 1.08), grey), tinted(new THREE.SphereGeometry(0.1, 12, 9).scale(1.12, 0.78, 0.9).translate(0, -0.035, 0.15), '#857A6C'), tinted(new THREE.SphereGeometry(0.026, 8, 6).scale(1.3, 0.8, 0.8).translate(0, 0.012, 0.238), '#1D1816'), ...eye(1), ...eye(-1), ...[1, -1].flatMap((s) => [0, 1, 2].map((i) => tinted(new THREE.CylinderGeometry(0.0022, 0.0012, 0.15, 3).rotateZ(Math.PI / 2 + s * (0.15 - i * 0.16)).translate(s * 0.125, -0.03 - i * 0.012, 0.18), '#E8E0D0')))]), m);
    this.head.position.set(0, 0.42, 0.98); this.back.castShadow = this.head.castShadow = true; this.body.add(this.back, this.head); this.obj.add(this.body);
  }
  update(time: number) { const breath = Math.sin(time * 1.1); this.back.scale.set(1 + breath * 0.012, 1 + breath * 0.018, 1); this.head.rotation.set(-0.12 + Math.sin(time * 0.43) * 0.1, Math.max(-0.9, Math.min(0.9, this.look)) + Math.sin(time * 0.31) * 0.12, 0); const w = 1 - this.out; this.body.position.y = -w * 0.42 + w * Math.sin(time * 1.6) * 0.04; }
}

/** One more piece is gone; with the last one she comes. */
export async function takeNet(o: Wander, nets: Nets, seal: Seal, i: number): Promise<void> {
  const { isle, hud } = o, at = NET_AT[i], y = isle.ground.land(at.x, at.z); isle.hero.face(at.x, at.z); isle.pose = 'pick'; await o.wait(0.4); hear.drag(); hear.rope(); await o.wait(0.4); nets.take(i); isle.pose = null; hud.word('rrritsch', new THREE.Vector3(at.x, y + 0.6, at.z)); const left = NETS - o.f.nets.length - 1; o.save({ nets: [...o.f.nets, i], ...(left ? {} : { seen: once(o.f, 'seal').seen }) });        // from the last piece on she lives here, also when the game is closed now
  o.spend(0.02); sfx.tap();
  if (left) { const first = left === NETS - 1; if (first) await o.say('An old net! Who gets caught in it?', 'An old net, half in the sand. The sea forgets it, but it goes on fishing: birds, turtles, everybody who does not see it.'); else o.think(o.by(`${left} more!`, `${left} more ${left > 1 ? 'pieces' : 'piece'}.`), 2.4); hud.mentor.hide(); return; }
  await o.say('The last one! The beach is clean.', 'The last piece. The sand looks as if nobody had ever forgotten anything here.'); hud.mentor.hide(); await hud.dim(true, 600);
  const g = isle.ground, w = { x: SEAL.x + 1.5, z: SEAL.z + 11 }, me = { x: SEAL.x + 8.5, z: SEAL.z - 2.4 }; isle.put(me.x, me.z, 0); isle.hero.face(SEAL.x, SEAL.z + 4); isle.pal.free = false; isle.pal.dog.put(me.x + 0.9, me.z + 0.6, 0, g.land(me.x + 0.9, me.z + 0.6)); isle.pal.dog.face(SEAL.x, SEAL.z); seal.obj.visible = true; seal.out = 0; seal.obj.position.set(w.x, 0, w.z); seal.obj.rotation.y = Math.PI + 0.3; o.spend(0.15);
  void isle.film.shot(o.narrow ? { eye: [SEAL.x + 7, 2.4, SEAL.z - 4.6], look: [SEAL.x + 1.4, 0.3, SEAL.z + 5], s: 0 } : { eye: [SEAL.x + 7.6, 2.1, SEAL.z - 4.4], look: [SEAL.x + 1.2, 0.35, SEAL.z + 5], s: 0 }); await hud.dim(false, 700); hear.splash(); hud.word('...', new THREE.Vector3(w.x, 0.9, w.z), { cold: true }); isle.pal.dog.face(w.x, w.z); await o.wait(1.4);
  await o.say('Shh! Somebody looks at us.', `Do not move, ${o.ctx.dog}. There, in the water. Two big black eyes.`); hud.mentor.hide(); let close = false;
  for (let k = 0; k < 1; k += 0.05 / 6) { const x = w.x + (SEAL.x - w.x) * k, z = w.z + (SEAL.z - w.z) * k, land = g.land(x, z), hop = land > -0.25 ? Math.abs(Math.sin(k * 60)) * 0.07 : 0; if (!close && k > 0.42) { close = true; void isle.film.shot(o.narrow ? { eye: [SEAL.x + 3.9, 1.5, SEAL.z - 3.7], look: [SEAL.x, 0.05, SEAL.z - 0.2], s: 2.6 } : { eye: [SEAL.x + 3.2, 1.2, SEAL.z - 2.6], look: [SEAL.x + 0.2, 0.25, SEAL.z + 0.1], s: 2.6 }); } seal.out = Math.min(1, Math.max(0, (land + 0.45) / 0.4)); seal.obj.position.set(x, Math.max(0, land) + hop, z); seal.obj.rotation.y = Math.PI + 0.13; await o.wait(0.05); } hear.thud(); hud.word('uff', new THREE.Vector3(SEAL.x, 1.1, SEAL.z)); await o.wait(0.9);
  await o.say('A seal! She came back!', 'A monk seal. Only a few hundred of them are left in the whole Mediterranean, and one of them has just lain down on our beach, as if she had never been away.'); sfx.badge(); await o.say('Hello. We will not disturb you.', '"Something with big eyes", said my cousin. It was you. We go very quietly now.'); hud.mentor.hide(); isle.pal.free = true; isle.film.release(1.3);
}
