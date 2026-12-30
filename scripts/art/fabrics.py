"""The picture everybody wears: sixteen small cloths that repeat, and four faces. people.webp = light and colour (0.5 = the colour that the player chose), people-n.webp = relief (red, green) and roughness (blue).
Run: N=256 python3 scripts/art/fabrics.py public/art <Base Characters/Textures of "Universal Base Characters">   (numpy, scipy, pillow)"""
from PIL import ImageDraw
from picture import *
from fabrics_index import TILES
pi2 = 2 * np.pi
if __name__ == '__main__':
    SRC = sys.argv[2]; col = np.zeros((1024, 2048, 3)); nor = np.zeros((1024, 2048, 3)); f1, f2, f3 = noise(4, seed=1), noise(14, seed=2), noise(50, seed=3, oct=2)
    def lay(name, c, h, rough, deep=.5):
        i = TILES.index(name); y, x = i // 4 * N, i % 4 * N; c = c if np.ndim(c) == 3 else np.repeat(np.asarray(c)[..., None], 3, 2); c = c if name == 'eye' else c / c.mean(); g = lambda a: (np.roll(h, -1, a) - np.roll(h, 1, a)) / 2 * deep; n = np.stack([-g(1), -g(0), np.ones((N, N))], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
        col[y:y + N, x:x + N] = c * .5; nor[y:y + N, x:x + N] = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.ones((N, N)) * rough], 2)
    s = lambda k, a=U: np.sin(pi2 * k * a)
    lay('skin', 1 + .03 * f1 + .02 * f3, .5 * f3, .58 + .05 * f2, .25)
    rib = np.abs(s(24)); lay('jersey', .95 + .07 * rib + .03 * f1 + .02 * f3, 1.1 * rib + .25 * s(48, V), .92, .35)
    tw = .5 + .5 * np.sin(pi2 * (32 * U + 32 * V)); fade = step(-.2, 1.2, f1 + .5 * f2); lay('denim', (.8 + .28 * tw * (.6 + .4 * np.abs(f3)) + .07 * fade)[..., None] * np.array([1, 1, 1.0]), 1.6 * tw + .3 * f3, .88, .45)
    w = s(32) * s(32, V); lay('canvas', .97 + .06 * w + .06 * f1 + .04 * f2, 1.2 * w + .7 * f2, .9, .4)
    w = s(64) * s(64, V); lay('cotton', .99 + .02 * w + .035 * f1, .35 * w + .5 * f1, .86, .35)
    a, b = [((q * 4) % 1) for q in (U, V)]; band = lambda q, m, k: step(k, k - .02, np.abs(q - m)); th = .5 + .5 * np.sin(pi2 * 32 * (U + V)); p = np.ones((N, N, 3)) * 1.06
    for q, t in ((a, th), (b, 1 - th)): p = p * (1 - (band(q, .5, .2) * (.3 + .35 * t))[..., None]); p = mix(p, np.array([1.75, 1.62, 1.35]), band(q, .02, .03) * (.35 + .4 * t)); p = p * (1 - (band(q, .5, .035) * .35)[..., None])
    lay('plaid', p * (1 + .02 * f1)[..., None], .5 * th, .88, .3)
    def knit(n, m):
        """Rows of small V stitches."""
        x, y = U * n % 1, V * m; d = np.abs(x - .5) * 2; k = (y - .75 * d) % 1; leg = np.sin(np.pi * k) ** .6 * np.sin(np.pi * np.clip(d, .02, 1)) ** .5; return leg
    k = knit(16, 18); lay('knit', .62 + .46 * k + .04 * f2 + .03 * f3, 6 * k + .5 * f3, .97, .32)
    x = U * 2 % 1; plait = np.zeros((N, N))
    for q in range(2): c = .5 + .17 * np.sin(pi2 * (V * 3 + q / 2)); up = np.cos(pi2 * (V * 3 + q / 2)) * .35; plait = np.maximum(plait, np.sqrt(np.clip(1 - ((x - c) / .13) ** 2, 0, 1)) * (.8 + .2 * up))
    base = knit(24, 24); purl = np.exp(-((np.minimum(np.abs(x - .13), np.abs(x - .87))) / .035) ** 2); cable = np.maximum(plait * (.75 + .25 * knit(48, 24)), .34 * base * (1 - purl)); lay('cable', .55 + .52 * cable + .03 * f3, 15 * cable + .4 * f3, .97, .22)
    grain = noise(26, seed=8, oct=2); lay('leather', .95 + .09 * f1 + .05 * grain + .06 * f2, 1.7 * grain + .8 * f2, .52 + .1 * f1, .3)
    lay('oilskin', 1 + .03 * f1, .9 * f1 + .4 * f2, .3 + .05 * f2, .3)
    st = noise(26, 1.4, seed=11, oct=3); lock = noise(7, 1.0, seed=12, oct=2); lay('hair', .93 + .2 * st + .13 * lock, 2.4 * st + 3 * lock, .5 - .06 * st, .32)
    q = 12; ov = ((np.floor(U * q) + np.floor(V * q)) % 2); sx, sy = np.sin(np.pi * (U * q % 1)), np.sin(np.pi * (V * q % 1)); wv = np.where(ov > 0, sx ** .5 * (.7 + .3 * sy), sy ** .5 * (.7 + .3 * sx)); r = np.random.default_rng(5).random((q, q)); lay('straw', (.6 + .45 * wv) * (.92 + .16 * r[(V * q).astype(int), (U * q).astype(int)]), 5 * wv, .85, .35)
    fl = noise(30, seed=14, oct=3); lay('fleece', .97 + .07 * fl + .04 * f1, 2.2 * fl, .98, .3)
    lay('metal', 1 + .08 * f2, .6 * f2, .38 + .1 * f1, .3)
    z = np.abs(((U * 6 + .25 * np.abs(((V * 6) % 1) * 2 - 1)) % 1) - .5) * 2; tr = step(.3, .45, z); lay('sole', .72 + .3 * tr + .05 * f2, 6 * tr, .93, .3)
    pic = lambda f, m=N: np.asarray(Image.open(f'{SRC}/{f}').convert('RGB').resize((m, m), Image.LANCZOS)) / 255.
    e = pic('T_Eye_Brown.png'); lay('eye', np.clip(e * 2, 0, 2), np.zeros((N, N)), .12)
    # ---- faces: what is lighter, darker or redder than the skin around it; the island of the head fills 0.35 of the pack's picture
    M = 1463; yy, xx = np.mgrid[0:512, 0:512] / 512
    def lines(mid, eye, nose, mouth):
        """The creases of an old face, 0..1: forehead, frown, corners of the eyes, bags, from the nose to the mouth. eye = half the distance of the outer corners."""
        im = Image.new('L', (2048, 2048)); d = ImageDraw.Draw(im); t = np.linspace(0, 1, 24)
        def line(p, q, bend, w, k): x, y = (np.outer(1 - t, p) + np.outer(t, q)).T; y = y + bend * 4 * t * (1 - t); [d.line((x[i] * 4, y[i] * 4, x[i + 1] * 4, y[i + 1] * 4), fill=int(255 * k), width=max(3, int(w * 4 * np.sin(np.pi * (t[i] * .8 + .12))))) for i in range(23)]
        for i, (y, l) in enumerate(((146, 66), (166, 84), (186, 70))): line((mid - l, y + 3), (mid + l - 6 * i, y), -6, 2.6, .75)
        for g in (-1, 1):
            line((mid + g * 9, 206), (mid + g * 11, 236), 0, 2.4, .7)
            for up, l in ((-20, 24), (-4, 30), (13, 26)): line((mid + g * (eye + 5), 262 + up * .3), (mid + g * (eye + 5 + l), 262 + up), 2, 2.2, .8)
            line((mid + g * 42, 290), (mid + g * (eye - 6), 284), 12, 2.6, .6); line((mid + g * 40, nose - 6), (mid + g * 74, mouth + 6), -8, 3.6, .9); line((mid + g * 60, mouth + 10), (mid + g * 66, mouth + 40), 0, 2.6, .55)
        return gaussian_filter(np.asarray(im.resize((512, 512), Image.LANCZOS)) / 255., 1.1)
    for i, (f, old) in enumerate((('T_Superhero_Female_Light_BaseColor.png', 0), ('T_Superhero_Male_Ligh.png', 0), ('T_Superhero_Female_Light_BaseColor.png', 1), ('T_Superhero_Male_Ligh.png', 1))):
        p = pic(f, M)[:512, :512]; m = np.median(p[150:330, 60:420].reshape(-1, 3), 0); p = p / m; g = p.mean(2, keepdims=True); face = np.exp(-(((xx - .52) / .33) ** 4 + ((yy - .5) / .36) ** 4))[..., None]
        p = 1 + (g - 1) * .75 + (p - g) * (.7 if i % 2 else .85); p = np.where(p < 1, 1 - (1 - p) * .85, p); p = 1 + (p - 1) * face                 # no edge where the face meets the neck
        w = lines(*((268, 122, 330, 390), (272, 118, 340, 388))[i % 2]) if old else np.zeros((512, 512)); p = p * (1 - np.array([.3, .4, .42]) * w[..., None])
        h = gaussian_filter(p.mean(2), 1.2) * 3 - 2.2 * gaussian_filter(w, .8); n = np.stack([-np.gradient(h, axis=1), -np.gradient(h, axis=0), np.ones((512, 512))], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
        y, x = (0 if i < 2 else 512), 1024 + 512 * (i % 2); col[y:y + 512, x:x + 512] = np.clip(p * .5, 0, 1); nor[y:y + 512, x:x + 512] = np.stack([n[..., 0] * .5 + .5, n[..., 1] * .5 + .5, np.full((512, 512), .55)], 2)
    img = lambda a: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)); img(col).save(f'{OUT}/people.webp', quality=86, method=6); img(nor).save(f'{OUT}/people-n.webp', quality=86, method=6)
