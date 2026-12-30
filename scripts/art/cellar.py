"""The room under the kitchen: the foot of the house, cut half out of the rock. Dry under the boards, wet at the floor; the numbers are those of src/house/cellarplan.ts.
The walls to the south and the east are only a low edge, because the player looks in over them."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from props import *
Z = Zone(); W, D, H = 2.7, 2., 2.05; DX, DW, DH = 1.25, 1.15, 1.75; BEAM, OAKEN, IR = '#9A8468', '#BCA27C', hexc('#45413F')
LOWS = [(-1.0, .55, .62), (.9, .95, .5), (1.75, -.75, .42), (-.35, -.6, .34)]                       # where the water stands
def low(x, z): return sum(np.exp(-((x - a) ** 2 + ((z - b) * 1.35) ** 2) / (r * r)) for a, b, r in LOWS)
def rough(a, y, s=0.): return float(rnd3(np.array([a, y, s]), 2.3)) * .028 + float(rnd3(np.array([a, y, s + 3]), 6.)) * .011
def bulge(y): return .075 * max(0, 1 - y / .34) ** 1.5                                               # the wall sits on the rock

# ---- the walls: old field stones, bent by the weight of the house
x0, x1 = DX - DW / 2, DX + DW / 2
us = sorted({*np.linspace(-W - .0, W + .2, 46).round(4), x0, x1}); vs = sorted({*np.linspace(0, H, 17).round(4), DH}); un = lambda q: [(v - q[0]) / (q[-1] - q[0]) for v in q]
nf = lambda u, v: (us[0] + (us[-1] - us[0]) * u, H * v)
def north(u, v): a, y = nf(u, v); k = min(1, max(0, min(abs(a - x0), abs(a - x1)) / .2)) if y < DH + .2 else 1; return (a, y, -D - .035 + (rough(a, y) - .012) * k + bulge(y) * k)
sheet(Z, 'stone', north, un(us), un(vs), '#D8CDBC', lambda p: (0, 0, 1), lambda u, v: not (x0 < nf(u, v)[0] < x1 and nf(u, v)[1] < DH))
def west(u, v): z, y = -D + (2 * D + .2) * u, H * v; return (-W - .035 + rough(z, y, 5) + bulge(y), y, z)
sheet(Z, 'stone', west, 36, 16, '#D8CDBC', lambda p: (1, 0, 0))
Z.box('stone', -W - .34, H - .02, -D - .34, W + .2, H + .05, -D - .02, tint='#CFC3B1', bevel=.03, cell=.3, wob=.01); Z.box('stone', -W - .34, H - .02, -D - .03, -W - .02, H + .05, D + .2, tint='#CFC3B1', bevel=.03, cell=.3, wob=.01)
for a, b, c, d in ((W, -D, W + .24, D + .24), (-W - .34, D, W, D + .24)): Z.box('stone', a, -.06, b, c, .3, d, tint='#CFC3B1', bevel=.045, cell=.28, wob=.012)
Z.box('stone', W + .0, .28, -D - .3, W + .24, H, -D + .02, tint='#CFC3B1', bevel=.03, cell=.3); Z.box('stone', -W - .34, .28, D + .0, -W + .02, H, D + .24, tint='#CFC3B1', bevel=.03, cell=.3)
Z.part = 'high'                                                                                     # the other two walls and the ceiling, for a player who turns around down here
def east(u, v): z, y = -D - .1 + (2 * D + .2) * u, H * v; return (W + .02 - rough(z, y, 9) - bulge(y), y, z)
def south(u, v): a, y = -W - .1 + (2 * W + .2) * u, H * v; return (a, y, D + .02 - rough(a, y, 13) - bulge(y))
sheet(Z, 'stone', east, 30, 14, '#D8CDBC', lambda p: (-1, 0, 0)); sheet(Z, 'stone', south, 36, 14, '#D8CDBC', lambda p: (0, 0, -1))
for i in range(17): z = -D - .02 + i * .24; Z.box('wood', -1.68 if -1.1 < z < 1.1 else -W, H + .02, z + .004, W, H + .05, z + .236, tint=tone(.55, .85), grain='dark', bevel=.006, cell=1)
for x in (-.9, .3, 1.5): Z.box('wood', x - .085, H - .17, -D + .6, x + .085, H + .02, D, tint=BEAM, grain='dark', bevel=.018, cell=.4)
for q in ((-W - .04, H, -1.14, -W + .02, H + .8, 1.14), (-1.7, H, -1.14, -1.64, H + .8, 1.14), (-W, H, -1.16, -1.68, H + .8, -1.1), (-W, H, 1.1, -1.68, H + .8, 1.16)): Z.box('plaster', *q, tint='#B7A88E', bevel=.01, cell=.3)          # the shaft up to the kitchen, and its lid
Z.box('wood', -W, H + .8, -1.14, -1.66, H + .84, 1.14, tint='#6E5840', grain='dark', bevel=.01)
Z.part = 'body'
for i in range(15):                                                                                  # bones of the rock at the foot of the walls
    n = i % 5 < 3; a = R.uniform(-2.4, .4) if n else R.uniform(-1.7, 1.8); s = R.uniform(.07, .17); x, z = (a, -D + .03) if n else (-W + .04, a); Z.block('rock', x, -.05, z, s * 2.1 if n else s, s * R.uniform(.8, 1.3), s if n else s * 2.1, tint=hexc('#9E9587') * R.uniform(.7, 1.), bevel=s * .3, wob=s * .25)
# ---- the floor: slabs of rock that have sunk, with earth and water between them
Z.grid(lambda u, v: ((u - .5) * 2 * (W + .1), -.028 + .012 * float(rnd3(np.array([u * 5, 0, v * 4]), 2.1)), (v - .5) * 2 * (D + .1)), 30, 22, hexc('#6E6252'), face=(0, 1, 0))
z = -D
while z < D - .02:
    d = min(R.uniform(.42, .72), D - z); d = D - z if D - z - d < .25 else d; x = -W
    while x < W - .02:
        w = min(R.uniform(.5, 1.05), W - x); w = W - x if W - x - w < .3 else w; y = R.uniform(-.012, .003) - .014 * float(low(x + w / 2, z + d / 2)); Z.box('rock', x + .012, -.12, z + .012, x + w - .012, y, z + d - .012, tint=hexc('#A59B8C') * R.uniform(.8, 1.04), grain='slab', bevel=.02, skip='d', cell=.14, wob=.007); x += w
    z += d
for i in range(34): s = R.uniform(.012, .04); x, z = R.uniform(-2.5, 2.5), R.uniform(-1.8, 1.8); Z.block('rock', x, -.004, z, s * 1.6, s, s * 1.2, tint=hexc('#8F8576') * R.uniform(.7, 1.1), bevel=s * .3, wob=s * .25)
# ---- the frame of the black door: two posts of stone and a beam that has carried the house since the beginning
for x, a in ((x0 - .13, 0), (x1 + .13, 1)):
    y = -.03
    for h in (.52, .34, .47, .45): Z.box('rock', x - .135 + R.uniform(-.015, .015), y, -D - .3, x + .135 + R.uniform(-.015, .015), min(DH, y + h) - .006, -D + .1 + R.uniform(-.012, .02), tint=hexc('#B0A697') * R.uniform(.85, 1.05), bevel=.024, wob=.008, cell=.2); y += h
Z.box('rock', x0 - .32, DH, -D - .3, x1 + .3, DH + .25, -D + .13, tint='#B5AB9C', grain='slab', bevel=.03, wob=.014, cell=.2)
Z.box('rock', x0 - .02, -.1, -D - .32, x1 + .02, .0, -D + .24, tint='#9A9082', grain='slab', bevel=.03, wob=.01, cell=.2); Z.box('plaster', x0, 0, -D - .34, x1, DH, -D - .3, tint='#080706', bevel=0)
# ---- the beams of the kitchen floor, cut where we look in, with a few boards still on them
for x in (-2.1, -.9, .3, 1.5): Z.box('wood', x - .085, H - .17, -D - .08, x + .085, H + .02, -D + .72 + R.uniform(-.06, .06), tint=BEAM, grain='dark', bevel=.018, wob=.006, cell=.3)
for i in range(2): Z.box('wood', -W + .02, H + .02, -D + .02 + i * .24, W - .6 - .5 * i, H + .05, -D + .25 + i * .24, tint=tone(.6, .85), grain='dark', bevel=.008)
# ---- the steps: worn hollow in the middle
n = 8; sx, sz, sw, sd = -2.2, .35, .95, 2.5
for i in range(n): y = (i + 1) / n * H; z = sz + sd / 2 - (i + .5) * sd / n; Z.box('wood', sx - sw / 2 + .06, y - .05, z - sd / n / 2 - .025, sx + sw / 2 - .06, y, z + sd / n / 2 + .02, tint=tone(.78, 1.02, '#CDB48C'), grain=R.choice(['light', 'dark']), bevel=.012, wob=.004, cell=.25)
for s in (-1, 1): Z.beam((sx + s * (sw / 2 - .035), -.02, sz + sd / 2 + .06), (sx + s * (sw / 2 - .035), H + .02, sz - sd / 2), .065, .25, tint=BEAM, bevel=.014, cell=.4)
Z.beam((sx + sw / 2 - .03, 0, sz + sd / 2 - .05), (sx + sw / 2 - .03, 1.02, sz + sd / 2 - .05), .06, .06, tint=BEAM, bevel=.01); Z.rod((sx + sw / 2 - .03, 1.0, sz + sd / 2 - .05), (sx + sw / 2 - .03, H + .72, sz - sd / 2 + .15), .024, hexc('#A98A60'), 'wood', 8)
# ---- the shelf on stones, tins, jars that nobody opened
s = dict(x=-1.25, z=-1.72); keep = Z.at; Z.at = T(s['x'], 0, s['z'])
for a in (-1, 1):
    for b in (-1, 1): Z.box('wood', a * .5 - .028, .045, b * .2 - .028, a * .5 + .028, 1.74, b * .2 + .028, tint=OAKEN, grain='dark', bevel=.01, wob=.004); Z.block('rock', a * .5, -.03, b * .2, .12, .08, .12, tint='#8F8678', bevel=.02)
for y in (.15, .6, 1.12, 1.68):
    for k in range(2): Z.box('wood', -.5, y, -.23 + k * .232, .5, y + .045, -.002 + k * .232, tint=tone(.8, 1.0, OAKEN), grain='dark', bevel=.009, wob=.002, cell=.3)
for i, c in enumerate(('#8F8E86', '#A0764E', '#6F8078', '#7F3F34')): tin(Z, -.36 + i * .22, .195, .02 * (i % 2), .07, R.uniform(.15, .24), c)
for i in range(3): Z.turn(T(-.4 + i * .17, 1.725, -.02), [(0, 0), (.05, 0), (.055, .02), (.055, .13), (.04, .155), (.04, .165)], hexc('#A9C0B6') * .55, n=14, gloss=.2); Z.turn(T(-.4 + i * .17, 1.725, -.02), [(.045, .155), (.046, .175), (0, .178)], hexc(['#8A7A4A', '#8C8A80', '#7A4A34'][i]), n=14, smooth=False)
Z.turn(T(.3, 1.725, 0), [(0, .0), (.09, 0), (.13, .08), (.12, .17), (.06, .23), (.055, .28), (.07, .29)], hexc('#A5694A'), n=18, gloss=.6); Z.at = keep
# ---- the desk
Z.at = T(2.2, 0, .35)
for k in range(3): Z.box('wood', -.36 + k * .24 + .001, .7, -.65, -.36 + (k + 1) * .24 - .001, .76, .65, tint=tone(.88, 1.05, '#CDB48C'), bevel=.011, wob=.002, cell=.3)
for b in (-1, 1): Z.box('wood', -.31, 0, b * .5 - .125, .31, .7, b * .5 + .125, tint='#A48A68', grain='dark', bevel=.012); [Z.box('wood', -.33, .08 + i * .2, b * .5 - .1, -.305, .26 + i * .2, b * .5 + .1, tint='#B59A74', bevel=.008) for i in range(3)]; [Z.turn(T(-.33, .17 + i * .2, b * .5, 0, 0, pi / 2), [(.006, 0), (.014, .014), (0, .022)], BRASS, n=8, gloss=.5) for i in range(3)]
for i, (x, z, q, c) in enumerate(((0, -.1, .2, '#E4D8B4'), (.12, .05, -.4, '#DCCFA8'), (-.13, .02, .7, '#E8DEC0'))): k = Z.at; Z.at = k @ T(x, .762 + .003 * i, z, q); Z.grid(lambda u, v: ((u - .5) * .21, .02 * max(0, u - .8) * 4 * v, (v - .5) * .29), 5, 5, hexc(c), both=True); [Z.box('plaster', -.08, .0022, -.11 + j * .035, .02 + .06 * R.random(), .003, -.105 + j * .035, tint='#5A4A3A', bevel=0, skip='nsewd') for j in range(6)]; Z.at = k
Z.turn(T(.1, .76, -.45), [(0, 0), (.07, 0), (.075, .012), (.03, .03), (.055, .05), (.06, .085), (.035, .105), (.03, .12), (0, .12)], BRASS, n=18, gloss=.45); Z.turn(T(.1, .88, -.45), [(.032, 0), (.045, .06), (.03, .13), (.026, .19)], hexc('#D9E3DC') * .9, n=16, gloss=.15)       # an oil lamp
Z.box('wood', -.2, .762, .27, .1, .775, .5, tint='#B59A74', bevel=.003); [Z.box('wood', *q, tint=tone(.8, 1, '#C4A97F'), bevel=.004) for q in ((-.2, .762, .26, .1, .885, .275), (-.2, .762, .495, .1, .885, .51), (-.2, .762, .27, -.187, .885, .5), (.087, .762, .27, .1, .885, .5))]
for i in range(6): x, z = -.135 + (i % 3) * .085, .33 + (i > 2) * .1; Z.turn(T(x, .8, z), [(0, .0), (.012, .01), (.014, .035), (.03, .07), (.033, .095), (.02, .118), (0, .125)], hexc('#DDE2DA') * .85, n=12, gloss=.18)
Z.at = Matrix()
# ---- the barrel under a tap that drips, the crate with straw and empty bottles, onions, a rope, a broken jug
barrel(Z, 2.25, -.01, 1.5, .86, .315, '#8F7555', water=.9)
c = dict(x=.35, z=1.45); crate(Z, c['x'], -.0, c['z'], .8, .36, .55, 0, '#BCA27C'); Z.at = T(c['x'], 0, c['z']); Z.grid(lambda u, v: ((u - .5) * .74, .2 + .02 * math.sin(u * 23 + v * 9) + .015 * math.sin(v * 31), (v - .5) * .5), 16, 12, hexc('#A08A58'), face=(0, 1, 0))
for i in range(60): a = R.uniform(0, 6.28); x, z = R.uniform(-.34, .34), R.uniform(-.22, .22); Z.tube([(x, .2, z), (x + .04 * math.cos(a), .235, z + .04 * math.sin(a)), (x + .1 * math.cos(a), .215 + .03 * R.random(), z + .1 * math.sin(a))], .0025, hexc('#C9B070') * R.uniform(.6, 1), n=3)
for i in range(3): Z.turn(T(-.2 + i * .17, .245, -.1 + .07 * i, .4 * i, pi / 2 - .1), [(0, 0), (.036, 0), (.038, .16), (.014, .21), (.013, .27), (.017, .275), (.017, .285)], hexc(['#3F5A44', '#4A5A34', '#5A4430'][i]), n=12, gloss=.15)
Z.at = Matrix()
for i in range(13): q = i * 2.4; Z.turn(T(-W + .14 + .04 * math.cos(q), 1.78 - i * .055, -1.42 + .055 * math.sin(q), 0, .4 * math.sin(q)), [(0, -.034), (.03, -.025), (.042, 0), (.026, .026), (.006, .045), (0, .06)], hexc('#B07A3C' if i % 3 else '#8C3F3A') * R.uniform(.85, 1.15), n=10, gloss=.7)
Z.tube([(-W + .14, 1.98, -1.42), (-W + .14, 1.1, -1.42)], .008, hexc('#A99468'), n=4); Z.rod((-W - .05, 1.99, -1.42), (-W + .19, 2.0, -1.42), .009, IR); coil(Z, T(-W + .07, 1.35, 1.55, 0, 0, -pi / 2), .15, 4, '#A8925F'); Z.rod((-W - .04, 1.5, 1.55), (-W + .14, 1.52, 1.55), .011, IR)
for i, (x, z, q) in enumerate(((1.35, 1.35, .4), (1.5, 1.52, 2.1), (1.28, 1.6, 4.))): Z.grid(lambda u, v: (x + .1 * math.cos(q + u * 1.7) * (1 - .3 * v), .0 + .1 * v * (1 - .5 * (u - .5) ** 2 * 4), z + .1 * math.sin(q + u * 1.7) * (1 - .3 * v)), 6, 3, hexc('#A5694A'), both=True)                 # a jug that fell
# ---- roots have found the way through the wall, a pipe has not been used since the well was closed
for i in range(9):
    z, y = -1.75 + .13 * i + R.uniform(-.05, .05), H - .05; a = R.uniform(.35, .95); Z.tube([(-W + .0 + .03 * math.sin(k * 1.3 + i), y - a * k / 7, z + .06 * math.sin(k * .9 + i * 2) * k / 7) for k in range(8)], .006 * R.uniform(.5, 1.3), hexc('#6E5A44') * R.uniform(.7, 1.1), n=4) if z > -1.2 else None
Z.tube([(W - .08, H, -D + .12), (W - .08, 1.2, -D + .12), (W - .08, .2, -D + .12), (W - .08, -.05, -D + .12)], .035, hexc('#7A5A46'), n=10)
for y in (.5, 1.5): Z.turn(T(W - .08, y, -D + .12), [(.036, -.02), (.047, -.018), (.047, .018), (.036, .02)], IR, n=12, smooth=False)

def weather(P, N, C, mat, p, ao):
    x, y, z = P.T; n = rnd3(P, 2.4) + .5 * rnd3(P, 7, 3); fine = rnd3(P, 15, 5); wall = (mat == 'stone') | ((mat == 'rock') & (y > .012)); up = np.abs(N[:, 1]) < .7
    if mat in ('stone', 'rock'):
        line = .62 + .16 * rnd3(np.stack([x + z, x * 0, z], 1), 1.7, 4); wet = np.clip((line - y) / .3, 0, 1) * wall; seep = np.clip((rnd3(np.stack([x * 2.6 + z * 2.6, y * .16, x * 0], 1), 1.6, 8) - .35) * 1.5, 0, 1) * wall * up * (y < H); wet = np.maximum(wet, seep * .75)
        C[:, :3] *= (1 - .52 * wet)[:, None] * np.array([1, 1.0, .93]) ** wet[:, None]; C[:, 3] *= 1 - .62 * wet                              # water climbs in the wall
        salt = np.exp(-((y - line - .06) / .07) ** 2) * np.clip(.5 + .7 * fine + .4 * n, 0, 1) * wall * up; k = np.clip(.55 * salt, 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - k) + k * hexc('#D9D6CB')                                                       # and leaves a white line where it dries
        g = np.clip(wet * (.2 + .5 * n) * wall, 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#56613A') * .8
    if mat == 'rock':
        fl = y < .012; pool = np.clip(np.clip(low(x, z) * 1.25 - .28 + .22 * n, 0, 1.2) * 1.5, 0, 1) * fl; edge = np.maximum(pool, np.clip(1 - np.minimum(x + W, z + D) / (.35 + .2 * n), 0, 1) * fl * .8); C[:, :3] *= (1 - .55 * edge)[:, None]; C[:, 3] *= 1 - .93 * pool - .35 * (edge - pool)
        way = np.exp(-((z - 1.2 + (x + 1.3) * .75) / .5) ** 2) * fl * (x < 1.9); C[:, :3] *= (1 + .12 * way * (1 - pool))[:, None]
    elif mat == 'wood':
        rot = np.clip(1 - y / (.32 + .12 * n), 0, 1); C[:, :3] *= (1 - .5 * rot)[:, None]; C[:, 3] *= 1 - .35 * rot; dust = np.clip(.26 * np.clip(N[:, 1], 0, 1) * (.6 + .5 * n), 0, .35)[:, None]; C[:, :3] = C[:, :3] * (1 - dust) + dust * hexc('#A9A08E')
    C[:, :3] *= (1 + .06 * n)[:, None]
Z.finish('cellar', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.68, reach=.9, ground=False, samples=48, views=((lambda p: p == 'body', lambda p: p == 'body'), (lambda p: p == 'high', lambda p: True)))
