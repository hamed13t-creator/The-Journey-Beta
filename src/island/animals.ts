/**
 * Story beta S1: the animal friend the child picks at profile creation (dog, young goat or cat), built in code.
 * Moving parts (head, tail, 4 legs) stay separate so they can walk, wag and hop; the rest is baked into one mesh.
 * About 0.35 m tall in the world (1 unit = 1 m), facing +z.
 */
import * as THREE from 'three';
import { RB, SPH, CYL, CONE, TOR, M, grp, add, part, bake } from './kit';
import { Beast, hasBeast, type BeastKind } from './beasts';

export type Pet = 'dog' | 'goat' | 'cat';
export const PETS: { id: Pet; emoji: string; name: string; care: string }[] = [
  { id: 'dog', emoji: '🐕', name: 'Dog', care: 'Loyal and brave. Needs water, food, walks and play.' },
  { id: 'goat', emoji: '🐐', name: 'Young goat', care: 'Curious and clever. Eats leaves and hay, needs water and a friend.' },
  { id: 'cat', emoji: '🐈', name: 'Cat', care: 'Quiet and quick. Needs water, food and a warm place to sleep.' },
];
export const PET_NAMES: Record<Pet, string> = { dog: 'Pip', goat: 'Nibbles', cat: 'Miso' };

export type Animal = THREE.Group & { userData: { head: THREE.Object3D; tail: THREE.Object3D; legs: THREE.Object3D[]; pet: Pet; beast?: Beast } };

/** How tall each animal stands on the island (1 unit = 1 m on the ground; friends are a little big so children can see them). */
export const TALL: Record<BeastKind, number> = { dog: 0.42, goat: 0.46, cat: 0.38, hen: 0.24, donkey: 0.78, ox: 0.74 };
/** An animal with a real skeleton: it plays clips, so the simple moving parts stay empty. */
export function buildBeast(kind: BeastKind, pet: Pet = 'goat', tall = TALL[kind]): Animal {
  const g = grp(), beast = new Beast(kind, tall); g.add(beast.root);
  g.userData = { head: grp(), tail: grp(), legs: [], pet, beast };
  return g as unknown as Animal;
}

const LOOK: Record<Pet, { fur: string; dark: string; nose: string }> = {
  dog: { fur: '#C98B4F', dark: '#8A5A30', nose: '#2B2238' },
  goat: { fur: '#F3EEE3', dark: '#B9AE98', nose: '#C98F7A' },
  cat: { fur: '#9AA0A6', dark: '#5F6670', nose: '#E58FA0' },
};

export function buildAnimal(pet: Pet): Animal {
  if (hasBeast(pet)) {
    const a = buildBeast(pet, pet);
    if (pet === 'dog') { const c = add(TOR(0.052, 0.011, 6, 14), M('#C8402F'), 0, 0.295, 0.155, a); c.rotation.x = 1.0; }       // collar
    return a;
  }
  const L = LOOK[pet], fur = M(L.fur), dark = M(L.dark), eye = M('#2B2238', { roughness: 0.3 });
  const g = grp(), body = grp(0, 0, 0, g);
  const len = pet === 'cat' ? 0.3 : 0.34, hgt = pet === 'goat' ? 0.2 : 0.17, legH = pet === 'goat' ? 0.17 : pet === 'cat' ? 0.11 : 0.13;
  add(RB(0.17, hgt, len, 0.07), fur, 0, legH + hgt / 2, 0, body);
  if (pet === 'dog') add(RB(0.172, 0.06, 0.16, 0.03), dark, 0, legH + hgt - 0.02, -0.04, body);                    // a darker back patch
  // legs: pivots at the hips so they can swing
  const legs = [[-0.055, len / 2 - 0.05], [0.055, len / 2 - 0.05], [-0.055, -len / 2 + 0.05], [0.055, -len / 2 + 0.05]].map(([x, z]) => {
    const lg = part(grp(x, legH, z, g));
    add(CYL(0.022, 0.018, legH, 6), pet === 'goat' ? dark : fur, 0, -legH / 2, 0, lg);
    add(SPH(0.024, 6, 4), dark, 0, -legH + 0.01, 0.01, lg);
    return lg;
  });
  // head
  const head = part(grp(0, legH + hgt * 0.95, len / 2 + 0.02, g));
  add(RB(0.14, 0.13, 0.14, 0.05), fur, 0, 0.04, 0.03, head);
  add(SPH(0.012, 6, 4), eye, -0.035, 0.07, 0.1, head); add(SPH(0.012, 6, 4), eye, 0.035, 0.07, 0.1, head);
  if (pet === 'dog') {
    add(RB(0.08, 0.06, 0.08, 0.025), fur, 0, 0.01, 0.11, head); add(SPH(0.018, 6, 4), M(L.nose), 0, 0.03, 0.155, head);
    [-1, 1].forEach((s) => { const e = add(RB(0.04, 0.08, 0.02, 0.01), dark, s * 0.06, 0.06, 0.0, head); e.rotation.z = s * 0.5; });
    add(CYL(0.075, 0.075, 0.02, 10), M('#E8402F'), 0, -0.03, -0.02, head);                                          // collar
  } else if (pet === 'goat') {
    add(RB(0.07, 0.06, 0.07, 0.025), fur, 0, 0.0, 0.1, head); add(SPH(0.014, 6, 4), M(L.nose), 0, 0.01, 0.14, head);
    [-1, 1].forEach((s) => { add(CONE(0.014, 0.05, 5), M('#8A7C66'), s * 0.03, 0.12, 0.0, head).rotation.x = -0.4;
      const e = add(RB(0.05, 0.02, 0.03, 0.008), fur, s * 0.08, 0.05, 0.02, head); e.rotation.z = s * -0.3; });
    add(CONE(0.015, 0.04, 5), M(L.dark), 0, -0.04, 0.11, head).rotation.x = Math.PI;                                // little beard
  } else {
    add(SPH(0.012, 6, 4), M(L.nose), 0, 0.03, 0.105, head);
    [-1, 1].forEach((s) => { const e = add(CONE(0.03, 0.06, 4), fur, s * 0.045, 0.13, 0.02, head); e.rotation.z = s * -0.2; });
    add(RB(0.06, 0.03, 0.1, 0.012), dark, 0, 0.105, 0.0, head);                                                    // a darker stripe on top
  }
  // tail
  const tail = part(grp(0, legH + hgt * 0.8, -len / 2, g));
  if (pet === 'cat') { const c = add(CYL(0.014, 0.012, 0.2, 6), fur, 0, 0.09, -0.03, tail); c.rotation.x = -0.4; }
  else if (pet === 'dog') { const c = add(CYL(0.016, 0.01, 0.12, 6), fur, 0, 0.05, -0.03, tail); c.rotation.x = -0.7; }
  else add(SPH(0.025, 6, 4), fur, 0, 0.02, -0.01, tail);
  g.userData = { head, tail, legs, pet };
  return bake(g, false) as Animal;
}

/** Dusty the donkey (S3): grey-brown, long ears, a pale nose, a pack saddle with two baskets. About 0.5 m at the back. */
export function buildDonkey(): Animal {
  if (hasBeast('donkey')) {
    const a = buildBeast('donkey'), load = grp(0, 0, 0, a), h = TALL.donkey;
    add(RB(0.25, 0.045, 0.2, 0.02), M('#7A4A26'), 0, h * 0.735, 0, load);                                                      // pack saddle
    [-1, 1].forEach((s) => add(RB(0.08, 0.14, 0.18, 0.03), M('#B98F45'), s * 0.15, h * 0.61, 0, load));                       // two baskets, balanced
    bake(load, false); return a;
  }
  const fur = M('#8D8178'), pale = M('#E7DED3'), dark = M('#4A403A'), eye = M('#2B2238', { roughness: 0.3 }), basket = M('#C99A3E');
  const g = grp(), legH = 0.26, hgt = 0.24, len = 0.5;
  add(RB(0.22, hgt, len, 0.09), fur, 0, legH + hgt / 2, 0, g);
  add(RB(0.23, 0.05, 0.2, 0.02), M('#7A4A26'), 0, legH + hgt + 0.01, 0, g);                                       // pack saddle
  [-1, 1].forEach((s) => add(RB(0.08, 0.13, 0.16, 0.03), basket, s * 0.15, legH + hgt * 0.6, 0, g));               // two baskets, balanced
  const legs = [[-0.07, len / 2 - 0.07], [0.07, len / 2 - 0.07], [-0.07, -len / 2 + 0.07], [0.07, -len / 2 + 0.07]].map(([x, z]) => {
    const lg = part(grp(x, legH, z, g));
    add(CYL(0.03, 0.025, legH, 6), fur, 0, -legH / 2, 0, lg);
    add(CYL(0.032, 0.032, 0.04, 6), dark, 0, -legH + 0.02, 0, lg);
    return lg;
  });
  const head = part(grp(0, legH + hgt * 0.9, len / 2, g));
  const neck = add(RB(0.1, 0.18, 0.1, 0.04), fur, 0, 0.06, 0.02, head); neck.rotation.x = 0.5;
  add(RB(0.11, 0.11, 0.2, 0.05), fur, 0, 0.13, 0.11, head);
  add(RB(0.1, 0.09, 0.07, 0.04), pale, 0, 0.11, 0.22, head);                                                       // pale nose
  add(SPH(0.012, 6, 4), eye, -0.05, 0.17, 0.14, head); add(SPH(0.012, 6, 4), eye, 0.05, 0.17, 0.14, head);
  [-1, 1].forEach((s) => { const e = add(CONE(0.03, 0.17, 5), fur, s * 0.04, 0.27, 0.06, head); e.rotation.z = s * -0.25; });
  add(RB(0.03, 0.08, 0.14, 0.01), dark, 0, 0.18, 0.0, head);                                                       // mane
  const tail = part(grp(0, legH + hgt * 0.85, -len / 2, g));
  const t = add(CYL(0.012, 0.01, 0.2, 5), fur, 0, -0.09, -0.02, tail); t.rotation.x = 0.25;
  add(SPH(0.03, 6, 4), dark, 0, -0.2, -0.04, tail);
  g.userData = { head, tail, legs, pet: 'goat' };
  return bake(g, false) as Animal;
}

/** An ox (S4, Land path): big, brown, short horns; two are yoked together to pull the plough. About 0.55 m at the back. */
export function buildOx(dark = false): Animal {
  if (hasBeast('ox')) return buildBeast('ox', 'goat', TALL.ox * (dark ? 0.96 : 1));
  const fur = M(dark ? '#6B4A33' : '#9A6B45'), pale = M('#E7DED3'), hoof = M('#3A302A'), horn = M('#EDE3C8'), eye = M('#2B2238', { roughness: 0.3 });
  const g = grp(), legH = 0.24, hgt = 0.3, len = 0.6;
  add(RB(0.3, hgt, len, 0.1), fur, 0, legH + hgt / 2, 0, g);
  const legs = [[-0.09, len / 2 - 0.08], [0.09, len / 2 - 0.08], [-0.09, -len / 2 + 0.08], [0.09, -len / 2 + 0.08]].map(([x, z]) => {
    const lg = part(grp(x, legH, z, g));
    add(CYL(0.04, 0.035, legH, 6), fur, 0, -legH / 2, 0, lg); add(CYL(0.04, 0.04, 0.04, 6), hoof, 0, -legH + 0.02, 0, lg);
    return lg;
  });
  const head = part(grp(0, legH + hgt * 0.75, len / 2 + 0.02, g));
  add(RB(0.17, 0.16, 0.18, 0.06), fur, 0, 0.02, 0.06, head);
  add(RB(0.14, 0.09, 0.08, 0.04), pale, 0, -0.02, 0.15, head);
  add(SPH(0.013, 6, 4), eye, -0.07, 0.06, 0.12, head); add(SPH(0.013, 6, 4), eye, 0.07, 0.06, 0.12, head);
  [-1, 1].forEach((s) => { const h2 = add(CONE(0.02, 0.09, 5), horn, s * 0.1, 0.11, 0.04, head); h2.rotation.z = s * -1.0; });
  const tail = part(grp(0, legH + hgt * 0.9, -len / 2, g));
  add(CYL(0.012, 0.01, 0.26, 5), fur, 0, -0.13, -0.01, tail); add(SPH(0.03, 6, 4), hoof, 0, -0.27, -0.01, tail);
  g.userData = { head, tail, legs, pet: 'goat' };
  return bake(g, false) as Animal;
}
