/** The children's room on a stormy night long ago: two beds, two small children, Grandma with her lamp, and the star ball on its nail. */
import * as THREE from 'three';
import { NAIL } from '../house/inside';
import { FURNITURE, HOUSE, ROOMS } from '../house/plan';
import { buildOutside } from '../house/outside';
import { childrensRoom, kitchenView } from '../house/rooms';
import { rainAround } from '../house/weather';
import { lanternModel } from '../house/props';
import { look as quality } from '../island/kit';
import { lookOf } from '../island/mentor';
import { MIRA, normLook, type Look } from '../island/people';
import { Actor } from '../stage/actor';
import { glow, lightPatch } from '../stage/light';
import { Place } from '../stage/place';
import { ease, freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';
import { LampBeam, StarBall } from './ball';
import { aimAt, along, lit, push, slow, swing, type Aim, type Box, type V3 } from './light';

const R = ROOMS.children, STOOL = { x: 4.05, z: -0.72, high: 0.46 };
export const ROOM: Box = { x0: R.x - R.w / 2 + 0.01, x1: R.x + R.w / 2 - 0.01, y0: 0.005, y1: HOUSE.wall - 0.01, z0: R.z - R.d / 2 + 0.03, z1: R.z + R.d / 2 - 0.01 };
/** Six years old: 1.15 m, the middle of the growth chart (cdc.gov/growthcharts); the cousin is a little older. */
const TALL = { hero: 1.15, cousin: 1.24, mira: 1.62 };
/** Grandma got out of bed: a long night robe, no scarf. */
const NIGHT_MIRA = normLook({ ...MIRA, extra: 'none', bottom: 'skirt', bc: '#C9BFA8' });
/** Dark, but on a phone in daylight one must still see who is there. */
const DARK = 4.3;
const HERO_BED = { x: FURNITURE.bedB.x + 0.8, z: FURNITURE.bedB.z + 0.9 };
/** The cousin sits on top of the blanket, near the edge. */
export const COUSIN_BED = { x: FURNITURE.bedA.x - 0.32, z: FURNITURE.bedA.z + 0.35, y: 0.44 };
export const DOOR = { x: R.x - R.w / 2 + 0.35, z: -1 }, WINDOW = { x: 2.9, y: 1.5, z: -4 };
/** What the player's finger does: nothing, turn the lamp, or give the ball a push. */
export type Touching = 'none' | 'lamp' | 'ball';

export class OldRoom extends Place {
  readonly cousin = Actor.person(normLook({ ...lookOf('cousin'), body: 'kid', bottom: 'pants' }), TALL.cousin); readonly mira = Actor.person(NIGHT_MIRA, TALL.mira);
  readonly ball = new StarBall([NAIL.x, NAIL.y, NAIL.z]); readonly beam = new LampBeam('#FFC98A', 0.15); readonly lamp = lanternModel();
  touching: Touching = 'none';
  /** The light of the lamp: 0 = off, 1 = its little door is open and it throws a beam. */
  open = 0; points: Aim = { turn: Math.PI * 1.21, tip: 0.05 }; bright = 0;
  onPush: (speed: number) => void = () => {};
  private hemi = new THREE.HemisphereLight('#8FA3CC', '#4A4652', DARK); private moon = new THREE.DirectionalLight('#9DB2D8', 1.1); private warm = new THREE.PointLight('#FFB060', 0, 9, 1.5); private fromBall = new THREE.PointLight('#FFE3B8', 0, 8, 1.2); private halo = glow('#FFC27A', 0.7, 0); private embers = new THREE.PointLight('#FF8A3C', 9, 5.5, 1.4); private at = new THREE.Vector3();
  private out = buildOutside(); private rain = rainAround({ w: 17, d: 4 }); private far = glow('#FFE7B0', 1, 0); private sweep = lightPatch('#BFD4F2', 1.5, 2.4, 0); private keys = { x: 0, y: 0 }; private carried = false; private flash = 0; private round = 0; private rays = farRays(); private warmth = 0;
  private readonly solid: Rect[] = [...(['bedA', 'bedB', 'chest'] as const).map((k) => FURNITURE[k]), { x: STOOL.x, z: STOOL.z, w: 0.36, d: 0.36 }, ...walls()];

  constructor(look: Look) {
    super(normLook({ ...look, body: 'kid', top: 'tee', tc: '#E3DCC8', bottom: 'pants', bc: '#7FA0A8', hat: look.hat === 'hijab' ? 'hijab' : 'none', glasses: 'none' }), { half: { w: 5, d: 4 }, yaw: 0.34, pitch: 0.6, dist: 6.3, y: 0.7, x: [2.1, 3.1], z: [-2.3, -1.4], noDog: true }, TALL.hero);
    const s = this.scene, stool = new THREE.Group(), oak = new THREE.MeshStandardMaterial({ color: '#7A5B3C', roughness: 0.9 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.16, 0.04, 16), oak); top.position.y = STOOL.high - 0.02; stool.add(top); for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.022, STOOL.high, 6), oak), a = i * 2.09; l.position.set(Math.cos(a) * 0.11, STOOL.high / 2, Math.sin(a) * 0.11); stool.add(l); }
    stool.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.userData.own = true; m.castShadow = true; } }); stool.position.set(STOOL.x, 0, STOOL.z);
    this.far.position.set(-4.2, 9.8, -35.5); this.rays.position.copy(this.far.position); this.sweep.position.set(WINDOW.x + 0.35, 0.02, WINDOW.z + 1.75);
    s.add(childrensRoom(), kitchenView(), this.embers, stool, this.out.group, this.rain, this.far, this.rays, this.sweep, this.cousin.obj, this.mira.obj, this.lamp, this.halo, this.ball.obj, this.ball.stars, this.beam.group, this.hemi, this.moon, this.warm, this.fromBall);
    s.background = new THREE.Color('#0B1119'); s.fog = new THREE.Fog('#0B1119', 14, 44); this.out.show(0.2, false);
    this.moon.position.set(3.4, 6, -9); this.moon.castShadow = false; this.warm.castShadow = !quality.light; this.warm.shadow.mapSize.set(512, 512); this.warm.shadow.bias = -0.004;
    this.embers.position.set(FURNITURE.stove.x + 1.1, 0.7, FURNITURE.stove.z); this.lamp.scale.setScalar(1.7); this.lamp.visible = false; this.mira.obj.visible = false; this.mira.put(DOOR.x - 0.9, DOOR.z, Math.PI / 2);
    this.hero.put(HERO_BED.x, HERO_BED.z, 0.6); this.cousin.put(COUSIN_BED.x, COUSIN_BED.z, -Math.PI / 2, COUSIN_BED.y); this.cousin.hold('sit'); this.cut();
  }
  get lampAt(): V3 { return [STOOL.x, STOOL.high + 0.15, STOOL.z]; }
  /** How well the lamp must point: a wide help for the youngest. */
  ease = 0.15;
  get toBall(): Aim { return aimAt(this.lampAt, this.ball.middle); }
  protected solidRects() { return this.solid; }
  protected speed(push: number) { return 0.6 + push * 0.8; }

  /* ---------- the player's hands ---------- */
  steer(x: number, y: number) { if (this.touching === 'none') super.steer(x, y); else { super.steer(0, 0); this.keys = { x, y }; } }
  drag(dx: number, dy: number) { if (this.touching === 'lamp') this.points = swing(this.points, -dx * 2.6, dy * 2.6); else if (this.touching === 'ball') this.shove(dx * 1.1); }
  /** A tap is a small push too, to the side that was touched. */
  tap(at: THREE.Vector2) { if (this.touching === 'none') super.tap(at); else if (this.touching === 'ball') this.shove(at.x < 0 ? -0.12 : 0.12); }
  private shove(by: number) { this.ball.speed = push(this.ball.speed, by); this.onPush(this.ball.speed); }
  hands(on: Touching) { this.touching = on; this.keys = { x: 0, y: 0 }; }

  /* ---------- Grandma and her lamp ---------- */
  miraCarries() { this.carried = true; this.lamp.visible = true; this.mira.obj.visible = true; this.mira.bear(this.lamp, [0, -0.3, 0.1]); }
  lampDown() { this.carried = false; this.mira.bear(null); this.lamp.rotation.set(0, 0, 0); this.lamp.position.set(STOOL.x, STOOL.high, STOOL.z); }
  readonly stool = STOOL;
  lightning() { this.flash = 1; }
  /** The big light far away looks into the window again after so many seconds. */
  lightSoon(seconds: number) { this.round = 5 - seconds; }

  protected live(dt: number, t: number) {
    this.cousin.update(dt, t); this.mira.update(dt, t); this.rain.material.uniforms.uT.value = t; this.out.drift(t);
    if (this.touching === 'lamp') this.points = swing(this.points, -this.keys.x * dt * 0.7, this.keys.y * dt * 0.7); else if (this.touching === 'ball' && this.keys.x) this.shove(this.keys.x * dt * 0.5);
    // the lamp: a soft light all around, and when its door is open one beam that goes straight
    const flick = 0.95 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17), on = this.lamp.visible ? 1 : 0; this.warmth = ease(this.warmth, on * (1 - this.open * 0.62), 3, dt);
    const L = this.lamp.getWorldPosition(this.at), m0 = this.mira.obj.rotation.y, held = this.carried ? 1 : 0; this.warm.position.set(L.x - 0.12 + held * Math.sin(m0) * 0.45, L.y + 0.42 - held * 0.3, L.z + 0.1 + held * Math.cos(m0) * 0.45); this.warm.intensity = this.warmth * (9 - held * 3) * flick;          // in her hand it hangs in front of her, not in her face
    this.halo.position.set(L.x, L.y + 0.15, L.z); this.halo.material.opacity = on * 0.6 * flick;
    const hit = this.open * lit(this.points, this.toBall, this.ease); this.bright = ease(this.bright, hit, 9, dt); const m = this.ball.middle, at = this.lampAt, far = Math.hypot(m[0] - at[0], m[1] - at[1], m[2] - at[2]);
    this.beam.shine(at, along(this.points), ROOM, this.open * flick, hit > 0.5 ? far : undefined);
    this.ball.speed = slow(this.ball.speed, dt); this.ball.update(dt, at, this.bright, ROOM, this.camera.position);
    this.fromBall.position.set(m[0], m[1] - 0.35, m[2] + 0.2); this.fromBall.intensity = this.bright * 3.2;
    // far away the big light goes round: once in ten seconds it looks into the window
    this.round = (this.round + dt) % 10; const turn = this.round / 10; this.rays.rotation.y = 0.22 + (turn - 0.5) * Math.PI * 2; const look = Math.max(0, Math.cos((turn - 0.5) * Math.PI * 2)) ** 24; this.far.scale.setScalar(2.2 + look * 9); this.far.material.opacity = 0.35 + look * 0.65; (this.sweep.material as THREE.MeshBasicMaterial).opacity = 0.16 + look * 0.4;
    this.flash = Math.max(0, this.flash - dt * 1.5); this.hemi.intensity = ease(this.hemi.intensity, this.lamp.visible ? 1.35 + this.bright * 0.5 : DARK, 1.2, dt); this.moon.intensity = (this.lamp.visible ? 0.35 : 1.1) + this.flash * 2.4 * (0.6 + 0.4 * Math.sin(this.flash * 40));
  }
  dispose() { this.ball.dispose(); freeScene(this.scene); }
}
/** The two beams of the big light, seen from far away: bright at the lamp, soft at the sides, gone at their ends. They turn around the tower. */
function farRays(): THREE.Mesh {
  const long = 26, wide = 2.4, at: number[] = [], uv: number[] = [];
  for (const s of [1, -1]) for (const [x, y] of [[1, 0], [0, 1]]) { at.push(0, 0, 0, -x * wide, -y * wide, s * long, x * wide, y * wide, s * long); uv.push(0, 0, 1, -1, 1, 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.userData.own = true;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'varying vec2 vAt; void main() { float side = clamp(1.0 - abs(vAt.y) / max(vAt.x, 0.001), 0.0, 1.0), far = 1.0 - vAt.x; gl_FragColor = vec4(vec3(1.0, 0.86, 0.58) * far * far * side * 0.42, 1.0); }',
  }));
}
/** The four walls, as things nobody can walk through. */
function walls(): Rect[] { const t = 0.2; return [{ x: R.x, z: R.z - R.d / 2, w: R.w, d: t }, { x: R.x, z: R.z + R.d / 2, w: R.w, d: t }, { x: R.x - R.w / 2, z: R.z, w: t, d: R.d }, { x: R.x + R.w / 2, z: R.z, w: t, d: R.d }]; }
