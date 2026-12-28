"""The workshop: a low shed of boards on a stone foot, open to the south, with a tiled roof that has sunk a little.
The same building stands on the island and is the room in which the player works; the part `front` is left away there, because the player looks in through it."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from props import *
Z = Zone(); X, B, F = 3.3, 2.45, 2.55                                          # inner side of the walls: x = +-X, back = -B, front = F
EAVE, RIDGE, OUT, L0, L1 = 2.62, 4.7, 3.98, -2.95, 3.0
def roofy(x, z): return RIDGE + (EAVE - RIDGE) * abs(x) / OUT - .1 * (1 - (2 * (z - L0) / (L1 - L0) - 1) ** 2) * (1 - abs(x) / OUT * .6)

# ---- the floor: beaten earth would be dust in every plane, so: flagstones at the door, old boards behind
z = -B
while z < 1.55:
    x = -X; w = R.uniform(.19, .29); w = min(w, 1.56 - z)
    while x < X - .02: l = min(X - x, R.uniform(1.5, 3.4)); Z.box('wood', x + .003, -.05, z + .004, x + l - .003, R.uniform(-.006, .002), z + w - .004, tint=tone(.7, .95, '#CDB797'), grain=R.choice(['light', 'light', 'dark']), bevel=.007, skip='d', cell=.45); x += l
    z += w
Z.box('wood', -X, -.2, 1.52, X, -.004, 1.62, tint='#A08C70', grain='dark', bevel=.02)
x = -X - .15
while x < X + .15:
    w = min(R.uniform(.5, .95), X + .15 - x)
    for za, zb in ((1.62, 2.18 + R.uniform(-.1, .1)), (None, 2.95)):
        za = prev if za is None else za; prev = zb; Z.box('plaster', x + .012, -.22, za + .012, x + w - .012, R.uniform(-.014, .0), zb - .012, tint=hexc('#9B9487') * R.uniform(.7, 1.05), bevel=.03, wob=.014, cell=.3)
    x += w
# ---- a foot of field stones, sills, posts
for a, b, c, d in ((-X - .22, -B - .24, X + .22, -B + .02), (-X - .24, -B - .1, -X + .02, F), (X - .02, -B - .1, X + .24, F)): Z.box('stone', a, -.5, b, c, .4, d, tint='#E2D8C6', bevel=.05, cell=.35)
for a, b, c, d in ((-X - .16, -B - .17, X + .16, -B - .0), (-X - .17, -B, -X, F), (X, -B, X + .17, F)): Z.box('wood', a, .4, b, c, .53, d, tint='#B7A184', grain='dark', bevel=.018)
for sx in (-1, 1):
    for z in (-B - .08, .1 if sx > 0 else .95, F - .06): Z.block('wood', sx * (X + .08), .5, z, .19, EAVE - .42, .19, tint='#C2AC8E', grain='dark', bevel=.022, wob=.008, cell=.6)
for x in (-1.1, 1.1): Z.block('wood', x, .5, -B - .08, .16, EAVE - .4, .16, tint='#C2AC8E', grain='dark', bevel=.02)

# ---- walls of boards, no two alike; the west one has the window
WIN = (-.7, .5, .98, 1.98)
def boards(side):
    a, b = (-X, X) if side == 'n' else (-B, F - .1); t = a
    while t < b - .03:
        w = min(R.uniform(.2, .34), b - t); w = b - t if b - t - w < .08 else w; top = 2.7 + R.uniform(-.01, .01); foot = .5 - R.choice([0, 0, .02, .05]); thick = .035; k = R.uniform(-.006, .006); c = tone(.68, 1.0, '#D8C6A6'); spans = [(foot, top)]
        if side == 'w' and t + w > WIN[0] and t < WIN[1]: spans = [(foot, WIN[2]), (WIN[3], top)]
        for y0, y1 in spans:
            if side == 'n': Z.box('wood', t + .003, y0, -B - .04 + k, t + w - .003, roofy(t + w / 2, -B) - .12, -B - .04 + k + thick, tint=c, bevel=.006, wob=.003, cell=.45)
            else: s = -1 if side == 'w' else 1; x0 = s * (X + .02) + k; Z.box('wood', x0 - thick / 2, y0, t + .003, x0 + thick / 2, y1, t + w - .003, tint=c, bevel=.006, wob=.003, cell=.45)
        t += w
for s in 'nwe': boards(s)
for y in (.98, 2.02): Z.box('wood', -X, y, -B - .01, X, y + .09, -B + .045, tint='#BFA988', grain='dark', bevel=.012, cell=.6); Z.box('wood', X - .045, y, -B, X + .01, y + .09, F - .2, tint='#BFA988', grain='dark', bevel=.012, cell=.6)
Z.box('wood', -X - .01, 2.05, -B, -X + .045, 2.14, F - .2, tint='#BFA988', grain='dark', bevel=.012, cell=.6)
w0, w1, y0, y1 = WIN                                                            # the frame of the window; its shutters move and are made in the game
for za in (w0 - .07, w1 - .02): Z.box('wood', -X - .12, y0 - .05, za, -X + .06, y1 + .08, za + .09, tint='#C9B493', grain='dark', bevel=.014)
Z.box('wood', -X - .17, y0 - .09, w0 - .14, -X + .13, y0 - .02, w1 + .14, tint='#CDB894', grain='dark', bevel=.018); Z.box('wood', -X - .13, y1 + .0, w0 - .12, -X + .07, y1 + .11, w1 + .12, tint='#C9B493', grain='dark', bevel=.016); Z.box('wood', -X - .02, y0, -.115, -X + .015, y1, -.085, tint='#B59F80', grain='dark', bevel=.006); Z.box('wood', -X - .02, 1.47, w0, -X + .015, 1.5, w1, tint='#B59F80', grain='dark', bevel=.006)

# ---- plates and trusses that carry the roof, boards on top of them
for s in (-1, 1): Z.beam((s * (X + .07), EAVE + .16, L0 + .1), (s * (X + .07), EAVE + .16, L1 - .15), .17, .17, tint='#B8A284', bevel=.02, cell=.7)
def truss(z, part='body'):
    Z.part = part; c = '#BBA586'; Z.beam((-X - .1, EAVE + .16, z), (X + .1, EAVE + .16, z), .15, .2, tint=c, bevel=.022, cell=.6)
    for s in (-1, 1): Z.beam((s * (OUT - .3), roofy(OUT - .3, z) - .13, z), (0, roofy(0, z) - .13, z), .13, .17, tint=c, bevel=.02, cell=.6); Z.beam((s * .1, EAVE + .5, z), (s * 1.5, roofy(1.5, z) - .2, z), .1, .11, tint=c, bevel=.015)
    Z.beam((0, EAVE + .2, z), (0, roofy(0, z) - .1, z), .13, .15, tint=c, bevel=.018); Z.part = 'body'
for z in (-B - .03, -.75, .95): truss(z)
truss(F - .02, 'front')
def roof(part, z0, z1):
    Z.part = part; Z.beam((0, roofy(0, z0) - .1, z0), (0, roofy(0, z1) - .1, z1), .1, .16, tint='#A89274', bevel=.015, cell=.8)
    for s in (-1, 1):
        for k in range(11): xa, xb = k * OUT / 11, (k + 1) * OUT / 11; n = max(2, round((z1 - z0) / .6)); Z.grid(lambda u, v: (s * (xa + (xb - xa) * u), roofy(xa + (xb - xa) * u, z0 + (z1 - z0) * v) - .035, z0 + (z1 - z0) * v), 1, n, tone(.55, .85, '#C9B08C'), 'wood', uv=lambda u, v, k=k: (v * (z1 - z0) / 2.2 + k * .37, .33 + .24 * u), face=(0, -1, 0))
        cols = round((z1 - z0) / .247); rows = 12; w = (z1 - z0) / cols; e = OUT / rows
        for i in range(rows):
            for j in range(cols):
                if s > 0 and part == 'body' and (i, j) in ((3, 9), (4, 9), (4, 10)): continue                  # three tiles lie in the grass since some winter
                za = z0 + (j + .5) * w + R.uniform(-.006, .006); xt, xb = i * e - .05, (i + 1) * e + .05 + R.uniform(-.012, .012) + (.07 if R.random() < .03 else 0); t = R.uniform(-.02, .02); lift = R.uniform(0, .008); c0 = R.randrange(6); r0 = R.randrange(4); tint = np.array([1, 1, 1]) * R.uniform(.72, 1.12)
                def f(u, v, i=i): x = max(0, xt) + (xb - max(0, xt)) * u; q = (v - .5) * 2; return (s * x, roofy(x, za) + .022 + .052 * math.cos(q * 1.35) + .03 * u + lift, za + q * w * .56 + t * u)
                Z.grid(f, 1, 5, tint, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .145 + r0 * .25 + .225 * u), face=(0, 1, 0)); Z.grid(lambda u, v: (s * xb, f(1, v)[1] - .016 * u, f(1, v)[2]), 1, 5, tint * .6, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .36), face=(s, 0, 0))
    n = round((z1 - z0) / .42)
    for j in range(n): za, zb = z0 + (z1 - z0) * j / n - .03, z0 + (z1 - z0) * (j + 1) / n + .02; h = roofy(0, (za + zb) / 2) + R.uniform(-.004, .008); r = R.uniform(.75, 1.05); Z.grid(lambda u, v: (.15 * math.sin((v - .5) * 2.9), h - .05 + .15 * math.cos((v - .5) * 2.9) + .014 * u, za + (zb - za) * u), 1, 7, np.array([1, 1, 1]) * r, 'tiles', uv=lambda u, v: ((1.06 + .88 * v) / 6, .145 + .225 * u), face=(0, 1, 0))
    Z.part = 'body'
roof('body', L0, 1.05); roof('front', 1.05, L1)
for s in (-1, 1):
    Z.part = 'front'; Z.beam((s * OUT, roofy(OUT, L1) + .0, L1 + .01), (0, roofy(0, L1), L1 + .01), .035, .2, tint='#CDB996', bevel=.01, cell=.5); Z.part = 'body'; Z.beam((s * OUT, roofy(OUT, L0), L0 - .01), (0, roofy(0, L0), L0 - .01), .035, .2, tint='#CDB996', bevel=.01, cell=.5)
# a gutter on the west side runs into a barrel
Z.tube([(-OUT - .04, EAVE - .05 - .03 * i / 8, L0 + .1 + (L1 - L0 - .2) * i / 8) for i in range(9)], .055, hexc('#6E6A60'), n=8); Z.tube([(-OUT - .04, EAVE - .1, F - .1), (-OUT - .02, EAVE - .3, F - .1), (-OUT + .18, EAVE - .7, F - .1), (-OUT + .2, 1.0, F - .1)], .04, hexc('#6E6A60'), n=8)

# ---- the front: posts, and two doors that have stood open so long that grass holds them
Z.part = 'front'
for s in (-1, 1):
    Z.block('wood', s * 2.3, 0, F - .02, .19, EAVE + .1, .19, tint='#BEA88A', grain='dark', bevel=.024, wob=.01, cell=.6); Z.beam((s * 2.3, 2.0, F - .02), (s * 1.7, EAVE + .1, F - .02), .1, .1, tint='#B8A284', bevel=.014)
    t = 2.36
    while t < X + .05: w = R.uniform(.2, .3); w = min(w, X + .08 - t); Z.box('wood', *sorted((s * t, s * (t + w - .006)))[:1], .48, F - .06, sorted((s * t, s * (t + w - .006)))[1], 2.72, F - .02, tint=tone(.68, 1, '#D8C6A6'), bevel=.006, cell=.45) if w > .03 else None; t += w
    keep = Z.at; Z.at = T(s * 2.42, 0, F + .1, s * .28 if s < 0 else -.16)                         # one leaf hangs a little lower than the other
    n = 7; w = 2.05 / n
    for k in range(n): a = s * k * w; Z.box('wood', min(a, a + s * w) + .004, .09 + R.uniform(0, .05) + (.03 if s > 0 else 0), -.02, max(a, a + s * w) - .004, 2.36 + R.uniform(-.01, .01), .018, tint=tone(.6, .95, '#9FB3A4'), bevel=.007, wob=.004, cell=.4)
    for y in (.45, 1.95): Z.box('wood', *( (min(0, s * 2.03), y, .018, max(0, s * 2.03), y + .16, .05)), tint='#8E9F92', grain='dark', bevel=.012); Z.box('wood', *(min(-s * .02, s * .75), y + .06, .05, max(-s * .02, s * .75), y + .105, .058), tint='#9A8A7C', grain='iron', bevel=.003)
    Z.beam((s * .1, .62, .034), (s * 1.95, 1.93, .034), .03, .14, tint='#8E9F92', bevel=.01); Z.at = keep
Z.part = 'body'

# ---- the bench: three thick boards, scarred; a vice with a wooden screw; a drawer; something heavy underneath
b = dict(x=0, z=.35, w=3, d=.72, h=.86); z0 = b['z'] - .36
for i in range(3): Z.box('wood', -1.5, .77, z0 + i * .24 + .002, 1.5, .86, z0 + i * .24 + .237, tint=tone(.95, 1.12, '#DEC59C'), bevel=.012, wob=.002, cell=.3)
for x in (-1.25, 1.25):
    for z in (-.26, .26): Z.block('wood', x, 0, b['z'] + z, .13, .77, .13, tint='#BFA682', grain='dark', bevel=.016)
    Z.block('wood', x, .2, b['z'], .07, .1, .5, tint='#BFA682', grain='dark')
for z in (-.27, .27): Z.block('wood', 0, .62, b['z'] + z, 2.5, .15, .045, tint='#BFA682', grain='dark', bevel=.01)
for i in range(3): Z.box('wood', -1.2, .28, z0 + .1 + i * .18, 1.2, .3, z0 + .1 + i * .18 + .17, tint=tone(.7, .9), bevel=.006)
Z.box('wood', .5, .6, b['z'] + .27, 1.1, .75, b['z'] + .315, tint='#D6BC92', bevel=.01); Z.rod((.8, .675, b['z'] + .31), (.8, .675, b['z'] + .35), .018, BRASS, r2=.024, n=10)
Z.box('wood', -1.63, .56, b['z'] - .24, -1.52, .862, b['z'] + .26, tint='#D0B68C', bevel=.018); Z.rod((-1.5, .7, b['z'] + .02), (-1.86, .7, b['z'] + .02), .026, hexc('#D8BC90'), 'wood', 12); Z.rod((-1.83, .7, b['z'] - .15), (-1.83, .7, b['z'] + .19), .012, hexc('#C9A878'), 'wood', 8)
crate(Z, -.7, .3, .38, .52, .24, .36, .06, '#CDB48C'); 
for i in range(7): Z.rod((-.9 + i * .06, .36 + (i % 2) * .05, .24), (-.88 + i * .06, .42 + (i % 3) * .06, .52), .016, hexc(['#C49E66', '#9A7850', '#DDBE8B'][i % 3]), 'wood', 6)
Z.turn(T(.25, .3, .36), [(0, .004), (.12, .004), (.14, .2), (.132, .2), (.112, .02), (0, .02)], hexc('#6F7F86') * .8, n=16, smooth=False, gloss=.6); Z.block('plaster', .85, .3, .34, .34, .15, .2, tint='#8E8574', bevel=.03, wob=.01)

# ---- the wall of tools: a pale panel where the shapes are painted, nails, and above it what is too big for a shape
Z.box('plaster', -2.0, 1.2, -B + .045, 1.95, 1.98, -B + .052, tint='#EFE2C0', bevel=.002, cell=.3)
for x, y in ((-2.03, 1.17), (1.94, 1.17)): Z.box('wood', x, y, -B + .045, x + .04, 2.01, -B + .066, tint='#B39A76', grain='dark', bevel=.006)
for x, y in ((-1.45, 1.66), (-.42, 1.66), (.55, 1.6), (1.4, 1.62)): Z.rod((x, y, -B + .05), (x, y + .012, -B + .11), .0045, STEEL * .6, n=5)
def shaft(a, b, r=.016, c='#B58D5C'): Z.rod(a, b, r, hexc(c), 'wood', 8)
y = 2.24; Z.box('wood', -2.05, y, -B + .04, .2, y + .06, -B + .08, tint='#B39A76', grain='dark', bevel=.01)       # a long saw for two, an auger, a spokeshave
Z.grid(lambda u, v: (-1.95 + 1.75 * u, y - .02 - .15 * v * (1 - .5 * (2 * u - 1) ** 2) - (.012 if int(u * 35) % 2 and v > .9 else 0), -B + .098), 35, 2, hexc('#7F6654'), face=(0, 0, 1))
for x in (-1.98, -.17): shaft((x, y - .12, -B + .1), (x, y + .2, -B + .1), .018)
Z.rod((.62, 2.1, -B + .12), (.62, 2.52, -B + .1), .012, STEEL * .7, n=8); shaft((.44, 2.52, -B + .1), (.8, 2.52, -B + .1)); Z.rod((1.05, 2.32, -B + .1), (1.45, 2.36, -B + .1), .011, STEEL * .5, n=6); shaft((.95, 2.31, -B + .1), (1.08, 2.325, -B + .1), .017); shaft((1.42, 2.357, -B + .1), (1.55, 2.37, -B + .1), .017)
Z.block('wood', -2.55, 1.32, -B + .12, .5, .045, .13, tint='#C6A97C', bevel=.008)                                  # chisels stand in their rack
for i in range(6): x = -2.75 + i * .08; Z.rod((x, 1.12 + .02 * (i % 3), -B + .13), (x, 1.36, -B + .13), .006 + .0015 * (i % 3), STEEL, n=4); Z.rod((x, 1.36, -B + .13), (x, 1.47 + .012 * (i % 2), -B + .13), .012, hexc(['#A9764A', '#8C5A38', '#C29A64'][i % 3]), 'wood', 8, r2=.016)
# the shelf: tins, jars of nails, brushes that will never be soft again
Z.box('wood', 2.0, 1.5, -B + .04, 3.12, 1.535, -B + .33, tint='#C4AB85', grain='dark', bevel=.008); Z.box('wood', 2.0, 1.95, -B + .04, 3.12, 1.985, -B + .28, tint='#C4AB85', grain='dark', bevel=.008)
for x in (2.1, 3.02):
    for y in (1.5, 1.95): Z.beam((x, y - .2, -B + .06), (x, y - .01, -B + .24), .03, .03, tint='#A8906C')
for i, c in enumerate(['#8E8F8C', '#A07048', '#6F8078', '#B59A6A', '#7F3F34', '#8B8F7A']): tin(Z, 2.1 + i * .165, 1.535, -B + .19 + .03 * (i % 2), .052 + .012 * (i % 3 == 1), .11 + .05 * R.random(), c)
for i in range(4): x = 2.15 + i * .21; Z.turn(T(x, 1.985, -B + .17), [(0, 0), (.045, 0), (.048, .02), (.048, .1), (.036, .118), (.036, .125)], hexc('#A9C0B6') * .7, n=14, gloss=.25); Z.turn(T(x, 1.985, -B + .17), [(.039, .118), (.041, .12), (.041, .14), (0, .14)], hexc(['#8A7A4A', '#7A4A34', '#8F989B', '#6D6A5C'][i]), n=14, smooth=False)
Z.turn(T(3.0, 1.985, -B + .16), [(0, 0), (.04, 0), (.046, .1), (.042, .1), (0, .02)], hexc('#8C5A44'), n=12)
for i in range(4): a = i * 1.7; Z.rod((3.0 + .015 * math.cos(a), 2.0, -B + .16 + .015 * math.sin(a)), (3.0 + .045 * math.cos(a), 2.2 + .02 * i, -B + .16 + .045 * math.sin(a)), .007, hexc(['#B08A5A', '#7A8A86', '#A05A44', '#C9A878'][i]), 'wood', 6)
# ---- the chest with a plane on it, a grindstone, a small stove with its pipe, long wood on the wall, an oar, a coil of rope
keep = Z.at; Z.at = T(2.65, 0, -1.5)
Z.box('wood', -.42, .05, -.3, .42, .46, .3, tint='#B09674', grain='dark', bevel=.014, cell=.3); Z.box('wood', -.44, .46, -.32, .44, .52, .32, tint='#BCA17C', grain='dark', bevel=.018, cell=.3)
for x in (-.3, .3): Z.box('wood', x - .025, .04, -.325, x + .025, .526, .325, tint='#8C7F74', grain='iron', bevel=.004)
for s in (-1, 1): Z.tube([(s * .43, .3, -.08), (s * .47, .24, -.06), (s * .475, .22, 0), (s * .47, .24, .06), (s * .43, .3, .08)], .009, STEEL * .5)
Z.at = T(2.82, 0, .62); IR = hexc('#4A4745')                                      # the stove
Z.turn(T(0, .18, 0), [(0, 0), (.2, 0), (.235, .03), (.225, .06), (.225, .52), (.24, .55), (.24, .585), (0, .6)], IR, n=20, gloss=.75)
for i in range(3): a = i * 2.1 + .5; Z.tube([(.15 * math.cos(a), .2, .15 * math.sin(a)), (.22 * math.cos(a), .1, .22 * math.sin(a)), (.23 * math.cos(a), 0, .23 * math.sin(a))], .018, IR)
Z.block('plaster', -.225, .32, 0, .03, .2, .2, tint=IR * 1.25, bevel=.012); Z.rod((-.25, .42, .06), (-.275, .42, .06), .012, BRASS * .7, n=8)
Z.tube([(0, .76, 0), (0, 1.6, 0), (0, 2.3, 0), (0, 3.0, 0), (0, 3.9, 0), (0, 4.25, 0)], .06, hexc('#57524E'), n=12); Z.turn(T(0, 4.2, 0), [(.06, 0), (.13, .05), (.13, .06), (0, .16)], hexc('#5E5852'), n=12, smooth=False); Z.block('plaster', 0, -.0, 0, .8, .04, .8, tint='#8E8980', bevel=.02)
Z.at = keep
for y, n in ((1.82, 4), (2.3, 3)):
    for z in (-.55, 1.6): Z.block('wood', X - .16, y - .07, z, .32, .07, .07, tint='#A8906C', grain='dark')
    for i in range(n): Z.box('wood', X - .1 - .075 * i, y, -1.0 + R.uniform(-.3, .2), X - .035 - .075 * i, y + R.uniform(.05, .16), 2.0 + R.uniform(-.3, .3), tint=tone(.8, 1.1, '#E0C79C'), bevel=.006, wob=.01, cell=.6)
for i in range(6): a = i * .1; Z.beam((-2.92 + i * .075, .02, .12 + i * .115), (-3.17 + i * .03, 2.0 + .25 * R.random(), .06 + i * .14), .17, .028, tint=tone(.85, 1.1, '#D8BC8C'), grain=R.choice(['light', 'light', 'dark']), bevel=.006, cell=.5)
coil(Z, T(-X + .07, 1.72, -1.72, 0, 0, -pi / 2), .16, 5, '#C6AC78'); shaft((-X + .02, 1.87, -1.72), (-X + .17, 1.89, -1.72), .012)
Z.rod((-X + .015, 1.44, -1.2), (-X + .1, 1.46, -1.2), .006, STEEL * .6, n=5)                                     # the nail of the goggles
# the lamp over the bench: its cable runs along the beam to the wall
Z.tube([(X - .05, 2.2, -.75), (X - .1, 2.66, -.78), (1.6, 2.655, -.83), (.5, 2.65, -.83), (.12, 2.65, -.8), (.02, 2.6, -.6), (0, 2.47, -.35)], .007, hexc('#2E2A26'), n=5); Z.turn(T(0, 2.3, -.35), [(.0, .19), (.02, .18), (.024, .12), (.05, .1), (.2, .0), (.196, -.004), (.05, .085), (.0, .1)], hexc('#5E7F78'), n=22, gloss=.5); Z.turn(T(0, 2.29, -.35), [(0, -.02), (.026, -.005), (.034, .03), (.026, .06), (.012, .09)], hexc('#FFF2D8'), n=12, gloss=.3); Z.block('plaster', X - .02, 2.12, -.75, .05, .09, .07, tint='#6E675C', bevel=.01)
# sawdust and shavings under the bench
for i in range(46): a = R.uniform(0, 6); x, z = R.gauss(-.3, .8), R.gauss(.35, .5); r = R.uniform(.012, .022); Z.grid(lambda u, v: (x + math.cos(a) * (v - .5) * .03 + r * math.sin(u * 5) * math.cos(a + 1.57), .012 + r * (1 - math.cos(u * 5)) * .8, z + math.sin(a) * (v - .5) * .03 + r * math.sin(u * 5) * math.sin(a + 1.57)), 6, 1, hexc(R.choice(['#E3C795', '#CFAE7A', '#D9BC8A'])), both=True) if abs(x) < 3 and -1.8 < z < 1.5 else None

# ---- outside: firewood under the eaves, the barrel, a sawhorse with a log, a net and two floats, stones that hold the threshold
for k in range(5):
    n = 15 - k
    for i in range(n): z = -1.95 + (i + k * .5) * .2; r = R.uniform(.075, .1); log(Z, (X + .3, .09 + k * .165, z + R.uniform(-.01, .01)), (X + .78 + R.uniform(-.05, .05), .09 + k * .165 + R.uniform(-.01, .01), z), r)
for z in (-2.08, 1.02): Z.block('wood', X + .55, -.2, z, .09, 1.25, .07, tint='#A8906C', grain='dark')
M = T(-OUT + .2, 0, F - .1); prof = [(.0, .02), (.25, .0), (.29, .2), (.31, .42), (.29, .66), (.255, .86), (.232, .86), (.262, .66), (.27, .5)]; Z.turn(M, prof, hexc('#9C8260'), 'wood', 18, smooth=False)
for y, r in ((.14, .285), (.42, .316), (.72, .286)): Z.turn(M, [(r - .01, y - .025), (r, y - .022), (r, y + .022), (r - .01, y + .025)], hexc('#7E746B'), 'wood', 18, grain='iron', smooth=False)
Z.turn(M, [(.262, .7), (0, .702)], hexc('#26332F'), n=18, gloss=.12)
for x in (.0, .75):                                                              # the sawhorse stands in the grass in front
    for s in (-1, 1): Z.beam((4.55 + x * .2 + s * .32, -.05, 3.2 + x), (4.55 + x * .2 - s * .22, .82, 3.2 + x), .07, .07, tint='#B79C74', bevel=.01)
Z.beam((4.52, .3, 3.2), (4.72, .3, 3.95), .05, .07, tint='#B79C74'); log(Z, (4.45, .66, 2.85), (4.8, .68, 4.3), .11)
Z.at = T(-X - .3, 0, 0); 
for s, (y, z, c) in enumerate(((1.35, 1.6, '#C9683E'), (1.15, 1.78, '#D8CDB0'))): Z.turn(T(.0, y, z, 0, 0, .3), [(0, -.13), (.07, -.11), (.115, -.03), (.115, .03), (.07, .11), (0, .13)], hexc(c), n=14, gloss=.8); Z.tube([(0, y + .12, z), (.05, y + .3, z - .02), (.1, 1.75, z - .05)], .008, hexc('#A99468'), n=4)
Z.at = Matrix()
for i in range(26): a = i / 26; net = lambda t: (-X - .12 - .1 * math.sin(t * pi) * (1 + .3 * math.sin(i)), 2.0 - (.9 + .25 * math.sin(i * .7)) * t, 1.05 + a * 1.25 + .05 * math.sin(t * 7 + i)); Z.tube([net(k / 8) for k in range(9)], .005, hexc('#8E8A6A') * R.uniform(.7, 1), n=3)
for k in range(7): Z.tube([(-X - .13 - .1 * math.sin(k / 6 * pi) - .015 * math.sin(i * 2.3), 1.96 - k * .15 - .03 * math.sin(i * .7), 1.05 + i / 13 * 1.25) for i in range(14)], .005, hexc('#7E7A5C'), n=3)
for i in range(22): a = R.uniform(0, 6); x, z = R.choice([(R.uniform(-3.6, 3.6), 3.05 + R.uniform(0, .3)), (R.uniform(-3.8, -3.55), R.uniform(-2.6, 2)), (R.uniform(3.55, 3.7), R.uniform(1.2, 2.6)), (R.uniform(-3.6, 3.6), -2.85 - R.uniform(0, .2))]); s = R.uniform(.06, .17); Z.block('plaster', x, -.06, z, s * 1.6, s, s * 1.2, tint=hexc('#8F887A') * R.uniform(.7, 1.1), bevel=s * .3, wob=s * .2)

def weather(P, N, C, mat, part, ao):
    x, y, z = P.T; out = ((np.abs(x) > X + .01) | (z < -B - .005) | (z > F + .02)) & (mat != 'tiles'); n = rnd3(P, 2.2) + .5 * rnd3(P, 7, 3); wood = mat == 'wood'
    low = np.clip(1 - (y - .0) / (.9 + .35 * n), 0, 1) ** 1.4; C[:, :3] *= 1 - (.5 * low * (out | (y < .5)))[:, None] * np.array([.8, .85, 1])                 # splashes of rain and earth at the foot
    green = np.clip(.55 * low * out * (N[:, 2] < .2) * (.6 + n), 0, .6)[:, None]; C[:, :3] = C[:, :3] * (1 - green) + green * hexc('#5C6A3C') * 1.1
    if wood: grey = np.clip((.45 + .35 * n) * out * (y > .3), 0, .75)[:, None]; lum = C[:, :3].mean(1, keepdims=True); C[:, :3] = C[:, :3] * (1 - grey) + grey * lum * np.array([1.02, 1.0, .95]) * 1.12        # the sun takes the colour out of old boards
    if mat == 'tiles': C[:, :3] *= (1 + .16 * n)[:, None]
    C[:, :3] *= (1 + .07 * n)[:, None]
Z.finish('workshop', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.62)
