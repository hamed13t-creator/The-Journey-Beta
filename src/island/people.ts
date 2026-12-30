/**
 * Toy people and the choices of the avatar maker, ported from MyShop's people3d.js (same author).
 * A look is a small object of short ids and colours: { skin, hair, hc, top, tc, bottom, bc, feet, shoes, hat, hatc, glasses, extra, xc }.
 * Unknown ids fall back to the first choice, so saves stay safe. Original designs (toy figures).
 */
import { Adult, bonesOf, hasPeople, hasPiece, loadAdults } from './adults';
import { assemble, headFit, type Worn } from './wardrobe';
import { backpack, scarfTail } from './gear';
import { naturalColours } from './natural';
import * as THREE from 'three';

export const LOOKS: Record<string, string[]> = {
  body: ['kid', 'f', 'm'],                                    // a child, or the hero at eighteen to twenty: a woman or a man
  skin: ['#FFE0C8', '#F6CBA6', '#E7B48A', '#D09A6E', '#B47B52', '#8C5A3A', '#6B4430'],
  hair: ['short', 'buzz', 'spiky', 'bob', 'long', 'pony', 'buns', 'braids', 'curly', 'afro'],
  hc: ['#2A1A14', '#4A2C20', '#7C4A21', '#B5652B', '#E8A33D', '#F3D27A', '#9A9A9A', '#E85D8A', '#5B6CFF'],
  top: ['tunic', 'ranger', 'tee', 'stripes', 'hoodie', 'jumper', 'raincoat', 'cardigan', 'waistcoat', 'dress', 'abaya'],
  tc: ['#FF5A5F', '#FF9F1C', '#FFD23F', '#3DDC84', '#2EC4B6', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF', '#2F3E66'],
  bottom: ['pants', 'shorts', 'skirt', 'dungarees'],
  neck: ['scarf', 'none'],                                    // heroes only; looks saved before there was a choice wear the scarf
  bc: ['#2F5DA8', '#334155', '#7C4A21', '#2F3E66', '#E8B57A', '#FF7AA2', '#3DDC84'],
  feet: ['boots', 'sneakers', 'wellies'],
  shoes: ['#FFFFFF', '#FF4D6D', '#FFD23F', '#4D9BFF', '#2A2A2A', '#3DDC84'],
  hat: ['none', 'cap', 'beanie', 'hijab', 'band', 'straw'],
  hatc: ['#FF5A5F', '#FFD23F', '#3DDC84', '#2EC4B6', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF', '#2F3E66'],
  glasses: ['none', 'round', 'square', 'sun'],
  extra: ['none', 'scarf'],
  xc: ['#FF5A5F', '#FFD23F', '#3DDC84', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF'],
};

export type Look = Record<keyof typeof LOOKS & string, string> & { [k: string]: string };
const HEXK = ['skin', 'hc', 'tc', 'bc', 'shoes', 'hatc', 'xc'];
const pick = (k: string, v: unknown) => (typeof v === 'string' && (LOOKS[k].includes(v) || (HEXK.includes(k) && /^#[0-9a-f]{6}$/i.test(v))) ? v : LOOKS[k][0]);
export function normLook(o: Partial<Look> | null | undefined): Look {
  const L: Record<string, string> = {};
  for (const k in LOOKS) L[k] = pick(k, (o || {})[k]);
  if (o && L.body !== 'kid' && !o.neck) L.bc = '#6B5236';       // a hero saved before trousers had a colour of their own keeps the brown ones
  return L as Look;
}
/** The hero the player starts from: teal coat, red scarf, brown boots. */
export const HERO0: Look = normLook({ body: 'f', skin: '#D09A6E', hair: 'spiky', hc: '#2A1A14', top: 'ranger', tc: '#245F6B', bottom: 'pants', neck: 'scarf', bc: '#6B5236', shoes: '#7C4A21', xc: '#C4553A' });
/** The grandparents, and the first islander (always the same look). */
export const TAMO: Look = normLook({ skin: '#B47B52', hair: 'short', hc: '#A8A49B', top: 'waistcoat', tc: '#3F6F73', bottom: 'pants', bc: '#6B5D4C', shoes: '#4A3426', glasses: 'square' });
export const MIRA: Look = normLook({ skin: '#E7B48A', hair: 'long', hc: '#B4AFA6', top: 'cardigan', tc: '#5F7A45', bottom: 'pants', bc: '#7A5A42', shoes: '#7C4A21', extra: 'scarf', xc: '#C99A4A' });

export type Person = THREE.Group & { userData: { body: THREE.Group; head: THREE.Group; arms: THREE.Group[]; legs: THREE.Group[]; eyes: THREE.Group; look: Look; adult?: Adult; who?: string } };
/** Who plays this person: the grandparents have old faces, a hero is a woman or a man, everyone else is a child. */
const adultOf = (L: Look): string => { if (L.body !== 'kid') return 'hero_' + L.body; for (const [n, p] of [['tamo', TAMO], ['mira', MIRA]] as const) if (L.skin === p.skin && L.hc === p.hc && L.top === p.top && L.tc === p.tc) return n; return 'kid'; };
/** The skeleton that this person has. */
const FRAME: Record<string, string> = { hero_f: 'f', hero_m: 'm', tamo: 'm', mira: 'f', kid: 'kid' };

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

/** Load the packed bodies, hair and movements once. Until they are here (or if they cannot load) people are the simple toys below. */
let loading: Promise<boolean> | null = null;
export const loadPeople = (): Promise<boolean> => (loading ??= loadAdults().then((ok) => { SNAP.clear(); return ok; }));

/* ---- people with a real skeleton ---- */
const SHORT = ['tee', 'tunic', 'dress', 'waistcoat'], CM = 0.0115;                   // sleeves that show the arms; one centimetre of a body
/** Dress a body the way a look says. */
function dressed(who: string, L: Look): THREE.BufferGeometry {
  const frame = FRAME[who], sex = frame === 'm' ? '_m' : '_f', old = who === 'tamo' || who === 'mira', night = old && L.bottom === 'skirt', top = night ? 'abaya' : L.top, gown = top === 'dress' || top === 'abaya', bib = L.bottom === 'dungarees' && ['tee', 'tunic', 'stripes'].includes(top), bare = top === 'dress' || (!gown && (L.bottom === 'shorts' || L.bottom === 'skirt')), feet = night ? 'sneakers' : L.feet;
  const colours: Record<number, string> = { 1: L.skin, 2: night ? L.bc : L.tc, 3: L.hc, 4: '#EFE6D2', 5: L.hatc, 6: L.bc, 7: night ? '#A8937A' : L.shoes === '#FFFFFF' && feet !== 'sneakers' ? '#7C4A21' : L.shoes, 10: L.xc }, dye = (k: number) => colours[k] ?? '#FFFFFF';          // white boots mean that nobody chose: brown leather
  const worn: Worn[] = [], put = (name: string, more: Partial<Worn> = {}) => worn.push({ name, dye, ...more });
  put('head' + sex, { old }); put('hands' + sex); if (SHORT.includes(top)) put('arms' + sex); if (bare) put('legs' + sex);
  put('top_' + top + sex, { keep: bib ? (y) => y > 99 * CM : undefined }); const scarf = who.startsWith('hero') ? L.neck === 'scarf' : L.extra === 'scarf'; if (!scarf && hasPiece('collar_' + top + sex)) put('collar_' + top + sex);
  if (!gown) { const long = L.bottom === 'pants' || L.bottom === 'dungarees', tall = feet === 'wellies' ? 26 * CM : 0; put((long ? (feet === 'sneakers' ? 'pants' : 'tucked') : L.bottom) + sex, { keep: long && tall ? (y) => y > tall : undefined }); }
  if (bib) put('bib' + sex);
  put('feet_' + feet + sex); if (scarf) put('scarf' + sex);
  // a hat covers the hair above its brim
  const eye = headFit('f').eye.y, cover = L.hat === 'cap' || L.hat === 'beanie' || L.hat === 'straw', keep = cover ? (y: number, z: number) => y < eye + 0.058 + z * 0.15 : undefined;
  if (L.hat !== 'hijab' && frame === 'kid' && L.hair === 'short') put('hair_buzz', { onHead: true, keep });      // on the small head the short cut ends above the neck
  if (L.hat !== 'hijab') put('hair_' + (cover && L.hair === 'spiky' ? 'buzz' : L.hair), { onHead: true, keep });
  if (who === 'tamo') put('beard', { onHead: true });
  if (L.hat !== 'none') put('hat_' + L.hat, { onHead: true });
  if (L.glasses === 'none') return assemble(frame, worn);
  const specs = grp(), f = headFit(frame === 'kid' ? 'f' : frame), k = f.eye.x / .145; specs.scale.set(k, k * 1.05, k); specs.position.set(0, f.eye.y - .012 * k, f.eye.z + .032 - .35 * k); glassesOf(L, specs);
  return assemble(frame, worn, specs);
}

/** The loose ends of a hero's scarf. */
function tail(a: Adult, frame: string, who: string, L: Look) {
  const was = a.hangs; a.hangs = null; if (was) { was.removeFromParent(); was.traverse((o) => { if (o instanceof THREE.Mesh) o.geometry.dispose(); }); }
  if (who.startsWith('hero') && L.neck === 'scarf') { const t = scarfTail(bonesOf(frame), L.xc, frame === 'm' ? 0.19 : 0.155); a.bone.spine_03.add(t); a.hangs = t; }
}
/** Other clothes for somebody who already stands there. The body stays the same. */
export function redress(p: THREE.Object3D, look: Look) {
  const { adult: a, who } = (p as Person).userData; if (!a || !who || adultOf(look) !== who) return;
  a.root.traverse((o) => { if (o instanceof THREE.SkinnedMesh) { o.geometry.dispose(); o.geometry = dressed(who, look); } }); tail(a, FRAME[who], who, look); (p as Person).userData.look = look;
}

/* a person (about 2.2 units tall): userData {body, head, arms, legs, eyes} for the animations */
export function buildPerson(look: Partial<Look> | null | undefined, world = false): Person {
  const L = normLook(look), who = adultOf(L);
  if (hasPeople()) {                             // someone with a real skeleton: the view plays clips instead of turning arms and legs
    const f = FRAME[who], a = new Adult(f, dressed(who, L)), g = grp(), e = () => grp(), eyes = headFit(f).eye.y; a.face.mask.value.set(eyes, f === 'kid' ? 0.03 : 0.0284, f === 'm' ? 0.531 : 0.5245, f === 'm' ? 0.767 : 0.751); a.face.lid.value.set(L.skin); a.pose(0.4); g.add(a.root);
    tail(a, f, who, L);
    if (who.startsWith('hero')) { const b = backpack(); b.visible = false; b.userData.part = true; a.bone.spine_03.add(b); }
    g.userData = { body: e(), head: e(), arms: [e(), e()], legs: [e(), e()], eyes: e(), look: L, adult: a, who };
    return g as Person;
  }
  inWorld = world;
  const k = grp(), body = part(grp(0, 0, 0, k));
  const skin = M(L.skin), hair = M(L.hc), top = M(L.tc), bot = M(L.bc);
  const long = L.top === 'dress' || L.top === 'abaya';
  // legs and shoes
  const legs = [-1, 1].map((s) => { const lg = part(grp(s * .12, .52, 0, body));
    if (L.bottom === 'shorts' && !long) { add(CAP(.095, .06, 4, 10), bot, 0, -.08, 0, lg); add(CAP(.075, .2, 4, 10), skin, 0, -.28, 0, lg); }
    else add(CAP(.09, .28, 4, 10), long ? M(shade(L.bc, .9)) : (L.bottom === 'skirt' ? skin : bot), 0, -.24, 0, lg);
    add(RB(.19, .12, .3, .06), M(L.shoes), 0, -.46, .05, lg); add(RB(.2, .03, .31, .015), M(shade(L.shoes, .8)), 0, -.515, .05, lg); return lg; });
  // body
  if (long) { const t = add(LATHE(L.top, TORSO[L.top as 'dress' | 'abaya']), top, 0, 0, 0, body); t.scale.z = .82; }
  else {
    const t = add(LATHE('tee', TORSO.tee), top, 0, 0, 0, body); t.scale.z = .8;
    if (L.top === 'stripes') [.66, .8, .94].forEach((y) => { const r = add(TOR(.275, .022, 6, 24), M('#FFFFFF'), 0, y, 0, body); r.rotation.x = Math.PI / 2; r.scale.y = .8; });
    if (L.top === 'hoodie') { add(TOR(.18, .08, 8, 18), top, 0, 1.17, -.13, body).rotation.x = Math.PI / 2 + .5; add(RB(.34, .15, .05, .05), M(shade(L.tc, .85)), 0, .68, .23, body);
      [-1, 1].forEach((s) => add(CYL(.012, .012, .16, 4), M('#FFFFFF'), s * .06, 1.04, .25, body)); }
    if (L.bottom === 'skirt') { const sk = add(LATHE('skirt', [[0, .42], [.36, .43], [.37, .47], [.3, .58], [.27, .64], [0, .65]]), bot, 0, 0, 0, body); sk.scale.z = .85; }
    else { const w = add(LATHE('waist', [[0, .5], [.27, .5], [.28, .54], [.27, .6], [0, .6]]), bot, 0, 0, 0, body); w.scale.z = .8; }
  }
  add(CYL(.09, .1, .18, 12), skin, 0, 1.26, 0, body);
  // arms: sleeve, then the hand
  const arms = [-1, 1].map((s) => { const a = part(grp(s * .31, 1.06, 0, body)); a.rotation.z = s * .14;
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
  k.userData = { body, head, arms, legs, eyes, look: L };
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
function hatOf(L: Look, head: THREE.Object3D, body: THREE.Object3D = head, wide = 1.3) {
  const c = M(L.hatc);
  if (L.hat === 'cap') { add(SPH(.44, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, .14, -.02, head).scale.set(1, .6, 1); add(RB(.5, .045, .3, .02), c, 0, .15, .42, head).rotation.x = -.1; add(SPH(.045, 8, 6), M(shade(L.hatc, .8)), 0, .41, -.02, head); }
  if (L.hat === 'beanie') { add(SPH(.43, 22, 12, 0, Math.PI * 2, 0, Math.PI / 2), c, 0, .12, -.02, head).scale.set(1, .85, .98); const r = add(TOR(.4, .06, 8, 26), M(shade(L.hatc, .85)), 0, .13, -.02, head); r.rotation.x = Math.PI / 2; r.scale.y = .95; add(SPH(.09, 10, 8), M('#FFFFFF'), 0, .52, -.02, head); }
  if (L.hat === 'band') { const big = L.hair === 'afro' ? wide : L.hair === 'curly' || L.hair === 'buns' ? 1.15 : 1, r = add(TOR(.4 * big, .04, 6, 28, Math.PI * 1.1), c, 0, .08, .02, head); r.rotation.set(-.45, 0, -Math.PI * .05); r.scale.set(.98, .95, 1); }   // ear to ear over the top
  if (L.hat === 'straw') { add(CYL(.62, .62, .03, 24), c, 0, .2, 0, head); add(CYL(.3, .36, .26, 18), c, 0, .33, -.02, head); add(CYL(.37, .37, .05, 18), M('#E53935'), 0, .23, -.02, head); }
  if (L.hat === 'hijab') {
    cap(head, c, 2.45, 1.55, .9, .88, .84, .03, -.03);                 // around the head, the face stays open
    const fr = add(TOR(.34, .035, 8, 28, Math.PI * 1.4), M(shade(L.hatc, .88)), 0, -.02, .19, head); fr.rotation.z = -Math.PI * .2; fr.scale.set(1, 1.08, .5);
    const d = add(LATHE('drape', [[0, 1.0], [.38, 1.0], [.4, 1.06], [.33, 1.2], [.2, 1.34], [0, 1.35]]), c, 0, 0, 0, body); d.scale.z = .86;
  }
}
function glassesOf(L: Look, head: THREE.Object3D) {
  const fr = M(L.glasses === 'sun' ? '#1F2937' : L.glasses === 'square' ? '#3A3230' : '#7A5236', { roughness: .4 });
  [-1, 1].forEach((s) => { const x = s * .145;
    if (L.glasses === 'square') { for (const k of [-1, 1]) { add(RB(.17, .011, .016, .005), fr, x, .01 + k * .062, .35, head); add(RB(.011, .13, .016, .005), fr, x + k * .077, .01, .35, head); } }
    else { add(TOR(.078, .01, 6, 20), fr, x, .01, .35, head); if (L.glasses === 'sun') add(CYL(.072, .072, .01, 18), M('#1F2937', { roughness: .2 }), x, .01, .352, head).rotation.x = Math.PI / 2; }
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
    if (!SR) { SR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); SR.outputColorSpace = THREE.SRGBColorSpace; naturalColours(SR); SR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#FFFFFF', '#B89A80', 2.1)); const d = new THREE.DirectionalLight('#FFE7C4', 2.2); d.position.set(-3, 5, 6); sc.add(d);
    const p = buildPerson(look); p.rotation.y = ry; sc.add(p);
    const cam = new THREE.PerspectiveCamera(frame === 'full' ? 24 : 22, w / h, .1, 50);
    if (frame === 'full') { const tall = p.userData.who === 'kid' ? .74 : 1; cam.position.set(0, 1.7 * tall, 6.6 * tall); cam.lookAt(0, 1.08 * tall, 0); } else if (p.userData.adult) { const f = headFit(FRAME[p.userData.who!]), y = f.centre.y + f.size.y * .04, d = f.size.y * 4.3; cam.position.set(0, y + d * .04, d); cam.lookAt(0, y, 0); } else { cam.position.set(0, 1.95, 3.25); cam.lookAt(0, 1.72, 0); }
    SR.setSize(w, h, false); SR.setClearColor(0, 0); SR.render(sc, cam);
    const url = SR.domElement.toDataURL('image/png');
    p.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.geometry.dispose(); m.skeleton.dispose(); } });
    if (SNAP.size > 60) SNAP.delete(SNAP.keys().next().value!);
    SNAP.set(key, url); return url;
  } catch { return null; }
}
