/**
 * Toy people and the choices of the avatar maker, ported from MyShop's people3d.js (same author).
 * A look is a small object of short ids and colours: { skin, hair, hc, top, tc, bottom, bc, shoes, hat, hatc, glasses, extra, xc }.
 * Unknown ids fall back to the first choice, so saves stay safe. Original designs (toy figures).
 */
import { Adult, boneNames, hasAdult, loadAdults, packed } from './adults';
import { assemble, headFit, type Extra, type Fit } from './wardrobe';
import { packOnBack, scarfRing, scarfTail } from './gear';
import { naturalColours } from './natural';
import * as THREE from 'three';

export const LOOKS: Record<string, string[]> = {
  body: ['kid', 'f', 'm'],                                    // a child, or the hero at eighteen to twenty: a woman or a man
  skin: ['#FFE0C8', '#F6CBA6', '#E7B48A', '#D09A6E', '#B47B52', '#8C5A3A', '#6B4430'],
  hair: ['short', 'buzz', 'spiky', 'bob', 'long', 'pony', 'buns', 'braids', 'curly', 'afro'],
  hc: ['#2A1A14', '#4A2C20', '#7C4A21', '#B5652B', '#E8A33D', '#F3D27A', '#9A9A9A', '#E85D8A', '#5B6CFF'],
  top: ['tunic', 'ranger', 'tee', 'stripes', 'hoodie', 'jacket', 'dress', 'abaya'],
  tc: ['#FF5A5F', '#FF9F1C', '#FFD23F', '#3DDC84', '#2EC4B6', '#4D9BFF', '#7C5CFF', '#FF7AA2', '#FFFFFF', '#2F3E66'],
  bottom: ['pants', 'shorts', 'skirt'],
  neck: ['scarf', 'none'],                                    // heroes only; looks saved before there was a choice wear the scarf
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
  if (o && L.body !== 'kid' && !o.neck) L.bc = '#6B5236';       // a hero saved before trousers had a colour of their own keeps the brown ones
  return L as Look;
}
export const KID0: Look = normLook({ skin: '#E7B48A', hair: 'curly', hc: '#2A1A14', top: 'tunic', tc: '#FF9F1C', bottom: 'shorts', bc: '#2F5DA8', shoes: '#FFFFFF' });
/** The hero the player starts from: teal coat, red scarf, brown boots, a backpack for the road. */
export const HERO0: Look = normLook({ body: 'f', skin: '#D09A6E', hair: 'spiky', hc: '#2A1A14', top: 'ranger', tc: '#245F6B', bottom: 'pants', neck: 'scarf', bc: '#6B5236', shoes: '#7C4A21', extra: 'backpack', xc: '#C4553A' });
/** The grandparents, and the first islander (always the same look). */
export const TAMO: Look = normLook({ skin: '#B47B52', hair: 'short', hc: '#A8A49B', top: 'tunic', tc: '#3F6F73', bottom: 'pants', bc: '#334155', shoes: '#2A2A2A', glasses: 'square' });
export const MIRA: Look = normLook({ skin: '#E7B48A', hair: 'long', hc: '#B4AFA6', top: 'ranger', tc: '#5F7A45', bottom: 'pants', bc: '#7C4A21', shoes: '#7C4A21', extra: 'scarf', xc: '#C99A4A' });
export const OKI: Look = normLook({ skin: '#D09A6E', hair: 'buzz', hc: '#9A9A9A', top: 'tunic', tc: '#5C86C4', bottom: 'pants', bc: '#2F3E66', shoes: '#2A2A2A', hat: 'beanie', hatc: '#FF5A5F', glasses: 'round' });

export type Person = THREE.Group & { userData: { body: THREE.Group; head: THREE.Group; arms: THREE.Group[]; legs: THREE.Group[]; eyes: THREE.Group; look: Look; adult?: Adult; who?: string } };
/** Which packed body plays this person: the older people of the story have their own, a hero has a woman's or a man's, everyone else is a child. */
const adultOf = (L: Look): string => { if (L.body !== 'kid') return 'hero_' + L.body; for (const [n, p] of [['tamo', TAMO], ['mira', MIRA], ['oki', OKI]] as const) if (L.skin === p.skin && L.hc === p.hc && L.top === p.top && L.tc === p.tc) return n; return 'kid'; };
/** Someone who is not a child (their body is taller, so the world shows them at another scale). */
export const grownUp = (p: Person) => !!p.userData.adult && p.userData.who !== 'kid';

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
const UP = new THREE.Vector3(0, 1, 0);
const HAIR: Record<string, string[]> = { short: ['hair_parted'], buzz: ['hair_buzz'], spiky: ['hair_buzz'], bob: ['hair_long'], long: ['hair_long'], pony: ['hair_swept'], buns: ['hair_swept', 'hair_buns'], braids: ['hair_swept'], curly: ['hair_buzz'], afro: ['hair_buzz'] };
/** Dress a packed body the way a look says. Grown-ups keep their own clothes and hair, in the look's colours. */
function dressed(who: string, L: Look): THREE.BufferGeometry {
  const kid = who === 'kid', hero = who.startsWith('hero'), sex = who.slice(-2), fit = headFit(who), sun = shade(L.tc, .72), onHead = grp(), specs = grp(), extras: Extra[] = [], bare = L.bottom === 'shorts' || L.bottom === 'skirt', short = L.top === 'tee' || L.top === 'stripes' || L.top === 'dress', plain = L.top !== 'tunic' && L.top !== 'ranger', whole = plain || (who === 'hero_m' && L.top === 'tunic');
  // the hats, curls and glasses are made for a head of HEAD's size around zero: move them onto this head
  const size = [fit.size.x / HEAD.w, fit.size.y / HEAD.h, fit.size.z / HEAD.d]; onHead.scale.set(size[0], size[1], size[2]); onHead.position.copy(fit.centre);
  const k = fit.eye.x / .145; specs.scale.set(k, k * 1.05, k); specs.position.set(0, fit.eye.y - .012 * k, fit.eye.z + .032 - .35 * k);
  const onlyHead = (): [string, number][] => [['Head', 1]];
  const bones = packed(who)!.bones;
  if (hero ? L.neck === 'scarf' : L.extra === 'scarf') extras.push(scarfRing(bones, L.xc));
  if (hero && L.extra === 'backpack') extras.push(packOnBack(bones));
  if (!kid && !hero) {
    if (who === 'oki') hatOf(L, onHead);
    if (L.glasses !== 'none') glassesOf(L, specs);
    extras.push({ obj: onHead, bones: onlyHead }, { obj: specs, bones: onlyHead });
    return assemble([{ from: packed(who)!, colour: (c) => [null, L.skin, L.tc, L.hc, null, L.hatc][c] ?? null, keep: undefined }], extras, boneNames());
  }
  const colour = (c: number): string | null => {
    switch (c) {
      case 1: return L.skin; case 3: return L.hc; case 5: return L.hatc; case 6: return L.top === 'abaya' ? sun : L.bc; case 7: return L.shoes === '#FFFFFF' ? null : L.shoes;                              // white means nobody chose: leather boots
      case 2: return L.tc; case 8: return L.top === 'stripes' ? '#F4F1EA' : L.tc; case 11: return L.top === 'jacket' ? '#F4F1EA' : L.tc; case 12: return L.top === 'jacket' || L.top === 'stripes' ? '#F4F1EA' : L.tc;
      case 9: return short ? L.skin : plain ? L.tc : null; case 13: return short ? L.skin : L.tc; case 10: return bare && L.top !== 'abaya' ? L.skin : L.top === 'abaya' ? sun : L.bc;
      case 15: if (L.top === 'stripes') return '#F4F1EA'; return whole ? L.tc : null; case 0: case 14: return whole ? L.tc : null; default: return null;
    }
  };
  // clothes: the packed body wears the same head as everyone; the ranger coat brings its own clothes only
  const pieces: Parameters<typeof assemble>[0] = [{ from: packed(hero ? (L.top === 'ranger' ? 'hero' : 'shirt') + sex : L.top === 'ranger' ? 'kid_ranger' : 'kid')!, colour, tuck: hero && L.top !== 'ranger' ? (c, y) => (c === 6 && y > bones[0][1] - .06 ? .022 : 0) : undefined }];
  if (hero) pieces.push({ from: packed('head' + sex)!, colour });
  // the loose hair was packed for a child's head, which is a little bigger
  const onto: Fit | undefined = hero ? { from: packed('kid')!.bones[5], to: bones[5], k: 0.985 } : undefined;
  if (L.top === 'ranger' && !hero) pieces.push({ from: packed('kid_head')!, colour });
  const cover = L.hat === 'cap' || L.hat === 'beanie' || L.hat === 'straw', brim = fit.centre.y + .13 * size[1], chin = fit.centre.y - .4 * fit.size.y;
  if (L.hat === 'hijab') {                                 // the hood, a band under it that covers the hair, and the drape around the neck
    const under = shade(L.hatc, .82), s = grp(), n = bones[4], big = hero ? 1.22 : 1, c = M(under, { side: THREE.DoubleSide });
    pieces.push({ from: packed('hood')!, colour, fit: onto }, { from: packed('hair_buzz')!, colour: () => under, fit: onto });
    add(LATHE('kiddrape', [[.15, -.07], [.13, -.01], [.088, .035], [.082, .1], [.1, .15]], 18), c, 0, n[1], n[2] + .008, s).scale.set(big, big, big * .9);
    extras.push({ obj: s, bones: (p) => (p.y > n[1] + .06 ? [['Head', .6], ['neck_01', .4]] : [['neck_01', .5], ['spine_03', .5]]) });
  }
  else for (const n of HAIR[L.hair]) pieces.push({ from: packed(n)!, colour, fit: onto, keep: cover ? (y) => y < brim : L.hair === 'bob' ? (y) => y > chin : undefined });
  if (L.hat !== 'hijab') hairExtras(L, onHead, cover);
  if (L.hat !== 'none' && L.hat !== 'hijab') hatOf(L, onHead, onHead, 1.62);
  if (L.glasses !== 'none') glassesOf(L, specs);
  extras.push({ obj: onHead, bones: onlyHead }, { obj: specs, bones: onlyHead });
  // skirts hang from the hips and follow both legs
  const J = bones, [hip, knee] = [J[0][1], J[11][1]], big = hip / packed('kid')!.bones[0][1];
  if (L.top === 'dress' || L.top === 'abaya' || L.bottom === 'skirt') {
    const long = L.top === 'abaya', down = long ? .1 : knee - .02, top = hip + .1, w = (long ? .25 : .23) * big, waist = hero ? (sex === '_f' ? .135 : .155) : .165;
    const g = LATHE('skirt' + long + who, [[w, down], [w * .9, (down * 2 + top) / 3], [w * .72, (down + top * 2) / 3], [waist, top]], 20), s = grp();
    add(g, M(long || L.top === 'dress' ? L.tc : L.bc, { side: THREE.DoubleSide }), 0, 0, -.015, s).scale.z = .82;
    extras.push({ obj: s, bones: (p) => { const u = Math.max(0, Math.min(1, (top - p.y) / (top - down))) * .8, l = Math.max(0, Math.min(1, p.x / .2 + .5)); return [['pelvis', 1 - u], ['thigh_l', u * l], ['thigh_r', u * (1 - l)]]; } });
  }
  if (L.top === 'hoodie') { const s = grp(), n = J[4]; const h = add(TOR(.085, .042, 7, 14), M(shade(L.tc, .9)), 0, n[1] + .015, n[2] - .045, s); h.rotation.x = Math.PI / 2 + .55; h.scale.set(1.15, 1, 1); [-1, 1].forEach((x) => add(CYL(.006, .006, .11, 4), M('#F4F1EA'), x * .035, n[1] - .07, n[2] + .115, s)); extras.push({ obj: s, bones: () => [['spine_03', 1]] }); }
  return assemble(pieces, extras, boneNames());
}
/** The hairstyles the packs do not have, on top of a packed base. */
function hairExtras(L: Look, head: THREE.Group, hatOn: boolean) {
  const hair = M(L.hc), tie = M('#D9566B');
  // the hero's hair in the logo: thick locks swept up and back, a few falling over the forehead
  if (L.hair === 'spiky' && !hatOn && L.body !== 'kid') {
    for (const [n, up, len, w, dy] of [[7, .1, .34, .13, .2], [8, .55, .4, .15, .26], [6, .95, .42, .15, .3], [3, 1.3, .4, .14, .33]] as const) for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + ((i + (n % 2 ? 0 : .5)) / n - .5) * Math.PI * (up < .3 ? 1.35 : 1.75), out = Math.cos(up), dir = new THREE.Vector3(Math.cos(a) * out, Math.sin(up) + .15, Math.sin(a) * out);
      const c = add(CONE(w, len, 5), hair, dir.x * .3, dy + .03 * ((i * 7) % 3), dir.z * .28 - .02, head); dir.add(new THREE.Vector3(.12 * ((i % 2) * 2 - 1), .1, -.35)).normalize(); c.quaternion.setFromUnitVectors(UP, dir); c.scale.z = .62;
    }
    for (const [x, turn, len] of [[-.2, .5, .26], [-.05, .22, .3], [.1, -.15, .27], [.23, -.5, .24]]) { const c = add(CONE(.1, len, 5), hair, x, .27, .3, head); c.rotation.set(Math.PI - .62, 0, turn); c.scale.z = .55; }
    return;
  }
  if (L.hair === 'spiky' && !hatOn) for (let i = 0; i < 19; i++) { const a = i * 2.4, r = Math.sqrt(i / 19) * .3, c = add(CONE(.085, .24, 5), hair, Math.cos(a) * r, .33 - r * r * 1.1, Math.sin(a) * r - .03, head); c.rotation.set(Math.sin(a) * r * 2.4 + .12, 0, -Math.cos(a) * r * 2.4); }
  if (L.hair === 'pony') { add(TOR(.05, .022, 6, 12), tie, 0, .16, -.4, head).rotation.x = .5; [[.16, .1, -.47, .1], [.0, .115, -.52, .2], [-.16, .1, -.53, .1], [-.3, .065, -.5, .0]].forEach(([y, r, z]) => add(SPH(r, 7, 5), hair, 0, y, z, head).scale.y = 1.35); }
  if (L.hair === 'braids') [-1, 1].forEach((s) => { for (let i = 0; i < 6; i++) add(SPH(.075 - i * .005, 7, 5), hair, s * (.3 + Math.sin(i * .6) * .03), -.2 - i * .115, -.1 + i * .035, head).rotation.y = i; add(SPH(.04, 6, 4), tie, s * .32, -.88, .1, head); });
  if (L.hair === 'curly' || L.hair === 'afro') {
    const big = L.hair === 'afro', n = big ? 70 : 54, R = big ? .47 : .385, r = big ? .17 : .115;
    for (let i = 0; i < n; i++) { const y = 1 - (i / (n - 1)) * 1.35, q = Math.sqrt(1 - y * y), a = i * 2.39996, x = Math.cos(a) * q, z = Math.sin(a) * q; if ((z > .35 && y < .5) || (hatOn && y > .15)) continue; add(SPH(r * (.85 + ((i * 7) % 5) * .07), 6, 5), hair, x * R, y * R * 1.02 + .05, z * R - .03, head).rotation.set(i, i * 2, 0); }
  }
}

/* a person (about 2.2 units tall): userData {body, head, arms, legs, eyes} for the animations */
export function buildPerson(look: Partial<Look> | null | undefined, world = false): Person {
  const L = normLook(look), who = adultOf(L);
  if (hasAdult(who)) {                             // someone with a real skeleton: the view plays clips instead of turning arms and legs
    const a = new Adult(who, dressed(who, L)), g = grp(), e = () => grp(); a.pose(0.4); g.add(a.root);
    if (who.startsWith('hero') && L.neck === 'scarf') a.bone.spine_03.add(scarfTail(packed(who)!.bones, L.xc));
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
    if (L.top === 'jacket') { add(RB(.05, .58, .03, .02), M(shade(L.tc, .7)), 0, .84, .24, body); [-1, 1].forEach((s) => add(RB(.14, .2, .04, .04), M(shade(L.tc, .85)), s * .1, 1.08, .23, body).rotation.z = s * .5); add(RB(.15, .14, .03, .03), M('#FFFFFF'), 0, 1.06, .22, body); }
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
  if (L.extra === 'backpack') { add(RB(.42, .48, .2, .1), M(L.xc), 0, .88, -.3, body); add(RB(.3, .18, .06, .05), M(shade(L.xc, .85)), 0, .76, -.41, body); [-1, 1].forEach((s) => add(RB(.05, .5, .04, .02), M(shade(L.xc, .7)), s * .15, .9, .2, body)); }
  if (L.extra === 'bag') { const b = grp(0, 0, 0, arms[1]); add(RB(.22, .24, .1, .05), M(L.xc), .02, -.62, .05, b); add(TOR(.07, .015, 5, 12, Math.PI), M(shade(L.xc, .7)), .02, -.5, .05, b); }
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
  if (L.hat === 'bow') { const b = grp(.2, .33, .12, head); b.rotation.z = -.4; [-1, 1].forEach((s) => add(CONE(.08, .16, 8), c, s * .09, 0, 0, b).rotation.z = s * Math.PI / 2); add(SPH(.045, 8, 6), c, 0, 0, 0, b); }
  if (L.hat === 'band') { const big = L.hair === 'afro' ? wide : L.hair === 'curly' || L.hair === 'buns' ? 1.15 : 1, r = add(TOR(.4 * big, .04, 6, 28, Math.PI * 1.1), c, 0, .08, .02, head); r.rotation.set(-.45, 0, -Math.PI * .05); r.scale.set(.98, .95, 1); }   // ear to ear over the top
  if (L.hat === 'headphones') { add(TOR(.42, .03, 6, 26, Math.PI), M('#2F3E66'), 0, .02, 0, head); [-1, 1].forEach((s) => add(CYL(.11, .11, .08, 16), c, s * .41, -.02, 0, head).rotation.z = Math.PI / 2); }
  if (L.hat === 'straw') { add(CYL(.62, .62, .03, 24), c, 0, .2, 0, head); add(CYL(.3, .36, .26, 18), c, 0, .33, -.02, head); add(CYL(.37, .37, .05, 18), M('#E53935'), 0, .23, -.02, head); }
  if (L.hat === 'hijab') {
    cap(head, c, 2.45, 1.55, .9, .88, .84, .03, -.03);                 // around the head, the face stays open
    const fr = add(TOR(.34, .035, 8, 28, Math.PI * 1.4), M(shade(L.hatc, .88)), 0, -.02, .19, head); fr.rotation.z = -Math.PI * .2; fr.scale.set(1, 1.08, .5);
    const d = add(LATHE('drape', [[0, 1.0], [.38, 1.0], [.4, 1.06], [.33, 1.2], [.2, 1.34], [0, 1.35]]), c, 0, 0, 0, body); d.scale.z = .86;
  }
}
function glassesOf(L: Look, head: THREE.Object3D) {
  const fr = M(L.glasses === 'sun' ? '#1F2937' : L.glasses === 'square' ? '#2F3E66' : '#7A5236', { roughness: .4 });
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
    if (!SR) { SR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); SR.outputColorSpace = THREE.SRGBColorSpace; naturalColours(SR); SR.setPixelRatio(Math.min(2, devicePixelRatio || 1)); }
    const sc = new THREE.Scene(); sc.add(new THREE.HemisphereLight('#FFFFFF', '#B89A80', 2.1)); const d = new THREE.DirectionalLight('#FFE7C4', 2.2); d.position.set(-3, 5, 6); sc.add(d);
    const p = buildPerson(look); p.rotation.y = ry; sc.add(p);
    const cam = new THREE.PerspectiveCamera(frame === 'full' ? 24 : 22, w / h, .1, 50);
    if (frame === 'full') { const tall = p.userData.who === 'kid' ? .74 : 1; cam.position.set(0, 1.7 * tall, 6.6 * tall); cam.lookAt(0, 1.08 * tall, 0); } else if (p.userData.adult) { const f = headFit(p.userData.who!), y = f.centre.y + f.size.y * .04, d = f.size.y * 4.3; cam.position.set(0, y + d * .04, d); cam.lookAt(0, y, 0); } else { cam.position.set(0, 1.95, 3.25); cam.lookAt(0, 1.72, 0); }
    SR.setSize(w, h, false); SR.setClearColor(0, 0); SR.render(sc, cam);
    const url = SR.domElement.toDataURL('image/png');
    p.traverse((o) => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) { m.geometry.dispose(); m.skeleton.dispose(); } });
    if (SNAP.size > 60) SNAP.delete(SNAP.keys().next().value!);
    SNAP.set(key, url); return url;
  } catch { return null; }
}
