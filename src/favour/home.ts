/** The kitchen at home, on the evening before the journey: a low lamp over the table, a pot on the stove, and a window to the sea. */
import * as THREE from 'three';
import { BOX, CYL, M, RB, SPH, add, bake, grp, look as quality } from '../island/kit';
import { lookOf } from '../island/mentor';
import { MIRA, TAMO, type Look } from '../island/people';
import { bowlModel, kettleModel, potModel } from '../house/props';
import { tableModel } from '../house/rooms';
import { Flames } from '../house/weather';
import { Actor } from '../stage/actor';
import { glow, softRound } from '../stage/light';
import { Mason, type Paint } from '../stage/mason';
import { Place } from '../stage/place';
import { ease, freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';

const X = 2.9, N = -2.3, S = 2.5, TOP = 2.6, WIN = { x0: -1.85, x1: -0.75, y0: 0.92, y1: 2.05 };
export const TABLE = { x: -0.1, z: 0.5, w: 1.5, d: 0.85, y: 0.76 }, STOVE = { x: 1.65, z: -1.88, w: 1.3, d: 0.72 };
/** Where everybody has their bowl, and where the one who sits there has their feet. */
export const SEATS = { tamo: { x: -0.94, z: 0.5, turn: Math.PI / 2, bowl: [-0.55, 0.5] }, cousin: { x: -0.42, z: 0.0, turn: 0, bowl: [-0.42, 0.3] }, mira: { x: 0.3, z: 0.0, turn: 0, bowl: [0.3, 0.3] }, hero: { x: 0.76, z: 0.5, turn: -Math.PI / 2, bowl: [0.4, 0.56] } } as const;
export type Seat = keyof typeof SEATS;
export const AT_WINDOW = { x: -0.98, z: -1.82 }, AT_STOVE = { x: 1.62, z: -1.22 };

export class HomeKitchen extends Place {
  readonly tamo = Actor.person(TAMO, 1.74); readonly mira = Actor.person(MIRA, 1.62); readonly cousin = Actor.person(lookOf('cousin'), 1.7);
  readonly bowls = {} as Record<Seat, THREE.Group>; readonly bread = grp(); after: (t: number) => void = () => {};
  private lamp = new THREE.PointLight('#FFC27E', 15, 9, 1.5); private glowing = glow('#FFD9A0', 1.1, 0.55); private fire = new THREE.PointLight('#FF8A40', 3, 4, 1.6); private flames = new Flames(0.42, 0.26); private steam: THREE.Sprite[] = [];
  private readonly solid: Rect[] = [{ x: TABLE.x, z: TABLE.z, w: TABLE.w, d: TABLE.d }, { x: -0.06, z: -0.28, w: 1.5, d: 0.3 }, { x: -1.3, z: 0.5, w: 0.44, d: 0.46 }, { x: 1.12, z: 0.5, w: 0.36, d: 0.36 }, { x: STOVE.x, z: STOVE.z, w: STOVE.w, d: STOVE.d }, { x: -2.6, z: -0.6, w: 0.5, d: 1.7 }, { x: 0, z: N, w: 6, d: 0.2 }, { x: 0, z: S, w: 6, d: 0.2 }, { x: -X, z: 0, w: 0.2, d: 5 }, { x: X, z: 0, w: 0.2, d: 5 }];

  constructor(look: Look) {
    super(look, { half: { w: X, d: S }, yaw: 0.1, pitch: 0.33, dist: 6.2, y: 0.95, x: [-0.4, 0.6], z: [-0.7, 0.3], noDog: true });
    const s = this.scene, m = new Mason(), WALL: Paint = { tint: '#EBD8AE', shade: 0.16 };
    for (let z = N, k = 0; z < S - 0.01; z += 0.26, k++) m.box('wood', -X, -0.03, z, X, 0, Math.min(S, z + 0.252), { tint: ['#C9A47A', '#BE986E', '#D0AC82', '#C49E74'][k % 4] });
    for (const [a, b, c, d] of [[-X, WIN.x0, 0, TOP], [WIN.x1, X, 0, TOP], [WIN.x0, WIN.x1, 0, WIN.y0], [WIN.x0, WIN.x1, WIN.y1, TOP]]) m.box('plaster', a, c, N - 0.14, b, d, N, { ...WALL, skip: 'nud' });
    m.box('plaster', -X - 0.1, 0, N, -X, TOP, S, { ...WALL, skip: 'wud' }).box('plaster', X, 0, N, X + 0.1, TOP, S, { ...WALL, skip: 'eud' });
    for (const x of [-1.9, 0.1, 2.1]) m.box('wood', x - 0.08, TOP - 0.18, N, x + 0.08, TOP, -0.9, { grain: 'dark', skip: 'un' });
    m.box('wood', WIN.x0 - 0.1, WIN.y0 - 0.06, N - 0.02, WIN.x1 + 0.1, WIN.y0, N + 0.16, { grain: 'dark' }).box('wood', WIN.x0 - 0.09, WIN.y1, N - 0.02, WIN.x1 + 0.09, WIN.y1 + 0.1, N + 0.04, { grain: 'dark' });
    for (const x of [WIN.x0, (WIN.x0 + WIN.x1) / 2, WIN.x1]) m.box('wood', x - 0.03, WIN.y0, N - 0.03, x + 0.03, WIN.y1, N + 0.03, { grain: 'dark' }); m.box('wood', WIN.x0, 1.62, N - 0.02, WIN.x1, 1.66, N + 0.02, { grain: 'dark' });
    // the stove: a brick hearth with an iron plate, and a fire behind a small door
    const t = STOVE, x0 = t.x - t.w / 2, x1 = t.x + t.w / 2, z0 = t.z - t.d / 2, z1 = t.z + t.d / 2; m.box('brick', x0, 0, z0, t.x - 0.26, 0.78, z1).box('brick', t.x + 0.26, 0, z0, x1, 0.78, z1).box('brick', t.x - 0.26, 0, z0, t.x + 0.26, 0.22, z1).box('brick', t.x - 0.26, 0.6, z0, t.x + 0.26, 0.78, z1).box('plaster', t.x - 0.26, 0.22, z0, t.x + 0.26, 0.6, z0 + 0.2, { tint: '#1B1512' }).box('plaster', x0 - 0.03, 0.78, z0, x1 + 0.03, 0.82, z1 + 0.03, { tint: '#3A3B3E' }).box('brick', x1 - 0.42, 0.82, z0, x1, TOP, z0 + 0.36);
    // the bench at the wall side of the table, Adam's chair, the stool, and the dresser with the plates
    m.block('wood', -0.06, 0.4, -0.28, 1.5, 0.05, 0.3).block('wood', -0.68, 0, -0.28, 0.06, 0.4, 0.26, { grain: 'dark' }).block('wood', 0.56, 0, -0.28, 0.06, 0.4, 0.26, { grain: 'dark' });
    m.block('wood', -1.3, 0.4, 0.5, 0.44, 0.05, 0.44); for (const a of [-0.19, 0.19]) for (const b of [-0.19, 0.19]) m.block('wood', -1.3 + a, 0, 0.5 + b, 0.05, a < 0 ? 0.98 : 0.4, 0.05, { grain: 'dark' }); for (const y of [0.6, 0.84]) m.block('wood', -1.49, y, 0.5, 0.03, 0.1, 0.4);
    m.block('wood', 1.12, 0.4, 0.5, 0.36, 0.05, 0.36); for (const a of [-0.13, 0.13]) for (const b of [-0.13, 0.13]) m.block('wood', 1.12 + a, 0, 0.5 + b, 0.05, 0.4, 0.05, { grain: 'dark' });
    m.block('wood', -2.62, 0, -0.6, 0.5, 0.86, 1.7, { grain: 'dark' }).block('wood', -2.62, 0.86, -0.6, 0.54, 0.04, 1.76); for (const y of [1.3, 1.68]) m.block('wood', -2.76, y, -0.6, 0.24, 0.035, 1.6); for (const z of [-1.4, 0.2]) m.block('wood', -2.76, 0.9, z, 0.24, 1.1, 0.04, { grain: 'dark' });
    const small = grp(), blue = M('#3F6F78', { roughness: 0.4 }), white = M('#E6E0CF', { roughness: 0.4 }), dark = M('#5E4530');
    for (let i = 0; i < 6; i++) { const p = add(CYL(0.11, 0.1, 0.014, 18), i % 2 ? white : blue, -2.84, 1.44, -1.2 + i * 0.24, small); p.rotation.z = Math.PI / 2 - 0.16; } for (let i = 0; i < 5; i++) add(CYL(0.042, 0.034, 0.085, 12), i % 3 ? white : M('#B5603F'), -2.74, 1.76, -1.15 + i * 0.27, small);
    add(CYL(0.075, 0.085, 0.2, 14), M('#A9774C'), -2.62, 1.0, -1.1, small); add(CYL(0.06, 0.075, 0.15, 14), M('#C4A05E'), -2.66, 0.975, -0.86, small); for (let i = 0; i < 5; i++) { const l = add(SPH(0.05, 8, 6), M(i % 2 ? '#5F7F48' : '#76924F'), -1.7 + Math.cos(i * 1.4) * 0.06, 1.11 + (i % 3) * 0.05, N + 0.09 + Math.sin(i * 1.4) * 0.03, small); l.scale.y = 1.4; } add(CYL(0.06, 0.045, 0.1, 12), M('#B5603F'), -1.7, 0.97, N + 0.09, small);
    // the old clock, two pictures of the sea, pans over the stove, and the radio that Adam builds
    add(CYL(0.15, 0.15, 0.05, 24), dark, 0.42, 1.95, N + 0.03, small).rotation.x = Math.PI / 2; add(CYL(0.125, 0.125, 0.052, 24), white, 0.42, 1.95, N + 0.033, small).rotation.x = Math.PI / 2; add(BOX(0.012, 0.08, 0.004), M('#241C18'), 0.42, 1.985, N + 0.062, small); add(BOX(0.075, 0.01, 0.004), M('#241C18'), 0.45, 1.95, N + 0.062, small);
    for (const [x, y, w, c] of [[-2.35, 1.6, 0.34, '#5E8296'], [0.36, 1.4, 0.3, '#7A8F6E']] as const) { add(BOX(w, 0.26, 0.02), dark, x, y, N + 0.012, small); add(BOX(w - 0.05, 0.21, 0.022), M('#DFD0A6'), x, y, N + 0.014, small); add(BOX(w - 0.05, 0.1, 0.024), M(c), x, y - 0.055, N + 0.015, small); }
    for (const [x, c] of [[1.2, '#9A6242'], [1.5, '#4B4C50'], [1.78, '#9A6242']] as const) { const p = add(CYL(0.12, 0.11, 0.05, 18), M(c, { roughness: 0.4, metalness: 0.3 }), x, 1.62, N + 0.05, small); p.rotation.x = Math.PI / 2; add(BOX(0.02, 0.2, 0.015), M('#4B4C50'), x, 1.8, N + 0.05, small); }
    add(RB(0.34, 0.24, 0.2, 0.015), M('#8A6238'), -2.6, 1.02, -0.25, small); add(CYL(0.06, 0.06, 0.01, 18), M('#C9B283'), -2.49, 1.05, -0.3, small).rotation.z = Math.PI / 2; add(CYL(0.02, 0.02, 0.02, 10), M('#2B2523'), -2.485, 0.97, -0.18, small).rotation.z = Math.PI / 2;
    for (let i = 0; i < 6; i++) { const b = add(SPH(0.05, 8, 6), M(['#7C7A45', '#8D8552'][i % 2]), 0.72 + i * 0.05, 2.18 - (i % 2) * 0.05, N + 0.12, small); b.scale.set(1, 3, 1); }
    // the lamp over the table: an enamel shade on a chain
    add(CYL(0.006, 0.006, 0.55, 5), dark, TABLE.x, 2.35, TABLE.z, small); add(CYL(0.05, 0.24, 0.13, 20, true), M('#4E7F6A', { roughness: 0.35, side: THREE.DoubleSide }), TABLE.x, 2.02, TABLE.z, small); bake(small);
    const bulb = new THREE.Mesh(SPH(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: '#FFE2AE', toneMapped: false })); bulb.position.set(TABLE.x, 1.96, TABLE.z);
    // bread on its board
    add(RB(0.34, 0.02, 0.2, 0.008), M('#8A6A48'), 0, 0.01, 0, this.bread); const loaf = add(SPH(0.09, 14, 10), M('#B9793F'), -0.04, 0.07, 0, this.bread); loaf.scale.set(1.3, 0.75, 0.9); add(CYL(0.062, 0.062, 0.018, 16), M('#E6CFA0'), 0.12, 0.03, 0.02, this.bread); this.bread.position.set(-0.06, TABLE.y, 0.62);
    const table = tableModel(); table.position.set(TABLE.x, 0, TABLE.z); const pot = potModel('stewpot').obj; pot.position.set(t.x - 0.04, 0.82, t.z + 0.12); pot.scale.setScalar(1.15); const soup = new THREE.Mesh(CYL(0.15, 0.15, 0.01, 20), M('#8A5630', { roughness: 0.5 })); soup.position.set(t.x - 0.04, 0.96, t.z + 0.12); const kettle = kettleModel(); kettle.position.set(t.x + 0.4, 0.82, t.z + 0.05);
    for (const k of Object.keys(SEATS) as Seat[]) { const b = (this.bowls[k] = bowlModel()); b.visible = false; s.add(b); }
    // dusk over the sea behind the window
    const sky = new THREE.Mesh(new THREE.PlaneGeometry(16, 7), new THREE.MeshBasicMaterial({ map: dusk(), fog: false })); sky.position.set(-1.3, 1.7, N - 5); sky.geometry.userData.own = true;
    this.flames.mesh.position.set(t.x, 0.23, z1 - 0.14); this.flames.power = 0.7; this.fire.position.set(t.x, 0.5, z1 + 0.35); this.lamp.position.set(TABLE.x, 1.9, TABLE.z); this.lamp.castShadow = !quality.light; this.lamp.shadow.mapSize.set(1024, 1024); this.lamp.shadow.bias = -0.003; this.lamp.shadow.normalBias = 0.03; this.glowing.position.copy(bulb.position);
    for (let i = 0; i < 4; i++) { const p = new THREE.Sprite(new THREE.SpriteMaterial({ map: softRound(), color: '#E9E4DA', transparent: true, opacity: 0, depthWrite: false })); this.steam.push(p); s.add(p); }
    const front = new THREE.DirectionalLight('#FFD9A8', 0.75), blue2 = new THREE.PointLight('#7FA0D8', 5, 4.5, 1.4); front.position.set(1.5, 3, 5); blue2.position.set(-1.3, 1.6, N + 0.5);
    s.add(m.build(), small, bulb, table, pot, soup, kettle, this.bread, sky, this.flames.mesh, this.lamp, this.glowing, this.fire, front, blue2, new THREE.HemisphereLight('#B9B6C9', '#6E563E', 1.25), this.tamo.obj, this.mira.obj, this.cousin.obj); s.background = new THREE.Color('#1A1512');
    this.tamo.put(AT_WINDOW.x, AT_WINDOW.z, Math.PI); this.mira.put(AT_STOVE.x, AT_STOVE.z, Math.PI); this.mira.hold('stir'); this.sit('cousin'); this.hero.put(1.9, 1.5, -2.4); this.cut();
  }
  who(k: Seat): Actor { return k === 'hero' ? this.hero : this[k]; }
  sit(k: Seat) { const q = SEATS[k], a = this.who(k); a.put(q.x, q.z, q.turn); a.hold('table'); }
  /** The bowl stands on the table in front of whoever eats from it. */
  serve(k: Seat) { const b = this.bowls[k]; this.scene.attach(b); b.visible = true; b.rotation.set(0, 0, 0); b.position.set(SEATS[k].bowl[0], TABLE.y, SEATS[k].bowl[1]); }
  protected solidRects() { return this.solid; }
  carries = false; protected loaded() { return this.carries; }
  protected live(dt: number, t: number) {
    for (const a of [this.tamo, this.mira, this.cousin]) a.update(dt, t); this.flames.update(t); const f = 0.92 + 0.08 * Math.sin(t * 9) * Math.sin(t * 5.3); this.fire.intensity = 3 * f; this.lamp.intensity = ease(this.lamp.intensity, 15, 2, dt);
    this.steam.forEach((p, i) => { const k = (t * 0.28 + i / 4) % 1; p.position.set(STOVE.x - 0.04 + Math.sin(t + i * 2) * 0.05, 1.02 + k * 0.75, STOVE.z + 0.12); p.scale.setScalar(0.14 + k * 0.34); p.material.opacity = 0.2 * Math.sin(k * Math.PI); }); this.after(t);
  }
  dispose() { freeScene(this.scene); }
}
let DUSK: THREE.Texture | null = null;
/** The last light over the sea, and no light in it. */
function dusk(): THREE.Texture {
  if (DUSK) return DUSK; const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d')!, s = g.createLinearGradient(0, 0, 0, 78); s.addColorStop(0, '#26344f'); s.addColorStop(0.6, '#5b6580'); s.addColorStop(1, '#c98f6c'); g.fillStyle = s; g.fillRect(0, 0, 256, 78);
  const w = g.createLinearGradient(0, 78, 0, 128); w.addColorStop(0, '#7f7480'); w.addColorStop(1, '#1f2b3d'); g.fillStyle = w; g.fillRect(0, 78, 256, 50); g.fillStyle = 'rgba(230,170,130,.25)'; for (let i = 0; i < 40; i++) g.fillRect(100 + ((i * 53) % 70), 80 + i, 8 + ((i * 31) % 20), 1);
  DUSK = new THREE.CanvasTexture(c); DUSK.colorSpace = THREE.SRGBColorSpace; return DUSK;
}
