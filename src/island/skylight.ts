/** Sun, sky, stars and the evening: every colour of the light on the island follows one number, from day (0) to night (1). */
import * as THREE from 'three';
import { hash } from './kit';
import { skyDome } from './land';

const DAY = 0;
const C = {
  top: ['#5794C4', '#5A5E9E', '#0B1536'], low: ['#CFE6EA', '#F2A671', '#24345F'], glow: ['#FFD9A0', '#FF9450', '#1B2A55'],
  sky: ['#CFE6FF', '#E3B9B4', '#5F7FC4'], ground: ['#8A7F5A', '#6B5548', '#1E2A44'], sun: ['#FFE9C2', '#FF9F5E', '#7FA2FF'],
};
/** The same evening under heavy clouds: grey-blue, no orange. */
const RAIN = { top: '#46525F', low: '#8996A0', glow: '#96A0A6', sky: '#A9B7C6', ground: '#4A4B48', sun: '#C6CFDA' };

export class SkyLight {
  /** Shared by the dome, the haze and the reflections on the water. */
  readonly u = { top: { value: new THREE.Color(C.top[DAY]) }, low: { value: new THREE.Color(C.low[DAY]) }, glow: { value: new THREE.Color(C.glow[DAY]) }, night: { value: 0 } };
  readonly lit = { value: 1 };
  readonly dome: THREE.Mesh;
  readonly sun = new THREE.DirectionalLight('#FFE9C2', 3.1);
  private hemi = new THREE.HemisphereLight('#CFE6FF', '#8A7F5A', 1.55);
  private fire = new THREE.PointLight('#FFB060', 0, 6, 1.6);
  private stars: THREE.Points | null = null;
  private at = new THREE.Vector2(0, 0);
  /** 0 = day, 1 = night. */
  k = 0;
  private grey = 0;

  constructor(private scene: THREE.Scene, wind: { value: number }, light: boolean) {
    scene.fog = new THREE.Fog(C.low[DAY], 30, 60);
    this.dome = skyDome(wind, this.u);
    const s = this.sun; s.position.set(-9, 13, 7); s.castShadow = !light; s.shadow.mapSize.set(2048, 2048); s.shadow.normalBias = 0.03; s.shadow.radius = 2.5; s.shadow.bias = -0.0015;
    Object.assign(s.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 40 });
    scene.add(this.dome, this.hemi, this.fire, s);
  }
  get starry() { return !!this.stars?.visible; }

  /** Set the time of day; `grey` (0..1) draws rain clouds over it. */
  set(k: number, grey = 0) {
    this.k = Math.min(1, Math.max(0, k)); this.grey = grey;
    const mix = (n: keyof typeof C) => { const [a, b, c] = C[n], o = this.k < 0.5 ? new THREE.Color(a).lerp(new THREE.Color(b), this.k * 2) : new THREE.Color(b).lerp(new THREE.Color(c), (this.k - 0.5) * 2); return grey ? o.lerp(new THREE.Color(RAIN[n]).multiplyScalar(1 - this.k * 0.72), grey) : o; };
    this.u.top.value.copy(mix('top')); this.u.low.value.copy(mix('low')); this.u.glow.value.copy(mix('glow'));
    this.u.night.value = this.k; this.lit.value = (1 - 0.8 * this.k ** 1.6) * (1 - grey * 0.45);
    (this.scene.fog as THREE.Fog).color.copy(this.u.low.value);
    this.hemi.color.copy(mix('sky')); this.hemi.groundColor.copy(mix('ground')); this.hemi.intensity = 1.55 - this.k * 0.15 + grey * 0.5;
    this.sun.color.copy(mix('sun')); this.sun.intensity = (3.1 - this.k * 2.6) * (1 - grey * 0.55);
    this.fire.intensity = this.k > 0.6 && this.lit0 ? 6 * (this.k - 0.5) : 0;
    this.place();
    if (this.k > 0.7 && !this.stars) this.stars = this.makeStars();
    if (this.stars) { this.stars.visible = this.k > 0.7 && grey < 0.5; (this.stars.material as THREE.PointsMaterial).opacity = Math.min(1, (this.k - 0.7) * 4) * (1 - grey); }
  }
  get rainy() { return this.grey; }
  private lit0 = false;
  /** Where the campfire burns after dark. */
  fireAt(p: THREE.Vector3 | null) { this.lit0 = !!p; if (p) this.fire.position.copy(p); }

  /** Sharp shadows around what the player looks at: the sun's window follows the camera in steps. True when it moved. */
  follow(x: number, z: number, dist: number): boolean {
    const sx = Math.round(x / 3) * 3, sz = Math.round(z / 3) * 3, w = dist > 26 ? 24 : 14, c = this.sun.shadow.camera;
    if (sx === this.at.x && sz === this.at.y && c.right === w) return false;
    this.at.set(sx, sz); c.left = c.bottom = -w; c.right = c.top = w; c.updateProjectionMatrix(); this.place();
    return true;
  }
  /** A low evening sun makes long shadows. */
  private place() { const k = this.k; this.sun.position.set(this.at.x - 9 - k * 7, 13 - k * 7, this.at.y + 7 + k * 2); this.sun.target.position.set(this.at.x, 0, this.at.y); this.sun.target.updateMatrixWorld(); }
  private makeStars(): THREE.Points {
    const pos: number[] = [];
    for (let i = 0; i < 220; i++) { const a = hash(i * 7 + 1) * Math.PI * 2, e = 0.15 + hash(i * 13 + 2) * 1.2, r = 60; pos.push(Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    const p = new THREE.Points(g, new THREE.PointsMaterial({ color: '#FFFFFF', size: 2, sizeAttenuation: false, fog: false, transparent: true })); p.name = 'stars'; this.scene.add(p);
    return p;
  }
}
