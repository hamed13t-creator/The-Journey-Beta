"""The old well behind the house: a ring of stones on a floor of flags, a small roof of tiles, a trough, and what hangs over the wheel. The middle of the well is zero, the ground is y = 0 (src/repairs/well/yard.ts, src/terrain/buildings.ts).
Parts: `body`; `shaft` = the stones down to the water, for whoever looks in; `shade` = the dark in it, seen from outside; `ready` = wheel, rope and bucket as they hang there once it works.
These stand around zero, their own middle, because the game moves them: `old` and `wheel` (zero = the axle), `small`, `holed`, `tub`, `coil`."""
from props import *
Z = Zone(); IR = hexc('#4C4A47'); RING, RIM, AXLE = .62, .78, 2.2; ROPE = '#CDB57F'
def part(p): Z.part = p
def pol(a, r, y=0): return T(math.sin(a) * r, y, math.cos(a) * r, a)       # local -z looks to the middle

# ---- the ring: four rows of hewn stones, no two alike, and worn slabs on top
Z.turn(Matrix(), [(RING + .27, -.1), (RING + .255, .64)], hexc('#8F8573'), 'lime', 40); Z.turn(Matrix(), [(RING + .03, .66), (RING + .03, -.6)], hexc('#6F6759'), 'lime', 40)
TONES = ['#D9CDB6', '#C4B8A2', '#E4DAC6', '#B7AE9C', '#CDBE9F']
for row in range(4):
    a = row * .31; n = 11 + row % 2
    cuts = np.cumsum([R.uniform(.75, 1.3) for _ in range(n)]); cuts = cuts / cuts[-1] * 2 * pi
    for i in range(n):
        lo, hi = a + (cuts[i - 1] if i else 0), a + cuts[i]; w = (hi - lo) * (RING + .3); out = R.uniform(-.012, .018); Z.at = pol((lo + hi) / 2, RING + .155)
        Z.box('rock', -w / 2 + .007, row * .165 - .03, -.15, w / 2 - .007, row * .165 + .128, .145 + out, tint=hexc(R.choice(TONES)) * R.uniform(.82, 1.02), grain='slab', bevel=.022, cell=.16, wob=.012)
for i in range(9):
    a = i / 9 * 2 * pi + .1; Z.at = pol(a, RING + .165); w = 2 * pi * (RING + .19) / 9; Z.box('rock', -w / 2 + .004, .63, -.205, w / 2 - .004, RIM + R.uniform(-.008, .006), .215 + R.uniform(-.01, .02), tint=hexc(R.choice(TONES[:3])) * R.uniform(.92, 1.06), grain='slab', bevel=.03, cell=.14, wob=.012)
Z.at = Matrix()
for x in (-.1, .03, .2): Z.tube([(x, RIM + .012, RING - .06), (x, RIM + .004, RING - .035), (x + .004, RIM - .03, RING - .045)], .013, hexc('#6E6455'), n=5)        # three furrows that the rope has cut

# ---- the floor: flags around it, small stones in between
FLAGS = []; z = -2.35
while z < 3.1:
    d = R.uniform(.46, .7); x = -2.9 + R.uniform(-.2, .2)
    while x < 2.9:
        w = R.uniform(.5, .98); cx, cz = x + w / 2, z + d / 2; near = math.hypot(max(x, min(0, x + w)), max(z, min(0, z + d))); far = math.hypot(cx / 2.85, (cz - .5) / 2.6) + R.uniform(-.09, .09)
        if near > RING + .36 and far < 1: FLAGS.append((x, z, x + w, z + d)); Z.box('rock', x + .012, -.09, z + .012, x + w - .012, R.uniform(-.012, .006), z + d - .012, tint=hexc(R.choice(TONES)) * R.uniform(.7, .95), grain='slab', bevel=.02, skip='d', cell=.35, wob=.02)
        x += w
    z += d
k = 0
while k < 190:
    a, r = R.uniform(0, 2 * pi), R.uniform(RING + .33, 2.5); x, z = math.sin(a) * r, math.cos(a) * r; s = R.uniform(.055, .1); k += 1
    if any(p[0] - s * .5 < x < p[2] + s * .5 and p[1] - s * .5 < z < p[3] + s * .5 for p in FLAGS) or math.hypot(x / 2.5, (z - .5) / 2.3) > 1: continue
    Z.at = T(x, 0, z, R.random() * 3); Z.box('rock', -s, -.08, -s * .8, s, R.uniform(-.03, .0), s * .8, tint=hexc(R.choice(TONES)) * R.uniform(.6, .9), grain='slab', bevel=.025, skip='d', cell=.2, wob=.015)
Z.at = Matrix(); Z.turn(Matrix(), [(2.35, -.05), (RING + .2, -.035)], hexc('#7D6E52'), 'lime', 40)                                     # earth in the joints

# ---- the frame: two posts in stone shoes, a beam, two irons that hold the axle
W1 = '#B9A182'
for s in (-1, 1):
    Z.block('rock', s * 1.1, -.05, 0, .34, .24, .34, tint='#BFB49F', grain='slab', bevel=.03, cell=.2, wob=.01); Z.box('wood', s * 1.1 - .075, .15, -.075, s * 1.1 + .075, 2.62, .075, tint=W1, grain='dark', bevel=.016, cell=.4, wob=.006)
    Z.beam((s * 1.06, 1.88, 0), (s * .62, 2.42, 0), .085, .1, tint=W1, bevel=.014)
    for z in (-1, 1): Z.beam((s * 1.1, 2.2, z * .05), (s * 1.1, 2.6, z * .62), .075, .09, tint=W1, bevel=.012)
    Z.beam((s * 1.1, 2.62, -.86), (s * 1.1, 2.62, .86), .11, .1, tint=W1, bevel=.014); Z.beam((s * 1.1, 2.62, 0), (s * 1.1, 3.0, 0), .1, .1, tint=W1, bevel=.012)
    for y in (.3, 2.5): Z.block('wood', s * 1.1, y, 0, .162, .035, .162, tint='#6E655C', grain='iron', bevel=.003)
Z.box('wood', -1.32, 2.42, -.085, 1.32, 2.6, .085, tint='#B09878', grain='dark', bevel=.02, cell=.4, wob=.006)
for s in (-1, 1): Z.box('wood', s * .055 - .007, AXLE - .05, -.024, s * .055 + .007, 2.61, .024, tint='#77706A', grain='iron', bevel=.002)
Z.box('wood', -.07, 2.6, -.03, .07, 2.615, .03, tint='#77706A', grain='iron', bevel=.002); Z.rod((-.085, AXLE, 0), (.085, AXLE, 0), .016, IR, n=8, gloss=.6)
for s in (-1, 1): Z.rod((s * .063, AXLE, 0), (s * .078, AXLE, 0), .028, IR, n=6)
Z.beam((1.02, 1.12, 0), (1.02, 1.12, .17), .05, .06, tint='#A98F6E', bevel=.01); Z.rod((1.02, 1.05, .15), (1.02, 1.24, .15), .018, hexc('#A98F6E'), 'wood', 8)                                                      # the pin for the end of the rope

# ---- the roof: rafters, boards, tiles; two are gone, and one lies on the flags
L, OUT = 1.42, .98; TOPY, SLOPE = 3.12, .5; roofy = lambda z: TOPY - abs(z) * SLOPE
Z.beam((-L, TOPY - .12, 0), (L, TOPY - .12, 0), .08, .13, tint='#A89274', bevel=.012)
for s in (-1, 1):
    for x in (-1.1, -.37, .37, 1.1): Z.beam((x, roofy(OUT) - .075, s * (OUT + .02)), (x, TOPY - .08, 0), .06, .085, tint='#B59C7C', bevel=.01)
    for k in range(6): a, b = k * OUT / 6, (k + 1) * OUT / 6; c = tone(.55, .85, '#C9B08C'); [Z.grid(lambda u, v: (-L + 2 * L * v, roofy(a + (b - a) * u) - q, s * (a + (b - a) * u)), 1, 3, c, 'wood', uv=lambda u, v: ((2 * L * v) / 2.2 + k * .37, .33 + .24 * u), face=(0, f, 0)) for q, f in ((.032, -1), (.012, 1))]
    Z.beam((-L, roofy(OUT) - .02, s * (OUT + .015)), (L, roofy(OUT) - .02, s * (OUT + .015)), .03, .09, tint='#B59C7C', bevel=.008)
def tile(f, tint, c0, r0): Z.grid(f, 1, 5, tint, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .145 + r0 * .25 + .225 * u), face=(0, 1, 0))
rows, cols = 5, 12; w = 2 * L / cols; e = OUT / rows
for s in (-1, 1):
    for i in range(rows):
        for j in range(cols):
            if s > 0 and (i, j) in ((3, 8), (2, 8)): continue
            xa = -L + (j + .5) * w + R.uniform(-.006, .006); zt, zb = max(0, i * e - .05), (i + 1) * e + .05 + R.uniform(-.012, .012) + (.05 if R.random() < .05 else 0); q0, lift, c0, r0 = R.uniform(-.02, .02), R.uniform(0, .008), R.randrange(6), R.randrange(4); tint = np.array([1, 1, 1]) * R.uniform(.72, 1.1)
            def f(u, v): z = zt + (zb - zt) * u; q = (v - .5) * 2; return (xa + q * w * .56 + q0 * u, roofy(z) + .022 + .048 * math.cos(q * 1.35) + .026 * u + lift, s * z)
            tile(f, tint, c0, r0); Z.grid(lambda u, v: (f(1, v)[0], f(1, v)[1] - .016 * u, s * zb), 1, 5, tint * .6, 'tiles', uv=lambda u, v: ((c0 + .06 + .88 * v) / 6, .36), face=(0, 0, s))
for j in range(7): xa, xb = -L - .03 + 2 * L * j / 7, -L + 2 * L * (j + 1) / 7 + .03; h = TOPY + R.uniform(-.004, .008); r = R.uniform(.75, 1.05); Z.grid(lambda u, v: (xa + (xb - xa) * u, h - .04 + .13 * math.cos((v - .5) * 2.9) + .014 * u, .14 * math.sin((v - .5) * 2.9)), 1, 7, np.array([1, 1, 1]) * r, 'tiles', uv=lambda u, v: ((1.06 + .88 * v) / 6, .145 + .225 * u), face=(0, 1, 0))
Z.at = T(-1.55, .01, 1.35, .7, .05); tile(lambda u, v: ((v - .5) * .25, .012 + .05 * math.cos((v - .5) * 2.7), (u - .5) * .3), np.array([1, 1, 1]) * .95, 2, 1); Z.at = Matrix()

# ---- a trough for the hens and the garden, the old lid against the ring, a stone to sit on
Z.at = T(1.95, 0, -.55, .06); S1 = '#CFC4AE'
for x0, x1, z0, z1 in ((-.3, -.2, -.72, .72), (.2, .3, -.72, .72), (-.2, .2, -.72, -.61), (-.2, .2, .61, .72)): Z.box('rock', x0, -.05, z0, x1, .44, z1, tint=S1, grain='slab', bevel=.018, cell=.18, wob=.006)
Z.box('rock', -.21, -.05, -.62, .21, .13, .62, tint='#A79D8A', grain='slab', bevel=.004); Z.grid(lambda u, v: (-.2 + .4 * u, .3, -.61 + 1.22 * v), 2, 4, hexc('#3C4A40'), face=(0, 1, 0))
for i in range(7): x, z = R.uniform(-.16, .16), R.uniform(-.5, .5); a = R.random() * 6; Z.grid(lambda u, v: (x + .035 * (u - .5) * math.cos(a) - .02 * (v - .5) * math.sin(a), .303, z + .035 * (u - .5) * math.sin(a) + .02 * (v - .5) * math.cos(a)), 1, 1, hexc(R.choice(['#8A6A3C', '#7E7A3A', '#A8804A'])), face=(0, 1, 0))
Z.at = T(-1.12, .60, -.18, -pi / 2 - .1, 0, 0) @ T(0, 0, 0, 0, -1.16)                                                                       # five boards on two battens
for i in range(5): x = -.5 + i * .25; h = math.sqrt(.7 ** 2 - x * x); Z.box('wood', x - .118, -.016, -h, x + .118, .016, h, tint=tone(.62, .9, '#B7A080'), grain='dark', bevel=.008, wob=.006)
for z in (-.32, .32): Z.box('wood', -.58, .016, z - .045, .58, .046, z + .045, tint='#A08A6C', grain='dark', bevel=.008)
Z.tube([(.1 * math.cos(a), .05 + .1 * math.sin(a), 0) for a in np.linspace(0, pi, 9)], .009, IR, n=5)
Z.at = Matrix(); Z.block('rock', -2.15, -.05, .62, .62, .42, .38, tint='#C9BDA6', grain='slab', bevel=.04, cell=.18, wob=.03)
for i in range(16):
    a = R.uniform(0, 6.28); r = R.uniform(1.0, 2.7); x, z = math.sin(a) * r, math.cos(a) * r + .3; q = R.uniform(0, 6); s = R.uniform(.02, .04)
    if math.hypot(x, z) > 1.0 and not (1.5 < x < 2.4 and z < .3): Z.grid(lambda u, v: (x + s * ((u - .5) * 2 * math.cos(q) - (v - .5) * math.sin(q)), .012 + .5 * s * abs(u - .5), z + s * ((u - .5) * 2 * math.sin(q) + (v - .5) * math.cos(q))), 2, 1, hexc(R.choice(['#8A6A3C', '#6E5A34', '#A8804A'])), both=True)

# ---- down to the water: every stone looks into the shaft; further down they are wet and dark
part('shaft'); DEEP = 5.75; H = .235; row = 0; y = -.02
while y > -DEEP:
    h = H * R.uniform(.88, 1.14); n = 13 + row % 2; a0 = row * .23
    for i in range(n):
        a = a0 + i / n * 2 * pi; Z.at = pol(a, RING + .06); w = 2 * pi * RING / n; Z.box('rock', -w / 2 + .004, y - h + .009, -.06 + R.uniform(-.014, .012), w / 2 - .004, y - .006, .06, tint=hexc(R.choice(TONES)) * R.uniform(.72, 1.0), grain='slab', bevel=.02, skip='s', cell=.3, wob=.01)
    y -= h; row += 1
Z.at = Matrix(); Z.turn(Matrix(), [(RING + .05, 0), (RING + .05, -DEEP)], hexc('#3A342B'), 'lime', 28, sides=-2 * pi)
part('shade'); Z.turn(Matrix(), [(RING + .03, -.55), (0, -.549)], hexc('#101412'), n=28, gloss=.4)

# ---- wheels: a disc of oak with a groove, and the old one of iron that has rusted through
def wheel(c, iron, gone=()):
    keep = Z.at; Z.at = keep @ T(0, 0, 0, 0, 0, pi / 2)                       # its axle lies along x
    Z.turn(Matrix(), [(.142, -.036), (.182, -.036), (.182, -.022), (.158, -.008), (.158, .008), (.182, .022), (.182, .036), (.142, .036), (.142, -.036)], c, 'wood', 26, grain='iron' if iron else 'light', smooth=False)
    for i in range(6):
        if i not in gone: a = i * pi / 3; Z.beam((.03 * math.cos(a), 0, .03 * math.sin(a)), (.148 * math.cos(a), 0, .148 * math.sin(a)), .028, .026, tint=c, grain='iron' if iron else 'light', bevel=.004)
    Z.turn(Matrix(), [(.018, -.042), (.042, -.042), (.046, 0), (.042, .042), (.018, .042)], hexc('#5E5A55') if not iron else hexc('#6A3F2A'), n=14, smooth=False, gloss=.6); Z.at = keep
part('wheel'); wheel(hexc('#E2BE86'), False)
part('old'); wheel(hexc('#8A5232'), True, (1, 4))
def rope(pts, r=.0155, c=ROPE):
    """Two strands that turn around each other look like a rope, also from near."""
    p = np.array(pts, float); q = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]); s = np.arange(0, q[-1], .02); p = np.stack([np.interp(s, q, p[:, i]) for i in range(3)], 1); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True); u = np.cross(t, (.31, .2, .93)); u /= np.linalg.norm(u, axis=1, keepdims=True); v = np.cross(t, u)
    for k in (0, pi): Z.tube(p + (u * np.cos(s * 95 + k)[:, None] + v * np.sin(s * 95 + k)[:, None]) * r * .5, r * .62, hexc(c) * (1 if k else .86), n=4)
over = lambda y0, y1: [(0, y0, -.168), *[(0, .168 * math.sin(a), -.168 * math.cos(a)) for a in np.linspace(0, pi, 12)], (0, y1, .168)]
rope(over(-1.25, -.35), .014, '#8E7E5C')
for i in range(5): a = i * 1.3; Z.tube([(0, -.33, .168), (.018 * math.cos(a), -.42, .168 + .018 * math.sin(a)), (.04 * math.cos(a), -.5 - .02 * i, .168 + .04 * math.sin(a))], .0035, hexc('#A8976F'), n=3)

# ---- buckets: one of staves, one of zinc with three holes, and a tub
def staves(r, h, c, n, hoops, bail):
    f = .82; out = lambda y: r * (f + (1 - f) * y / h)
    for i in range(n):
        a = (i + .5) / n * 2 * pi; m, b = out(h), out(0); M = Matrix(((math.cos(a), 0, -math.sin(a), 0), (0, 1, 0, 0), (math.sin(a), 0, math.cos(a), 0), (0, 0, 0, 1))); keep = Z.at; Z.at = keep @ M; wd = 2 * pi * m / n
        Z.beam((b - .008, 0, 0), (m - .008, h + R.uniform(-.004, .004), 0), wd * .985, .017, tint=tone(.8, 1.08, c), grain='light', bevel=.003, cell=.4); Z.at = keep
    Z.turn(Matrix(), [(0, .03), (out(.03) - .01, .03)], hexc(c) * .55, 'wood', 14); Z.turn(Matrix(), [(out(.02) - .01, .012), (0, .012)], hexc(c) * .5, 'wood', 14)
    for y in hoops: Z.turn(Matrix(), [(out(y - .016) + .004, y - .016), (out(y - .016) + .009, y - .014), (out(y + .016) + .009, y + .014), (out(y + .016) + .003, y + .016)], hexc('#77706A'), 'wood', 22, grain='iron', smooth=False)
    for s in (-1, 1): Z.box('wood', s * out(h) - .014, h - .07, -.022, s * out(h) + .014, h + .04, .022, tint='#77706A', grain='iron', bevel=.003)
    Z.tube([(out(h) * math.cos(a) * 1.03, h + .02 + bail * math.sin(a), 0) for a in np.linspace(0, pi, 15)], .0075, IR, n=6)
def small(): staves(.15, .27, '#D7B27C', 13, (.05, .215), .2)
part('small'); small()
part('tub'); staves(.29, .38, '#BFA077', 20, (.07, .3), .36)
part('holed'); ZN = hexc('#98A09F'); Z.turn(Matrix(), [(0, .012), (.112, .0), (.118, .006), (.15, .27), (.158, .275), (.154, .284), (.147, .278), (.114, .02), (0, .02)], ZN, n=24, gloss=.55)
for y in (.09, .2): Z.turn(Matrix(), [(.118 + y * .118 + .001, y - .006), (.118 + y * .118 + .006, y), (.118 + y * .118 + .001, y + .006)], ZN * .85, n=24, gloss=.55)
for a, y in ((.9, .05), (1.4, .08), (.6, .11)): r = .118 + y * .118 + .002; Z.at = Matrix.Translation((r * math.cos(a), y, r * math.sin(a))) @ Vector((0, 1, 0)).rotation_difference(Vector((math.cos(a), -.1, math.sin(a)))).to_matrix().to_4x4(); Z.turn(Matrix(), [(.026, 0), (.014, .003)], hexc('#7A4A30'), n=9); Z.turn(Matrix(), [(.015, .003), (0, .0032)], hexc('#0C0B0A'), n=9)
Z.at = Matrix(); Z.tube([(.156 * math.cos(a), .27 + .2 * math.sin(a), 0) for a in np.linspace(0, pi, 15)], .0065, IR, n=6)

# ---- fourteen metres of new rope, laid in a ring
part('coil'); rope([((.2 - .012 * (i // 40 % 2) + .006 * math.sin(i * .9)) * math.cos(i * 2 * pi / 40), .02 + .034 * i / 40, (.2 - .012 * (i // 40 % 2) + .006 * math.cos(i * .7)) * math.sin(i * 2 * pi / 40)) for i in range(281)], .017)
rope([(.2, .25, 0), (.2, .262, .09), (.13, .262, .2), (.1, .2, .26), (.09, .1, .275), (.1, .02, .32), (.16, .018, .42), (.13, .018, .52)], .017)

# ---- as it hangs there from now on: the bucket stands on the rim, the rope is tied to its pin
part('ready'); Z.at = T(0, AXLE); wheel(hexc('#E2BE86'), False); rope([(0, -1.42 + .52, -.168), *over(-.6, -.2)[1:-1], (.02, -.1, .19), (.5, -.62, .22), (1.0, -1.02, .17)]); Z.at = Matrix()
rope([(1.02 + .03 * math.cos(a), 1.09 + .004 * a, .15 + .03 * math.sin(a)) for a in np.linspace(0, 19, 60)], .014); Z.at = T(0, .83, -.168); small(); Z.at = Matrix()

HOT = [(1.95, -.55, .9), (0, 1.1, .75)]                                          # water has been spilled here every day
def weather(P, N, C, mat, p, ao):
    x, y, z = P.T; n = rnd3(P, 2.3) + .5 * rnd3(P, 7, 3); fine = rnd3(P, 15, 5); r = np.hypot(x, z)
    if p == 'shaft':
        k = np.clip(1 + y / 6.3, .1, 1) ** .9; C[:, :3] *= (.32 + .8 * k)[:, None]; wet = np.clip((-y - 3.6 + .5 * n) / 1.2, 0, 1); C[:, :3] *= (1 - .3 * wet)[:, None] * np.array([.94, 1, .96]) ** wet[:, None]; C[:, 3] *= 1 - .6 * wet
        g = np.clip((.5 * np.exp(-((y + 1.0) / 1.1) ** 2) + .45 * np.exp(-((y + 4.6) / .8) ** 2)) * (.45 + .9 * n), 0, .7)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#5E7136') * (.35 + .6 * k)[:, None]; return
    if p in ('body', 'ready') and mat in ('rock', 'lime'):
        up = N[:, 1] > .6; wall = ~up & (y > .02); low = np.clip(1 - y / (.3 + .16 * n), 0, 1) * wall; C[:, :3] *= (1 - .32 * low)[:, None]
        g = np.clip(low * (.35 + .55 * n) + .6 * np.clip(n - .15, 0, 1) * wall * (z < .1) + (y < .02) * .55 * np.clip(.1 + n * .9 - .4 * np.exp(-((r - 1.25) / .5) ** 2) * (z > 0), 0, 1), 0, .62)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#6F7F3E') * .8
        li = np.clip((fine - .45) * 1.2, 0, .5)[:, None] * (y > .1)[:, None]; C[:, :3] = C[:, :3] * (1 - li) + li * hexc('#D8D2B4')
        way = np.exp(-(np.hypot(x * .8, z - 1.45) / .75) ** 2) * (y < .02); C[:, :3] *= (1 + .2 * way)[:, None]
        for a, b, q in HOT: s = np.clip(1.1 - np.hypot(x - a, z - b) / q + .35 * n, 0, 1) * (y < .02) * .8; C[:, :3] *= (1 - .3 * s)[:, None]; C[:, 3] *= 1 - .45 * s
    if mat == 'wood' and p == 'body': grey = np.clip(.5 + .3 * n, 0, .75)[:, None]; C[:, :3] = C[:, :3] * (1 - grey) + grey * C[:, :3].mean(1, keepdims=True) * np.array([1.02, 1.0, .95]) * 1.1; C[:, :3] *= (1 - .35 * np.clip(1 - (y - .15) / .35, 0, 1) * (y < .6))[:, None]
    if mat == 'tiles': moss = np.clip((n - .45) * 1.1 + .3 * (z < 0), 0, .5)[:, None]; C[:, :3] *= (1 + .16 * n)[:, None]; C[:, :3] = C[:, :3] * (1 - moss) + moss * hexc('#7D8150') * .8
    if p == 'old': C[:, :3] *= (1 + .3 * fine)[:, None]
    C[:, :3] *= (1 + .06 * n)[:, None]
ALONE = [(lambda p, q=q: p == q, lambda p, q=q: p == q) for q in ('old', 'wheel', 'small', 'holed', 'tub', 'coil')]
Z.finish('well', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.62, ground=False, samples=32, views=((lambda p: p in ('body', 'shade'), lambda p: p in ('body', 'shade')), (lambda p: p == 'shaft', lambda p: p == 'shaft'), (lambda p: p == 'ready', lambda p: p in ('body', 'ready')), *ALONE))
