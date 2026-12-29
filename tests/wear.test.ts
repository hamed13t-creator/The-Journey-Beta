import { describe, expect, it } from 'vitest';
// @ts-expect-error node is there when the tests run
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'fflate';
import { HERO0, LOOKS, normLook } from '../src/island/people';
import { choose, COLOURS, fits, GROUPS, nameOf, OUTFITS, shapes, surprise, wear, wears } from '../src/island/wear';

const girl = normLook({ ...HERO0, body: 'f' }), boy = normLook({ ...HERO0, body: 'm' });
describe('what the hero can wear', () => {
  it('offers only things that can be drawn, each with a name', () => {
    for (const g of GROUPS) for (const body of ['f', 'm']) {
      if (g.shape) for (const v of shapes(g.shape, body)) { expect(LOOKS[g.shape], `${g.id} ${v}`).toContain(v); expect(nameOf(v)).not.toBe(v); }
      if (g.colour) { expect(new Set(COLOURS[g.colour]).size).toBe(COLOURS[g.colour].length); for (const c of COLOURS[g.colour]) expect(normLook({ ...girl, [g.colour]: c })[g.colour]).toBe(c); }
    }
  });
  it('keeps what the player chose: trousers have a colour, and the scarf comes off', () => {
    const l = normLook({ ...boy, bc: '#4F6B45', neck: 'none' }); expect([l.bc, l.neck]).toEqual(['#4F6B45', 'none']); expect(normLook(JSON.parse(JSON.stringify(l)))).toEqual(l);
  });
  it('a hero saved before there was a choice still wears the scarf and the brown trousers', () => {
    const l = normLook({ body: 'f', top: 'ranger', bc: '#334155', extra: 'backpack', tc: '#245F6B' }); expect(l.neck).toBe('scarf'); expect(l.bc).toBe('#6B5236'); expect(l.extra).toBe('none');       // the backpack is no piece of clothing any more: it is the bag
  });
  it('an outfit changes the clothes, not the person, and shows that it is worn', () => {
    for (const o of OUTFITS) for (const who of [girl, boy]) { const l = wear(who, o); expect([l.body, l.skin, l.hair, l.hc, l.glasses]).toEqual([who.body, who.skin, who.hair, who.hc, who.glasses]); expect(wears(l, o)).toBe(true); expect(fits(l)).toEqual(l); }
    expect(wear(normLook({ ...girl, hat: 'hijab' }), OUTFITS[1]).hat).toBe('hijab');
  });
  it('a boy who was a girl a moment ago wears no skirt', () => { const l = fits(normLook({ ...girl, top: 'dress', bottom: 'skirt', hat: 'hijab', body: 'm' })); expect([l.top, l.bottom, l.hat]).toEqual(['tunic', 'pants', 'none']); });
  it('every choice is seen: trousers chosen with a dress on bring a shirt with them', () => {
    const d = normLook({ ...girl, top: 'dress' }), a = normLook({ ...girl, top: 'abaya' });
    expect(choose(d, 'bottom', 'shorts')).toMatchObject({ top: 'tee', bottom: 'shorts' }); expect(choose(a, 'bc', '#4F6B45')).toMatchObject({ top: 'tunic', bc: '#4F6B45' });
    expect(choose(d, 'shoes', '#2A2A2A')).toMatchObject({ top: 'dress', shoes: '#2A2A2A' }); expect(choose(girl, 'top', 'dress').top).toBe('dress');
  });
  it('dungarees go over a shirt, not over a coat', () => {
    expect(choose(girl, 'bottom', 'dungarees')).toMatchObject({ top: 'tunic', bottom: 'dungarees' }); expect(choose(choose(boy, 'bottom', 'dungarees'), 'top', 'raincoat').bottom).toBe('pants'); expect(choose(choose(boy, 'bottom', 'dungarees'), 'top', 'tee').bottom).toBe('dungarees');
  });
  it('at the wardrobe only the clothes change', () => { for (let i = 0; i < 40; i++) { const l = surprise(boy, true); expect([l.hair, l.hc, l.skin]).toEqual([boy.hair, boy.hc, boy.skin]); } });
  it('every piece on offer was sewn', () => {
    const buf = gunzipSync(readFileSync('public/art/people.bin')), head = new DataView(buf.buffer, buf.byteOffset).getUint32(0, true), have = new Set((JSON.parse(new TextDecoder().decode(buf.subarray(4, 4 + head))) as { pieces: { n: string }[] }).pieces.map((p) => p.n));
    for (const b of ['f', 'm']) { for (const t of shapes('top', b)) expect(have, t).toContain(`top_${t}_${b}`); for (const t of shapes('bottom', b)) expect(have, t).toContain(`${t === 'dungarees' ? 'bib' : t}_${b}`); for (const t of shapes('feet', b)) expect(have, t).toContain(`feet_${t}_${b}`); for (const n of ['head', 'hands', 'arms', 'legs', 'scarf', 'tucked']) expect(have).toContain(`${n}_${b}`); }
    for (const t of LOOKS.hair) expect(have, t).toContain('hair_' + t); for (const t of shapes('hat', 'f')) if (t !== 'none') expect(have, t).toContain('hat_' + t); expect(have).toContain('beard');
  });
  it('the lucky dip always gives something that can be worn', () => { let k = 0; const r = () => (k = (k * 16807 + 7) % 2147483647) / 2147483647; for (let i = 0; i < 200; i++) { const l = surprise(i % 2 ? girl : boy, false, r); expect(fits(l)).toEqual(l); expect(l.body).toBe(i % 2 ? 'f' : 'm'); } });
});
