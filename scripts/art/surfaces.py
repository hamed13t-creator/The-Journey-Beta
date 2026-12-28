"""The surfaces of the buildings: worn stone, plaster, limewash, bricks, old boards, squared blocks and roof tiles, each with its colour, its relief and its roughness.
Everything is made from numbers and repeats without a seam. The places inside each picture are those of the building kit (village.bin).
Run: python3 scripts/art/surfaces.py public/art   (numpy, scipy, pillow)"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
OUT = sys.argv[1]; N = 1024; R = np.random.default_rng(7)
V, U = np.mgrid[0:N, 0:N] / N

def noise(fx, fy=None, oct=4, seed=0, gain=.5):
    """Cloudy noise around zero (about -1..1) that repeats; fx, fy = how many waves fit into the picture."""
    fy = fy or fx; r = np.random.default_rng(seed); ky, kx = np.meshgrid(np.fft.fftfreq(N, 1 / N), np.fft.fftfreq(N, 1 / N), indexing='ij'); k = np.maximum(np.hypot(kx / fx, ky / fy), 1e-9)
    out = np.real(np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * np.where(k < 1, np.exp(-((1 - k) / .6) ** 2), k ** (np.log2(gain) - 1)) * np.exp(-(k / 2 ** oct) ** 2)))
    return out / out.std() / 2.2
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): return a * (1 - k[..., None]) + np.asarray(b) * k[..., None]
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def cells(px, py, squash):
    """The nearest and second nearest stone of every point; the picture repeats. `squash` = how much wider than high."""
    q = np.stack([(px + i) for i in (-1, 0, 1) for _ in (0, 1, 2)], 0).ravel(), np.stack([(py + j) for _ in (0, 1, 2) for j in (-1, 0, 1)], 0).ravel(); t = cKDTree(np.stack([q[0], q[1] * squash], 1)); wob = .010
    d, i = t.query(np.stack([(U + noise(9, oct=3, seed=91) * wob).ravel(), ((V + noise(9, oct=3, seed=92) * wob) * squash).ravel()], 1), k=2, workers=-1); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % len(px)).reshape(N, N)

def save(name, col, h, rough, deep, ao=None):
    """`h` = height in the unit of a pixel; `deep` = how strong the relief looks."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * deep; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * deep; n = np.stack([-gx, -gy, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    if ao is None: ao = np.clip(1 - np.clip(gaussian_filter(h, 14, mode='wrap') - h, 0, None) * .16, .25, 1)
    col = np.clip(col * (.55 + .45 * ao[..., None]), 0, 1); img = lambda a, q, s=N: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((s, s), Image.LANCZOS)
    img(col, 0).save(f'{OUT}/v-{name}.webp', quality=80, method=6); img(n * .5 + .5, 0).save(f'{OUT}/v-{name}-n.webp', quality=82, method=6)
    img(np.stack([ao, np.clip(rough, .04, 1), np.zeros_like(ao)], 2), 0, 512).save(f'{OUT}/v-{name}-r.webp', quality=75, method=6)

# ---- a wall of field stones in lime mortar (2 x 2 m)
def rubble(n, squash, seed, joint=.011):
    r = np.random.default_rng(seed); p = r.random((n, 2))
    for _ in range(3):
        a, b, i = cells(p[:, 0], p[:, 1], squash); m = np.bincount(i.ravel(), minlength=n) + 1e-9
        for k, G in ((0, U), (1, V)): dd = (G - p[i, k] + .5) % 1 - .5; p[:, k] = (p[:, k] + .75 * np.bincount(i.ravel(), dd.ravel(), n) / m) % 1
    a, b, i = cells(p[:, 0], p[:, 1], squash); edge = b - a + noise(26, oct=3, seed=seed + 1) * .004; return p, i, edge, step(joint, joint + .034, edge)
p, i, edge, body = rubble(74, 1.6, 3); one = R.random((74, 6)); dx = (U - p[i, 0] + .5) % 1 - .5; dy = (V - p[i, 1] + .5) % 1 - .5
f1, f2, f3 = noise(7, seed=11), noise(30, seed=12, oct=4), noise(120, seed=13, oct=2)
h = body * (7 + 4 * one[i, 0] + 26 * (one[i, 1] - .5) * dx + 26 * (one[i, 2] - .5) * dy + 1.6 * f2) + (1 - body) * (1.1 * f2 + 1.3 * f3) + .55 * f3
tones = np.array([hexc(c) for c in ('#AFA28A', '#9A8F7C', '#BDAE90', '#8B8374', '#A79678', '#B9AD97')]); c = tones[(one[:, 3] * 6).astype(int)][i] * (.86 + .28 * one[i, 4])[..., None] * (1 + .13 * f2 + .07 * f3 + .08 * f1)[..., None]
c = mix(c, hexc('#8A8069') * 1.0, .8 * (1 - body)) * (1 + .08 * (1 - body) * f3)[..., None]; lichen = step(.55, .95, f2 + .8 * noise(4, seed=15)) * body; c = mix(c, hexc('#B9B48C'), lichen * .45); moss = step(.5, 1.1, noise(5, seed=16) + .5 * f2) * (1 - body); c = mix(c, hexc('#5E6340'), moss * .5)
save('stone', c * 1.02, h, .9 + .05 * f2 - .14 * body * one[i, 5], .38)

# ---- limewash on plaster (3 x 3 m): the trowel, thin cracks, water stains, places where a coat has come off
big, mid, fine, tr = noise(3, seed=21), noise(12, seed=22), noise(90, seed=23, oct=3), noise(5, 34, seed=24, oct=3); warp = noise(5, seed=25, oct=5) * .55 + noise(3, seed=26) * .5
crack = np.exp(-(np.abs(warp) / .0065) ** 2) * step(.15, .7, noise(4, seed=27)); chip = step(.98, 1.16, noise(9, seed=28, oct=5) + .55 * big)
h = 1.5 * mid + .5 * tr + .42 * fine - 3 * crack - 2.6 * chip; c = np.ones((N, N, 3)) * hexc('#C3B591') * (1 + .075 * big + .05 * mid + .035 * fine + .03 * tr)[..., None]
stain = step(.25, 1.2, noise(9, 2, seed=29, oct=3) + .4 * big); c = mix(c, hexc('#A08C66'), stain * .28); c = mix(c, hexc('#A9977A'), chip * .7); c = mix(c, hexc('#4E4334'), crack * .75)
save('plaster', c, h, .86 + .07 * fine - .1 * step(0, 1, mid), .34)

# ---- thick white limewash (3 x 3 m): many coats, drips, blisters; where it has come off, the grey plaster under it
peel = step(1.22, 1.28, noise(5, seed=151, oct=6) + .6 * noise(2, seed=152)); rim = np.clip(peel - gaussian_filter(peel, 5, mode='wrap'), 0, 1); m2, f4 = noise(11, seed=153), noise(100, seed=154, oct=3); hair = np.exp(-((noise(6, seed=155, oct=5) * .5 + noise(3, seed=156) * .5) / .005) ** 2) * step(.3, .8, noise(4, seed=157))
h = 1.7 * m2 + .4 * f4 + .5 * noise(6, 30, seed=158, oct=3) - 3.4 * peel - 2.4 * hair; c = np.ones((N, N, 3)) * hexc('#E6E0D0') * (1 + .035 * noise(3, seed=159) + .03 * m2 + .025 * f4)[..., None]; c = mix(c, hexc('#CDBF9F'), step(.2, 1.3, noise(10, 2, seed=160, oct=3)) * .3); c = mix(c, hexc('#A59A84') * 1.0, peel * .85) * (1 + .1 * peel * noise(60, seed=161))[..., None]; c = mix(c, hexc('#6E6350'), hair * .6)
save('lime', c, h, .88 + .06 * f4 - .08 * step(0, 1, m2) * (1 - peel), .36)

# ---- wood: light boards, dark boards (both run along u), the ends of boards, iron, and a plain grey
def grain(y0, y1, seed, rings):
    """Growth rings cut lengthwise: they flow around knots; long thin cracks follow them."""
    q = (V - y0) / (y1 - y0); w = q * rings + .9 * noise(2, 5, seed=seed, oct=3) + .16 * noise(6, 30, seed=seed + 1); r = np.random.default_rng(seed)
    knot = np.zeros((N, N))
    for _ in range(3): kx, ky, s = r.random(), r.uniform(.12, .88), r.uniform(.014, .026); d = np.hypot(((U - kx + .5) % 1 - .5) / 2.1, (q - ky) * (y1 - y0)) / s; w = w + 1.9 * np.exp(-d ** 1.3) * np.sign(q - ky + 1e-6) * np.minimum(1, np.abs(q - ky) * 24); knot = np.maximum(knot, np.exp(-(d / .75) ** 4))
    late = (.5 + .5 * np.sin(w * 6.283)) ** 2.2; fib = noise(7, 260, seed=seed + 2, oct=2); long = noise(3, 90, seed=seed + 3, oct=3); split = step(1.02, 1.4, noise(3, 120, seed=seed + 4, oct=2) + .35 * noise(4, seed=seed + 5)); return late, fib, long, split, knot
c = np.ones((N, N, 3)) * .5; h = np.zeros((N, N)); rough = np.full((N, N), .82)
for y0, y1, seed, a, b, k in ((0, .308, 31, '#BE9A6E', '#86684A', 12), (.308, .61, 47, '#8A6A50', '#5A4231', 13)):
    late, fib, long, split, knot = grain(y0, y1, seed, k); m = (V >= y0) & (V < y1); g = mix(np.ones((N, N, 3)) * hexc(a), hexc(b), np.clip(.62 * late + .16 * fib + .1, 0, 1)) * (1 + .13 * long + .07 * noise(3, seed=seed + 7))[..., None]
    g = mix(g, np.full(3, (g[m].mean())), np.full((N, N), .16)); g = mix(g, hexc(b) * .45, np.clip(knot * .55 + split * .85, 0, 1)); c[m] = g[m]; h[m] = (1.5 * late + .75 * fib + .8 * long - 5 * split - 1.2 * knot)[m]; rough[m] = (.78 + .1 * fib + .1 * long - .1 * late)[m]
xs = [0, .062, .146, .328, .494, .575, .647, .79, .93, 1]; m = (V >= .61) & (V < .795); g = np.ones((N, N, 3)) * hexc('#2E2118'); e = np.zeros((N, N))
for k in range(len(xs) - 1):
    a, b = xs[k], xs[k + 1]; cx, cy = (a + b) / 2 + R.uniform(-.02, .02), .70 + R.uniform(-.02, .02); inn = step(0, .008, np.minimum(np.minimum(U - a - .004, b - .004 - U), np.minimum(V - .622, .784 - V))); d = np.hypot(U - cx, V - cy) * (1 + .05 * noise(4, seed=60 + k)); ring = (.5 + .5 * np.sin(d * 620 + 2 * noise(5, seed=70 + k))) ** 2; ray = step(.985, .999, np.abs(np.cos(np.arctan2(V - cy, U - cx) * 2.5 + k + .3 * noise(8, seed=75)))) * step(.01, .05, d); o = mix(np.ones((N, N, 3)) * hexc('#94714B' if k < 5 else '#8A7450') * R.uniform(.85, 1.1), hexc('#57402B'), ring * .55); o = mix(o, hexc('#2A1C12'), ray * .5); g = mix(g, o, inn); e += inn * (3 + ring - 2 * ray)
c[m] = g[m]; h[m] = e[m]; m = V >= .795; rust = step(.1, .9, noise(12, seed=81, oct=5)); g = mix(np.ones((N, N, 3)) * hexc('#6F7476') * (1 + .08 * noise(30, seed=82))[..., None], hexc('#7A4B2E'), rust * .55); c[m] = g[m]; h[m] = (1.2 * noise(24, seed=83) + 1.4 * rust)[m]; rough[m] = (.45 + .4 * rust)[m]
save('wood', c, h, rough, .3)

# ---- rows of stone: rubble courses above, a long slab, squared blocks below
def courses(y0, y1, rows, wide, seed, vary):
    r = np.random.default_rng(seed); q = (V - y0) / (y1 - y0) * rows; row = np.clip(np.floor(q), 0, rows - 1).astype(int); id_ = np.zeros((N, N), int); e = np.zeros((N, N)); base = 0; wob = noise(12, seed=seed + 1) * .004
    for k in range(rows):
        w = np.cumsum(1 + vary * (r.random(wide) - .5)); w = np.concatenate([[0], w / w[-1]]); off = r.random(); u = (U + wob + off) % 1; j = np.clip(np.searchsorted(w, u, side='right') - 1, 0, wide - 1); m = row == k; ex = np.minimum(u - w[j], w[j + 1] - u); ey = np.minimum(q - k, k + 1 - q) * (y1 - y0) / rows + wob; e[m] = np.minimum(ex, ey)[m]; id_[m] = (base + j)[m]; base += wide
    return id_, e, base
c = np.ones((N, N, 3)); h = np.zeros((N, N)); f2, f3 = noise(34, seed=101), noise(130, seed=102, oct=2)
for y0, y1, rows, wide, seed, vary, tint, rd in ((0, .325, 2, 9, 111, 1.0, '#9C9484', .016), (.325, .585, 1, 2, 121, 0, '#989184', .006), (.585, 1, 4, 5, 131, .55, '#A29884', .010)):
    id_, e, n = courses(y0, y1, rows, wide, seed, vary); t = np.random.default_rng(seed + 5).random((n, 3)); body = step(.0035, .0035 + rd, e + .0012 * f2); m = (V >= y0) & (V < y1)
    g = np.ones((N, N, 3)) * hexc(tint) * (.84 + .3 * (t[id_, 0] if rows > 1 else .5 + 0 * f2))[..., None] * (1 + .11 * f2 + .06 * f3)[..., None]; g[..., 0] *= 1 + .05 * (t[id_, 1] - .5); g = mix(g, hexc('#857A64'), (1 - body) * .85); wear = np.exp(-((e - .012) / .006) ** 2) * step(.2, .9, f2); g = mix(g, hexc('#C6BCA5'), wear * .35); c[m] = g[m]; h[m] = (body * (6 + 2.5 * t[id_, 2] + 1.1 * f2) + .6 * f3)[m]
save('rock', c, h, .88 + .06 * f2, .36)

# ---- bricks in lime mortar (1.2 x 1.2 m), long and short in turn
rows = 16; q = V * rows; j = np.clip(np.floor(q), 0, rows - 1).astype(int); per = np.where(j % 2, 10, 5); u = (U + .1 * (j % 2 == 0) + .05 * (j % 2) + noise(20, seed=171) * .0015) % 1 * per; k = np.floor(u).astype(int); t = np.random.default_rng(172).random((rows, 11, 4))[j, k]
f2, f3 = noise(28, seed=173, oct=5), noise(110, seed=174, oct=2); e = np.minimum(np.minimum(u - k, k + 1 - u) / per, np.minimum(q - j, j + 1 - q) / rows) + .0016 * f2; body = step(.0032, .0105, e); worn = step(.9, 1.3, noise(8, seed=175, oct=5) + .4 * t[..., 3]) * body
tones = np.array([hexc(a) for a in ('#A65F45', '#93503B', '#B4735A', '#874A3A', '#9E6A52', '#7A4638')]); c = tones[(t[..., 0] * 6).astype(int)] * (.88 + .22 * t[..., 1])[..., None] * (1 + .12 * f2 + .07 * f3)[..., None]; c = mix(c, hexc('#B9AC93'), 1 - body); c = mix(c, hexc('#C9BDA6'), step(.55, 1.2, f2 + .7 * noise(4, seed=176)) * .35); c = mix(c, hexc('#B98468'), worn * .5)
save('brick', c, body * (7 + 3 * t[..., 2] + 1.1 * f2) - 4 * worn + .6 * f3, .88 + .06 * f2, .36)

# ---- clay tiles: six in a row, four rows, each one lies over the next; sun, soot and a little lichen
row = (V - .137) * 4; j = np.floor(row).astype(int) % 4; dn = row - np.floor(row); wob = noise(40, seed=140) * .02; k = np.floor(U * 6).astype(int); x = (U * 6) % 1; t = np.random.default_rng(141).random((4, 6, 4)); T = t[j, k]
barrel = np.sqrt(np.clip(1 - ((x - .5) * 1.96) ** 2, 0, 1)); f2, f3 = noise(30, seed=142), noise(120, seed=143, oct=2); lip = step(1.0, .955, dn + wob * .5); under = np.exp(-(dn + wob) * 11)
h = 15 * barrel + 5 * dn * lip + .9 * f2 + .5 * f3; tones = np.array([hexc(q) for q in ('#B26B50', '#A05D46', '#BD8063', '#925543', '#AC7058')]); c = tones[(T[..., 0] * 5).astype(int)] * (.88 + .22 * T[..., 1])[..., None] * (1 + .1 * f2 + .06 * f3)[..., None]
c = mix(c, hexc('#C08A66'), step(.3, 1, f2 + .6 * noise(6, seed=144)) * .3 * barrel); c = c * (1 - .62 * under - .5 * (1 - step(0, .16, np.minimum(x, 1 - x))))[..., None]; li = step(.75, 1.2, noise(16, seed=145, oct=5) + .5 * noise(3, seed=146)); c = mix(c, hexc('#A9A67E'), li * .5); mo = step(.6, 1.2, noise(9, seed=147, oct=5)) * np.exp(-dn * 5); c = mix(c, hexc('#5B6138'), mo * .7)
save('tiles', c, h, .84 + .08 * f2, .30, np.clip(1 - .6 * under - .35 * (1 - step(0, .2, np.minimum(x, 1 - x))), .2, 1))
