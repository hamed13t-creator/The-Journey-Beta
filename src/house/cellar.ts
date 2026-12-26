/** The room under the kitchen: stone walls, a desk, a shelf with what was looked for, a board full of strings, and a black door in the north wall. */
import * as THREE from 'three';
import { bake, grp, M, RB, SPH, BOX, add, look as quality } from '../island/kit';
import type { Look } from '../island/people';
import { Mason, type Paint } from '../stage/mason';
import { Place } from '../stage/place';
import { beam, lightPatch } from '../stage/light';
import { carvedSign } from '../stage/sign';
import { ease, freeScene } from '../stage/stage';
import { BOARD, CELLAR, DOOR, FOOT, STAIRS, STORE, cellarSolids } from './cellarplan';
import { Lamp } from './lamp';

const W = CELLAR.w / 2, D = CELLAR.d / 2, H = CELLAR.wall, DARK: Paint = { grain: 'dark' };
const chance = (n: number) => { const s = Math.sin(n * 91.7 + 13.1) * 43758.5453; return s - Math.floor(s); };
const spot = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => new THREE.Matrix4().makeScale(sx, sy, sz).setPosition(x, y, z);
const TUBE = new THREE.CylinderGeometry(1, 1, 1, 14), BALL = new THREE.SphereGeometry(1, 12, 8), KEG = keg();

/** A barrel, one metre high and wide. */
function keg(): THREE.BufferGeometry { return new THREE.LatheGeometry([[0, 0], [0.38, 0], [0.45, 0.2], [0.5, 0.5], [0.45, 0.8], [0.38, 1], [0.36, 0.96], [0, 0.96]].map(([x, y]) => new THREE.Vector2(x, y)), 18); }

function build(): THREE.Group {
  const m = new Mason(), STONE: Paint = { tint: '#A79D8E', shade: 0.4 };
  m.box('rock', -W - 0.3, -0.1, -D - 0.3, W + 0.2, 0, D + 0.2, { tint: '#83796B', skip: 'nsewd' });
  // the walls behind; those towards us are only a low edge
  const x0 = DOOR.x - DOOR.w / 2, x1 = DOOR.x + DOOR.w / 2;
  m.box('stone', -W - 0.3, 0, -D - 0.3, x0, H, -D, STONE).box('stone', x1, 0, -D - 0.3, W + 0.2, H, -D, STONE).box('stone', x0, DOOR.h, -D - 0.3, x1, H, -D, STONE).box('stone', -W - 0.3, 0, -D, -W, H, D + 0.2, STONE);
  m.box('stone', W, 0, -D, W + 0.2, 0.3, D + 0.2, STONE).box('stone', -W, 0, D, W, 0.3, D + 0.2, STONE);
  for (const [x, w] of [[x0 - 0.12, 0.26], [x1 + 0.12, 0.26]] as const) m.block('rock', x, 0, -D + 0.02, w, DOOR.h, 0.2, { tint: '#8C8274' }); m.block('rock', DOOR.x, DOOR.h, -D + 0.02, DOOR.w + 0.52, 0.24, 0.22, { tint: '#978C7D' });
  // the beams of the kitchen floor, cut away where we look in
  for (const x of [-2.1, -0.9, 0.3, 1.5]) m.box('wood', x - 0.08, H - 0.16, -D, x + 0.08, H, -D + 0.75, DARK);
  // the steps
  const n = 8; for (let i = 0; i < n; i++) { const y = ((i + 1) / n) * H, z = STAIRS.z + STAIRS.d / 2 - (i + 0.5) * (STAIRS.d / n); m.block('wood', STAIRS.x, y - 0.05, z, STAIRS.w - 0.1, 0.05, STAIRS.d / n + 0.05, { grain: i % 2 ? 'light' : 'dark' }); }
  for (const x of [-1, 1]) m.beam(STAIRS.x + x * (STAIRS.w / 2 - 0.04), 0.05, STAIRS.z + STAIRS.d / 2 + 0.04, STAIRS.x + x * (STAIRS.w / 2 - 0.04), H, STAIRS.z - STAIRS.d / 2, 0.07, 0.22);
  // the shelf, with tins that nobody needs any more
  const s = STORE.shelf; for (const x of [-s.w / 2, s.w / 2]) m.block('wood', s.x + x, 0, s.z, 0.06, 1.7, s.d, DARK); for (const y of [0.15, 0.6, 1.12, 1.68]) m.block('wood', s.x, y, s.z, s.w, 0.045, s.d, DARK);
  for (let i = 0; i < 4; i++) { m.shape(TUBE, i % 2 ? '#8F8E86' : '#A0764E', spot(s.x - 0.36 + i * 0.22, 0.29, s.z, 0.075, 0.2, 0.075)); }
  // the desk with an oil lamp and papers
  const d = STORE.desk; m.block('wood', d.x, 0.7, d.z, d.w, 0.06, d.d); for (const z of [-1, 1]) m.block('wood', d.x, 0, d.z + z * (d.d / 2 - 0.15), d.w - 0.1, 0.7, 0.24, DARK); for (const [x, z, t] of [[0, -0.1, 0.2], [0.12, 0.05, -0.4]] as const) { m.frame(new THREE.Matrix4().makeRotationY(t).setPosition(d.x + x, 0.765, d.z + z)); m.block('plaster', 0, 0, 0, 0.22, 0.004, 0.3, { tint: '#E4D8B4' }); m.frame(null); }
  m.shape(TUBE, '#A98A4A', spot(d.x + 0.1, 0.8, d.z - 0.45, 0.06, 0.08, 0.06)); m.shape(TUBE, '#D9E3DC', spot(d.x + 0.1, 0.92, d.z - 0.45, 0.035, 0.16, 0.035)); m.block('wood', d.x - 0.05, 0.76, d.z + 0.38, 0.3, 0.13, 0.24); for (let i = 0; i < 4; i++) m.shape(BALL, '#D9DCD2', spot(d.x - 0.13 + (i % 2) * 0.15, 0.91, d.z + 0.33 + (i > 1 ? 0.1 : 0), 0.045, 0.045, 0.045));
  // barrels, a crate with straw, onions on a string, a broken jug
  for (const [b, k] of [[STORE.barrel, 0.88]] as const) { m.shape(KEG, '#7A5C3E', spot(b.x, 0, b.z, b.w, k, b.d)); for (const y of [0.2, 0.78]) m.shape(TUBE, '#45423E', spot(b.x, y * k, b.z, b.w * 0.462, 0.045, b.d * 0.462)); }
  const c = STORE.crate; for (const z of [-1, 1]) for (const y of [0.04, 0.2]) m.block('wood', c.x, y, c.z + z * (c.d / 2 - 0.02), c.w, 0.12, 0.03); for (const x of [-1, 1]) m.block('wood', c.x + x * (c.w / 2 - 0.02), 0, c.z, 0.04, 0.36, c.d - 0.04, DARK); m.block('plaster', c.x, 0.05, c.z, c.w - 0.06, 0.16, c.d - 0.08, { tint: '#9C8450' });
  for (let i = 0; i < 9; i++) m.shape(BALL, i % 3 ? '#B07A3C' : '#8C3F3A', spot(-W + 0.1, 1.72 - i * 0.075, -1.45 + (i % 2) * 0.07, 0.05, 0.045, 0.05));
  for (let i = 0; i < 22; i++) m.shape(BALL, '#6F6557', spot((chance(i) - 0.5) * 4.6, 0.005, (chance(i + 40) - 0.5) * 3.4, 0.03 + chance(i + 7) * 0.04, 0.012, 0.03));
  return m.build();
}

/** Heavy black boards without a handle, and the sign that somebody cut into them. */
function lockedDoor(): THREE.Group {
  const g = grp(DOOR.x, 0, DOOR.z - 0.1), iron = M('#38373A', { roughness: 0.5 });
  for (let i = 0; i < 5; i++) add(RB(DOOR.w / 5 - 0.006, DOOR.h, 0.09, 0.012), M(i % 2 ? '#2E2824' : '#27211E'), -DOOR.w / 2 + (i + 0.5) * (DOOR.w / 5), DOOR.h / 2, 0, g);
  for (const y of [0.24, DOOR.h - 0.2]) { add(RB(DOOR.w, 0.1, 0.02, 0.005), iron, 0, y, 0.053, g); for (let i = 0; i < 5; i++) add(SPH(0.018, 8, 6), iron, -DOOR.w / 2 + (i + 0.5) * (DOOR.w / 5), y, 0.066, g); }
  bake(g);
  const s = carvedSign(); s.scale.setScalar(0.52); s.position.set(-0.03, 1.17, 0.052); g.add(s); return g;
}
/** The four books of the list, side by side. */
function books(): THREE.Group { const g = grp(STORE.shelf.x - 0.15, 1.165, STORE.shelf.z); ['#8A4B2A', '#4B6B3A', '#39465C', '#7A3B2E'].forEach((c, i) => { add(BOX(0.05, 0.25 - i * 0.012, 0.19), M(c), -0.12 + i * 0.075, 0.125, 0, g); add(BOX(0.042, 0.235 - i * 0.012, 0.192), M('#EADFC2'), -0.12 + i * 0.075, 0.125, -0.004, g); }); return bake(g) as THREE.Group; }
/** Black iron, and the same sign as on the door. */
export function ironBox(): THREE.Group {
  const g = grp(), iron = M('#3E444A', { roughness: 0.5 }); add(RB(0.34, 0.2, 0.22, 0.015), iron, 0, 0.1, 0, g); for (const x of [-0.13, 0.13]) add(BOX(0.03, 0.212, 0.232), M('#6A727A'), x, 0.1, 0, g); bake(g); const s = carvedSign(); s.scale.setScalar(0.13); s.position.set(0, 0.1, 0.112); g.add(s); return g;
}
/** Twenty years of thinking on one board: strings, dates, drawings, and in the middle half a map. */
function board(): THREE.Mesh {
  const c = document.createElement('canvas'); c.width = 704; c.height = 550; const g = c.getContext('2d')!; g.fillStyle = '#9A7650'; g.fillRect(0, 0, 704, 550); for (let i = 0; i < 1500; i++) { g.fillStyle = i % 2 ? '#8A6844' : '#A98560'; g.fillRect(chance(i) * 704, chance(i + 0.5) * 550, 3, 3); }
  const paper = (x: number, y: number, w: number, h: number, a: number, f: () => void) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#EFE3C2'; g.fillRect(-w / 2, -h / 2, w, h); g.strokeStyle = '#4a3a2a'; g.lineWidth = 3; f(); g.restore(); };
  // the map: the south of the island, and a torn edge where the north should be
  g.fillStyle = '#EFE3C2'; g.beginPath(); g.moveTo(210, 250); for (let i = 0; i <= 14; i++) g.lineTo(210 + i * 21, 236 + chance(i * 3) * 34); g.lineTo(504, 480); g.lineTo(210, 480); g.closePath(); g.fill(); g.strokeStyle = '#4a3a2a'; g.lineWidth = 5; g.beginPath(); g.moveTo(246, 262); g.bezierCurveTo(226, 340, 262, 430, 330, 440); g.bezierCurveTo(360, 404, 384, 448, 440, 430); g.bezierCurveTo(488, 380, 470, 300, 476, 266); g.stroke();
  g.fillStyle = '#8A3B2E'; g.fillRect(316, 372, 20, 16); g.beginPath(); g.moveTo(310, 372); g.lineTo(326, 358); g.lineTo(342, 372); g.fill(); g.strokeStyle = '#3F7FA6'; g.beginPath(); g.arc(352, 340, 8, 0, 7); g.stroke(); g.fillStyle = '#4E7A45'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(424 + (i % 3) * 16, 320 + (i > 2 ? 18 : 0), 7, 0, 7); g.fill(); } g.fillStyle = '#4a3a2a'; g.fillRect(268, 398, 8, 26);
  const wavy = (y: number) => { g.beginPath(); for (let i = -40; i <= 40; i += 5) g.lineTo(i, y + Math.sin(i / 6) * 5); g.stroke(); };
  paper(110, 110, 150, 120, -0.06, () => { g.beginPath(); g.arc(0, 0, 44, 0, 7); g.stroke(); for (const y of [-14, 0, 14]) wavy(y); }); paper(590, 120, 150, 120, 0.05, () => { g.beginPath(); g.moveTo(-50, 30); g.lineTo(-30, -20); g.lineTo(0, 24); g.lineTo(24, -36); g.lineTo(54, 30); g.stroke(); }); paper(108, 400, 130, 160, 0.04, () => { for (let i = 0; i < 7; i++) { g.beginPath(); g.moveTo(-50, -60 + i * 19); g.lineTo(20 + chance(i) * 30, -60 + i * 19); g.stroke(); } }); paper(600, 390, 130, 160, -0.05, () => { g.strokeRect(-28, -54, 56, 108); g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); }); paper(350, 90, 170, 90, 0.02, () => { g.fillStyle = '#4a3a2a'; g.font = 'italic 34px Georgia, serif'; g.textAlign = 'center'; g.fillText('20 years', 0, 12); });
  g.strokeStyle = '#B5362A'; g.lineWidth = 3; g.beginPath(); for (const [a, b] of [[[110, 70], [350, 60]], [[350, 60], [590, 78]], [[110, 160], [326, 366]], [[590, 160], [352, 340]], [[600, 330], [440, 320]], [[108, 340], [272, 398]]]) { g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const q = new THREE.PlaneGeometry(BOARD.w, BOARD.h); q.userData.own = true; const o = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: t, roughness: 1 })); o.position.set(BOARD.x, BOARD.y, -D + 0.03); return o;
}

export class Cellar extends Place {
  readonly books = books(); readonly box = ironBox();
  private lamp: Lamp; private door = lockedDoor(); private shaking = 0; private dust: THREE.Mesh;
  constructor(look: Look, day = false) {
    super(look, { half: { w: W, d: D }, yaw: 0.3, pitch: 0.55, dist: 6.6, y: 1.08, x: [-1.1, 1.0], z: [-0.7, 0.8] });
    const s = this.scene; s.background = new THREE.Color('#0A0806'); s.fog = new THREE.Fog('#0A0806', 9, 20);
    s.add(build(), this.door, new THREE.HemisphereLight('#98A0B8', '#5A4836', 2.6)); this.lamp = new Lamp(s, this.hero, 11, 9);
    this.box.position.set(STORE.shelf.x + 0.2, 0.645, STORE.shelf.z); s.add(this.books, this.box, board());
    // the light of the kitchen (or of the day) falls down the steps
    const top = new THREE.Vector3(STAIRS.x + 0.05, H + 0.5, STAIRS.z - 0.7), col = day ? '#FFEBC0' : '#FFAE62', l = new THREE.SpotLight(col, day ? 26 : 15, 7, 0.62, 0.7, 1.3); l.position.copy(top); l.target.position.set(STAIRS.x + 0.5, 0, STAIRS.z + 0.9); l.castShadow = !quality.light; l.shadow.mapSize.set(512, 512); l.shadow.normalBias = 0.03; s.add(l, l.target);
    this.dust = beam(top, new THREE.Vector3(STAIRS.x + 0.45, 0, STAIRS.z + 0.9), 0.35, 0.8, col, day ? 0.2 : 0.12); s.add(this.dust); const p = lightPatch(col, 1.7, 1.7, 0.22); p.position.set(FOOT.x, 0.02, FOOT.z - 0.1); s.add(p);
    this.hero.put(FOOT.x, FOOT.z, FOOT.heading); this.dog.put(FOOT.x + 0.7, FOOT.z - 0.2, FOOT.heading); this.cut();
  }
  breathe() { this.shaking = 1.4; }
  protected solidRects() { return cellarSolids(); }
  protected live(dt: number, t: number) {
    this.lamp.follow(t); (this.dust.material as THREE.ShaderMaterial).uniforms.uK.value = 0.12 + 0.02 * Math.sin(t * 2.3);
    if (this.shaking > 0) this.shaking -= dt; this.door.position.z = ease(this.door.position.z, DOOR.z - 0.1 + (this.shaking > 0 ? Math.abs(Math.sin(t * 38)) * 0.004 : 0), 30, dt);
  }
  dispose() { freeScene(this.scene); this.scene.traverse((o) => { if (o instanceof THREE.SpotLight) o.shadow.map?.dispose(); }); }
}
