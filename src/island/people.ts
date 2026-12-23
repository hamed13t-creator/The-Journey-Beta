/**
 * Toy people and the choices of the avatar maker, ported from MyShop's people3d.js (same author).
 * A look is a small object of short ids and colours: { skin, hair, hc, top, tc, bottom, bc, shoes, hat, hatc, glasses, extra, xc }.
 * Unknown ids fall back to the first choice, so saves stay safe. Original designs (toy figures).
 */
import { Adult, hasAdult, loadAdults } from './adults';
import * as THREE from 'three';

export const LOOKS: Record<string, string[]> = {
  skin: ['#FFE0C8', '#F6CBA6', '#E7B48A', '#D09A6E', '#B47B52', '#8C5A3A', '#6B4430'],
  hair: ['short', 'buzz', 'spiky', 'bob', 'long', 'pony', 'buns', 'braids', 'curly', 'afro'],
  hc: ['#2A1A14', '#4A2C20', '#7C4A21', '#B5652B', '#E8A33D', '#F3D27A', '#9A9A9A', '#E85D8A', '#5B6CFF'],
  top: ['tunic', 'ranger', 'tee', 'stripes', 'hoodie', 'jacket', 'dress', 'abaya'],
  tc: ['#FF5A5F', '#FF9F1C', '#FFD23F', '#3DDC84', '#2EC4B6', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF', '#2F3E66'],
  bottom: ['pants', 'shorts', 'skirt'],
  bc: ['#2F5DA8', '#334155', '#7C4A21', '#2F3E66', '#E8B57A', '#FF7AA2', '#3DDC84'],
  shoes: ['#FFFFFF', '#FF4D6D', '#FFD23F', '#4D9BFF', '#2A2A2A', '#3DDC84'],
  hat: ['none', 'cap', 'beanie', 'hijab', 'bow', 'band', 'headphones', 'straw'],
  hatc: ['#FF5A5F', '#FFD23F', '#3DDC84', '#2EC4B6', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF', '#2F3E66'],
  glasses: ['none', 'round', 'square', 'sun'],
  extra: ['none', 'scarf', 'backpack', 'bag'],
  xc: ['#FF5A5F', '#FFD23F', '#3DDC84', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF'],
};

export type Look = Record<keyof typeof LOOKS & string, string> & { [k: string]: string };
const HEXK = ['skin', 'hc', 'tc', 'bc', 'shoes', 'hatc', 'xc'];
const pick = (k: string, v: unknown) => (typeof v === 'string' && (LOOKS[k].includes(v) || (HEXK.includes(k) && /^#[0-9a-f]{6}$/i.test(v))) ? v : LOOKS[k][0]);
export function normLook(o: Partial<Look> | null | undefined): Look {
  const L: Record<string, string> = {};
  for (const k in LOOKS) L[k] = pick(k, (o || {})[k]);
  return L as Look;
}
export const KID0: Look = normLook({ skin: '#E7B48A', hair: 'curly', hc: '#2A1A14', top: 'tunic', tc: '#FF9F1C', bottom: 'shorts', bc: '#2F5DA8', shoes: '#FFFFFF' });
/** The two mentors and the first islander (always the same look). */
export const TAMO: Look = normLook({ skin: '#B47B52', hair: 'short', hc: '#2A1A14', top: 'tunic', tc: '#3FA79B', bottom: 'pants', bc: '#334155', shoes: '#2A2A2A', hat: 'cap', hatc: '#FFD23F', glasses: 'square', extra: 'backpack', xc: '#FF9F1C' });
export const MIRA: Look = normLook({ skin: '#F6CBA6', hair: 'braids', hc: '#B5652B', top: 'ranger', tc: '#7FB24A', bottom: 'pants', bc: '#7C4A21', shoes: '#7C4A21', hat: 'straw', hatc: '#E8B57A', extra: 'scarf', xc: '#FFD23F' });
export const OKI: Look = normLook({ skin: '#D09A6E', hair: 'buzz', hc: '#9A9A9A', top: 'tunic', tc: '#5C86C4', bottom: 'pants', bc: '#2F3E66', shoes: '#2A2A2A', hat: 'beanie', hatc: '#FF5A5F', glasses: 'round' });

/** The keeper of the lighthouse (story "The Last Light"): seen in the pages, met at the end. */
export const NOOR: Look = normLook({ skin: '#B47B52', hair: 'long', hc: '#2A1A14', top: 'ranger', tc: '#C9643B', bottom: 'pants', bc: '#334155', shoes: '#7C4A21', hat: 'hijab', hatc: '#E8B54A', extra: 'scarf', xc: '#3F74C9' });
/** The next castaway, at the very end: the child teaches Lio. */
export const LIO: Look = normLook({ skin: '#D09A6E', hair: 'short', hc: '#B5652B', top: 'tunic', tc: '#7AA0C9', bottom: 'shorts', bc: '#7C4A21', shoes: '#7C4A21' });

export type Person = THREE.Group & { userData: { body: THREE.Group; head: THREE.Group; arms: THREE.Group[]; legs: THREE.Group[]; eyes: THREE.Group; look: Look; bend?: THREE.Object3D[]; adult?: Adult } };
/** Which packed grown-up plays this person, if any. */
const adultOf = (L: Look): string | null => { for (const [n, p] of [['tamo', TAMO], ['mira', MIRA], ['noor', NOOR]] as const) if (L.skin === p.skin && L.hc === p.hc && L.top === p.top && L.tc === p.tc) return n; return null; };

/* ---- tiny kit: shared geometries and materials ---- */
const GC = new Map<string, THREE.BufferGeometry>(), MC = new Map<string, THREE.Material>();
const geo = <T extends THREE.BufferGeometry>(k: string, f: () => T): T => { let g = GC.get(k) as T | undefined; if (!g) { g = f(); GC.set(k, g); } return g; };
const M = (c: string, o?: THREE.MeshStandardMaterialParameters) => { const k = c + (o ? JSON.stringify(o) : ''); let m = MC.get(k) as THREE.MeshStandardMaterial | undefined; if (!m) { m = new THREE.MeshStandardMaterial({ color: c, roughness: .75, ...o }); MC.set(k, m); } return m; };
let inWorld = false;   // people on the island are baked: their eye shines become plain white so they merge too
const GL = (c: string) => { if (inWorld) return M(c); const k = 'gl' + c; let m = MC.get(k); if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); MC.set(k, m); } return m; };
const grp = (x = 0, y = 0, z = 0, p?: THREE.Object3D) => { const g = new THREE.Group(); g.position.set(x, y, z); p?.add(g); return g; };
const add = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, p: THREE.Object3D) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); p.add(o); return o; };
const part = <T extends THREE.Object3D>(g: T): T => { g.userData.part = true; return g; };
function rbox(w: number, h: number, d: number, r: number, s = 2) {
  s = s * 2 + 1; r = Math.min(w / 2, h / 2, d / 2, r);
  const g = new THREE.BoxGeometry(1, 1, 1, s, s, s).toNonIndexed(), P = g.attributes.position.array as Float32Array, N = g.attributes.normal.array as Float32Array;
  const b = new THREE.Vector3(w / 2 - r, h / 2 - r, d / 2 - r), v = new THREE.Vector3(), n = new THREE.Vector3(), hs = .5 / s;
  for (let i = 0; i < P.length; i += 3) { v.fromArray(P, i); n.copy(v); n.x -= Math.sign(n.x) * hs; n.y -= Math.sign(n.y) * hs; n.z -= Math.sign(n.z) * hs; n.normalize();
    P[i] = b.x * Math.sign(v.x) + n.x * r; P[i + 1] = b.y * Math.sign(v.y) + n.y * r; P[i + 2] = b.z * Math.sign(v.z) + n.z * r; N[i] = n.x; N[i + 1] = n.y; N[i + 2] = n.z; }
  return g;
}
const RB = (w: number, h: number, d: number, r?: number) => geo('rb' + [w, h, d, r], () => rbox(w, h, d, r == null ? Math.min(w, h, d) * .3 : r));
const SPH = (r: number, a?: number, b?: number, p0?: number, pl?: number, t0?: number, tl?: number) => geo('s' + [r, a, b, p0, pl, t0, tl], () => new THREE.SphereGeometry(r, a || 16, b || 12, p0 || 0, pl == null ? Math.PI * 2 : pl, t0 || 0, tl == null ? Math.PI : tl));
const CYL = (t: number, b: number, h: number, s?: number, o?: boolean) => geo('c' + [t, b, h, s, o], () => new THREE.CylinderGeometry(t, b, h, s || 16, 1, !!o));
const CONE = (r: number, h: number, s?: number) => geo('k' + [r, h, s], () => new THREE.ConeGeometry(r, h, s || 12));
const TOR = (r: number, t: number, a?: number, b?: number, arc?: number) => geo('t' + [r, t, a, b, arc], () => new THREE.TorusGeometry(r, t, a || 8, b || 20, arc || Math.PI * 2));
const CAP = (r: number, l: number, a?: number, b?: number) => geo('p' + [r, l, a, b], () => new THREE.CapsuleGeometry(r, l, a || 4, b || 12));
const LATHE = (k: string, pts: number[][], seg?: number) => geo('l' + k, () => new THREE.LatheGeometry(new THREE.SplineCurve(pts.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(pts.length * 5), seg || 22));
const shade = (c: string, k: number) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString();
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();

const TORSO: Record<'tee' | 'dress' | 'abaya', number[][]> = {
  tee: [[0, .5], [.25, .5], [.28, .58], [.27, .72], [.25, .84], [.28, .97], [.31, 1.07], [.29, 1.15], [.16, 1.2], [0, 1.21]],
  dress: [[0, .3], [.43, .31], [.44, .36], [.36, .58], [.27, .8], [.26, .95], [.31, 1.07], [.29, 1.15], [.16, 1.2], [0, 1.21]],
  abaya: [[0, .07], [.42, .08], [.43, .13], [.37, .45], [.3, .78], [.28, .95], [.32, 1.07], [.3, 1.15], [.16, 1.2], [0, 1.21]],
};
const HEAD = { w: .74, h: .7, d: .68 };

/* ---- outfits: clothes from Quaternius' modular outfits (CC0), packed by scripts/art/build-people.mjs ---- */
interface OutfitHead { n: string; v: number; i: number; bones: number[][]; p: number; c: number; j: number; w: number; x: number }
const OUTFITS = new Map<string, { geo: THREE.BufferGeometry; bones: number[][]; col: Uint8Array }>();
let loading: Promise<boolean> | null = null;
/** Load the outfits once. Until they are here (or if they cannot load) people wear the simple code-built clothes. */
export function loadOutfits(): Promise<boolean> {
  return (loading ??= Promise.all([loadClothes(), loadAdults()]).then(([a, b]) => { SNAP.clear(); return a || b; }));
}
function loadClothes(): Promise<boolean> {
  return (fetch(import.meta.env.BASE_URL + 'art/outfits.bin').then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no outfits')))).then((buf) => {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as OutfitHead[], base = (4 + n + 3) & ~3;
    for (const o of head) {
      const g = new THREE.BufferGeometry(), J = new Uint8Array(buf, base + o.j, o.v * 2), W = new Uint8Array(buf, base + o.w, o.v * 2), j4 = new Uint8Array(o.v * 4), w4 = new Float32Array(o.v * 4);
      for (let i = 0; i < o.v; i++) { j4[i * 4] = J[i * 2]; j4[i * 4 + 1] = J[i * 2 + 1]; w4[i * 4] = W[i * 2] / 255; w4[i * 4 + 1] = W[i * 2 + 1] / 255; }
      g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(new Int16Array(buf, base + o.p, o.v * 3), (v) => (v / 32767) * 2), 3));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(j4, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(w4, 4));
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + o.x, o.i), 1)); g.computeVertexNormals();
      OUTFITS.set(o.n, { geo: g, bones: o.bones, col: new Uint8Array(buf, base + o.c, o.v * 4) });
    }
    SNAP.clear();
    return true;
  }).catch(() => false));
}
/** Dye an outfit: cloth takes the chosen colour (keeping its folds and wear), hands take the skin colour. */
function dyed(name: string, cloth: string, skin: string): THREE.BufferGeometry {
  const o = OUTFITS.get(name)!, n = o.col.length / 4, C = new Float32Array(n * 3), c = new THREE.Color(), t = new THREE.Color(cloth), sk = new THREE.Color(skin);
  for (let i = 0; i < n; i++) {
    const k = o.col[i * 4 + 3]; c.setRGB(o.col[i * 4] / 255, o.col[i * 4 + 1] / 255, o.col[i * 4 + 2] / 255, THREE.SRGBColorSpace);
    if (k === 1) c.copy(sk);
    else if (k === 2) { const l = Math.min(1.25, (c.r + c.g + c.b) / 3 / (name === 'tunic' ? 0.34 : 0.075)); c.copy(t).multiplyScalar(0.5 + l * 0.75); }
    else c.multiplyScalar(2.1);
    C[i * 3] = c.r; C[i * 3 + 1] = c.g; C[i * 3 + 2] = c.b;
  }
  const g = new THREE.BufferGeometry();
  for (const a of ['position', 'normal', 'skinIndex', 'skinWeight']) g.setAttribute(a, o.geo.getAttribute(a));
  g.setIndex(o.geo.getIndex()); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.userData.own = true;
  return g;
}
const CLOTH = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0, side: THREE.DoubleSide });
/** The outfit body on 9 bones; arms and legs turn like the simple ones, and knees and elbows bend. */
function outfitBody(name: string, L: Look, body: THREE.Group): { arms: THREE.Group[]; legs: THREE.Group[]; bend: THREE.Object3D[] } {
  const o = OUTFITS.get(name)!, B = o.bones.map((p) => { const b = new THREE.Bone(); b.position.set(p[0], p[1], p[2]); return b; });
  const par = [-1, 0, 0, 1, 2, 0, 0, 5, 6];
  B.forEach((b, i) => { if (par[i] < 0) return; const q = o.bones[par[i]]; b.position.set(o.bones[i][0] - q[0], o.bones[i][1] - q[1], o.bones[i][2] - q[2]); B[par[i]].add(b); });
  const wear = (g: THREE.BufferGeometry) => {
    const m = new THREE.SkinnedMesh(g, CLOTH); m.frustumCulled = false; body.add(m);
    return m;
  };
  const inv = o.bones.map((p) => new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2])), sk = new THREE.Skeleton(B, inv);
  const m = wear(dyed(name, L.tc, L.skin)); m.add(B[0]); m.bind(sk, new THREE.Matrix4());
  return { arms: [B[2], B[1]] as unknown as THREE.Group[], legs: [B[6], B[5]] as unknown as THREE.Group[], bend: [B[4], B[3], B[8], B[7]] };
}

/* a person (about 2.2 units tall): userData {body, head, arms, legs, eyes} for the animations */
export function buildPerson(look: Partial<Look> | null | undefined, world = false): Person {
  const L = normLook(look), who = adultOf(L);
  if (hasAdult(who)) {                             // a grown-up with a real skeleton: the view plays clips instead of turning arms and legs
    const a = new Adult(who, { skin: L.skin, hair: L.hc, cloth: L.tc, hood: L.hatc }), g = grp(), e = () => grp(); a.pose(0.4); g.add(a.root);
    g.userData = { body: e(), head: e(), arms: [e(), e()], legs: [e(), e()], eyes: e(), look: L, adult: a };
    return g as Person;
  }
  inWorld = world;
  const k = grp(), body = part(grp(0, 0, 0, k));
  const skin = M(L.skin), hair = M(L.hc), top = M(L.tc), bot = M(L.bc);
  const long = L.top === 'dress' || L.top === 'abaya';
  const fit = (L.top === 'tunic' || L.top === 'ranger') && OUTFITS.has(L.top) ? outfitBody(L.top, L, body) : null;
  // legs and shoes
  const legs = fit ? fit.legs : [-1, 1].map((s) => { const lg = part(grp(s * .12, .52, 0, body));
    if (L.bottom === 'shorts' && !long) { add(CAP(.095, .06, 4, 10), bot, 0, -.08, 0, lg); add(CAP(.075, .2, 4, 10), skin, 0, -.28, 0, lg); }
    else add(CAP(.09, .28, 4, 10), long ? M(shade(L.bc, .9)) : (L.bottom === 'skirt' ? skin : bot), 0, -.24, 0, lg);
    add(RB(.19, .12, .3, .06), M(L.shoes), 0, -.46, .05, lg); add(RB(.2, .03, .31, .015), M(shade(L.shoes, .8)), 0, -.515, .05, lg); return lg; });
  // body
  if (fit) { /* the outfit is the body */ }
  else if (long) { const t = add(LATHE(L.top, TORSO[L.top as 'dress' | 'abaya']), top, 0, 0, 0, body); t.scale.z = .82; }
  else {
    const t = add(LATHE('tee', TORSO.tee), top, 0, 0, 0, body); t.scale.z = .8;
    if (L.top === 'stripes') [.66, .8, .94].forEach((y) => { const r = add(TOR(.275, .022, 6, 24), M('#FFFFFF'), 0, y, 0, body); r.rotation.x = Math.PI / 2; r.scale.y = .8; });
    if (L.top === 'hoodie') { add(TOR(.18, .08, 8, 18), top, 0, 1.17, -.13, body).rotation.x = Math.PI / 2 + .5; add(RB(.34, .15, .05, .05), M(shade(L.tc, .85)), 0, .68, .23, body);
      [-1, 1].forEach((s) => add(CYL(.012, .012, .16, 4), M('#FFFFFF'), s * .06, 1.04, .25, body)); }
    if (L.top === 'jacket') { add(RB(.05, .58, .03, .02), M(shade(L.tc, .7)), 0, .84, .24, body); [-1, 1].forEach((s) => add(RB(.14, .2, .04, .04), M(shade(L.tc, .85)), s * .1, 1.08, .23, body).rotation.z = s * .5); add(RB(.15, .14, .03, .03), M('#FFFFFF'), 0, 1.06, .22, body); }
    if (L.bottom === 'skirt') { const sk = add(LATHE('skirt', [[0, .42], [.36, .43], [.37, .47], [.3, .58], [.27, .64], [0, .65]]), bot, 0, 0, 0, body); sk.scale.z = .85; }
    else { const w = add(LATHE('waist', [[0, .5], [.27, .5], [.28, .54], [.27, .6], [0, .6]]), bot, 0, 0, 0, body); w.scale.z = .8; }
  }
  add(CYL(.09, .1, .18, 12), skin, 0, 1.26, 0, body);
  // arms: sleeve, then the hand
  const arms = fit ? fit.arms : [-1, 1].map((s) => { const a = part(grp(s * .31, 1.06, 0, body)); a.rotation.z = s * .14;
    const sleeveLong = L.top !== 'tee' && L.top !== 'stripes' && L.top !== 'dress';
    add(CAP(.08, sleeveLong ? .26 : .08, 4, 10), top, 0, sleeveLong ? -.2 : -.08, 0, a);
    if (!sleeveLong) add(CAP(.066, .2, 4, 10), skin, 0, -.27, 0, a);
    add(SPH(.088, 12, 10), skin, 0, -.45, .01, a).scale.set(1, 1.1, .85); return a; });
  // head
  const head = part(grp(0, 1.66, 0, body));
  add(RB(HEAD.w, HEAD.h, HEAD.d, .29), skin, 0, 0, 0, head);
  if (L.hat !== 'hijab') [-1, 1].forEach((s) => add(SPH(.085, 10, 8), skin, s * .37, -.04, 0, head).scale.set(.5, .95, .75));
  const eyes = part(grp(0, .01, 0, head)), dark = M('#2B2238', { roughness: .35 });
  [-.14, .14].forEach((x) => { add(SPH(.058, 12, 10), dark, x, 0, .335, eyes).scale.set(.95, 1.3, .5); add(SPH(.019, 6, 4), GL('#FFFFFF'), x + .02, .032, .36, eyes); add(SPH(.01, 4, 3), GL('#FFFFFF'), x - .014, -.02, .36, eyes); });
  const ck = M(mix(L.skin, '#FF8C7A', .5));
  [-1, 1].forEach((s) => add(SPH(.07, 10, 8), ck, s * (L.hat === 'hijab' ? .18 : .23), -.12, .325, head).scale.z = .28);
  add(TOR(.05, .015, 5, 12, Math.PI), M('#7A2E2E'), 0, -.13, .337, head).rotation.z = Math.PI;
  add(SPH(.035, 8, 6), M(shade(L.skin, .88)), 0, -.055, .345, head);
  const brow = M(L.hair === 'buzz' ? shade(L.hc, .8) : L.hc);
  [-1, 1].forEach((s) => add(CAP(.017, .08, 2, 6), brow, s * .14, .12, .33, head).rotation.z = Math.PI / 2 + s * .12);
  hairOf(L, head, hair);
  hatOf(L, head, body);
  if (L.glasses !== 'none') glassesOf(L, head);
  if (L.extra === 'scarf') { const r = add(TOR(.18, .065, 8, 20), M(L.xc), 0, 1.21, 0, body); r.rotation.x = Math.PI / 2; add(RB(.12, .3, .05, .04), M(L.xc), .12, 1.03, .23, body).rotation.z = .15; }
  if (L.extra === 'backpack') { add(RB(.42, .48, .2, .1), M(L.xc), 0, .88, -.3, body); add(RB(.3, .18, .06, .05), M(shade(L.xc, .85)), 0, .76, -.41, body); [-1, 1].forEach((s) => add(RB(.05, .5, .04, .02), M(shade(L.xc, .7)), s * .15, .9, .2, body)); }
  if (L.extra === 'bag') { const b = grp(0, 0, 0, arms[1]); add(RB(.22, .24, .1, .05), M(L.xc), .02, -.62, .05, b); add(TOR(.07, .015, 5, 12, Math.PI), M(shade(L.xc, .7)), .02, -.5, .05, b); }
  k.userData = { body, head, arms, legs, eyes, look: L, bend: fit?.bend };
  inWorld = false;
  return k as Person;
}
/* hair: caps cut from a sphere around the head, so it hugs the head instead of looking like a box */
function cap(head: THREE.Object3D, mat: THREE.MeshStandardMaterial, tl: number, open: number, sx?: number, sy?: number, sz?: number, y?: number, z?: number) {           // tl: how far down (0 top .. PI chin); open: the face gap (radians)
  const p0 = Math.PI / 2 + open / 2, g = SPH(.5, 28, 18, p0, Math.PI * 2 - open, 0, tl);
  const m = add(g, M('#' + mat.color.getHexString(), { side: THREE.DoubleSide }), 0, y == null ? .02 : y, z || -.01, head); m.scale.set(sx || .82, sy || .78, sz || .77); return m;
}
function hairOf(L: Look, head: THREE.Object3D, hair: THREE.MeshStandardMaterial) {
  const st = L.hat === 'hijab' ? 'hidden' : L.hair, hatOn = L.hat === 'cap' || L.hat === 'beanie' || L.hat === 'straw', F = (x: number, y: number, z: number, r: number, rx?: number, rz?: number) => { if (hatOn) return null; const f = add(SPH(r, 14, 10), hair, x, y, z, head); f.scale.set(1.6, .55, .7); f.rotation.set(rx || 0, 0, rz || 0); return f; };
  if (st === 'hidden') return;
  if (st === 'buzz') { cap(head, hair, 1.2, 0, .8, .77, .755, .03); cap(head, hair, 1.9, 2.6, .79, .76, .755, 0); add(SPH(.3, 16, 10), hair, 0, .2, .16, head).scale.set(1.22, .3, .62); return; }
  if (st === 'short' || st === 'spiky' || st === 'pony' || st === 'buns') {
    cap(head, hair, 1.15, 0, .81, .77, .76, .03); cap(head, hair, 2.0, 2.6, .8, .78, .76, 0);
    if (st === 'short') { F(-.1, .25, .3, .14, .3, .25); F(.15, .27, .29, .1, .3, -.3); }
    if (st === 'spiky' && !hatOn) for (let i = 0; i < 7; i++) { const a = (i - 3) * .32; const c = add(CONE(.09, .22, 6), hair, Math.sin(a) * .26, .38 + Math.cos(a) * .02, .05 - Math.abs(a) * .06, head); c.rotation.set(-.3, 0, -a * .9); }
    if (st === 'pony') { F(0, .26, .3, .14, .3, 0); const p = add(CAP(.1, .32, 4, 10), hair, 0, -.04, -.44, head); p.rotation.x = .45; add(SPH(.055, 8, 6), M('#FF4D6D'), 0, .17, -.4, head); }
    if (st === 'buns') { F(0, .26, .3, .14, .3, 0); [-1, 1].forEach((s) => { add(SPH(.15, 14, 10), hair, s * .27, .36, -.08, head); add(TOR(.09, .025, 6, 14), M('#FFD23F'), s * .23, .3, -.06, head).rotation.set(1.1, 0, s * .6); }); }
    return;
  }
  if (st === 'bob' || st === 'long' || st === 'braids') {
    cap(head, hair, 1.25, 0, .83, .8, .78, .04); cap(head, hair, 2.25, 2.3, .85, .84, .8, -.02);
    F(-.05, .24, .31, .17, .35, .15);
    if (st === 'long') { const b = add(RB(.74, .62, .16, .08), hair, 0, -.45, -.26, head); b.rotation.x = .12; [-1, 1].forEach((s) => add(RB(.15, .5, .14, .07), hair, s * .34, -.38, -.06, head)); }
    if (st === 'braids') [-1, 1].forEach((s) => { for (let i = 0; i < 5; i++) add(SPH(.07 - i * .005, 10, 8), hair, s * .32, -.28 - i * .12, .08 + i * .02, head); add(SPH(.04, 6, 4), M('#FF4D6D'), s * .32, -.86, .17, head); });
    return;
  }
  if (st === 'curly' || st === 'afro') {
    const big = st === 'afro' ? 1.25 : 1;
    if (hatOn) {                                                // under a cap or a beanie: curls show around it, not through it
      cap(head, hair, 2.0, 2.6, .8, .78, .76, 0);
      for (let i = 0; i < 9; i++) { const a = Math.PI * (.05 + i / 8 * .9); add(SPH(.13 * big, 12, 10), hair, Math.cos(a) * .36 * big, .02 - Math.sin(a) * .02, -Math.sin(a) * .3 * big, head); }
      return;
    }
    for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2, rr = (i % 2 ? .3 : .22) * big; if (Math.sin(a) > .55) continue; add(SPH(.15 * big, 12, 10), hair, Math.cos(a) * rr, .3 + (i % 3) * .03, Math.sin(a) * rr * .9 - .08, head); }
    [-1, 1].forEach((s) => add(SPH(.15 * big, 12, 10), hair, s * .36 * big, .1, -.12, head)); add(SPH(.2 * big, 12, 10), hair, 0, .1, -.3, head);
    [-.18, 0, .18].forEach((x) => add(SPH(.1, 10, 8), hair, x, .28, .25, head));
  }
}
function hatOf(L: Look, head: THREE.Object3D, body: THREE.Object3D) {
  const c = M(L.hatc);
  if (L.hat === 'cap') { add(SPH(.44, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, .14, -.02, head).scale.set(1, .6, 1); add(RB(.5, .045, .3, .02), c, 0, .15, .42, head).rotation.x = -.1; add(SPH(.045, 8, 6), M(shade(L.hatc, .8)), 0, .41, -.02, head); }
  if (L.hat === 'beanie') { add(SPH(.43, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, .12, -.02, head).scale.set(1, .85, .98); const r = add(TOR(.4, .06, 8, 26), M(shade(L.hatc, .85)), 0, .13, -.02, head); r.rotation.x = Math.PI / 2; r.scale.y = .95; add(SPH(.09, 10, 8), M('#FFFFFF'), 0, .52, -.02, head); }
  if (L.hat === 'bow') { const b = grp(.2, .33, .12, head); b.rotation.z = -.4; [-1, 1].forEach((s) => add(CONE(.08, .16, 8), c, s * .09, 0, 0, b).rotation.z = s * Math.PI / 2); add(SPH(.045, 8, 6), c, 0, 0, 0, b); }
  if (L.hat === 'band') { const big = L.hair === 'afro' ? 1.3 : L.hair === 'curly' || L.hair === 'buns' ? 1.15 : 1, r = add(TOR(.4 * big, .04, 6, 28, Math.PI * 1.1), c, 0, .08, .02, head); r.rotation.set(-.45, 0, -Math.PI * .05); r.scale.set(.98, .95, 1); }   // ear to ear over the top
  if (L.hat === 'headphones') { add(TOR(.42, .03, 6, 26, Math.PI), M('#2F3E66'), 0, .02, 0, head); [-1, 1].forEach((s) => add(CYL(.11, .11, .08, 16), c, s * .41, -.02, 0, head).rotation.z = Math.PI / 2); }
  if (L.hat === 'straw') { add(CYL(.62, .62, .03, 24), c, 0, .2, 0, head); add(CYL(.3, .36, .26, 18), c, 0, .33, -.02, head); add(CYL(.37, .37, .05, 18), M('#E53935'), 0, .23, -.02, head); }
  if (L.hat === 'hijab') {
    cap(head, c, 2.45, 1.55, .9, .88, .84, .03, -.03);                 // around the head, the face stays open
    const fr = add(TOR(.34, .035, 8, 28, Math.PI * 1.4), M(shade(L.hatc, .88)), 0, -.02, .19, head); fr.rotation.z = -Math.PI * .2; fr.scale.set(1, 1.08, .5);
    const d = add(LATHE('drape', [[0, 1.0], [.38, 1.0], [.4, 1.06], [.33, 1.2], [.2, 1.34], [0, 1.35]]), c, 0, 0, 0, body); d.scale.z = .86;
  }
}
function glassesOf(L: Look, head: THREE.Object3D) {
  const fr = M(L.glasses === 'sun' ? '#1F2937' : L.glasses === 'square' ? '#2F3E66' : '#B45309', { roughness: .4 });
  [-1, 1].forEach((s) => { const x = s * .145;
    if (L.glasses === 'square') { add(RB(.17, .14, .02, .03), fr, x, .01, .35, head); add(RB(.13, .1, .021, .02), M('#DFF3FF', { transparent: true, opacity: .35 }), x, .01, .352, head); }
    else { add(TOR(.075, .016, 6, 18), fr, x, .01, .35, head); if (L.glasses === 'sun') add(CYL(.072, .072, .01, 18), M('#1F2937', { roughness: .2 }), x, .01, .352, head).rotation.x = Math.PI / 2; }
    add(CYL(.01, .01, .3, 4), fr, s * .23, .02, .2, head).rotation.x = Math.PI / 2; });
  add(CYL(.01, .01, .08, 4), fr, 0, .03, .35, head).rotation.z = Math.PI / 2;
}


/** A small picture of a person (for the mentor bubble and the avatar maker). Null without WebGL. */
let SR: THREE.WebGLRenderer | null = null;
const SNAP = new Map<string, string>();
export function snap(look: Partial<Look>, o: { w?: number; h?: number; frame?: 'head' | 'full'; ry?: number } = {}): string | null {
  const w = o.w ?? 96, h = o.h ?? 96, frame = o.frame ?? 'head', ry = o.ry ?? 0.25;
  const key = JSON.stringify([normLook(look), w, h, frame, ry]);
  const hit = SNAP.get(key); if (hit) return hit;
  try {
    if (!SR) { SR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); SR.outputColorSpace = THREE.SRGBColorSpace; SR.toneMapping = THREE.ACESFilmicToneMapping; SR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#FFFFFF', '#B89A80', 2.1)); const d = new THREE.DirectionalLight('#FFE7C4', 2.2); d.position.set(-3, 5, 6); sc.add(d);
    const p = buildPerson(look); p.rotation.y = ry; sc.add(p);
    const cam = new THREE.PerspectiveCamera(frame === 'full' ? 24 : 22, w / h, .1, 50);
    if (frame === 'full') { cam.position.set(0, 1.7, 6.6); cam.lookAt(0, 1.08, 0); } else if (p.userData.adult) { cam.position.set(0, 1.98, 1.9); cam.lookAt(0, 1.9, 0); } else { cam.position.set(0, 1.95, 3.25); cam.lookAt(0, 1.72, 0); }
    SR.setSize(w, h, false); SR.setClearColor(0, 0); SR.render(sc, cam);
    const url = SR.domElement.toDataURL('image/png');
    if (SNAP.size > 60) SNAP.delete(SNAP.keys().next().value!);
    SNAP.set(key, url); return url;
  } catch { return null; }
}
