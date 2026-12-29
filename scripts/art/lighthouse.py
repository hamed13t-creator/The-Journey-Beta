"""The lighthouse: a long low house on a terrace, a square tower in its middle with a round stair, and the glass room on top.
Zero is the middle of the tower on its ground floor, the front looks to the south (+z). Parts: `body` always; `out` = what only the island shows (the
front, balustrades of the terrace); `shut` = what is closed when nobody is inside (shutters, the door to the roof); `in` = what is only seen from inside; `round` = the inside of the
front, for a player who turns around in there; `landing` = the near half of the landing, which can make room. The roof of the long house lies as high as the landing, and a door leads out to it.
The numbers of the stairs and floors are those of src/repairs/tower/plan.ts."""
import sys; sys.path.insert(0, __file__.rsplit('/', 1)[0])
from props import *
Z = Zone(); Z.paint = 'lime'; RAD = pi / 180
W, B, F, HH, G0 = 10.5, -4.85, 2.15, 3.14, -1.1                                  # the house: half its width, back, front, height; the ground outside
RI, T0, GAL, TOP, CUT = 2.2, 2.5, 3.95, 12.8, .85                               # the tower: round inside, half its square outside, the gallery; in front of CUT only the island sees a wall
FL = (0, 3.2, 12.8); RISE, GOOD = .2, 11; FLIGHT = ((16, .26), (48, (16 * .26 + 2 * pi * 1.68) / 48)); FROM, WALK, WIDE = 110, 1.68, .6
turn_ = lambda s: FLIGHT[s][1] / WALK / RAD; END = FROM + 16 * turn_(0); HOLE = (168, END - turn_(0) / 2, 1.36)
spot = lambda deg, r: (math.sin(deg * RAD) * r, math.cos(deg * RAD) * r)
WHITE, BRICK, BRICK2, GREEN, PALE = '#FFFFFF', '#F2E2D6', '#D9C3B4', '#7FA89A', '#EFE9DC'
def part(p): Z.part = p
def wallAt(deg, r, y=0): x, z = spot(deg, r); return Matrix.Translation((x, y, z)) @ Matrix.Rotation(deg * RAD, 4, 'Y')
def inhole(x, z): r = math.hypot(x, z); d = math.degrees(math.atan2(x, z)) % 360; return r > HOLE[2] and d > HOLE[0] and d < HOLE[1] and r < RI + .1

# ---- the terrace and its steps
TX, TZ0, TZ1 = W + 1.8, -6.45, 6.75
for z0, z1 in ((TZ0, B - .02), (F + .02, TZ1)):
    n = round((z1 - z0) / .62)
    for i in range(n): z = z0 + (z1 - z0) * i / n; Z.box('rock', -TX, -.2, z + .004, TX, R.uniform(-.012, 0), z + (z1 - z0) / n - .004, tint=hexc('#F4EBDB') * R.uniform(.88, 1), grain='slab', bevel=.014, skip='d', cell=.8)
for s in (-1, 1):
    for i in range(3): x = W + .02 + i * .6; Z.box('rock', *sorted((s * x, s * (x + .592)))[:1], -.2, B, sorted((s * x, s * (x + .592)))[1], R.uniform(-.012, 0), F, tint=hexc('#F4EBDB') * R.uniform(.88, 1), grain='slab', bevel=.014, skip='d', cell=.8)
part('out')
for q in ((-TX, G0 - 1.1, TZ1 - .3, TX, -.14, TZ1), (-TX, G0 - 1.1, TZ0, TX, -.14, TZ0 + .3), (-TX, G0 - 1.1, TZ0 + .3, -TX + .3, -.14, TZ1 - .3), (TX - .3, G0 - 1.1, TZ0 + .3, TX, -.14, TZ1 - .3)): Z.box('stone', *q, tint='#F4EADB', bevel=.03, skip='ud', cell=.7)
for q in ((-TX - .1, -.16, TZ1 - .3, TX + .1, .02, TZ1 + .1), (-TX - .1, -.16, TZ0 - .1, TX + .1, .02, TZ0 + .3), (-TX - .1, -.16, TZ0 + .3, -TX + .3, .02, TZ1 - .3), (TX - .3, -.16, TZ0 + .3, TX + .1, .02, TZ1 - .3)): Z.box('lime', *q, tint=PALE, bevel=.035, cell=.6)
for i in range(6): y, z = -(i + 1) * .18, TZ1 + .1 + i * .36; Z.box('stone', -1.9, G0 - .3, z - .1, 1.9, y - .06, z + .33, tint='#E2D6C2', bevel=.02, cell=.6); Z.box('lime', -1.92, y - .07, z - .1, 1.92, y, z + .37, tint='#D8D0C0', bevel=.03, cell=.35, wob=.006)
def rail(ax, az, bx, bz, y, h=.85, every=.4, ends=(1, 1)):
    """Turned posts under a rail, with a square pillar every few metres."""
    L = math.hypot(bx - ax, bz - az); n = max(1, round(L / every)); m = max(1, round(L / 3.2)); al = abs(bx - ax) > abs(bz - az); big = {round(k * n / m) for k in range(m + 1)}
    for i in range(n + 1):
        x, z = ax + (bx - ax) * i / n, az + (bz - az) * i / n
        if (i == 0 and not ends[0]) or (i == n and not ends[1]): continue                   # the pillar of the other side stands there
        if i in big: Z.block('lime', x, y, z, .27, h + .05, .27, tint=PALE, bevel=.022, skip='d', cell=.45)
        elif R.random() > .012: Z.turn(T(x, y + .07, z), [(.055, 0), (.075, (h - .2) * .32), (.036, (h - .2) * .78), (.058, h - .19)], hexc('#E9E1D0') * R.uniform(.85, 1), 'lime', 6)
    for lo, hi, w in ((h - .13, h, .13), (0, .08, .1)): Z.box('lime', min(ax, bx) - (0 if al else w), y + lo, min(az, bz) - (w if al else 0), max(ax, bx) + (0 if al else w), y + hi, max(az, bz) + (w if al else 0), tint=PALE, bevel=.025, cell=.7)
for s in (-1, 1): rail(s * 2.1, TZ1 - .2, s * (TX - .2), TZ1 - .2, 0); rail(s * (TX - .2), TZ0 + .2, s * (TX - .2), TZ1 - .2, 0, ends=(0, 0)); Z.block('stone', s * 2.05, G0 - .6, TZ1 + 1.1, .36, 1.5, 2.3, tint='#EFE4D3', bevel=.04); Z.block('lime', s * 2.05, -.2, TZ1 + 1.1, .46, .1, 2.4, tint=PALE, bevel=.03)
rail(-TX + .2, TZ0 + .2, TX - .2, TZ0 + .2, 0)

# ---- the long house: walls 35 cm thick, windows with shutters, a flat roof to walk on
WINS = lambda xs: [(s * x - .475, s * x + .475, 1.2, 2.45) for s in (-1, 1) for x in xs]
front, back = WINS((3.7, 5.55, 7.4, 9.1)), WINS((3.8, 6.4, 9.0))
part('out'); wall(Z, 'lime', 'x', F, -.35, -W + .35, -T0, 0, HH, [h for h in front if h[0] < 0], tint=WHITE); wall(Z, 'lime', 'x', F, -.35, T0, W - .35, 0, HH, [h for h in front if h[0] > 0], tint=WHITE)
part('body'); wall(Z, 'lime', 'x', B, .35, -W, W, 0, HH, back, tint=WHITE)
for s in (-1, 1): wall(Z, 'lime', 'z', s * W, -s * .35, B + .35, F - .35, 0, HH, tint=WHITE); part('body'); Z.box('lime', *sorted((s * W, s * (W - .35)))[:1], 0, F - .35, sorted((s * W, s * (W - .35)))[1], HH, F, tint=WHITE, bevel=0)
def foot(ax, a, b, at, out, h=.5, p='body'): part(p); q = sorted((at, at + out)); Z.box('stone', *((a, -.05, q[0], b, h, q[1]) if ax == 'x' else (q[0], -.05, a, q[1], h, b)), tint='#E6DCCB', bevel=.03, cell=.5)
foot('x', -W - .06, W + .06, B, -.06); foot('z', B, F, -W, -.06); foot('z', B, F, W, .06); foot('x', -W - .06, -T0, F, .06, p='out'); foot('x', T0, W + .06, F, .06, p='out')
def quoin(x, z, sx, sz, y0, n, p, g=(.6, .44), step=.345):
    """Corner stones of brick, long and short in turn."""
    part(p)
    for k in range(n): a, b = (g[0], g[1]) if k % 2 else (g[1], g[0]); t = hexc(BRICK if k % 2 else BRICK2) * R.uniform(.86, 1.02); Z.box('brick', *sorted((x + sx * .07, x - sx * a))[:1], y0 + k * step + .004, *sorted((z + sz * .07, z - sz * .1))[:1], sorted((x + sx * .07, x - sx * a))[1], y0 + (k + 1) * step - .004, sorted((z + sz * .07, z - sz * .1))[1], tint=t, bevel=.016, cell=1); Z.box('brick', *sorted((x + sx * .068, x - sx * .1))[:1], y0 + k * step + .006, *sorted((z - sz * .1, z - sz * b))[:1], sorted((x + sx * .068, x - sx * .1))[1], y0 + (k + 1) * step - .006, sorted((z - sz * .1, z - sz * b))[1], tint=t, bevel=.016, cell=1)
for sx in (-1, 1): quoin(sx * W, B, sx, -1, .5, 7, 'body', step=.33); quoin(sx * W, F, sx, 1, .5, 7, 'out', step=.33)
def window(x, y, z, s, p, w=.95, h=1.5, shut=True, frame='body'):
    """A frame of brick, a sill, wooden bars; `s` = the side it looks to; shutters that have been closed for years, or stand open."""
    keep = Z.at; Z.at = keep @ T(x, y, z, 0 if s > 0 else pi); part(p); b = w / 2
    for q in ((-b - .2, h, b + .2, h + .24, .1), (-b - .2, 0, -b, h, .07), (b, 0, b + .2, h, .07)): Z.box('brick', q[0], q[1], -.02, q[2], q[3], q[4], tint=hexc(BRICK) * R.uniform(.85, 1), bevel=.014, skip='n', cell=.8)
    Z.box('lime', -b - .24, -.14, -.05, b + .24, 0, .17, tint=PALE, bevel=.025, cell=.5)
    part(frame)
    for q in ((-b, 0, -b + .06, h), (b - .06, 0, b, h), (-b, h - .06, b, h), (-b, 0, b, .07), (-.025, 0, .025, h), (-b, h * .52, b, h * .52 + .04)): Z.box('lime', q[0], q[1], -.24, q[2], q[3], -.19, tint='#C4D2C8', bevel=.006, cell=.8)
    part('shut')
    if shut:
        for k in (-1, 1):
            a, c = sorted((k * .015, k * (b + .01))); Z.box('lime', a, 0, .0, c, h, .035, tint=hexc('#7FAA9C') * R.uniform(.8, 1), bevel=.006, cell=.6); Z.box('lime', a + .05, h * .47, .03, c - .05, h * .52, .05, tint='#76A092', bevel=.004)
            for i in range(9): Z.box('lime', a + .05, .1 + i * (h - .2) / 9, .03, c - .05, .1 + i * (h - .2) / 9 + .045, .058, tint=hexc('#73A091') * R.uniform(.75, 1), bevel=0, skip='n', cell=2)
        Z.box('plaster', -b, 0, -.3, b, h, -.28, tint='#0E0D0C', bevel=0, skip='neswud'.replace('s', ''))
    Z.at = keep
for h in front: window((h[0] + h[1]) / 2, 1.2, F, 1, 'out', h=1.25, frame='out')
for h in back: window((h[0] + h[1]) / 2, 1.2, B, -1, 'body', h=1.25)
part('body')                                                                     # cornice, roof, balustrade
for z0, z1, p in ((B - .12, B, 'body'), (F, F + .12, 'out')): part(p); Z.box('brick', -W - .12, HH - .34, z0, W + .12, HH - .16, z1, tint=BRICK, bevel=.02, cell=1.2)
part('body')
for s in (-1, 1): x = sorted((s * W, s * (W + .12))); Z.box('brick', x[0], HH - .34, B, x[1], HH - .16, F, tint=BRICK, bevel=.02, cell=1.2)
for x0, x1, z0, z1 in ((-W - .25, W + .25, B - .25, -T0), (-W - .25, -T0, -T0, F + .25), (T0, W + .25, -T0, F + .25)): Z.box('lime', x0, HH - .16, z0, x1, HH + .03, z1, tint=PALE, bevel=.03, cell=.7)
y1 = HH + .06
for x0, x1, z0, z1 in ((-W, W, B, -T0), (-W, -T0, -T0, F), (T0, W, -T0, F)):           # stone tiles, one walks on them
    n, m = round((x1 - x0) / .82), round((z1 - z0) / .82)
    for i in range(n):
        for k in range(m): Z.box('rock', x0 + (x1 - x0) * i / n + .008, HH, z0 + (z1 - z0) * k / m + .008, x0 + (x1 - x0) * (i + 1) / n - .008, y1 + R.uniform(-.005, .003), z0 + (z1 - z0) * (k + 1) / m - .008, tint=hexc('#E9DFCD') * R.uniform(.8, 1), grain='slab', bevel=.012, skip='d', cell=.9)
Z.rod((9.45, HH, -4.05), (9.45, HH + 1.0, -4.05), .085, hexc('#57524E'), n=12); Z.turn(T(9.45, HH + 1.06, -4.05), [(.17, 0), (.16, .02), (0, .1)], hexc('#4A4745'), n=14); Z.rod((9.45, HH + .98, -4.05), (9.45, HH + 1.12, -4.05), .02, hexc('#4A4745'), n=5)          # the pipe of the stove
for s in (-1, 1): rail(s * (T0 + .2), F - .02, s * W, F - .02, y1, .75); rail(s * W, B, s * W, F, y1, .75, ends=(0, 0)); rail(s * .4, B + .02, s * W, B + .02, y1, .75)

# ---- the tower: a square coat of lime over a round shaft; its windows climb with the stairs
WIND = [(180, 5.5, 7.1), (270, 7.1, 8.6), (0, 9.0, 10.6), (90, 10.0, 11.3)]     # angle, foot, head
hole = lambda d: [(-.42, .42, a, b) for q, a, b in WIND if q == d]; DW, DH = .5, 2.02; WAY = (-DW, DW, FL[1], FL[1] + DH)                  # the door to the roof, in the west wall
part('body'); wall(Z, 'lime', 'x', -T0, .12, -T0, T0, 0, 11.75, hole(180), tint=WHITE, back=False)
for s in (-1, 1): wall(Z, 'lime', 'z', s * T0, -s * .12, -T0 + .12, CUT, 3.2, 11.75, hole(90) if s > 0 else [*hole(270), WAY], tint=WHITE, back=False); wall(Z, 'lime', 'z', s * T0, -s * .12, -T0 + .12, -1.05, 0, 3.2, tint=WHITE, back=False)
part('out'); wall(Z, 'lime', 'x', T0, -.12, -T0, T0, 0, 11.75, [(-.62, .62, 0, 2.15), *hole(0)], tint=WHITE, back=False)
for s in (-1, 1): wall(Z, 'lime', 'z', s * T0, -s * .12, CUT, T0 - .12, 3.2, 11.75, tint=WHITE, back=False); wall(Z, 'lime', 'z', s * T0, -s * .12, F, T0 - .12, 0, 3.2, tint=WHITE, back=False)
for d, a, b in WIND:
    s = 1 if d in (0, 180) else -1; keep = Z.at; Z.at = T(0, 0, 0, d * RAD); window(0, a, T0, 1, 'out' if d == 0 else 'body', .84, b - a, frame='out' if d == 0 else 'body'); Z.at = keep
for sx in (-1, 1): quoin(sx * T0, -T0, sx, -1, HH + .1, 24, 'body', (.62, .46), .352); quoin(sx * T0, T0, sx, 1, .6, 31, 'out', (.62, .46), .352)
for y in (HH + .2, 8.2):
    part('body'); Z.box('brick', -T0 - .1, y, -T0 - .1, T0 + .1, y + .18, -T0 + .05, tint=BRICK2, bevel=.018, cell=1)
    for s in (-1, 1): x = sorted((s * (T0 - .02), s * (T0 + .1))); [Z.box('brick', x[0], y, a, x[1], y + .18, b, tint=BRICK2, bevel=.018, cell=1) for a, b in (((-T0, -DW - .2), (DW + .2, CUT)) if s < 0 and y < 5 else ((-T0, CUT),))]; part('out'); Z.box('brick', x[0], y, CUT, x[1], y + .18, T0 + .1, tint=BRICK2, bevel=.018, cell=1); part('body')
    part('out'); Z.box('brick', -T0 - .1, y, T0 - .05, T0 + .1, y + .18, T0 + .1, tint=BRICK2, bevel=.018, cell=1)
for s in (-1, 1):                                                                # the frame of the door to the roof, and the door itself as the island sees it
    for k in range(6): Z.box('brick', -T0 - .1 - .02 * (k % 2), FL[1] + k * .34 + .004, *sorted((s * DW, s * (DW + .2 + .05 * (k % 2))))[:1], -T0 + .02, FL[1] + (k + 1) * .34 - .004, sorted((s * DW, s * (DW + .2 + .05 * (k % 2))))[1], tint=hexc(BRICK) * R.uniform(.85, 1), bevel=.016, cell=1)
Z.box('brick', -T0 - .13, FL[1] + DH, -DW - .24, -T0 + .02, FL[1] + DH + .24, DW + .24, tint=hexc(BRICK2), bevel=.02, cell=.6); Z.box('rock', -T0 - .22, FL[1] - .1, -DW - .06, -RI + .12, FL[1] + .012, DW + .06, tint='#CFC6B6', bevel=.02, cell=.4)
part('shut')
for k in range(5): Z.box('wood', -T0 - .05, FL[1] + .02, -DW + .2 * k + .003, -T0 - .012, FL[1] + DH - .01, -DW + .2 * (k + 1) - .003, tint=tone(.8, 1, '#7FA89E'), grain='dark', bevel=.006, cell=.6)
for y in (.3, 1.5): Z.box('wood', -T0 - .075, FL[1] + y, -DW + .04, -T0 - .05, FL[1] + y + .13, DW - .04, tint='#6B9288', grain='dark', bevel=.008)
part('out')                                                                      # the door in its arch, the foot of the front
for s in (-1, 1): Z.box('stone', *sorted((s * .92, s * (T0 + .08)))[:1], -.05, T0 - .02, sorted((s * .92, s * (T0 + .08)))[1], .6, T0 + .08, tint='#E6DCCB', bevel=.03); Z.box('stone', *sorted((s * T0, s * (T0 + .08)))[:1], -.05, F, sorted((s * T0, s * (T0 + .08)))[1], .6, T0, tint='#E6DCCB', bevel=.02)
for s in (-1, 1):
    for k in range(6): Z.box('brick', *sorted((s * .62, s * (.9 + .06 * (k % 2))))[:1], k * .36 + .004, T0 - .02, sorted((s * .62, s * (.9 + .06 * (k % 2))))[1], (k + 1) * .36 - .004, T0 + .14, tint=hexc(BRICK) * R.uniform(.85, 1), bevel=.016, cell=1)
for k in range(9): a0, a1 = -42 + k * 84 / 9, -42 + (k + 1) * 84 / 9; Z.at = T(0, .62, 0) @ T(0, 0, 0, 0, 0, -((a0 + a1) / 2) * RAD); Z.box('brick', -.125, 1.52, T0 - .02, .125, 1.9, T0 + .17, tint=hexc(BRICK2) * R.uniform(.85, 1.05), bevel=.016, cell=1); Z.at = Matrix()
Z.box('plaster', -.62, 0, T0 - .14, .62, 2.3, T0 - .125, tint='#100D0B', bevel=0); Z.box('rock', -.8, -.05, T0 - .15, .8, .045, T0 + .34, tint='#CFC6B6', bevel=.03)
for k in range(4):                                                               # the head grows wider on arches of brick
    g = T0 + .06 + (GAL - T0) * (k + 1) / 4.3; y = TOP - 1.15 + k * .25; c = hexc(BRICK if k % 2 else BRICK2) * .97
    part('out'); Z.box('brick', -g, y, -.0 + CUT, g, y + .25, g, tint=c, bevel=.03, skip='n', cell=1); Z.box('brick', -g, y, -T0, g, y + .25, CUT, tint=c, bevel=.03, skip='s', cell=1); part('body'); Z.box('brick', -g, y, -g, g, y + .25, -T0, tint=c, bevel=.03, cell=1)
part('out')
for i in range(-3, 4):
    u = i / 3 * (T0 - .12)
    for s in (-1, 1): Z.block('brick', u, TOP - 1.75, s * (T0 + .12), .22, .62, .28, tint=BRICK2, bevel=.03, cell=1); Z.block('brick', s * (T0 + .12), TOP - 1.75, u, .28, .62, .22, tint=BRICK2, bevel=.03, cell=1)
part('body')                                                                     # the edge of the gallery, its balustrade
for s in (-1, 1): Z.box('lime', -GAL - .02, TOP - .17, s * GAL - (.3 if s > 0 else 0), GAL + .02, TOP + .012, s * GAL + (0 if s > 0 else .3), tint=PALE, bevel=.035, cell=.6); Z.box('lime', *sorted((s * GAL, s * (GAL - .3)))[:1], TOP - .17, -GAL + .3, sorted((s * GAL, s * (GAL - .3)))[1], TOP + .012, GAL - .3, tint=PALE, bevel=.035, cell=.6)
r = GAL - .14
for q in ((-r, -r, r, -r), (-r, r, r, r)): rail(*q, TOP, 1, .36)
for q in ((-r, -r, -r, r), (r, -r, r, r)): rail(*q, TOP, 1, .36, (0, 0))

# ---- floors that are cut where the stairs come up
def floor(mat, y, half, keep, row, tint, thick=.05, cut=9.):
    z = -half; i = 0
    while z < half - .01:
        mid, a, x = z + row / 2, None, -half
        while x <= half + .05:
            on = abs(x) < half and keep(x, mid)
            if on and a is None: a = x
            if not on and a is not None:
                q = a
                while q < x - .02: e = min(x, q + cut * R.uniform(.8, 1.2)); e = x if x - e < .15 else e; Z.box(mat, q + .004, y - thick, z + .004, e - .004, y + R.uniform(-.004, .001), z + row - .004, tint=tint(), bevel=.008, grain='light' if mat == 'wood' else 'slab', cell=.55 if mat == 'wood' else 1.2); q = e
                a = None
            x += .03
        z += row
board = lambda: tone(.72, 1.0, '#D9C4A2')
floor('wood', TOP, RI - .02, lambda x, z: math.hypot(x, z) < RI - .04 and not inhole(x, z), .2, board)
floor('rock', TOP, GAL - .28, lambda x, z: math.hypot(x, z) > RI - .05, .46, lambda: hexc('#D9D2C2') * R.uniform(.8, 1), .1, .9)
part('shut'); floor('wood', TOP, RI - .02, lambda x, z: math.hypot(x, z) < RI - .04 and inhole(x, z), .2, lambda: tone(.9, 1, '#B9A07C')); part('body')
for x in (-1.05, 0, 1.05): d = math.sqrt(RI * RI - x * x) - .02; Z.beam((x, TOP - .17, d - .05), (x, TOP - .17, -HOLE[2] + .02 if x < .5 else -d), .13, .18, tint='#C8B08C', bevel=.015)

# ---- the stand of the lamp: a foot of iron with bolts, and the clockwork that turns the light
GRN = hexc('#5E8F80'); DK = hexc('#3E4543')
Z.turn(T(0, TOP, 0), [(0, 0), (.52, 0), (.53, .03), (.52, .07), (.4, .1), (.31, .17), (.27, .3), (.255, .55), (.27, .74), (.36, .84), (.47, .88), (.48, .92), (.48, .95), (0, .95)], GRN, n=28, gloss=.6)
Z.turn(T(0, TOP + .95, 0), [(.5, 0), (.51, .015), (.5, .05), (.2, .056), (0, .056)], BRASS, n=28, gloss=.4)
for i in range(10): a = i * pi / 5; Z.turn(T(.455 * math.cos(a), TOP + .075, .455 * math.sin(a)), [(.03, 0), (.03, .018), (.02, .034), (0, .036)], DK, n=6, smooth=False, gloss=.5)
Z.box('plaster', .16, TOP + .3, -.17, .46, TOP + .66, .17, tint=GRN * .85, bevel=.025); Z.box('plaster', .46, TOP + .34, -.13, .472, TOP + .62, .13, tint=GRN * 1.1, bevel=.008)
for y, z, r in ((.52, .03, .085), (.42, -.06, .055)):
    Z.rod((.47, TOP + y, z), (.5, TOP + y, z), r, BRASS, n=20)
    for k in range(12): a = k * pi / 6; Z.block('plaster', .487, TOP + y + (r + .006) * math.sin(a) - .009, z + (r + .006) * math.cos(a), .022, .018, .018, tint=BRASS * .9, bevel=.003)
Z.rod((.5, TOP + .52, .03), (.58, TOP + .52, .03), .014, DK, n=7); Z.rod((.57, TOP + .52, .03), (.57, TOP + .4, .06), .012, DK, n=7); Z.rod((.57, TOP + .4, .06), (.64, TOP + .4, .06), .02, hexc('#8C6A48'), 'wood', 9)           # its crank

# ---- the glass room: eight corners, green copper, a dome with ribs
RG = RI - .08; ap, side = RG * math.cos(22.5 * RAD), 2 * RG * math.sin(22.5 * RAD); COP = hexc('#86BBA4')
for i in range(8):
    x, z = spot(22.5 + i * 45, RG); Z.rod((x, TOP, z), (x, TOP + 2.32, z), .042, COP, n=8); Z.at = T(0, TOP, 0, i * 45 * RAD)
    if i: Z.box('lime', -side / 2, 0, ap - .06, side / 2, .5, ap + .07, tint=PALE, bevel=.012, cell=.5); Z.box('plaster', -side / 2, .5, ap - .08, side / 2, .55, ap + .1, tint=COP, bevel=.012); Z.box('plaster', -side / 2, 1.39, ap - .015, side / 2, 1.42, ap + .015, tint=COP, bevel=.004)
    Z.box('plaster', -side / 2 - .02, 2.26, ap - .07, side / 2 + .02, 2.38, ap + .09, tint=COP, bevel=.015); Z.at = Matrix()
Z.turn(T(0, TOP, 0), [(0, 2.34), (RG + .02, 2.34)][::-1], hexc('#E9E2D2'), n=24, sides=2 * pi); D = T(0, TOP + 2.36, 0)
Z.turn(D, [(RG + .1, 0), (RI + .26, .03), (RI + .3, .1), (RI + .24, .18), (RI + .12, .2)], COP * .95, n=32, gloss=.7); dome = lambda q: ((RI + .13) * math.cos(q), .2 + (RI + .13) * .64 * math.sin(q)); Z.turn(D, [dome(q) for q in np.linspace(0, pi / 2, 9)], COP * .9, n=32, gloss=.7)
for i in range(8): a = i * pi / 4 + pi / 8; Z.tube([D @ Vector((dome(q)[0] * 1.004 * math.cos(a), dome(q)[1] + .006, dome(q)[0] * 1.004 * math.sin(a))) for q in np.linspace(0, 1.45, 8)], .022, COP * 1.05, n=5)
tip = TOP + 2.56 + (RI + .13) * .64; Z.turn(T(0, tip - .04, 0), [(.16, 0), (.1, .06), (.1, .12), (.19, .2), (.22, .32), (.17, .46), (.0, .54)], hexc('#C9A24C'), n=16, gloss=.5); Z.rod((0, tip + .45, 0), (0, tip + 1.5, 0), .016, STEEL * .4, r2=.006, n=6)
Z.tube([(.1, tip + .3, 0), (RI * .75, TOP + 3.6, 0), (RI + .28, TOP + 2.5, 0), (RI + .1, TOP + 1.2, 0), (RI + .1, TOP + .02, 0), (GAL - .3, TOP + .03, 0)], .009, hexc('#5E6A64'), n=5)                  # the lightning conductor
part('out'); Z.at = T(side / 2, TOP, ap, .42 + pi * 0)
for q in ((0, .04, 1.16, .5), (0, .5, .08, 2.08), (1.08, .5, 1.16, 2.08), (0, 2, 1.16, 2.08), (0, 1.26, 1.16, 1.31)): Z.box('plaster', q[0], q[1], -.03, q[2], q[3], .03, tint=COP, bevel=.008)
Z.at = Matrix(); part('body')

# ==== inside ====
part('in')
IN = lambda p: -np.array([p[0], 0, p[2]]) / (math.hypot(p[0], p[2]) + 1e-9); rough = lambda deg, y: .014 * math.sin(deg * .21 + y * 1.7) + .011 * math.sin(deg * .47 - y * 3.1 + 1)
def shaft(mat, d0, d1, y0, y1, tint, holes=(), dr=0.):
    us = sorted({*np.linspace(d0, d1, max(2, round((d1 - d0) / 5.6)) + 1), *(q for h in holes for q in h[:2] if d0 < q < d1)}); vs = sorted({*np.linspace(y0, y1, max(1, round((y1 - y0) / .42)) + 1), *(q for h in holes for q in h[2:] if y0 < q < y1)}); u_, v_ = (np.array(us) - d0) / (d1 - d0), (np.array(vs) - y0) / (y1 - y0)
    def f(u, v): d, y = d0 + (d1 - d0) * u, y0 + (y1 - y0) * v; q = RI + dr + rough(d, y); x, z = spot(d, q); return (x, y, z)
    sheet(Z, mat, f, u_, v_, tint, IN, lambda u, v: not any(h[0] < d0 + (d1 - d0) * u < h[1] and h[2] < y0 + (y1 - y0) * v < h[3] for h in holes))
HW = .55; DEG = math.degrees(math.asin(HW / RI)); HOLES = [(d - DEG, d + DEG, a - .1, b + .1) for d, a, b in WIND if d]; HOLES = [(max(68, a), min(292, b), c, e) for a, b, c, e in HOLES]; DD = math.degrees(math.asin(DW / RI)); HOLES.append((270 - DD, 270 + DD, WAY[2], WAY[3]))
shaft('stone', 110, 250, 0, .95, '#E4DACA', dr=-.035); shaft('lime', 110, 250, .95, 3.2, '#F6F0E4'); shaft('lime', 68, 292, 3.2, 11.0, '#FBF6EC', HOLES); shaft('brick', 68, 292, 11.0, 11.35, '#E9D8CC', HOLES, -.03); shaft('lime', 68, 292, 11.35, TOP - .05, '#F6F0E4')
for d, a, b in WIND:                                                              # deep niches of the windows
    if not d: continue
    Z.at = T(0, 0, 0, d * RAD); zi = math.sqrt(RI * RI - HW * HW)
    for s in (-1, 1): sheet(Z, 'lime', lambda u, v, s=s: (s * (HW + (.42 - HW) * u), a - .1 + (b - a + .2) * v + (.1 - .2 * v) * u, zi - .02 + (T0 - .1 - zi + .02) * u), 1, 3, '#EFE8DA', lambda p, s=s: np.array([-s * .95, 0, -.3]))
    for y0, q, ny in ((a - .1, .1, 1), (b + .1, -.1, -1)): sheet(Z, 'lime', lambda u, v: ((HW + (.42 - HW) * u) * (2 * v - 1), y0 + q * u, zi - .05 + (T0 - .1 - zi + .05) * u), 1, 2, '#E4DCCB', lambda p: np.array([0, ny, 0]), uv=lambda p: (p[0] / 3, p[2] / 3))
    Z.box('wood', -.5, a - .13, zi - .12, .5, a - .085, zi + .06, tint='#B79E7A', grain='dark', bevel=.012); Z.at = Matrix()
zi = math.sqrt(RI * RI - DW * DW); Z.at = T(0, 0, 0, 270 * RAD)                       # the way through the wall to the roof
for s in (-1, 1): sheet(Z, 'lime', lambda u, v, s=s: (s * DW, FL[1] + DH * v, zi - .02 + (T0 - zi + .02) * u), 1, 4, '#EFE8DA', lambda p, s=s: np.array([-s * 1., 0, 0])); Z.box('wood', *sorted((s * DW, s * (DW + .07)))[:1], FL[1], zi - .1, sorted((s * DW, s * (DW + .07)))[1], FL[1] + DH + .06, zi + .04, tint='#A98F6E', grain='dark', bevel=.012)
sheet(Z, 'lime', lambda u, v: (DW * (2 * v - 1), FL[1] + DH, zi - .05 + (T0 - zi + .05) * u), 1, 2, '#E4DCCB', lambda p: np.array([0, -1, 0]), uv=lambda p: (p[0] / 3, p[2] / 3)); Z.box('wood', -DW - .1, FL[1] + DH - .01, zi - .12, DW + .1, FL[1] + DH + .13, zi + .05, tint='#B2966F', grain='dark', bevel=.016); Z.at = Matrix()
part('round')                                                                     # the near side of the shaft and of the ground floor
W0 = [(360 - DEG, 360 + DEG, a - .1, b + .1) for d, a, b in WIND if d == 0]
shaft('lime', 292, 428, 3.2, 11.0, '#FBF6EC', W0); shaft('brick', 292, 428, 11.0, 11.35, '#E9D8CC', W0, -.03); shaft('lime', 292, 428, 11.35, TOP - .05, '#F6F0E4')
for d, a, b in WIND[2:3]:
    zi = math.sqrt(RI * RI - HW * HW)
    for s in (-1, 1): sheet(Z, 'lime', lambda u, v, s=s: (s * (HW + (.42 - HW) * u), a - .1 + (b - a + .2) * v + (.1 - .2 * v) * u, zi - .02 + (T0 - .1 - zi + .02) * u), 1, 3, '#EFE8DA', lambda p, s=s: np.array([-s * .95, 0, -.3]))
    for y0, q, ny in ((a - .1, .1, 1), (b + .1, -.1, -1)): sheet(Z, 'lime', lambda u, v: ((HW + (.42 - HW) * u) * (2 * v - 1), y0 + q * u, zi - .05 + (T0 - .1 - zi + .05) * u), 1, 2, '#E4DCCB', lambda p: np.array([0, ny, 0]), uv=lambda p: (p[0] / 3, p[2] / 3))
wall(Z, 'lime', 'x', T0 - .16, .12, -T0, T0, 0, 3.2, [(-.62, .62, 0, 2.15)], tint='#F6F0E4', back=False); part('in')
for s in (-1, 1):                                                                 # the cut through the wall: rubble between its two skins
    q = sorted((s * 2.02, s * (T0 - .12))); Z.box('stone', q[0], 3.2, CUT - .08, q[1], TOP - .16, CUT, tint='#D9CEBD', bevel=.01, skip='nudew', cell=.5); Z.box('lime', *sorted((s * (T0 - .12), s * T0))[:1], 3.2, CUT - .02, sorted((s * (T0 - .12), s * T0))[1], TOP - .16, CUT, tint='#EFE8DA', bevel=0, skip='nud')
# the ground floor: the tower stands on two arches, and the house opens to both sides
for s in (-1, 1):
    x0, x1 = sorted((s * 2.03, s * T0)); zc, ra = .6, 1.3; Z.box('lime', x0, 0, -1.05, x1, 3.2, -.7, tint='#F6F0E4', bevel=.03, cell=.4); Z.box('stone', x0 - .03, 0, -1.08, x1 + .03, .6, -.67, tint='#E4DACA', bevel=.03)
    zs = [zc - ra * math.cos(k * pi / 16) for k in range(17)]; ys = [1.55 + ra * math.sin(k * pi / 16) for k in range(17)]
    for x, n in ((x0, -1), (x1, 1)): sheet(Z, 'lime', lambda u, v: (x, ys[round(u * 8)] + (3.2 - ys[round(u * 8)]) * v, zs[round(u * 8)]), 8, 2, '#F6F0E4', lambda p: np.array([n, 0, 0]))
    for k in range(8): a = (k + .5) * pi / 15; Z.at = T((x0 + x1) / 2, 1.55, zc) @ T(0, 0, 0, 0, a - pi / 2); Z.box('brick', -.27, ra - .04, -.134, .27, ra + .24, .134, tint=hexc(BRICK if k % 2 else BRICK2) * R.uniform(.8, 1), bevel=.014, cell=1); Z.at = Matrix()
    part('out'); Z.box('lime', x0, 0, zc + ra, x1, 3.2, F - .02, tint='#F6F0E4', bevel=.02, cell=.5); part('in'); Z.box('stone', x0 + .02, 2.9, zc - .04, x1 - .02, 3.2, zc, tint='#D9CEBD', bevel=0, skip='nudew')
def slabs(x0, x1, z0, z1, keep=lambda x, z: True):
    z = z0
    while z < z1 - .01:
        d = min(R.uniform(.5, .72), z1 - z); d = z1 - z if z1 - z - d < .25 else d; x = x0
        while x < x1 - .01:
            w = min(R.uniform(.6, 1.15), x1 - x); w = x1 - x if x1 - x - w < .3 else w; wet = R.random() < .22
            Z.box('rock', x + .006, -.06, z + .006, x + w - .006, R.uniform(-.008, .004), z + d - .006, tint=hexc('#F0E7D6') * R.uniform(.74, 1.0), grain='slab', bevel=.016, skip='d', cell=.5, wob=.004); x += w
        z += d
slabs(-W + .35, W - .35, B + .35, T0)
Z.box('rock', -.95, -.06, T0, .95, .02, T0 + .45, tint='#CFC6B6', bevel=.03)       # the threshold, worn in its middle
for x in np.arange(-W + 1.1, W, 1.32):
    if abs(x) > T0 + .1: Z.beam((x, HH - .32, B + .3), (x, HH - .32, F - .05), .16, .24, tint=tone(.75, .95, '#C4AC88'), bevel=.022, cell=.8)
for s in (-1, 1): x = sorted((s * (T0 + .02), s * (W - .3))); Z.box('lime', x[0], HH - .19, B + .3, x[1], HH - .165, F - .02, tint='#DCD3C2', bevel=0, skip='u', cell=.7)
# the stairs: boards that sit in the wall and on a beam at their inner end; the upper ones of the first flight are gone
def on(s, u): d = FROM + u * turn_(s); return d, FL[s] + u * RISE
def step(s, k): d, y = on(s, k); g = FLIGHT[s][1] / 2 + .03; Z.at = wallAt(d, WALK); Z.box('wood', -g, y - .05, -WIDE / 2, g, y, WIDE / 2 + .2, tint=tone(.74, 1.0, '#DCC7A3'), bevel=.011, cell=.35, wob=.004); Z.at = Matrix()
for k in range(1, 16):
    if k <= GOOD: step(0, k)
    else: d, y = on(0, k); Z.at = wallAt(d, RI) @ T(0, 0, 0, 0, .25); l = R.uniform(.1, .26); Z.box('wood', -.13, y - .05, -l, .05 + R.uniform(0, .08), y, .05, tint='#8E7658', grain='dark', bevel=.012, wob=.02); Z.at = Matrix()
for k in range(1, 48): step(1, k)
inner = lambda s, k: (lambda q: (q[0], on(s, k)[1], q[1]))(spot(on(s, k)[0], WALK - WIDE / 2 + .05))
for s, n in ((0, GOOD + 1), (1, 48)):
    for k in range(n): a, b = inner(s, k), inner(s, k + 1); Z.beam((a[0], a[1] - .13, a[2]), (b[0], b[1] - .13, b[2]), .055, .2, tint='#BFA682', bevel=.01, cell=2)
    pts = [inner(s, k) for k in np.arange(1, n - .4, .5)]; Z.tube([(p[0], p[1] + .92, p[2]) for p in pts], .017, hexc('#5B625F'), n=6, gloss=.55)
    for k in range(1, n, 3): p = inner(s, k); Z.rod(p, (p[0], p[1] + .92, p[2]), .011, hexc('#4E5553'), n=5)
# floor of the landing: the far half here, the near half by itself
far = lambda x, z: math.hypot(x, z) < RI + .02 and not inhole(x, z)
floor('wood', FL[1], RI + .02, lambda x, z: far(x, z) and z < -.6, .2, board)
for x in (-1.05, 0, 1.05): Z.beam((x, FL[1] - .17, -.7), (x, FL[1] - .17, -HOLE[2] + .02 if x < .5 else -math.sqrt(RI * RI - x * x)), .13, .18, tint='#C8B08C', bevel=.015)
part('landing'); floor('wood', FL[1], RI + .02, lambda x, z: far(x, z) and z >= -.6, .2, board)
for x in (-1.05, 0, 1.05): Z.beam((x, FL[1] - .17, math.sqrt(RI * RI - x * x) - .06), (x, FL[1] - .17, -.7), .13, .18, tint='#C8B08C', bevel=.015)
x, z = spot(92, 1.62); Z.box('wood', x - .27, FL[1], z - .21, x + .27, FL[1] + .42, z + .21, tint='#B09674', grain='dark', bevel=.014); Z.box('wood', x - .3, FL[1] + .42, z - .235, x + .3, FL[1] + .48, z + .235, tint='#BCA17C', grain='dark', bevel=.018)
for q in (-.18, .18): Z.box('wood', x + q - .02, FL[1], z - .218, x + q + .02, FL[1] + .486, z + .24, tint='#8C7F74', grain='iron', bevel=.004)
x, z = spot(326, 1.62); Z.turn(T(x, FL[1], z), [(0, 0), (.11, 0), (.15, .24), (.14, .24), (.112, .03), (0, .03)], hexc('#9FB3AC'), n=16, smooth=False, gloss=.6); Z.turn(T(x, FL[1], z), [(.13, .17), (0, .172)], hexc('#26332F'), n=16, gloss=.12); Z.tube([(x + .15 * math.cos(a), FL[1] + .24 - .1 * math.sin(a), z + .06 * math.sin(a)) for a in np.linspace(0, pi, 9)], .006, STEEL * .6, n=5)
part('in')
# the cable of the lamp follows the stairs from the oil room to the top: whoever follows it finds the light
cab = [(-6.2, .5, B + .4), (-6.1, 1.2, B + .4), (-6.0, 2.62, B + .42), (-4.0, 2.72, B + .43), (-2.9, 2.74, -4.2), (-2.62, 2.8, -2.7), (-2.3, 2.9, -2.2)] + [(*spot(240 - i * 5, 2.13),)[:1] + (2.95 - .012 * i,) + (spot(240 - i * 5, 2.13)[1],) for i in range(26)]; Z.tube(cab[:6], .016, hexc('#3A3632'), n=5)
Z.tube([(*(lambda q: (q[0], y, q[1]))(spot(d, 2.15)),) for d, y in [(118, 3.2 + i * .62 + .03 * math.sin(i * 2)) for i in range(15)]], .014, hexc('#3A3632'), n=5); Z.tube([(*(lambda q: (q[0], y, q[1]))(spot(d, 2.15)),) for d, y in [(118, .1 + i * .4) for i in range(9)]], .014, hexc('#3A3632'), n=5)
for y in np.arange(.5, 11.8, 1.1): Z.at = wallAt(118, 2.15, y); Z.box('wood', -.04, -.012, -.03, .04, .012, .05, tint='#9A8A7C', grain='iron', bevel=.003); Z.at = Matrix()
# a lantern hangs in the eye of the stairs, on a chain from the lamp room
Z.tube([(0, y, 0) for y in np.linspace(9.0, TOP - .1, 12)], .01, hexc('#4E5553'), n=5); IRN = hexc('#3E4543'); Z.turn(T(0, 8.5, 0), [(.0, .5), (.03, .48), (.05, .42), (.15, .36), (.16, .34), (.0, .345)][::-1], IRN, n=8, smooth=False); Z.turn(T(0, 8.5, 0), [(.0, 0), (.13, 0), (.13, .03), (0, .03)], IRN, n=8, smooth=False); Z.turn(T(0, 8.53, 0), [(.095, 0), (.105, .15), (.095, .31)], hexc('#FFE9BE'), n=8, gloss=.2)
for i in range(4): a = i * pi / 2 + .4; Z.rod((.12 * math.cos(a), 8.52, .12 * math.sin(a)), (.12 * math.cos(a), 8.85, .12 * math.sin(a)), .007, IRN, n=4)

# ---- west: the oil and rope room
def rack(x0, x1, ys, z=B + .36, d=.36):
    for x in (x0, x1): Z.box('wood', x - .025, 0, z, x + .025, ys[-1] + .3, z + d, tint='#B79E7A', grain='dark', bevel=.01)
    for y in ys: Z.box('wood', x0, y, z, x1, y + .032, z + d, tint=tone(.8, 1, '#C4AB85'), grain='dark', bevel=.008)
rack(-8.35, -7.05, (.2, .75, 1.3, 1.85, 2.35))
for y in (.232, .782, 1.332, 1.882):
    x = -8.24
    while x < -7.15:
        q = R.random(); r = R.uniform(.05, .085)
        if q < .55: tin(Z, x + r, y, B + .53 + R.uniform(-.04, .05), r, R.uniform(.14, .36), R.choice(['#7F3F34', '#8E8F8C', '#6F8078', '#A07048', '#B59A6A', '#5E6E74']))
        elif q < .75: Z.turn(T(x + r, y, B + .53), [(0, 0), (.055, 0), (.06, .03), (.06, .17), (.02, .23), (.018, .3)], hexc(R.choice(['#6E8F7C', '#7A6A44', '#A9C0B6'])) * .7, n=12, gloss=.25)
        x += r * 2 + R.uniform(.02, .2)
crate(Z, -7.7, .232, B + .55, .5, .26, .3, 0, '#CDB48C')
COPPER = hexc('#B47A52')                                                          # the oil tank of the old lamp, on its trestle
Z.at = T(-9.55, .62, -2.35, pi / 2, 0, pi / 2); Z.turn(Matrix(), [(0, -.85), (.3, -.83), (.46, -.76), (.48, -.7), (.48, .7), (.46, .76), (.3, .83), (0, .85)], COPPER, n=26, gloss=.45)
for y in (-.55, 0, .55): Z.turn(Matrix(), [(.478, y - .03), (.492, y - .026), (.492, y + .026), (.478, y + .03)], COPPER * .75, n=26, smooth=False, gloss=.6)
Z.at = Matrix()
for z in (-2.95, -1.75):
    for x in (-9.9, -9.2): Z.block('wood', x, 0, z, .1, .3, .1, tint='#A8906C', grain='dark', bevel=.012)
    Z.block('wood', -9.55, .2, z, .9, .12, .12, tint='#A8906C', grain='dark', bevel=.014)
Z.tube([(-9.55, .3, -1.5), (-9.55, .3, -1.36), (-9.55, .22, -1.32)], .022, BRASS, n=8); Z.block('plaster', -9.55, .33, -1.42, .1, .015, .02, tint=BRASS); Z.turn(T(-9.55, 0, -1.28), [(0, 0), (.1, 0), (.12, .16), (.112, .16), (.09, .02), (0, .02)], STEEL * .7, n=14, smooth=False, gloss=.6)
for x, z, c in ((-9.7, -.55, '#A98C66'), (-9.05, -.75, '#9C8260'), (-9.72, .12, '#B0926A')): barrel(Z, x, 0, z, .88, .27, c)
crate(Z, -9.62, .88, -.5, .46, .28, .34, .3, '#CDB48C')
def boat(M, L=3.1, w=1.18, h=.5):
    """A small rowing boat, clinker built, on two trestles; it waits for new planks."""
    keep = Z.at; Z.at = keep @ M; q = lambda u: max(0, 1 - abs(2 * u - 1) ** 2.4) ** .75
    def skin(u, v, out=0.): b = w / 2 * (q(u) * (.86 if u > .97 else 1) + .02); a = v * pi / 2; return (L * (u - .5), h * (1 - math.cos(a)) ** .8 * (1 + .34 * abs(2 * u - 1) ** 3) + .08 * abs(2 * u - 1) ** 3, (b * math.sin(a) ** .8 + out))
    for s in (-1, 1):
        for k in range(6):
            v0, v1 = k / 6, (k + 1) / 6 + .02
            if s > 0 and k == 4: rng = (0, .55)                                     # here a plank is missing
            else: rng = (0, 1)
            f = lambda u, v: (lambda p: (p[0], p[1], s * (p[2] + .012 * (1 - v))))(skin(.02 + .96 * (rng[0] + (rng[1] - rng[0]) * u), v0 + (v1 - v0) * v)); Z.grid(f, 14, 1, tone(.72, .98, '#8FA9A4' if k > 1 else '#A8765A'), 'wood', uv=lambda u, v, k=k: (u * 1.5 + k * .3, .03 + .2 * v), both=True)
        Z.tube([(lambda p: (p[0], p[1] + .01, s * p[2]))(skin(.02 + .96 * i / 14, 1)) for i in range(15)], .02, hexc('#C9AF86'), 'wood', 5)
    for u in (.25, .42, .58, .75):
        Z.tube([(lambda p: (p[0], p[1] + .02, s * p[2] * .94))(skin(u, v)) for s, v in [(-1, 1), (-1, .7), (-1, .35), (-1, .05), (1, .05), (1, .35), (1, .7), (1, 1)]], .018, hexc('#C2A67C'), 'wood', 5)
    for u in (.32, .62): b = skin(u, .72); Z.box('wood', b[0] - .11, b[1], -b[2] + .02, b[0] + .11, b[1] + .03, b[2] - .02, tint='#D2B98F', bevel=.008)
    Z.beam((-L / 2 + .1, .02, 0), (L / 2 - .1, .02, 0), .05, .09, tint='#A58C68', bevel=.01); Z.at = keep
boat(T(-6.0, .42, -1.25, .32))
for u in (-.8, .8): x, z = -6.0 + u * math.cos(.32), -1.25 - u * math.sin(.32); Z.at = T(x, 0, z, .32); Z.block('wood', 0, .3, 0, .1, .13, 1.0, tint='#B79C74', bevel=.012); [Z.beam((s2 * .16, 0, s * .4), (0, .33, s * .3), .06, .06, tint='#A8906C', bevel=.008) for s in (-1, 1) for s2 in (-1, 1)]; Z.at = Matrix()
Z.beam((-6.7, .06, -.1), (-5.0, .09, .1), .16, .03, grain='light', tint='#EBCB92', bevel=.006); Z.beam((-6.5, .1, -.02), (-5.2, .11, -.05), .14, .03, grain='light', tint='#F0D6A6', bevel=.006)
for i, x in enumerate((-5.75, -5.35, -4.95, -4.6)): Z.rod((x, 2.1, B + .35), (x, 2.14, B + .5), .014, hexc('#A98458'), 'wood', 7); coil(Z, T(x, 2.0 - .02 * i, B + .42, 0, pi / 2, 0), .13 + .02 * (i % 2), 5, ['#C6AC78', '#8E8A6A', '#B99C66', '#D0BC92'][i], .013)
for i, x in enumerate((-5.6, -5.45)): Z.rod((x, .02, B + .75 + .04 * i), (x + .12 - .1 * i, 1.85, B + .42), .022, hexc('#C9AD7E'), 'wood', 8); Z.at = T(x + .12 - .1 * i, 1.6, B + .46, 0, -.12); Z.box('wood', -.07, 0, -.012, .07, .55, .012, tint='#C9AD7E', bevel=.01, wob=.005); Z.at = Matrix()
IR = hexc('#5A5450'); Z.at = T(-4.3, .05, B + .62, .4, -.28)                       # an anchor leans at the wall
Z.rod((0, 0, 0), (0, 1.05, 0), .032, IR, n=8, r2=.024); Z.tube([(.42 * math.sin(a), .34 - .36 * math.cos(a), 0) for a in np.linspace(-1.35, 1.35, 11)], .032, IR, n=7); Z.rod((0, .92, -.32), (0, .92, .32), .02, IR, n=7); Z.tube([(.07 * math.cos(a), 1.12 + .07 * math.sin(a), 0) for a in np.linspace(0, 2 * pi, 11)], .014, IR, n=5)
for s in (-1, 1): Z.box('wood', s * .41 - .07, .2, -.05, s * .41 + .07, .38, .05, tint='#8C7F74', grain='iron', bevel=.02)
Z.at = Matrix()
for x, z, c, r in ((-3.3, B + .75, '#C9683E', .2), (-2.95, B + 1.1, '#E4DCC6', .17), (-3.6, B + 1.2, '#C9683E', .15)): Z.turn(T(x, r, z, 0, .4), [(0, -r), (r * .6, -r * .82), (r, -r * .2), (r, r * .2), (r * .6, r * .82), (.03, r), (.03, r * 1.25), (0, r * 1.25)], hexc(c), n=16, gloss=.75)
# ---- east: the room of the watch
Z.at = T(5.5, 0, -1.7, -.08); Z.box('wood', -.85, .72, -.45, .85, .77, .45, tint='#D2B88E', bevel=.014, cell=.3)
for x in (-.75, .75):
    for z in (-.36, .36): Z.block('wood', x, 0, z, .07, .72, .07, tint='#BFA682', grain='dark', bevel=.01)
for z in (-.36, .36): Z.box('wood', -.75, .62, z - .015, .75, .72, z + .015, tint='#BFA682', grain='dark')
Z.grid(lambda u, v: (-.55 + .9 * u, .776 + .035 * max(0, u - .85) * 6 * (u - .85) + .004 * math.sin(u * 9 + v * 4), -.3 + .6 * v), 14, 4, hexc('#DCCBA2'), face=(0, 1, 0)); Z.tube([(-.4, .782, -.1), (-.2, .782, .05), (.05, .783, .0), (.2, .784, .16)], .004, hexc('#7C2F24'), n=3)
Z.block('plaster', .6, .77, .1, .3, .05, .22, tint='#6E4A34', bevel=.01); Z.block('plaster', .59, .82, .11, .28, .04, .21, tint='#41586A', bevel=.01); Z.turn(T(-.68, .77, .22), [(0, 0), (.036, 0), (.04, .02), (.04, .085), (.035, .085), (.033, .015), (0, .012)], hexc('#DDE3DC'), n=14, smooth=False, gloss=.4)
Z.turn(T(.55, .77, -.25), [(0, 0), (.08, 0), (.085, .02), (.05, .05), (.055, .1), (.03, .13), (.03, .15), (0, .15)], BRASS, n=16, gloss=.5); Z.turn(T(.55, .92, -.25), [(.03, 0), (.055, .06), (.035, .14), (.03, .26)], hexc('#D9E6DF'), n=14, gloss=.1); Z.at = Matrix()
def chair(M, c='#B99C74'):
    keep = Z.at; Z.at = keep @ M; Z.box('wood', -.21, .43, -.2, .21, .46, .21, tint=c, bevel=.01)
    for x in (-.18, .18): Z.rod((x, 0, .19), (x, .43, .17), .018, hexc(c), 'wood', 7); Z.rod((x, 0, -.21), (x * .95, .95, -.27), .018, hexc(c), 'wood', 7)
    for y in (.62, .76, .9): Z.box('wood', -.18, y, -.265, .18, y + .055, -.235, tint=c, bevel=.006)
    for z in (-.19, .18): Z.rod((-.18, .2, z), (.18, .2, z), .011, hexc(c), 'wood', 6)
    Z.at = keep
crate(Z, 6.95, 0, -1.6, .62, .4, .44, .12, '#CDB48C'); Z.box('wood', 6.6, .4, -1.85, 7.3, .43, -1.35, tint='#BFA682', bevel=.008); chair(T(5.2, 0, -.95, pi + .35)); chair(T(8.55, 0, -2.6, -.9))
Z.at = T(9.45, 0, -4.0); Z.block('plaster', 0, 0, .05, 1.1, .05, 1.1, tint='#8E8980', bevel=.02)                # the stove and its pipe
Z.turn(T(0, .2, 0), [(0, 0), (.24, 0), (.28, .03), (.265, .07), (.265, .72), (.29, .75), (.29, .79), (0, .81)], hexc('#4A4745'), n=22, gloss=.7); Z.block('plaster', 0, .36, .27, .26, .26, .03, tint=hexc('#5E5A57'), bevel=.012); Z.rod((.09, .5, .29), (.09, .5, .325), .012, BRASS * .7)
for i in range(3): a = i * 2.1 + .5; Z.rod((.16 * math.cos(a), .24, .16 * math.sin(a)), (.24 * math.cos(a), 0.04, .24 * math.sin(a)), .02, hexc('#4A4745'))
Z.tube([(0, 1.0, -.05), (0, 1.8, -.05), (0, 2.6, -.05), (0, HH - .1, -.05)], .075, hexc('#57524E'), n=12); Z.turn(T(.02, 1.0, .08), [(0, 0), (.09, 0), (.1, .03), (.095, .13), (.05, .17), (.0, .18)], hexc('#5E7F88'), n=16, gloss=.35); Z.tube([(.1, 1.08, .08), (.16, 1.12, .08), (.19, 1.17, .08)], .014, hexc('#5E7F88'), n=6)
Z.at = T(9.62, 0, -.75)                                                             # the bunk
for z in (-1.0, 1.0): Z.box('wood', -.45, 0, z - .03, .45, .85, z + .03, tint='#B99E78', grain='dark', bevel=.014, cell=.5)
Z.box('wood', -.45, .25, -1.0, -.41, .45, 1.0, tint='#C2A880', bevel=.01, cell=.6); Z.box('wood', -.42, .3, -.98, .42, .33, .98, tint='#A8906C')
Z.grid(lambda u, v: (-.43 + .86 * u, .47 + .06 * math.sin(pi * min(1, max(0, u))) + .012 * math.sin(v * 21 + u * 5) + .01 * math.sin(u * 13 - v * 4) - .2 * max(0, .07 - u) / .07, -.55 + 1.53 * v), 16, 22, hexc('#6F7F92'), face=(0, 1, 0), uv=lambda u, v: (u * .4, v * .6)); Z.grid(lambda u, v: (-.435, .47 - .24 * v - .01, -.55 + 1.53 * u), 14, 2, hexc('#66768A'), face=(-1, 0, 0))
Z.grid(lambda u, v: (-.3 + .6 * u, .47 + .11 * (math.sin(pi * u) * math.sin(pi * v)) ** .4, -.95 + .38 * v), 10, 8, hexc('#E4DCC8'), face=(0, 1, 0)); Z.grid(lambda u, v: (-.42 + .84 * u, .465, -.97 + .5 * v), 2, 2, hexc('#D9D0BA'), face=(0, 1, 0)); Z.at = Matrix()
rack(6.95, 8.4, (.9, 1.4, 1.9), d=.26)
for y in (.932, 1.432):
    x = 7.02
    while x < 8.2:
        if R.random() < .18: x += R.uniform(.08, .2); continue
        w, h = R.uniform(.028, .06), R.uniform(.2, .32); Z.at = T(x, y, B + .46, 0, 0, -.12 if R.random() < .12 else 0); Z.box('plaster', 0, 0, -.09, w, h, .09, tint=hexc(R.choice(['#6E3F34', '#41586A', '#5E6A4A', '#8A7350', '#3F3A38', '#A8926A'])) * R.uniform(.8, 1.1), bevel=.006); Z.at = Matrix(); x += w + .003
Z.turn(T(7.4, 1.932, B + .5), [(0, 0), (.09, 0), (.09, .03), (.02, .05), (.02, .12), (0, .12)], BRASS, n=14, gloss=.5); Z.turn(T(7.4, 2.15, B + .5), [(0, -.13), (.075, -.105), (.125, -.03), (.125, .03), (.075, .105), (0, .13)], hexc('#8FA9A0'), n=18, gloss=.5)
Z.box('wood', 4.35, 1.95, B + .35, 5.85, 2.05, B + .385, tint='#B79E7A', grain='dark', bevel=.01)                 # oilskins on their hooks, boots under them
for i, (x, c, l) in enumerate(((4.6, '#C9A24C', 1.1), (5.05, '#5E6E5A', .95), (5.55, '#B9502F', .5))):
    Z.rod((x, 2.0, B + .38), (x, 2.02, B + .46), .01, STEEL * .5, n=5); Z.grid(lambda u, v: (x + (u - .5) * (.12 + .4 * min(1, v * 3) + .08 * v), 2.0 - l * v - .02 * math.sin(u * 14) * v, B + .4 + .1 * math.sin(pi * u) * (.5 + .5 * v) + .022 * math.sin(u * 19 + i) * v), 16, 10, hexc(c), both=True, uv=lambda u, v: (u * .3, v * .5))
for x in (4.55, 4.75): Z.turn(T(x, 0, B + .62), [(0, 0), (.055, 0), (.06, .06), (.052, .16), (.062, .36), (.056, .36), (.0, .1)], hexc('#33383A'), n=12, gloss=.45); Z.turn(T(x, .0, B + .72) @ Matrix.Diagonal((1, 1, 1.6, 1)), [(.0, .0), (.052, 0), (.054, .05), (.03, .08), (0, .085)], hexc('#33383A'), n=12, gloss=.45)
Z.box('wood', 3.1, 0, B + .4, 3.9, .5, B + .9, tint='#B09674', grain='dark', bevel=.016, cell=.3); Z.box('wood', 3.06, .5, B + .37, 3.94, .56, B + .93, tint='#BCA17C', grain='dark', bevel=.018, cell=.3)
for x in (3.25, 3.75): Z.box('wood', x - .025, 0, B + .38, x + .025, .566, B + .935, tint='#8C7F74', grain='iron', bevel=.004)
for x, y, c in ((-3.35, 0, 1), (3.3, .0, 1)): pass
# a round mat, dry leaves that the wind has blown in, crumbs of lime at the foot of the walls
Z.turn(T(6.3, .004, .55), [(1.05, 0), (1.04, .014), (0, .016)], hexc('#8C6A54'), n=30); Z.turn(T(6.3, .005, .55), [(.84, .0145), (.8, .017), (.0, .0171)], hexc('#A98C66'), n=30)
for i in range(60): x, z = (R.gauss(0, 1.6), R.uniform(.6, 2.4)) if i < 26 else (R.choice([-1, 1]) * R.uniform(2.7, 9.8), R.choice([B + .5, R.uniform(-3, 2)])); a = R.uniform(0, 6); s = R.uniform(.02, .045); Z.grid(lambda u, v: (x + s * ((u - .5) * 2 * math.cos(a) - (v - .5) * math.sin(a)), .012 + .5 * s * abs(u - .5), z + s * ((u - .5) * 2 * math.sin(a) + (v - .5) * math.cos(a))), 2, 1, hexc(R.choice(['#8A6A3C', '#6E5A34', '#A8804A', '#C9C1AE'])), both=True) if abs(x) < 10 and (abs(x) < 1.9 or abs(x) > 2.6) else None
for i in range(40): d = R.uniform(112, 248); r = RI - R.uniform(.05, .22); x, z = spot(d, r); s = R.uniform(.015, .05); Z.block('lime', x, 0, z, s * 1.5, s * .7, s * 1.2, tint='#E4DCCB', bevel=s * .2, wob=s * .2)
for x in (-7.9, -3.1, 4.4, 9.9): Z.turn(T(x, 0, 1.8), [(0, 0), (.02, 0), (.0, .01)], hexc('#8F887A'), n=6)

def weather(P, N, C, mat, p, ao):
    x, y, z = P.T; r = np.hypot(x, z); tower = (np.abs(x) < T0 + .02) & (z > -T0 - .02) & (y > 3); inside = np.where(tower, (r < RI + .12) & (y < TOP - .1), (np.abs(x) < W - .3) & (z > B + .3) & (z < T0 + .02) & (y < HH - .1) & (y > -.09)) | (p in ('in', 'landing', 'round')); out = ~inside; n = rnd3(P, 2.1) + .5 * rnd3(P, 6.5, 3); fine = rnd3(P, 14, 5); stone = mat in ('lime', 'brick', 'stone', 'rock')
    base = np.where(y > TOP - .1, TOP, np.where((y > HH - .1) & ~(np.abs(x) < T0 - .1), HH, np.where(y > -.02, 0, G0))); up = y - base
    low = np.clip(1 - up / (.8 + .3 * n), 0, 1) ** 1.3 * (N[:, 1] < .7)
    if stone:
        k = (.42 * low * out)[:, None]; C[:, :3] = C[:, :3] * (1 - k) + k * hexc('#8C8468')                                                  # rain throws earth at the foot
        g = np.clip(.5 * low * out * (N[:, 2] < .3) * (.5 + n), 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#6E7A48')
        under = np.maximum.reduce([np.exp(-np.clip(h - y, 0, 9) / .7) * (y < h) for h in (HH - .34, 8.2, TOP - 1.75)]) * out * (np.abs(N[:, 1]) < .5); run = np.clip(.5 + .9 * rnd3(np.stack([x * 3.1 + z * 3.1, y * .12, x * 0], 1), 1.7, 2), 0, 1)
        s = np.clip(.42 * under * run, 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - s) + s * hexc('#7C705C')                               # rain runs down from every ledge
        rust = np.clip((np.exp(-np.clip(TOP - 1.7 - y, 0, 9) / 1.5) * (y < TOP - 1.7) * (rnd3(np.stack([x * 4 + z * 4, y * .05, x * 0], 1), 1.9, 9) > .55)) * .4 * out, 0, .4)[:, None]; C[:, :3] = C[:, :3] * (1 - rust) + rust * hexc('#A5673C')
        salt = np.clip((.25 + .4 * n + .3 * fine) * out * (y > 1), 0, .5)[:, None] * (.6 if mat != 'lime' else .3); C[:, :3] = C[:, :3] * (1 - salt) + salt * hexc('#F2EFE6')                                                    # the sea leaves its salt
        damp = np.clip((1 - y / (.75 + .35 * n)), 0, 1) * inside * (N[:, 1] < .6); C[:, :3] *= (1 - .5 * damp)[:, None] * np.array([1, 1.0, .93]) ** damp[:, None]; C[:, 3] *= 1 - .45 * damp
        if mat == 'rock': wet = np.clip(.8 * n - .25, 0, 1) * inside; C[:, :3] *= (1 - .3 * wet)[:, None]; C[:, 3] *= 1 - .55 * wet; way = np.exp(-(x / 1.1) ** 2) * (z > -.5) * inside; C[:, :3] *= (1 + .12 * way)[:, None]; C[:, 3] *= 1 - .3 * way
        soot = np.clip(1.5 - np.hypot(x - 9.45, np.minimum(0, y - 1.2) * .6, z + 4.4), 0, 1) * inside * .5; C[:, :3] *= (1 - soot)[:, None]
    elif mat == 'wood':
        grey = np.clip((.5 + .3 * n) * out, 0, .7)[:, None]; C[:, :3] = C[:, :3] * (1 - grey) + grey * C[:, :3].mean(1, keepdims=True) * np.array([1.0, 1.03, .99])
        dust = np.clip(.28 * inside * np.clip(N[:, 1], 0, 1) * (.7 + .5 * n), 0, .4)[:, None]; C[:, :3] = C[:, :3] * (1 - dust) + dust * hexc('#B9AE98')
    C[:, :3] *= (1 + .06 * n)[:, None]
Z.finish('lighthouse', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.6, ground=False, samples=32, views=((lambda p: p != 'round', lambda p: p != 'round'), (lambda p: p == 'round', lambda p: True)))
