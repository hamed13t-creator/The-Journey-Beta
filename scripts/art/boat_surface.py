"""The surfaces of the family's boat: old paint that has come off at the edges of the boards, varnish, grey floor boards, fresh wood, iron, rope, net, tar; and her two sails.
Run: N=2048 python3 scripts/art/boat_surface.py public/art   (numpy, scipy, pillow)"""
from picture import *
from strips import STRIPS, WIDE
PX = N / WIDE; c = np.ones((N, N, 3)) * .5; h = np.zeros((N, N)); rough = np.full((N, N), .8)
f1, f2, f3 = noise(6, seed=1), noise(34, seed=2, oct=5), noise(160, seed=3, oct=3); brush = noise(5, 330, seed=4, oct=2); long = noise(4, 60, seed=5, oct=4)
def strip(name):
    """Where the strip lies, and how far down it a point is (0..1)."""
    a, b = STRIPS[name]; y0, y1 = round(a * N), round(b * N); return (slice(y0, y1), slice(None)), np.linspace(0, 1, y1 - y0)[:, None] * np.ones((1, N)), y1 - y0
def wood(m, q, px, light, dark, seed, rings, knots=2):
    """Growth rings cut lengthwise; they flow around the knots."""
    w = q * rings + 1.1 * noise(3, 9, seed=seed, oct=3)[m] + .2 * noise(9, 60, seed=seed + 1)[m]; r = np.random.default_rng(seed); knot = np.zeros_like(q)
    for _ in range(knots): kx, ky, s = r.random(), r.uniform(.15, .85), r.uniform(9, 16); dy = (q - ky) * px; d = np.hypot(((U[m] - kx + .5) % 1 - .5) * N / 2.3, dy) / s; w = w + 1.7 * np.exp(-d ** 1.2) * np.sign(dy + 1e-6) * np.minimum(1, np.abs(dy) / 5); knot = np.maximum(knot, np.exp(-d ** 2 * 1.6))
    late = (.5 + .5 * np.sin(w * 6.283)) ** 2.4; fib = noise(9, 420, seed=seed + 2, oct=2)[m]; split = step(1.15, 1.5, noise(3, 150, seed=seed + 4, oct=2)[m] + .3 * f1[m])
    g = mix(np.ones((*q.shape, 3)) * hexc(light), hexc(dark), np.clip(.55 * late + .16 * fib + .12, 0, 1)) * (1 + .13 * long[m] + .06 * f2[m])[..., None]; g = mix(g, hexc(dark) * .5, np.clip(knot * .7 + split * .8, 0, 1)); return g, 1.1 * late + .7 * fib - 4 * split - knot, split
def paint(name, colour, under, seed, worn, glossy=.5):
    """Three coats over wood. It cracks along the grain and comes off first at the edges of a board."""
    m, q, px = strip(name); g, hw, _ = wood(m, q, px, '#A98A66', '#6E543B', seed, 9, 1); edge = np.exp(-np.minimum(q, 1 - q) * px / 9)
    loose = noise(16, 60, seed=seed + 11, oct=5)[m] + .55 * noise(5, 12, seed=seed + 12)[m] + worn + .75 * edge; off = step(1.28, 1.34, loose); prim = step(1.16, 1.22, loose); hair = step(1.0, 1.35, noise(8, 210, seed=seed + 13, oct=2)[m] + .35 * f1[m]) * .5
    p = np.ones((*q.shape, 3)) * hexc(colour) * (1 + .05 * f1[m] + .045 * f2[m] + .05 * brush[m] + .02 * f3[m])[..., None]; p = mix(p, np.minimum(1, hexc(colour) * 1.16 + .03), step(.2, 1.1, noise(7, 20, seed=seed + 14)[m]) * .45); p = mix(p, hexc(colour) * .45, hair * .8)
    p = mix(p, hexc(under), prim); c[m] = mix(p, g * .92, off); h[m] = (1 - off) * (3.2 + .8 * brush[m] + .5 * f2[m] + .35 * hw) + off * hw - 1.6 * hair - 1.0 * (prim - off) ; rough[m] = glossy + .06 * f2[m] + (.92 - glossy) * np.maximum(off, .6 * prim) + .1 * hair
paint('red', '#8A3A2C', '#A5705A', 100, -.08, .82); paint('teal', '#2C6C76', '#9FB4AE', 120, -.12); paint('teal2', '#2A6670', '#A9B9B0', 140, .02); paint('cream', '#E9DEC4', '#B9AE98', 160, -.14); paint('cream2', '#E6DABD', '#B3A78F', 180, .0)
m, q, px = strip('varnish'); g, hw, split = wood(m, q, px, '#AE875C', '#6E4F34', 200, 15, 3); dull = step(.55, 1.05, noise(10, 26, seed=207, oct=5)[m] + .25 * f1[m]); c[m] = mix(g, g.mean(2, keepdims=True) * np.array([1.12, 1.0, .84]) * 1.12, dull * .7); h[m] = hw * (.35 + .65 * dull); rough[m] = .36 + .42 * dull + .05 * f2[m] + .3 * split
m, q, px = strip('old'); g, hw, split = wood(m, q, px, '#B2946C', '#7E6243', 220, 15, 3); c[m] = mix(g, g.mean(2, keepdims=True) * np.array([1.04, 1., .92]), np.clip(.35 + .4 * f1[m], 0, .8)); h[m] = 1.3 * hw; rough[m] = .84 + .06 * f2[m]
m, q, px = strip('floor'); g, hw, split = wood(m, q, px, '#A99474', '#736049', 240, 14, 3); tread = step(-.3, .9, noise(3, 5, seed=247)[m]); c[m] = mix(g, g.mean(2, keepdims=True) * np.array([1.03, 1., .93]), .4 + .3 * tread) * (1 + .1 * tread)[..., None]; h[m] = 1.7 * hw; rough[m] = .86 - .1 * tread
m, q, px = strip('raw'); g, hw, split = wood(m, q, px, '#E3C48F', '#C09358', 260, 11, 3); saw = np.sin((U[m] * N + 14 * q) * 2 * np.pi * round(N / 11) / N); c[m] = g * (1 + .02 * saw)[..., None]; h[m] = .8 * hw + .25 * saw; rough[m] = .78
m, q, px = strip('canvas'); k = 2 * np.pi * 512 / 1; weave = np.sin(U[m] * k) * np.sin(q * px / 4 * 2 * np.pi); fold = noise(5, 28, seed=280, oct=3)[m]; c[m] = np.ones((*q.shape, 3)) * hexc('#E9DEC2') * (1 + .035 * weave + .06 * fold + .05 * f1[m])[..., None]; c[m] = mix(c[m], hexc('#A8946C'), step(.6, 1.3, noise(9, seed=281)[m]) * .3); h[m] = .5 * weave + 2.4 * fold; rough[m] = .95
m, q, px = strip('net'); a = U[m] * 128; b = q * 5; d = np.minimum(np.abs((a + b) % 1 - .5), np.abs((a - b) % 1 - .5)); cord = step(.13, .07, d); knot = step(.2, .1, np.hypot((a + b) % 1 - .5, (a - b) % 1 - .5)); k = np.maximum(cord, knot); c[m] = mix(np.ones((*q.shape, 3)) * hexc('#3B382E'), hexc('#8E9A86'), k) * (1 + .12 * f3[m] + .1 * f1[m])[..., None]; h[m] = 3 * k; rough[m] = .95
m, q, px = strip('iron'); rust = step(.0, .9, noise(24, seed=300, oct=5)[m]); c[m] = mix(np.ones((*q.shape, 3)) * hexc('#777C7E') * (1 + .08 * f2[m])[..., None], hexc('#84502F') * 1., rust * .6); h[m] = 1.2 * f2[m] + 1.4 * rust; rough[m] = .5 + .4 * rust
m, q, px = strip('rope'); s = np.abs(np.sin(np.pi * (U[m] * 108 + 3 * q))) ** .7; yarn = np.sin(2 * np.pi * (U[m] * 540 - 6 * q)); c[m] = np.ones((*q.shape, 3)) * hexc('#CDB685') * (.5 + .55 * s + .05 * yarn + .05 * f1[m])[..., None]; h[m] = 7 * s + .5 * yarn; rough[m] = .95
m, q, px = strip('tar'); c[m] = np.ones((*q.shape, 3)) * hexc('#342C26') * (1 + .2 * f2[m])[..., None]; h[m] = 2.5 * f2[m]; rough[m] = .38 + .1 * f2[m]
save('boat', np.clip(c, 0, 1), h, rough, .3)

# ---- the sails: the main sail fills the picture below its falling line (u = along the foot, v = up the mast), the jib is the other half
X, Y = U * 2.6, V * 3.5; jib = U + V > 1; a, b = np.where(jib, 1 - U, U), np.where(jib, 1 - V, V); hyp = 1 - a - b                       # 0 at the leech
f1, f2, f3 = noise(4, seed=401), noise(22, seed=402, oct=5), noise(200, seed=403, oct=2); weave = np.sin(U * 2 * np.pi * 512) * np.sin(V * 2 * np.pi * 512)
def seam(d, w=.0022): return np.exp(-(d / w) ** 2)
lap = (b * 7 + .10 * np.sin(a * 3.1)) % 1; line = np.minimum(lap, 1 - lap) / 7; seams = np.exp(-(line / .0016) ** 2); stitch = seam(np.abs(line - .0042), .0009) * (np.sin(U * 2 * np.pi * 300) > -.2)
cloth = np.where(jib[..., None], hexc('#DDBE8E'), hexc('#EFE4C9')) * (1 + .035 * f1 + .03 * f2 + .02 * weave)[..., None]; panel = np.random.default_rng(3).random(16)[(np.floor(b * 7 + .10 * np.sin(a * 3.1)).astype(int) + 8 * jib) % 16]; cloth *= (.95 + .08 * panel)[..., None]
hem = np.maximum(np.maximum(step(.014, .011, a), step(.012, .009, b)), step(.02, .016, hyp)); hems = np.maximum(np.maximum(seam(a - .0125, .001), seam(b - .0105, .001)), seam(hyp - .018, .0012)); corner = np.zeros((N, N)); rim = np.zeros((N, N))
for ca, cb in ((0, 0), (1, 0), (0, 1)):
    d = np.hypot((a - ca) * 2.6, (b - cb) * 3.5)
    for r in (.2, .3, .4): corner += .33 * step(r, r - .004, d); rim = np.maximum(rim, seam(d - r + .008, .0025))
    e = np.hypot((a - ca * .965 - (ca == 0) * .022) * 2.6, (b - cb * .955 - (cb == 0) * .018) * 3.5); rim = np.maximum(rim, step(.03, .026, e) * step(.012, .016, e))
patch = step(.004, -.004, np.maximum(np.abs((a - .5) * 2.6 + .12 * (b - .18) * 3.5) - .13, np.abs((b - .18) * 3.5 - .1 * (a - .5) * 2.6) - .1)) * ~jib; prim = np.maximum(np.abs((a - .5) * 2.6 + .12 * (b - .18) * 3.5) / .13, np.abs((b - .18) * 3.5 - .1 * (a - .5) * 2.6) / .1); ps = seam(prim - .9, .03) * ~jib
sag = step(.3, 1.2, noise(3, 9, seed=404, oct=4)); cloth = mix(cloth, hexc('#A58F66'), sag * .16 + .3 * step(.10, .0, b) * step(-.6, .8, f2)); cloth = mix(cloth, hexc('#D3C6A2'), patch); cloth *= (1 - .10 * corner - .16 * hem)[..., None]; cloth = mix(cloth, hexc('#7B6A48'), np.clip(.4 * seams + .5 * stitch + .45 * hems + .5 * rim + .45 * ps, 0, .75))
ang = np.arctan2((a - .32) * 2.6, (b - .305) * 3.5); d = np.hypot((a - .32) * 2.6, (b - .305) * 3.5) / .275; k = ang / (2 * np.pi) * 16 % 16; ends = np.array([1, .26, .56, .26] * 4 + [1]); i = np.floor(k).astype(int); t = k - i; p0, p1 = ends[i], ends[i + 1]; w = 2 * np.pi / 16; reach = p0 * p1 * np.sin(w) / (p0 * np.sin(t * w) + p1 * np.sin((1 - t) * w)); star = step(.03, -.03, (d - reach)) * ~jib
cloth = mix(cloth, hexc('#B5472F') * 1., star * (.86 - .22 * step(.2, 1, f2))); edge = seam(d - reach + .05, .02) * ~jib; cloth = mix(cloth, hexc('#6E2A1C'), edge * .5)
crease = noise(3, 8, seed=405, oct=4) ; h = .5 * weave * .6 + 5 * crease + 2.2 * seams + 1.6 * corner + 1.4 * hem + 1.2 * patch + .8 * star - 1.1 * stitch - rim
save('sail', cloth, h, np.full((N, N), .95), .22)
