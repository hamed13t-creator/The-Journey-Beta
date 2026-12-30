/** The children's room on a stormy night eleven years ago: two beds, two small children, Grandma with her lamp, and the star ball on its nail. */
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
import { unit, type Box, type V3 } from './light';

const R = ROOMS.children;
export const ROOM: Box = { x0: R.x - R.w / 2 + 0.01, x1: R.x + R.w / 2 - 0.01, y0: 0.005, y1: HOUSE.wall - 0.01, z0: R.z - R.d / 2 + 0.03, z1: R.z + R.d / 2 - 0.01 };
/** Six years old: 1.15 m, the middle of the growth chart (cdc.gov/growthcharts); the cousin is a little older. */
const TALL = { hero: 1.15, cousin: 1.24, mira: 1.62 };
/** Grandma got out of bed: a long night robe, no scarf. */
const NIGHT_MIRA = normLook({ ...MIRA, extra: 'none', bottom: 'skirt', bc: '#C9BFA8' });
/** Dark, but on a phone in daylight one must still see who is there. */
const DARK = 4.3;
const HERO_BED = { x: FURNITURE.bedB.x + 0.8, z: FURNITURE.bedB.z + 0.9 };
/** The cousin sits on top of the blanket, near the edge. */
export const COUSIN_BED = { x: FURNITURE.bedA.x - 0.5, z: FURNITURE.bedA.z + 0.35, y: 0.44 };
export const DOOR = { x: R.x - R.w / 2 + 0.35, z: -1 }, WINDOW = { x: 2.9, y: 1.5, z: -4 };

export class OldRoom extends Place {
  readonly cousin = Actor.person(lookOf('little'), TALL.cousin); readonly mira = Actor.person(NIGHT_MIRA, TALL.mira);
  readonly ball = new StarBall([NAIL.x, NAIL.y, NAIL.z]); readonly beam = new LampBeam('#FFC98A', 0.15); readonly lamp = lanternModel();
  /** The hero has the lamp, and the player lifts it: 0 = at the chest, 1 = close to the ball. */
  lifting = false; high = 0; bright = 0; readonly marble = new THREE.Mesh(new THREE.SphereGeometry(0.022, 14, 10), new THREE.MeshStandardMaterial({ color: '#2F6FB5', roughness: 0.15 }));
  private hemi = new THREE.HemisphereLight('#8FA3CC', '#4A4652', DARK); private moon = new THREE.DirectionalLight('#9DB2D8', 1.1); private warm = new THREE.PointLight('#FFB060', 0, 9, 1.5); private fromBall = new THREE.PointLight('#FFE3B8', 0, 8, 1.2); private halo = glow('#FFC27A', 0.7, 0); private embers = new THREE.PointLight('#FF8A3C', 9, 5.5, 1.4); private at = new THREE.Vector3();
  private out = buildOutside(); private rain = rainAround({ w: 17, d: 4 }); private far = glow('#FFE7B0', 1, 0); private sweep = lightPatch('#BFD4F2', 1.5, 2.4, 0); private up = 0; private holder: 'mira' | 'hero' = 'mira'; private flash = 0; private round = 0; private rays = farRays(); private warmth = 0;
  private readonly solid: Rect[] = [...(['bedA', 'bedB', 'chest'] as const).map((k) => FURNITURE[k]), ...walls()];

  constructor(look: Look) {
    super(normLook({ ...look, body: 'kid', top: 'tee', tc: '#E3DCC8', bottom: 'pants', bc: '#7FA0A8', hat: look.hat === 'hijab' ? 'hijab' : 'none', glasses: 'none' }), { half: { w: 5, d: 4 }, yaw: 0.34, pitch: 0.6, dist: 6.3, y: 0.7, x: [2.1, 3.1], z: [-2.3, -1.4], noDog: true }, TALL.hero);
    const s = this.scene; this.marble.geometry.userData.own = true; this.marble.visible = false;
    this.far.position.set(2, 5.5, -33); this.rays.position.set(-14, 8, 22); this.sweep.position.set(WINDOW.x + 0.35, 0.02, WINDOW.z + 1.75);
    s.add(childrensRoom(), kitchenView(), this.embers, this.marble, this.out.group, this.rain, this.far, this.rays, this.sweep, this.cousin.obj, this.mira.obj, this.lamp, this.halo, this.ball.obj, this.ball.stars, this.beam.group, this.hemi, this.moon, this.warm, this.fromBall);
    s.background = new THREE.Color('#0B1119'); s.fog = new THREE.Fog('#0B1119', 14, 44); this.out.show(0.2, false);
    this.moon.position.set(3.4, 6, -9); this.moon.castShadow = false; this.warm.castShadow = !quality.light; this.warm.shadow.mapSize.set(512, 512); this.warm.shadow.bias = -0.004;
    this.embers.position.set(FURNITURE.stove.x + 1.1, 0.7, FURNITURE.stove.z); this.lamp.scale.setScalar(1.7); this.lamp.visible = false; this.mira.obj.visible = false; this.mira.put(DOOR.x - 0.9, DOOR.z, Math.PI / 2);
    this.hero.put(HERO_BED.x, HERO_BED.z, 0.6); this.cousin.put(COUSIN_BED.x, COUSIN_BED.z, -Math.PI / 2, COUSIN_BED.y); this.cousin.hold('knees'); this.ball.speed = 0.035; this.cut();
  }
  protected solidRects() { return this.solid; }
  protected speed(push: number) { return 0.6 + push * 0.8; }

  /* ---------- the player's hands ---------- */
  /** Upwards lifts the lamp, with the pad and with a finger on the picture; nobody walks in this room. */
  steer(_x: number, y: number) { this.up = y; }
  drag(_dx: number, dy: number) { if (this.lifting) this.high = Math.min(1, Math.max(0, this.high + Math.min(0.03, Math.max(-0.03, dy * 1.4)))); }
  tap() { if (this.lifting) this.high = Math.min(1, this.high + 0.08); }

  /* ---------- Grandma and her lamp ---------- */
  miraCarries() { this.lamp.visible = true; this.mira.obj.visible = true; this.mira.bear(this.lamp, [0, -0.3, 0.1]); }
  /** From her hands into the small ones. */
  handOver() { this.mira.bear(null); this.lamp.scale.setScalar(1.35); this.hero.bear(this.lamp, [0, -0.2, 0.06]); this.holder = 'hero'; }
  lightning() { this.flash = 1; }
  /** The big light far away looks into the window again after so many seconds. */
  lightSoon(seconds: number) { this.round = (10.5 - seconds) % 7; }

  /** The big light is turned off: it finishes its round and does not come back. */
  dark = false; private lastly = 0;
  protected live(dt: number, t: number) {
    this.cousin.update(dt, t); this.mira.update(dt, t); this.rain.material.uniforms.uT.value = t; this.out.drift(t); this.after(t);
    if (this.lifting) this.high = Math.min(1, Math.max(0, this.high + this.up * dt * 0.42)); const arms = this.hero.adult; if (arms) arms.lift = ease(arms.lift, this.high, 7, dt);
    // the lamp in somebody's hands: a soft light all around; close to the ball it meets the mirrors
    const flick = 0.95 + 0.05 * Math.sin(t * 7.3) + 0.03 * Math.sin(t * 17), on = this.lamp.visible ? 1 : 0; this.warmth = ease(this.warmth, on, 3, dt);
    const L = this.lamp.getWorldPosition(this.at), m0 = (this.holder === 'mira' ? this.mira : this.hero).obj.rotation.y; this.warm.position.set(L.x + Math.sin(m0) * 0.4, L.y + 0.14, L.z + Math.cos(m0) * 0.4); this.warm.intensity = this.warmth * 6 * flick;
    this.halo.position.set(L.x, L.y + 0.12, L.z); this.halo.material.opacity = on * 0.6 * flick;
    const near = arms ? arms.lift : this.high, k = Math.max(0, (near - 0.45) / 0.55), m = this.ball.middle, at: V3 = [L.x, L.y + 0.12, L.z], to: V3 = [m[0] - at[0], m[1] - at[1], m[2] - at[2]]; this.bright = ease(this.bright, k * k * (3 - 2 * k), 4, dt);
    this.beam.shine(at, unit(to), ROOM, this.bright * flick * 0.8, Math.hypot(...to)); this.ball.update(dt, at, this.bright, ROOM, this.camera.position);
    this.fromBall.position.set(m[0], m[1] - 0.35, m[2] + 0.2); this.fromBall.intensity = this.bright * 3.2;
    // far away the big light goes round: every seven seconds it looks into the window
    if (this.dark) this.lastly += dt; const PERIOD = 7, before = this.round; this.round = this.dark && this.lastly > PERIOD ? PERIOD : (this.round + dt) % PERIOD; if (this.round < before && !this.dark) this.passes++; const turn = this.round / PERIOD - 0.5;
    // seen from below it seems to slow down where it passes over the house: about two seconds for the whole window
    const swing = Math.PI * 2 * turn - 0.8 * Math.sin(Math.PI * 2 * turn), look = Math.exp(-((swing / 0.17) ** 2)), shines = ease(this.big, this.dark && this.lastly > 2.2 ? 0 : 1, 1.6, dt); this.rays.rotation.set(0.05, Math.PI - 0.29 - swing, 0, 'YXZ'); this.big = shines; this.rays.visible = shines > 0.05;
    this.far.position.x = -14 + 55 * Math.tan(Math.max(-0.6, Math.min(0.6, 0.29 + swing))); this.far.scale.setScalar(13); this.far.material.opacity = look * 0.22 * shines; (this.sweep.material as THREE.MeshBasicMaterial).opacity = 0.1 + look * 0.12 * shines;
    this.flash = Math.max(0, this.flash - dt * 1.5); this.hemi.intensity = ease(this.hemi.intensity, (this.lamp.visible ? 1.7 + this.bright * 0.5 : DARK * 0.8) + look * 1.4 * shines, 3, dt); this.moon.intensity = (this.lamp.visible ? 0.45 : 1) + look * 1.1 * shines + this.flash * 2.4 * (0.6 + 0.4 * Math.sin(this.flash * 40));
  }
  private big = 1; /** How often the big light has looked in. */ passes = 0; /** What the scene itself does on every picture. */ after: (t: number) => void = () => {};
  dispose() { this.ball.dispose(); freeScene(this.scene); }
}
/** The beam of the big light as one sees it from the north side of the house: the tower is behind us in the south-west, the light comes over the roof and runs away towards the mountains, wide and soft like light in rain, gone before it ends. It turns around the tower. */
function farRays(): THREE.Mesh {
  const long = 55, g = new THREE.CylinderGeometry(5.5, 0.9, long, 40, 1, true).translate(0, 28 + long / 2, 0).rotateX(Math.PI / 2); g.userData.own = true;
  return new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying float vAt; varying vec3 vN, vP; void main() { vAt = uv.y; vN = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); vP = p.xyz; gl_Position = projectionMatrix * p; }',
    // where one looks along the skin of the cone there is little light behind it: that makes the edge soft
    fragmentShader: 'varying float vAt; varying vec3 vN, vP; void main() { float deep = abs(dot(normalize(vN), normalize(vP))), far = 1.0 - vAt; gl_FragColor = vec4(vec3(1.0, 0.86, 0.6) * pow(deep, 2.2) * far * smoothstep(1.0, 7.0, -vP.z) * 0.2, 1.0); }',
  }));
}
/** The four walls, as things nobody can walk through. */
function walls(): Rect[] { const t = 0.2; return [{ x: R.x, z: R.z - R.d / 2, w: R.w, d: t }, { x: R.x, z: R.z + R.d / 2, w: R.w, d: t }, { x: R.x - R.w / 2, z: R.z, w: t, d: R.d }, { x: R.x + R.w / 2, z: R.z, w: t, d: R.d }]; }
