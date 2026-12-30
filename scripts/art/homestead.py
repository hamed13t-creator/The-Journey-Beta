"""The old house: three rooms under one roof of tiles, on a foot of field stones. It is built from the same numbers as src/house/plan.ts.
Parts: `body` = floor of the earth, north and west wall; `out` = what only the island shows (south and east wall, gables, chimney, shutters, the bare roof);
`tiles` = the roof, `steady`, `fast`, `slow` = its pieces over the three leaks; `in` = the rooms with their furniture, where the east is cut low; `front` = the wall with the front door as one sees it from inside, in its full height, with the two hooks beside the door; `low` = what is left of it for who looks in from outside;
`table`, `woodbox`, `door`, `broom` = pieces that move (they stand far away, at x = 20, 24, 28 and 32)."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from props import *
Z = Zone(); W, D, H, t = 5., 4., 2.7, .12
N_WIN = ((-1.9, -.4, .55, 1.95), (2.3, 3.5, .95, 2.05)); S_WIN = ((-1.65, -.45, .95, 2.05), (1.05, 2.45, .95, 2.05)); E_WIN = ((.7, 2., .95, 2.05),); DOOR = (-3.6, -2.55, -.5, 2.15)
LIME, PLASTER, BEAM, OAKEN, SEA = '#FFF9EC', '#FFF6E6', '#A48A6A', '#C8AE86', '#8FB0A4'
DRIPS = dict(steady=(-2.65, -2.55, .68), fast=(3.2, -1.35, .85), slow=(1.75, 2.1, .52))
def part(p): Z.part = p
def place(x=0, y=0, z=0, ry=0): Z.at = T(x, y, z, ry)
def paint(c, lo=.86, hi=1.06): return hexc(c) * R.uniform(lo, hi)

# ---------------------------------------------------------------- the walls: limewash outside, plaster inside, a foot of stones
def skin(ax, at, s, a0, a1, holes, p):
    """`s` = the side of the weather (-1, 1)."""
    part(p); wall(Z, 'lime', ax, at + s * t, -s * .16, a0, a1, .3, 2.5, holes, tint=LIME, back=False, sides=True)
def lining(ax, at, s, a0, a1, holes, p): part(p); wall(Z, 'plaster', ax, at - s * t, s * .08, a0, a1, 0, H, holes, tint=PLASTER, back=False, sides=True)
def foot(ax, at, s, a0, a1, p):
    """Field stones, a little uneven on top."""
    part(p); q = sorted((at + s * .02, at + s * (t + .055))); Z.box('stone', *((a0, -.55, q[0], a1, .6, q[1]) if ax == 'x' else (q[0], -.55, a0, q[1], .6, a1)), tint='#DDD1BE', bevel=.04, cell=.25)
    for i in range(round((a1 - a0) * 1.6)): a = R.uniform(a0 + .2, a1 - .25); y = R.uniform(-.1, .42); b, c = R.uniform(.1, .2), R.uniform(.08, .13); q = sorted((at + s * t, at + s * (t + R.uniform(.075, .1)))); Z.box('rock', *((a - b, y, q[0], a + b, y + c, q[1]) if ax == 'x' else (q[0], y, a - b, q[1], y + c, a + b)), tint=hexc('#C9BDAA') * R.uniform(.75, 1.1), bevel=.03, wob=.02)
skin('x', -D, -1, -W - t, W + t, N_WIN, 'body'); skin('z', -W, -1, -D - t, D + t, (), 'body'); skin('x', D, 1, -W - t, W + t, (*S_WIN, DOOR), 'out'); skin('z', W, 1, -D - t, D + t, E_WIN, 'out')
lining('x', -D, -1, -W + t, W - t, N_WIN, 'body'); lining('z', -W, -1, -D + t, D - t, (), 'body')
foot('x', -D, -1, -W - t - .06, W + t + .06, 'body'); foot('z', -W, -1, -D - t, D + t, 'body')
foot('x', D, 1, -W - t - .06, DOOR[0], 'out'); foot('x', D, 1, DOOR[1], W + t + .06, 'out'); foot('z', W, 1, -D - t, D + t, 'out')
def quoins(sx, sz, p):
    """Long and short stones in turn hold every corner."""
    part(p)
    for k in range(6):
        a, b = ((.52, .3), (.3, .5))[k % 2]; a, b = a * R.uniform(.92, 1.08), b * R.uniform(.92, 1.08); y0, y1 = .6 + k * .3 + .006, .6 + (k + 1) * .3 - .006; c = hexc('#D9CDB9') * R.uniform(.84, 1.05); x, z = sx * (W + t + .035), sz * (D + t + .035)
        Z.box('stone', min(x, x - sx * a), y0, min(z, z - sz * .13), max(x, x - sx * a), y1, max(z, z - sz * .13), tint=c, bevel=.026, cell=.3, wob=.005); Z.box('stone', min(x - sx * .002, x - sx * .13), y0 + .002, min(z - sz * .1, z - sz * b), max(x - sx * .002, x - sx * .13), y1 - .002, max(z - sz * .1, z - sz * b), tint=c, bevel=.026, cell=.3, wob=.005)
quoins(-1, -1, 'body'); quoins(1, -1, 'out'); quoins(-1, 1, 'out'); quoins(1, 1, 'out')

def window(x, y, z, turn, w, h, p, shut=(None, None), pane=True):
    """Frame, sill and bars; its middle on the sill is at x, y, z and it looks to +z. `shut` = how far each shutter stands open (radians)."""
    keep = Z.at; Z.at = keep @ T(x, y, z, turn); part(p); b = w / 2
    Z.box('wood', -b - .16, h, -.02, b + .16, h + .17, t + .045, tint='#B79C78', grain='dark', bevel=.018, wob=.006); Z.box('stone', -b - .13, -.1, -.0, b + .13, 0, t + .1, tint='#E0D5C2', bevel=.022, cell=.3)
    for q in ((-b, 0, -b + .055, h), (b - .055, 0, b, h), (-b, h - .055, b, h), (-b, 0, b, .05)): Z.box('wood', q[0], q[1], -.03, q[2], q[3], .045, tint=BEAM, grain='dark', bevel=.008, cell=.8)
    if pane:
        for q in ((-.02, 0, .02, h), (-b, h * .5 - .016, b, h * .5 + .016)): Z.box('wood', q[0], q[1], -.02, q[2], q[3], .025, tint=BEAM, grain='dark', bevel=.006, cell=.8)
        Z.box('glass', -b + .05, .05, 0, b - .05, h - .05, .005, bevel=0, cell=2, skip='ewud')
    part('out')
    for s, a in zip((-1, 1), shut):
        if a is None: continue
        at = Z.at; Z.at = at @ T(s * b, 0, t + .03, -s * a); n = 4; f = (b - .008) / n
        for k in range(n): q = sorted((-s * k * f, -s * (k + 1) * f)); Z.box('lime', q[0] + .003, .02 + R.uniform(0, .012), -.014, q[1] - .003, h - .02 - R.uniform(0, .01), .014, tint=paint(SEA, .8, 1.1), bevel=.005, wob=.002, cell=.4)
        for yy in (.16, h - .28): q = sorted((-s * .02, -s * (b - .03))); Z.box('lime', q[0], yy, .014, q[1], yy + .1, .04, tint=paint(SEA, .75, .9), bevel=.007); q = sorted((s * .03, -s * .3)); Z.box('wood', q[0], yy + .035, .04, q[1], yy + .065, .047, tint='#7D7168', grain='iron', bevel=.002)
        Z.at = at
    Z.at = keep
window(-1.15, .55, -D, pi, 1.5, 1.4, 'body', (2.7, 2.95), pane=False); window(2.9, .95, -D, pi, 1.2, 1.1, 'body', (2.9, 2.6)); window(-1.05, .95, D, 0, 1.2, 1.1, 'out', (.0, 2.75)); window(1.75, .95, D, 0, 1.4, 1.1, 'out', (2.9, 2.5)); window(W, .95, 1.35, pi / 2, 1.3, 1.1, 'out', (2.8, .5))
for x, y, w, h in ((-1.15, .55, 1.5, 1.4), (2.9, .95, 1.2, 1.1)):                 # the same windows from inside: a deep board, posts and a lintel
    part('body'); Z.box('wood', x - w / 2 - .1, y - .055, -D - .03, x + w / 2 + .1, y, -D + t + .09, tint='#C2A880', grain='dark', bevel=.014); Z.box('wood', x - w / 2 - .12, y + h, -D + .02, x + w / 2 + .12, y + h + .14, -D + t + .045, tint='#A98F6E', grain='dark', bevel=.018, wob=.004)
    for s in (-1, 1): Z.box('wood', x + s * w / 2 - .045, y, -D + .03, x + s * w / 2 + .045, y + h, -D + t + .035, tint='#A98F6E', grain='dark', bevel=.012)
# the front door: a frame of old timber, two stones that a hundred years of feet have hollowed
part('out')
for x in DOOR[:2]: Z.box('wood', x - .075, .0, D - .06, x + .075, 2.2, D + t + .04, tint='#B0956F', grain='dark', bevel=.02, wob=.005)
Z.box('wood', DOOR[0] - .22, 2.15, D - .04, DOOR[1] + .22, 2.37, D + t + .06, tint='#B79C78', grain='dark', bevel=.026, wob=.008)
Z.box('rock', -3.95, -.35, D + t - .02, -2.25, .03, D + .88, tint='#B9AF9F', grain='slab', bevel=.04, wob=.02, cell=.25); Z.box('rock', -3.75, -.4, D + .84, -2.3, -.1, D + 1.3, tint='#ADA392', grain='slab', bevel=.04, wob=.025, cell=.25)
Z.box('wood', DOOR[0], -.08, D - .1, DOOR[1], .035, D + t + .02, tint='#B79C78', grain='dark', bevel=.02)
Z.tube([(-2.33, 2.02, D + t + .02), (-2.33, 2.06, D + .3), (-2.33, 2.0, D + .42)], .011, hexc('#4A4440')); Z.turn(T(-2.33, 1.66, D + .42), [(0, 0), (.07, 0), (.075, .02), (.05, .035), (.05, .2), (.075, .215), (.03, .28), (0, .3)], hexc('#5C5650'), n=10, smooth=False, gloss=.7)

# ---------------------------------------------------------------- the roof
RIDGE, FALL, OUT, L = 6.32, .9076, 4.5, W + .5
def roofy(x, z): return RIDGE - FALL * abs(z) - .035 * (1 - (x / L) ** 2) * (1 - abs(z) / OUT)
def over(x, z, k=1.):
    """The leak under which a place of the roof lies; the edges are the ones the game has always had."""
    for n, (a, b, r) in DRIPS.items():
        q = math.atan2(z - b, x - a)
        if math.hypot(x - a, z - b) < k * r * (1 + .28 * math.sin(q * 3 + a) + .15 * math.sin(q * 7)): return n
part('out')
for x in (-W + .0, W - .0):
    s = 1 if x > 0 else -1; sheet(Z, 'lime', lambda u, v: (s * (W + t), 2.5 + v * max(0, roofy(x, 8.24 * (u - .5)) - .05 - 2.5), 8.24 * (u - .5)), 16, 6, LIME, lambda p: (s, 0, 0))
    Z.box('wood', *sorted((s * (W + t - .02), s * (W + t + .03)))[:1], 4.1, -.36, sorted((s * (W + t - .02), s * (W + t + .03)))[1], 4.86, .36, tint='#8C7A62', grain='dark', bevel=.01)          # the hatch of the attic
    for k in range(5): Z.box('lime', min(s * 5.13, s * 5.17), 4.13 + k * .14, -.31, max(s * 5.13, s * 5.17), 4.25 + k * .14, .31, tint=paint(SEA, .7, 1), bevel=.006)
for k in range(18):                                                               # rafters; their tails carry the eaves
    x = -L + .12 + k * (2 * L - .24) / 17
    for s in (-1, 1): Z.beam((x, roofy(x, OUT) - .13, s * (OUT - .02)), (x, roofy(x, .02) - .13, s * .02), .085, .13, tint=paint('#B79C78', .8, 1.05), bevel=.012, cell=.9)
for s in (-1, 1):
    Z.box('wood', -L + .1, 2.32, min(s * (D - .1), s * (D + .1)), L - .1, 2.46, max(s * (D - .1), s * (D + .1)), tint='#A98F6E', grain='dark', bevel=.02, cell=.8)
    for x in (-L, L): Z.beam((x, roofy(x, OUT) - .02, s * OUT), (x, roofy(x, 0) - .02, 0), .035, .2, tint='#CBB491', bevel=.01, cell=.6)
rows, cols = 18, 44; w = 2 * L / cols; e = OUT / rows
for s in (-1, 1):
    for k in range(14):                                                           # boards under the tiles; at the holes they are broken off a little further in
        a, b = k * OUT / 14, (k + 1) * OUT / 14
        for i in range(28): x0, x1 = -L + i * L / 14, -L + (i + 1) * L / 14; h = over((x0 + x1) / 2, s * (a + b) / 2, .84); part(h or 'tiles'); c = tone(.55, .85, '#C9B08C'); Z.grid(lambda u, v: (x0 + (x1 - x0) * v, roofy(0, a + (b - a) * u) - .035, s * (a + (b - a) * u)), 1, 1, c, 'wood', uv=lambda u, v: ((x0 + (x1 - x0) * v) / 2.2 + k * .37, .33 + .24 * u), face=(0, -1, 0)); Z.grid(lambda u, v: (x0 + (x1 - x0) * v, roofy(0, a + (b - a) * u) - .012, s * (a + (b - a) * u)), 1, 1, c, 'wood', uv=lambda u, v: ((x0 + (x1 - x0) * v) / 2.2 + k * .37, .33 + .24 * u), face=(0, 1, 0))
    for i in range(rows):
        for j in range(cols):
            xa = -L + (j + .5) * w + R.uniform(-.006, .006); h = over(xa, s * (i + .5) * e); part(h or 'tiles'); zt, zb = max(0, i * e - .05), (i + 1) * e + .05 + R.uniform(-.012, .012) + (.06 if R.random() < .025 else 0); q0 = R.uniform(-.02, .02); lift = R.uniform(0, .008); c0 = R.randrange(6); r0 = R.randrange(4); tint = np.array([1, 1, 1]) * (R.uniform(.98, 1.18) if h else R.uniform(.7, 1.1))
            def f(u, v): z = zt + (zb - zt) * u; q = (v - .5) * 2; return (xa + q * w * .56 + q0 * u, roofy(xa, z) + .022 + .052 * math.cos(q * 1.35) + .03 * u + lift, s * z)
            Z.grid(f, 1, 5, tint, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .145 + r0 * .25 + .225 * u), face=(0, 1, 0)); Z.grid(lambda u, v: (f(1, v)[0], f(1, v)[1] - .016 * u, s * zb), 1, 5, tint * .6, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .36), face=(0, 0, s))
part('tiles')
for j in range(26): xa, xb = -L + 2 * L * j / 26 - .03, -L + 2 * L * (j + 1) / 26 + .02; h = roofy((xa + xb) / 2, 0) + R.uniform(-.004, .008); r = R.uniform(.75, 1.05); Z.grid(lambda u, v: (xa + (xb - xa) * u, h - .05 + .15 * math.cos((v - .5) * 2.9) + .014 * u, .15 * math.sin((v - .5) * 2.9)), 1, 7, np.array([1, 1, 1]) * r, 'tiles', uv=lambda u, v: ((1.06 + .88 * v) / 6, .145 + .225 * u), face=(0, 1, 0))
part('out')                                                                       # the chimney over the stove: stones, a neck of bricks, a slab on four feet
cx, cz = -4.25, -1.1; Z.box('stone', cx - .4, 4.75, cz - .38, cx + .4, 6.35, cz + .38, tint='#E2D8C6', bevel=.035, cell=.3, wob=.012); Z.box('brick', cx - .43, 6.35, cz - .41, cx + .43, 6.5, cz + .41, tint='#C98A72', bevel=.02, cell=.3); Z.box('stone', cx - .36, 6.5, cz - .34, cx + .36, 6.78, cz + .34, tint='#D8CCB8', bevel=.03, cell=.3)
for a in (-1, 1):
    for b in (-1, 1): Z.box('brick', cx + a * .27 - .06, 6.78, cz + b * .25 - .06, cx + a * .27 + .06, 6.98, cz + b * .25 + .06, tint='#B97A62', bevel=.01)
Z.box('rock', cx - .45, 6.98, cz - .43, cx + .45, 7.05, cz + .43, tint='#A79E90', grain='slab', bevel=.02, wob=.015, cell=.3)
Z.tube([(-L + .3 + i * (2 * L - .6) / 10, roofy(0, OUT) - .07 - .004 * i, OUT + .06) for i in range(11)], .052, hexc('#77736A'), n=8); Z.tube([(L - .3, 2.1, OUT + .06), (L - .3, 1.95, D + .4), (L - .34, 1.6, D + .24), (L - .34, .95, D + .24)], .038, hexc('#77736A'), n=8)      # gutter and pipe
barrel(Z, 5.12, -.03, D + .5, .86, .29, '#A08664', water=.82)
crate(Z, -1.95, 0, D + .5, .52, .36, .42, .4, '#CDB99A'); crate(Z, -1.3, 0, D + .47, .46, .3, .38, -.2, '#BBA585')
for i in range(3): Z.turn(T(.25 + i * .33, .0, D + .42 + .04 * (i % 2)), [(.02, 0), (.09, 0), (.13, .19), (.145, .19), (.145, .23), (.12, .23), (.11, .16), (0, .15)], hexc(['#B5694A', '#A85A3C', '#C07A58'][i]), n=14, smooth=False)   # empty flower pots
Z.block('wood', W + .42, 0, -1.9, .1, 1.5, .1, tint='#A8906C', grain='dark', bevel=.012); Z.tube([(W + .42, 1.42, -1.9 + 3.6 * k / 12) if k not in (0, 12) else (W + .42, 1.44, -1.9 + 3.6 * k / 12) for k in range(13)], .006, hexc('#B9AB86'), n=4); Z.block('wood', W + .42, 0, 1.7, .1, 1.5, .1, tint='#A8906C', grain='dark', bevel=.012)                              # the line on which no washing hangs
for y, z in ((1.7, -3.1), (1.7, .5)): Z.rod((-W - t, y, z), (-W - .32, y + .04, z), .011, hexc('#5A5048')); 
Z.rod((-W - .27, 1.78, -3.4), (-W - .27, 1.76, .9), .024, hexc('#B79A6E'), 'wood', 7)                                  # an oar on the back wall
Z.box('wood', -W - .3, 1.69, .8, -W - .26, 1.86, 1.5, tint='#B79A6E', bevel=.012)
for i in range(30): a = i / 30; x, z = [(-W - .25, -D + 2 * D * a * 1.0), (-W + 2 * W * R.random(), -D - .3), (W + .28, -D + 2 * D * R.random()), (-1.5 + 6 * R.random(), D + .28)][i % 4]; q = R.uniform(.06, .19); Z.block('rock', x, -.09, z + R.uniform(-.1, .1), q * 1.7, q * 1.1, q * 1.3, tint=hexc('#A79E8E') * R.uniform(.7, 1.1), bevel=q * .3, wob=q * .22)

# ================================================================ the rooms
part('in'); HX, HZ, HW = -4.24, .42, .53
z, k = -D + t, 0
Z.box('wood', -W, -.1, -D, W, -.055, D, tint='#3A2D22', grain='dark', bevel=0, skip='nsewd', cell=1)
while z < D - .02:
    wd = min(.27, D - z); x = -W + t
    while x < W - t - .02:
        l = min(W - t - x, R.uniform(1.5, 3.4)); c = tone(.8, 1.02, '#D6BF9A'); g = R.choice(['light'] * 4 + ['dark']); y = R.uniform(.0, .007)
        under = z + wd > HZ - HW + .02 and z < HZ + HW - .02; spans = [(x, x + l)]
        if under and x < HX + HW and x + l > HX - HW: spans = [(x, min(x + l, HX - HW)), (max(x, HX + HW), x + l)]
        for a, b in spans:
            if b - a > .03: Z.box('wood', a + .003, -.05, z + .004, b - .003, y, z + wd - .004, tint=c, grain=g, bevel=.008, skip='d', cell=.33)
            for q in (a + .05, b - .05): 
                if b - a > .3: Z.block('plaster', q, y - .003, z + .06, .012, .0045, .012, tint='#4A4038', bevel=.002, skip='d'); Z.block('plaster', q, y - .003, z + .2, .012, .0045, .012, tint='#4A4038', bevel=.002, skip='d')
        x += l
    z += .27
# what is left of the walls towards us: whitewashed stones with a board on top
def low(ax, at, a0, a1, h, thick, holes=(), mats=('lime', 'plaster'), s=1):
    spans = []; a = a0
    for q in holes: spans.append((a, q[0])); a = q[1]
    spans.append((a, a1))
    for a, b in spans:
        for m, x0, x1, c in ((mats[0], 0, thick, LIME), (mats[1], -thick, 0, PLASTER)):
            q = sorted((at + s * x0, at + s * x1)); sk = ({1: 'n', -1: 's'}[s if m == mats[0] else -s] if ax == 'x' else {1: 'w', -1: 'e'}[s if m == mats[0] else -s]) + 'd'; Z.box(m, *((a, -.02, q[0], b, h, q[1]) if ax == 'x' else (q[0], -.02, a, q[1], h, b)), tint=c, bevel=.008, skip=sk, cell=.3)
        o = .05; Z.box('wood', *((a - (.05 if a == a0 else -.0), h, at - thick - o, b + (.05 if b == a1 else 0), h + .05, at + thick + o) if ax == 'x' else (at - thick - o, h, a - (.05 if a == a0 else 0), at + thick + o, h + .05, b + (.05 if b == a1 else 0))), tint='#B2966F', grain='dark', bevel=.014, cell=.4, wob=.003)
        if ax == 'x': Z.box('wood', a, 0, at - s * thick - .022, b, .1, at - s * thick + .012, tint=BEAM, grain='dark', bevel=.006, cell=.6)
def jamb(ax, at, a, h, thick): Z.box('wood', *((a - .055, -.01, at - thick - .045, a + .055, h, at + thick + .045) if ax == 'x' else (at - thick - .045, -.01, a - .055, at + thick + .045, h, a + .055)), tint='#A98F6E', grain='dark', bevel=.015)
part('low'); low('x', D, -W - t, W + t, .37, t, (DOOR,)); part('in'); low('z', W, -D - t, D - t, .37, t); low('z', .3, -D + t, D - t, 1.0, .095, ((-1.5, -.5), (.7, 1.7)), ('plaster', 'plaster')); low('x', .25, .395, W - t, 1.0, .095, (), ('plaster', 'plaster'))
part('low'); [jamb('x', D, a, .5, t) for a in DOOR[:2]]; part('in')
# what is above the low walls, for a player who turns around in the rooms: the inside of the south and the east, and the walls between the rooms in their full height
lining('z', W, 1, -D + t, D - t, E_WIN, 'high')
def full(ax, at, a0, a1, holes=()):
    a = a0
    for q in (*holes, (a1, a1)):
        for x0, x1, y0 in ((a, q[0], 1.06), (q[0], q[1], 2.1)):
            if x1 - x0 > .01: Z.box('plaster', *((x0, y0, at - .095, x1, H, at + .095) if ax == 'x' else (at - .095, y0, x0, at + .095, H, x1)), tint=PLASTER, bevel=.006, cell=.4)
        a = q[1]
    for q in holes: Z.box('wood', at - .14, 2.08, q[0] - .08, at + .14, 2.2, q[1] + .08, tint='#A98F6E', grain='dark', bevel=.014); [Z.box('wood', at - .14, 1.1, b - .055, at + .14, 2.1, b + .055, tint='#A98F6E', grain='dark', bevel=.012) for b in q]
for s in (-1, 1): sheet(Z, 'plaster', lambda u, v: (s * (W - t), H - .04 + v * max(0, roofy(W, 2 * D * (u - .5)) - .03 - H + .04), 2 * D * (u - .5)), 16, 6, PLASTER, lambda p: (-s, 0, 0))          # the gables from inside
Z.box('lime', HX - .4, 2.6, HZ - .16, HX + .06, 5.9, HZ + .26, tint='#F3E9D6', bevel=.03, cell=.4, wob=.01)
full('z', .3, -D + t, D - t, ((-1.5, -.5), (.7, 1.7))); full('x', .25, .395, W - t); part('in')
for a in (-1.5, -.5, .7, 1.7): jamb('z', .3, a, 1.12, .095)
Z.box('stone', -W - t - .05, -.55, D + .05, W + t + .05, -.02, D + t + .05, tint='#D5C9B6', bevel=.03, skip='n', cell=.4); Z.box('stone', W + .05, -.55, -D - t, W + t + .05, -.02, D + .05, tint='#D5C9B6', bevel=.03, skip='w', cell=.4); Z.box('wood', DOOR[0], -.08, D - .1, DOOR[1], .02, D + t + .02, tint='#B79C78', grain='dark', bevel=.02)
Z.box('rock', -3.95, -.35, D + t - .02, -2.25, -.0, D + .88, tint='#B9AF9F', grain='slab', bevel=.04, wob=.02, cell=.25)
# the wall with the front door, from inside: a frame of old timber around the door, posts, a skirting board, and the windows beside it
lining('x', D, 1, -W + t, W - t, (*S_WIN, DOOR), 'front'); IN = D - t
for a in DOOR[:2]: Z.box('wood', a - .08, -.01, IN - .045, a + .08, 2.2, D + t + .045, tint='#A98F6E', grain='dark', bevel=.018, wob=.004, cell=.5)
Z.box('wood', DOOR[0] - .2, 2.15, IN - .055, DOOR[1] + .2, 2.35, D + t + .065, tint='#B79C78', grain='dark', bevel=.022, wob=.006, cell=.5); Z.box('wood', DOOR[0], -.08, D - .1, DOOR[1], .022, D + t + .02, tint='#B79C78', grain='dark', bevel=.02)
Z.box('wood', -W + t, H - .2, IN - .09, W - t, H + .03, D, tint='#A98F6E', grain='dark', bevel=.022, cell=.5, wob=.006)
for x in (-4.83, -2.0, -.1, .75, 2.75, 4.83): Z.box('wood', x - .07, 0, IN - .055, x + .07, H - .19, IN + .03, tint=paint(BEAM, .95, 1.1), grain='dark', bevel=.016, wob=.005, cell=.5)
for a, b in ((-4.76, -3.68), (-2.47, -2.07), (-1.93, -.17), (-.03, .68), (.82, 2.68), (2.82, 4.76)): Z.box('wood', a, 0, IN - .02, b, .11, IN + .01, tint=BEAM, grain='dark', bevel=.007, cell=.6)
for x0, x1, y0, y1 in S_WIN:
    Z.box('wood', x0 - .1, y0 - .055, IN - .09, x1 + .1, y0, D + .03, tint='#C2A880', grain='dark', bevel=.014); Z.box('wood', x0 - .12, y1, IN - .045, x1 + .12, y1 + .14, D, tint='#A98F6E', grain='dark', bevel=.018, wob=.004)
    for x in (x0, x1): Z.box('wood', x - .045, y0, IN - .035, x + .045, y1, D + .03, tint='#A98F6E', grain='dark', bevel=.012)
    m = (x0 + x1) / 2; Z.box('wood', m - .02, y0, D - .07, m + .02, y1, D - .035, tint=BEAM, grain='dark', bevel=.006); Z.box('wood', x0, y0 + .53, D - .07, x1, y0 + .562, D - .035, tint=BEAM, grain='dark', bevel=.006)
# two hooks of iron beside the door, one on each side: a stick that lies in them stands 11 mm off the frame and keeps the door shut, because it opens into the room (HOOKS in src/house/plan.ts)
IRON_ = hexc('#4A4644')
for x in (-3.725, -2.43):
    Z.box('wood', x - .034, .9, IN - .009, x + .034, 1.12, IN + .004, tint='#5A5450', grain='iron', bevel=.003)
    for y in (.925, 1.095): Z.turn(T(x, y, IN - .008, 0, -pi / 2), [(.011, 0), (.009, .005), (0, .007)], IRON_ * 1.5, 'wood', n=8, grain='iron')
    Z.tube([(x, 1.045, IN - .004), (x, 1.02, IN - .022), (x, .985, IN - .038), (x, .971, IN - .066), (x, .98, IN - .096), (x, 1.01, IN - .108), (x, 1.05, IN - .112)], .0085, IRON_, 'wood', n=7)
# where the bolt went into the frame the wood has just burst: pale, and full of splinters (inside, and on the face that one sees from the path)
FRESH = hexc('#D6B47C')
for y, h, w, a in ((.93, .2, .02, .06), (1.0, .26, .016, -.05), (1.08, .16, .022, .12), (.9, .12, .014, -.14)): Z.at = T(DOOR[1] - .085, y, IN + .05, 0, 0, a); Z.box('lime', -.012, 0, -.03, .012, h, w, tint=FRESH, bevel=.004, wob=.008)
part('out')
for x, y, h, w, a in ((-.05, .9, .3, .035, .05), (-.02, 1.0, .34, .026, -.07), (.02, .97, .2, .016, .12), (-.065, 1.13, .2, .02, -.1)): Z.at = T(DOOR[1] + x, y, D + t + .052, 0, 0, a); Z.box('lime', -w / 2, 0, -.01, w / 2, h, .008, tint=FRESH, bevel=.004, wob=.006)
place(); part('in')
# posts, the beam under the roof, a skirting board
Z.box('wood', -W - .06, H - .2, -D - .06, W + t, H + .03, -D + t + .09, tint='#A98F6E', grain='dark', bevel=.022, cell=.5, wob=.006); Z.box('wood', -W - .06, H - .2, -D + t + .09, -W + t + .09, H + .03, D + t, tint='#A98F6E', grain='dark', bevel=.022, cell=.5, wob=.006)
for x in (-4.83, -2.5, .3, 4.83): Z.box('wood', x - .075, 0, -D + t - .03, x + .075, H - .19, -D + t + .055, tint=paint(BEAM, .95, 1.1), grain='dark', bevel=.016, wob=.006, cell=.5)
for z in (-2.42, 1.35, 3.82): Z.box('wood', -W + t - .03, 0, z - .075, -W + t + .055, H - .19, z + .075, tint=paint(BEAM, .95, 1.1), grain='dark', bevel=.016, wob=.006, cell=.5)
for a, b in ((-4.75, -2.58), (-2.42, .2), (.4, 4.75)): Z.box('wood', a, 0, -D + t - .01, b, .11, -D + t + .02, tint=BEAM, grain='dark', bevel=.007, cell=.6)
for a, b in ((-3.9, -2.5), (-2.34, -1.9), (.98, 1.27), (1.43, 3.74)): Z.box('wood', -W + t - .01, 0, a, -W + t + .02, .11, b, tint=BEAM, grain='dark', bevel=.007, cell=.6)
part('high'); Z.box('wood', 2.62, 2.42, -D + t, 2.78, 2.6, .2, tint='#A98F6E', grain='dark', bevel=.02, wob=.006, cell=.5)                                            # the beam of the star ball
part('in')

# ---- the kitchen: the stove, a hearth of stones with a door of iron, an open shelf, the bench
IR = hexc('#45413F'); place(-4.4, 0, -1.1); STN = '#D9CDBA'
Z.box('stone', -.475, 0, -.75, -.15, .78, .75, tint=STN, bevel=.03, cell=.3); Z.box('stone', -.16, 0, -.75, .475, .78, -.32, tint=STN, bevel=.03, cell=.3, wob=.006); Z.box('stone', -.16, 0, .32, .475, .78, .75, tint=STN, bevel=.03, cell=.3, wob=.006); Z.box('stone', -.16, 0, -.33, .47, .2, .33, tint=STN, bevel=.02, cell=.3); Z.box('brick', -.16, .66, -.33, .47, .78, .33, tint='#C98A72', bevel=.014, cell=.3)
Z.box('plaster', -.16, .2, -.32, -.14, .66, .32, tint='#1B1512', bevel=0); Z.box('plaster', -.14, .2, -.32, .47, .206, .32, tint='#2A211C', bevel=0)
for a, b, c, d in ((-.36, .16, .36, .205), (-.36, .655, .36, .7), (-.36, .16, -.315, .7), (.315, .16, .36, .7)): Z.box('plaster', .46, b, a, .5, d, c, tint=IR, bevel=.008)
keep = Z.at; Z.at = keep @ T(.5, 0, -.36, .35); Z.box('plaster', 0, .2, -.6, .022, .66, -.01, tint=IR * 1.15, bevel=.008); Z.rod((.022, .44, -.52), (.07, .44, -.52), .01, BRASS * .7); Z.rod((.07, .39, -.52), (.07, .5, -.52), .012, BRASS * .7); Z.at = keep    # the open fire door
Z.box('rock', -.54, .78, -.82, .55, .845, .82, tint='#A79E90', grain='slab', bevel=.018, wob=.006, cell=.25); Z.box('plaster', -.29, .845, -.55, .33, .868, .35, tint=IR, bevel=.008)
for a, b in ((.06, -.12), (-.1, .16)): Z.turn(T(a, .868, b), [(.12, -.004), (.12, .003), (.105, .003), (.1, .001), (0, .001)], IR * 1.4, n=18, smooth=False, gloss=.7)
Z.box('lime', -.49, .84, .36, .08, 2.62, .75, tint='#F3E9D6', bevel=.03, cell=.3, wob=.012); Z.box('wood', -.47, 1.42, -.74, -.25, 1.465, .36, tint='#B79C78', grain='dark', bevel=.01)                                  # the chimney, and a board beside it
for i, (c, r, h) in enumerate((('#8A5A3A', .05, .13), ('#6F7F86', .055, .1), ('#B08A45', .045, .15), ('#C9BFA8', .05, .11))): tin(Z, -.37, 1.465, -.62 + i * .2, r, h, c)

place(-4.15, 0, -3.6)
for x in (-.7, .7): Z.box('wood', x - .025, 0, -.25, x + .025, 1.97, .25, tint=OAKEN, grain='dark', bevel=.01, wob=.004)
for y in (.12, .62, 1.12, 1.62, 1.95): Z.box('wood', -.7, y, -.25, .7, y + .04, .25, tint=paint(OAKEN, .95, 1.1), grain='dark', bevel=.009, cell=.35)
for k in range(5): Z.box('wood', -.69 + k * .276, .1, -.245, -.69 + (k + 1) * .276 - .006, 1.95, -.228, tint=tone(.6, .8, '#C9B08C'), bevel=.004)
place(-1.55, 0, .02); Z.box('wood', -.65, .402, -.16, .65, .45, .16, tint='#D8C094', bevel=.013, wob=.004, cell=.3)
for x in (-1, 1): Z.box('wood', x * .53 - .03, 0, -.13, x * .53 + .03, .41, .13, tint=BEAM, grain='dark', bevel=.01)
Z.box('wood', -.52, .2, -.025, .52, .27, .025, tint=BEAM, grain='dark', bevel=.01); place()
for (c, z) in (('#8A5A3A', -2.75), ('#4A4643', -2.15)):                              # pans on the wall
    Z.turn(T(-W + t + .012, 1.72, z, 0, 0, -pi / 2), [(0, 0), (.115, 0), (.135, .055), (.142, .055), (.125, .006), (0, .008)][::1], hexc(c), n=20, gloss=.55); Z.rod((-W + t + .045, 1.84, z), (-W + t + .035, 2.05, z), .009, IR); Z.rod((-W + t, 2.07, z), (-W + t + .05, 2.075, z), .006, IR)
Z.box('wood', -W + t, 2.03, -3.3, -W + t + .03, 2.11, -2.6, tint=BEAM, grain='dark', bevel=.008); Z.box('wood', -W + t, 1.84, 1.5, -W + t + .03, 1.92, 2.3, tint='#B79C78', grain='dark', bevel=.008)
for z in (1.6, 1.9, 2.2): Z.rod((-W + t + .02, 1.87, z), (-W + t + .09, 1.9, z), .01, hexc('#A98F6E'), 'wood', 6)
Z.grid(lambda u, v: (-W + t + .06 + .025 * math.sin(u * 14 + v) * v + .03 * v, 1.87 - v * .85, 1.9 + (u - .5) * (.16 + .34 * v ** .6)), 14, 8, hexc('#6E6455'), both=True)      # an oilskin that waits for its fisherman
for i in range(6):                                                                 # herbs and garlic on the beam over the window
    x = -.1 - i * .27; Z.rod((x, 2.5, -D + t + .12), (x, 2.33, -D + t + .13), .004, hexc('#B9A070'), n=4)
    if i % 3 == 2:
        for q in range(7): Z.turn(T(x + .03 * math.sin(q * 2.4), 2.3 - q * .055, -D + t + .13 + .03 * math.cos(q * 2.4)), [(0, -.024), (.022, -.018), (.03, 0), (.018, .02), (0, .035)], hexc('#E6DCCB'), n=8)
    else:
        for q in range(16): a = q * 2.4; r = .02 + .035 * R.random(); Z.tube([(x, 2.34, -D + t + .13), (x + r * .6 * math.cos(a), 2.2, -D + t + .13 + r * .6 * math.sin(a)), (x + r * 1.5 * math.cos(a), 2.02 - .1 * R.random(), -D + t + .13 + r * 1.5 * math.sin(a))], .007, hexc(['#7C7A45', '#8D8552', '#6F6E3E', '#8A6F7E'][(i + q) % 4]), n=4)

# ---- beds, blankets with folds, pillows
def cloth(cx, cz, w, d, y, drop, c, seed=0, stripe=None):
    """A blanket: flat on top with soft folds, hanging down on the long sides."""
    prof = lambda a, half: (a * (half + drop), 0) if abs(a) * (half + drop) <= half else (math.copysign(half + .03, a), abs(a) * (half + drop) - half)
    def f(u, v): x, dn = prof(2 * u - 1, w / 2); z = (v - .5) * d; n = float(rnd3(np.array([x * 2.2, dn * 2, z * 2.6]), 1.6, seed)); return (cx + x + (.02 * n if dn else 0), y - dn + (.022 * n if not dn else .012 * math.sin(z * 17 + seed)) - .02 * (abs(2 * u - 1) > .55 and not dn) * 0, cz + z + .02 * n)
    c = hexc(c); us = [k / 22 for k in range(23)]; Z.grid(f, 22, 14, c if stripe is None else np.array([hexc(stripe) if j in (2, 3, 11) else c for i in us for j in range(15)]), face=(0, 1, 0))
    for v in (0, 1): Z.grid(lambda u, q: (f(u, v)[0], f(u, v)[1] - .02 * q, f(u, v)[2] + .0), 22, 1, c * .8, face=(0, 0, 2 * v - 1))
def pillow(x, y, z, w, h, d, c='#EDE4D2', turn=0.):
    sg = lambda a, e: math.copysign(abs(a) ** e, a); M = T(x, y, z, turn)
    def f(u, v): a, b = u * 2 * pi, (v - .5) * pi; q = Vector((w / 2 * sg(math.cos(b), .6) * sg(math.cos(a), .45), h / 2 * sg(math.sin(b), .9) * (1 - .25 * abs(math.sin(2 * a)) * 0), d / 2 * sg(math.cos(b), .6) * sg(math.sin(a), .45))); return tuple(M @ q)
    g = np.array([[f(i / 20, j / 8) for j in range(9)] for i in range(21)]); P = g.reshape(-1, 3); N = P - np.array([x, y, z]); N = N / np.array([w * w, h * h, d * d]); F = []
    for i in range(20):
        for j in range(8): a = i * 9 + j; F += [(a, a + 1, a + 10), (a, a + 10, a + 9)]
    Z.put('plaster', P, N, P[:, [0, 2]] / 3, F, hexc(c))
def bed(x, z, w, d, blanket=None, pillows=1):
    place(x, 0, z)
    for a in (-1, 1):
        for b in (-1, 1): h = .98 if b < 0 else .58; Z.block('wood', a * (w / 2 - .045), 0, b * (d / 2 - .045), .085, h, .085, tint=BEAM, grain='dark', bevel=.014); Z.turn(T(a * (w / 2 - .045), h, b * (d / 2 - .045)), [(.03, -.005), (.042, .015), (.036, .045), (0, .06)], hexc('#A98F6E') * .8, n=10)
        Z.box('wood', a * w / 2 - .02 * (a > 0) - .015 * (a < 0) - .01, .17, -d / 2 + .08, a * w / 2 + .015 * (a > 0) + .02 * (a < 0), .32, d / 2 - .08, tint='#B79C78', grain='dark', bevel=.009)
    for yy, hh, zz in ((.42, .16, -1), (.63, .24, -1), (.34, .17, 1)): Z.box('wood', -w / 2 + .08, yy, zz * (d / 2 - .045) - .016, w / 2 - .08, yy + hh, zz * (d / 2 - .045) + .016, tint=tone(.85, 1.05, '#D0B78E'), bevel=.009, wob=.003)
    for i in range(7): q = -d / 2 + .15 + i * (d - .3) / 6.6; Z.box('wood', -w / 2 + .02, .262, q, w / 2 - .02, .285, q + .11, tint=tone(.7, .95), bevel=.004)
    if blanket:
        Z.box('plaster', -w / 2 + .05, .285, -d / 2 + .09, w / 2 - .05, .46, d / 2 - .09, tint='#D9CDB4', bevel=.05, cell=.3); cloth(0, d * .13, w - .06, d * .66, .5, .2, blanket, x)
        for i in range(pillows): pillow((i - (pillows - 1) / 2) * .92, .53, -d / 2 + .34, .62, .17, .38, turn=.08 * (-1) ** i)
    place()
bed(4.3, -2.75, 1, 1.95); bed(1.05, -3., 1, 1.75, '#7F9A92'); bed(3.75, 1.45, 2.1, 1.75, '#96604C', 2)
place(2.7, 0, -3.6); Z.box('wood', -.455, .03, -.235, .455, .43, .235, tint='#C9AE86', bevel=.012, cell=.3); Z.box('wood', -.485, .43, -.265, .485, .51, .265, tint='#B99C74', grain='dark', bevel=.016, cell=.3); Z.box('wood', -.47, 0, -.25, .47, .06, .25, tint=BEAM, grain='dark', bevel=.01)      # the chest
for x in (-.31, .31): Z.box('wood', x - .024, .02, -.272, x + .024, .516, .272, tint='#8C7F74', grain='iron', bevel=.004)
Z.box('plaster', -.04, .37, .262, .04, .47, .282, tint=BRASS * .7, bevel=.006); place()
for i, (x, z, y, c) in enumerate(((2.2, -.5, 0, '#B5523E'), (2.4, -.36, 0, '#C99A4A'), (2.28, -.44, .13, '#4E7F86'))): Z.at = T(x, y, z, i * .7 + .2); Z.box('wood', -.065, 0, -.065, .065, .13, .065, tint=hexc(c) * 1.5, bevel=.01)                                            # blocks, a little boat
place(1.2, 0, -1.6, .5); pr = lambda u: (.34 * (u - .5), .065 * max(0, 1 - abs(2 * u - 1) ** 2.4))
for s in (-1, 1): Z.grid(lambda u, v: (pr(u)[0], .02 + .08 * v, s * pr(u)[1] * (.55 + .45 * v)), 12, 2, hexc('#A9764A'), 'wood', face=(0, 0, s))
Z.grid(lambda u, v: (pr(u)[0], .085, pr(u)[1] * (2 * v - 1)), 12, 1, hexc('#D8BC8C'), 'wood', face=(0, 1, 0)); Z.rod((0, .08, 0), (0, .42, 0), .006, hexc('#8C6A44'), 'wood', 6); Z.grid(lambda u, v: (.012 + .15 * u * (1 - v), .14 + .25 * v, .02 * math.sin(u * 3)), 6, 6, hexc('#E9E0CC'), both=True); place()
def paper(x, y, w, h, c='#EADFC2', turn=0.): Z.at = T(x + w / 2, y + h / 2, -D + t + .004, 0, 0, turn); Z.grid(lambda u, v: ((u - .5) * w, (v - .5) * h, .004 + .012 * (abs(u - .5) * 2) ** 3 * (v < .3)), 6, 6, hexc(c), face=(0, 0, 1))
def ink(x, y, w, h, c): Z.box('plaster', x, y, .009, x + w, y + h, .0105, tint=c, bevel=0, skip='nsewud'.replace('s', ''))
paper(1.35, 1.55, .34, .26, turn=.03); ink(-.13, -.09, .26, .05, '#5E86A0'); ink(-.07, -.03, .1, .035, '#8A5A3A'); ink(-.025, .0, .01, .09, '#4A3A2A'); ink(-.012, .01, .055, .06, '#B5523E'); paper(1.78, 1.72, .26, .34, '#E3D7BC', -.04); ink(-.06, -.12, .12, .1, '#C99A4A'); ink(-.075, -.02, .15, .035, '#A5523E'); ink(-.03, .02, .06, .03, '#A5523E'); paper(4.2, 1.6, .36, .28, turn=-.02); ink(-.14, -.1, .28, .05, '#6E7A48'); ink(.05, -.05, .02, .09, '#6A4A30'); ink(.02, .02, .08, .07, '#5E7F3A'); place()
def curtain(x, z, y0, y1, w, c, seed): Z.grid(lambda u, v: (x + (u - .5) * w * (1 - .25 * math.sin(v * 2.4)), y1 + (y0 - y1) * v, z + .035 * math.sin(u * 19 + seed) * (.5 + .5 * v)), 26, 8, hexc(c), both=True)
for x, q in ((2.13, 0), (3.68, 2)): curtain(x, -D + t + .1, .86, 2.28, .36, '#B98E5A', q)
Z.rod((1.9, 2.29, -D + t + .1), (3.92, 2.29, -D + t + .1), .011, IR)
# ---- the grandparents: wardrobe, desk
place(1.55, 0, .68); Z.box('wood', -.55, .06, -.275, .55, 1.08, .265, tint='#B0946C', grain='dark', bevel=.014, cell=.35); Z.box('wood', -.6, 1.08, -.3, .6, 1.14, .31, tint='#BC9F78', grain='dark', bevel=.018, cell=.35)
for a in (-1, 1):
    for b in (-1, 1): Z.block('wood', a * .49, 0, b * .21, .07, .08, .07, tint=BEAM, grain='dark')
    Z.box('wood', a * .27 - .245, .14, .262, a * .27 + .245, 1.02, .292, tint='#C2A67E', bevel=.01, cell=.35); Z.box('wood', a * .27 - .17, .24, .29, a * .27 + .17, .92, .302, tint='#B0946C', grain='dark', bevel=.012); Z.turn(T(a * .06, .58, .29, 0, pi / 2), [(.008, 0), (.01, .012), (.02, .022), (.016, .034), (0, .038)], BRASS, n=10, gloss=.5)
place(1.75, 0, 3.55); Z.box('wood', -.75, .685, -.31, .75, .74, .31, tint='#D0B78E', bevel=.013, cell=.3, wob=.003)
for a in (-1, 1):
    Z.box('wood', a * .55 - .18, .05, -.27, a * .55 + .18, .69, .27, tint='#B0946C', grain='dark', bevel=.01)
    for i in range(3): Z.box('wood', a * .55 - .155, .09 + i * .2, -.285, a * .55 + .155, .26 + i * .2, -.262, tint='#C2A67E', bevel=.008); Z.turn(T(a * .55, .175 + i * .2, -.284, 0, -pi / 2), [(.007, 0), (.016, .016), (0, .026)], BRASS, n=8, gloss=.5)
place(); Z.turn(T(1.66, .02, -2.35), [(0, -.02), (.014, -.0141), (.02, 0), (.014, .0141), (0, .02)], hexc('#3F7FA6'), n=12, gloss=.15)                                             # the marble that nobody has missed
M = T(-4.45, 2.05, -3.62, 0, pi / 2); Z.turn(M, [(0, -.03), (.092, -.03), (.1, -.02), (.1, .026), (.094, .034), (.084, .031), (.082, .026), (0, .026)], hexc('#D3D8DC'), n=24, gloss=.35); Z.turn(M, [(.081, .0265), (0, .0268)], hexc('#F6F2E6'), n=20)                              # a silver clock
for a, l in ((.4, .055), (2.3, .04)): Z.tube([(-4.45, 2.05, -3.592), (-4.45 + l * math.sin(a), 2.05 + l * math.cos(a), -3.592)], .003, hexc('#22252A'), n=4)
for a in (-1, 1): Z.rod((-4.45 + a * .05, 1.99, -3.62), (-4.45 + a * .07, 1.955, -3.61), .009, hexc('#C9CED2'))

# ---------------------------------------------------------------- pieces that move
part('table'); place(20, 0, 0); tw, td = 1.5, .85
for k in range(4): Z.box('wood', -.75 + .0, .705, -td / 2 + k * td / 4 + .002, .75, .76, -td / 2 + (k + 1) * td / 4 - .002, tint=tone(.92, 1.1, '#DCC49A'), bevel=.011, wob=.002, cell=.25)
for a in (-1, 1):
    for b in (-1, 1): Z.block('wood', a * .65, 0, b * .325, .085, .71, .085, tint='#B0946C', grain='dark', bevel=.014)
    Z.box('wood', a * .65 - .02, .59, -.29, a * .65 + .02, .705, .29, tint='#B0946C', grain='dark', bevel=.008); Z.box('wood', -.61, .59, a * .345 - .018, .61, .705, a * .345 + .018, tint='#B0946C', grain='dark', bevel=.008)
place(); Z.turn(T(20.45, .76, .12), [(0, .004), (.036, 0), (.05, .035), (.05, .09), (.046, .09), (.044, .03), (0, .012)], hexc('#C9BFA8'), n=16, gloss=.5); Z.turn(T(20.18, .76, -.18), [(0, .006), (.07, 0), (.115, .018), (.117, .021), (.07, .008), (0, .008)], hexc('#D8CFB9'), n=22, gloss=.4)
Z.turn(T(20.6, .76, -.25), [(0, 0), (.06, 0), (.066, .012), (.03, .012), (.028, .03), (0, .03)], hexc('#8A6A3A'), n=14, gloss=.6); Z.turn(T(20.6, .775, -.25), [(.021, 0), (.022, .1), (.012, .108), (0, .104)], hexc('#EFE4C4'), n=10, gloss=.6)
part('woodbox'); place(24, 0, 0); bw, bd = 1.16, 1.14
for s in (-1, 1):
    for k in range(3): q = .04 + k * .15; Z.box('wood', -bw / 2, q + .002, s * bd / 2 - .016, bw / 2, q + .146, s * bd / 2 + .016, tint=tone(.8, 1.05, '#D0B78E'), bevel=.009, wob=.003, cell=.3); Z.box('wood', s * bw / 2 - .016, q + .002, -bd / 2 + .02, s * bw / 2 + .016, q + .146, bd / 2 - .02, tint=tone(.8, 1.05, '#D0B78E'), bevel=.009, wob=.003, cell=.3)
    for a in (-1, 1): Z.block('wood', s * (bw / 2 - .045), .0, a * (bd / 2 - .045), .06, .5, .06, tint='#A98F6E', grain='dark', bevel=.01)
Z.box('wood', -bw / 2, .03, -bd / 2, bw / 2, .06, bd / 2, tint='#B0946C', grain='dark', bevel=.006)
for i in range(15): l = i // 6; x = -.44 + (i - l * 6) * .175 + (l % 2) * .08; r = R.uniform(.07, .088); (x < .5) and log(Z, (x, .14 + l * .135, -.47 + R.uniform(-.03, .03)), (x + R.uniform(-.02, .02), .14 + l * .135, .47 + R.uniform(-.03, .03)), r)
part('door'); place(28, 0, 0)                                                      # the front door: its hinges at zero, the room at -z. Somebody has broken it open not long ago
for k in range(5): a, b = k * .204, (k + 1) * .204; Z.box('wood', a + .002, .03 + R.uniform(0, .006), -.022, b - .002, 2.12 - R.uniform(0, .008), .022, tint=paint('#B39468', .85, 1.08), bevel=.007, wob=.002, cell=.35)
for y in (.32, 1.62): Z.box('wood', .05, y, -.05, .97, y + .14, -.022, tint='#A08258', grain='dark', bevel=.01, wob=.003, cell=.4); Z.box('wood', -.02, y + .045, .022, .62, y + .095, .029, tint='#6A625B', grain='iron', bevel=.002); Z.rod((-.012, y + .02, .02), (-.012, y + .12, .02), .014, hexc('#5A5450'), 'wood', 8, grain='iron')
Z.beam((.1, .47, -.036), (.92, 1.6, -.036), .028, .12, tint='#A08258', bevel=.008)
for x, y, w, h, a in ((.95, .95, .06, .3, .08), (.985, 1.04, .045, .26, -.1), (.9, 1.12, .035, .2, .2), (.955, .84, .045, .2, -.22), (.87, .98, .022, .26, -.05), (.84, 1.1, .014, .16, .16)):           # the torn wood around the lock, on both sides
    for s in (-1, 1): Z.at = T(28 + x, y, s * .024, 0, s * R.uniform(-.1, .04), a); Z.box('lime', -w / 2, 0, -.008, w / 2, h, .008, tint=FRESH, bevel=.003, wob=.006)
Z.at = T(28.88, .93, -.045, 0, .1, .55); Z.box('wood', -.055, -.09, -.022, .055, .09, .014, tint='#5F5750', grain='iron', bevel=.005); Z.box('wood', .05, -.02, -.012, .1, .012, .006, tint='#8A827A', grain='iron', bevel=.003); Z.at = T(28.84, 1.0, .035, 0, 0, -.35); Z.box('wood', -.03, -.08, -.008, .03, .08, .006, tint='#5F5750', grain='iron', bevel=.004); Z.rod((0, .03, .005), (0, .03, .05), .009, hexc('#5A5450'), 'wood', 8, grain='iron')
part('broom'); place(32, 0, 0); STICK = hexc('#C9A878')                             # a broom for the yard: the bristles stand on the ground, the end of the stick is at 1.8
Z.tube([(.004 * math.sin(i * 1.1), .27 + i * 1.53 / 12, .003 * math.sin(i * .8 + 1)) for i in range(13)], .0135, STICK, 'wood', n=9); Z.turn(T(.004 * math.sin(13.2), 1.8, 0), [(.0135, -.004), (.011, .006), (0, .009)], STICK, 'wood', n=9)
for i in range(120): a, k = i * 2.39996, math.sqrt((i + .5) / 120); x, z = math.sin(a) * k, math.cos(a) * k; Z.rod((x * .026, .36 - .05 * k, z * .02), (x * .135 + R.uniform(-.008, .008), R.uniform(0, .02), z * .05 + R.uniform(-.006, .006)), .0042, paint('#D2AE62', .7, 1.12), 'wood', 4, r2=.0028)
for y, r in ((.315, .034), (.27, .043), (.225, .052)): Z.tube([(math.sin(q) * r * 1.12, y, math.cos(q) * r * .85) for q in np.linspace(0, 2 * pi, 17)], .0048, hexc('#8E3F2C'), 'wood', n=5)
place()

def weather(P, N, C, mat, p, ao):
    x, y, z = P.T; n = rnd3(P, 2.1) + .5 * rnd3(P, 6.5, 3); fine = rnd3(P, 14, 5); far = x > 15; out = (np.abs(x) > W + .04) | (np.abs(z) > D + .04)
    if p in ('tiles', *DRIPS):
        if mat == 'tiles': moss = np.clip((n - .5) * 1.1 * (z < 0) + (np.abs(z) > 3.6) * (.25 + .3 * n), 0, .55)[:, None]; C[:, :3] *= (1 + .16 * n)[:, None]; C[:, :3] = C[:, :3] * (1 - moss) + moss * hexc('#7D8150') * .8
        return
    if mat in ('lime', 'stone', 'rock', 'brick') and p not in ('in', 'low', 'front'):
        low = np.clip(1 - y / (.75 + .3 * n), 0, 1) ** 1.3 * (N[:, 1] < .7); k = (.45 * low * out)[:, None]; C[:, :3] = C[:, :3] * (1 - k) + k * hexc('#8C8468')
        g = np.clip(.55 * low * out * ((N[:, 2] < -.3) | (N[:, 0] < -.3)) * (.5 + n), 0, .55)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#6E7A48')
        run = np.clip(.5 + .9 * rnd3(np.stack([x * 3.1 + z * 3.1, y * .12, x * 0], 1), 1.7, 2), 0, 1); sill = np.zeros(len(x))
        for ax, a, b, h in (('x', -1.8, -.3, .95), ('x', .9, 2.6, .95), ('z', .6, 2.1, .95), ('x', -2.0, -.3, .55), ('x', 2.2, 3.6, .95)): q = x if ax == 'x' else z; sill = np.maximum(sill, (q > a) * (q < b) * (y < h) * np.exp(-np.clip(h - y, 0, 9) / .35))
        s = np.clip((.45 * np.exp(-np.clip(2.68 - y, 0, 9) / .5) * (y < 2.7) + .4 * sill) * run * out * (np.abs(N[:, 1]) < .5), 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - s) + s * hexc('#7C705C')
        if mat != 'lime': salt = np.clip((.2 + .4 * n + .3 * fine) * out * (y > .5), 0, .4)[:, None]; C[:, :3] = C[:, :3] * (1 - salt) + salt * hexc('#F2EFE6')
    elif mat == 'wood' and p in ('body', 'out'): grey = np.clip((.4 + .3 * n) * out, 0, .65)[:, None]; C[:, :3] = C[:, :3] * (1 - grey) + grey * C[:, :3].mean(1, keepdims=True) * np.array([1.0, 1.02, .98])
    walls = (mat in ('plaster', 'lime')) and p in ('body', 'in', 'low', 'front')
    if walls:
        inner = ~out & ((np.abs(x + W - t) < .02) | (np.abs(z + D - t) < .02) | (p == 'front') & (np.abs(z - D + t) < .02) | (p in ('in', 'low')) & (y < 1.1) & ((np.abs(np.abs(x) - W) < .15) | (np.abs(np.abs(z) - D) < .15) | (np.abs(x - .3) < .12) | (np.abs(z - .25) < .12)))
        damp = np.clip(1 - y / (.34 + .2 * n), 0, 1) * inner; C[:, :3] *= (1 - .38 * damp)[:, None] * np.array([1, .98, .9]) ** damp[:, None]; C[:, 3] *= 1 - .3 * damp
        soot = np.clip(1.25 - np.hypot((z + 1.1) * .9, np.minimum(0, y - 1.5) * .9 + np.maximum(0, y - 1.9) * .35), 0, 1) * (x < -4.2) * inner * (.55 + .2 * n); soot = np.maximum(soot, .5 * np.clip(1 - np.hypot(z + .35, y - 1.1), 0, 1) * (x < -4.2) * (mat == 'lime')); C[:, :3] *= (1 - np.clip(soot, 0, .7))[:, None]
        for a, b, r in DRIPS.values(): q = np.clip(1.1 - np.hypot((x - a) * .8, (y - 2.7) * .35), 0, 1) * inner * (z < -D + .3) * (b < -2); C[:, :3] *= (1 - .22 * q * (1 + n))[:, None]
        C[:, :3] *= (1 + .05 * n + .03 * fine)[:, None]
    if mat == 'wood' and p == 'in':
        flat = (N[:, 1] > .5) & (y < .02) & (y > -.06)
        way = np.maximum.reduce([np.exp(-(np.maximum(0, np.hypot(x - (a + (c - a) * f), z - (b + (d - b) * f)) - .12) / .38) ** 2) for a, b, c, d in ((-3.05, 3.8, -2.7, .9), (-2.7, .9, -3.3, -1.1), (-2.7, .9, -.2, -1.), (-.2, -1., 1.9, -1.), (-2.4, 1.2, .3, 1.2), (.3, 1.2, 2.2, 1.2)) for f in np.linspace(0, 1, 7)]); C[:, :3] *= (1 + .24 * way * flat)[:, None]; C[:, 3] *= 1 - .22 * way * flat       # feet have polished the way through the rooms
        for a, b, r in DRIPS.values(): q = np.hypot(x - a, z - b) / (r * .85) + .12 * n; ring = np.clip(np.exp(-((q - 1) / .16) ** 2) * .5 + (q < 1) * .22, 0, .6) * flat; C[:, :3] *= (1 - ring)[:, None] * np.array([1, .99, .96]) ** ring[:, None]
        burn = np.clip(1 - np.hypot(x + 3.6, z + 1.1) / .55, 0, 1) * flat * (.4 + .3 * n); C[:, :3] *= (1 - np.clip(burn, 0, .6))[:, None]
        dust = np.clip(.2 * np.clip(N[:, 1], 0, 1) * (.6 + .5 * n) * (1 - way * flat), 0, .3)[:, None]; C[:, :3] = C[:, :3] * (1 - dust) + dust * hexc('#B9AE98')
    C[:, :3] *= (1 + .05 * n)[:, None]
OUTSIDE = lambda p: p in ('body', 'out', 'tiles', *DRIPS); ROOMS = lambda p: p in ('body', 'in', 'table', 'woodbox')
Z.finish('homestead', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.6, ground=False, samples=32, views=((lambda p: OUTSIDE(p), OUTSIDE), (lambda p: p in ('in', 'table', 'woodbox', 'low'), lambda p: ROOMS(p) or p == 'low'), (lambda p: p in ('high', 'front'), lambda p: ROOMS(p) or p in ('high', 'front')), *((lambda p, k=k: p == k,) * 2 for k in ('door', 'broom'))))
