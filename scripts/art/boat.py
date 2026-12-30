"""The family's sailing boat: five metres, built of boards that lie over each other. The bow points to +z, y = 0 is the water (src/crossing/sailboat.ts).
Everything stands where it belongs in the whole boat; the game puts what moves (mast, tiller, boom) on its own hinge.
Parts of her: `hull`, `whole` / `torn` / `sawn` = the place in her left side where the hole will be, `stump` = the foot of the mast, `mast`, `rig` = her ropes, `new-mast` and `new-stump` = the pole that takes its place, `tiller` (with the rudder), `boom`, `hoops` (the sail is up) or `roll` (it is down), `gear` = what lies in her, `moored` = fenders and the sheet.
For the days on the beach: `pole`, `held-*` = boards over the hole, `nails`, `tar-*`, `flat-*` = the same boards on the sand (their middle is zero). `half` = the stern of another boat, thrown on the rocks.
Run: v/bin/python scripts/art/boat.py public/art [file.blend]   (after boat_surface.py)"""
from props import *
import bmesh
Z = Zone(); W = '#FFFFFF'; LONG, WIDTH, THICK = 5., 1.75, .016
def part(p): Z.part = p
# ---- the shape: the same numbers as src/crossing/hull.ts
def section(u): return WIDTH / 2 * math.sin(pi * min(1, .27 + u * .73)) ** .62 if u < 1 else 0., .56 + (abs(u - .42) * 1.6) ** 2.2 * .42, -.3 + u ** 5 * .42
def skin(u, v, s): w, e, k = section(u); return np.array([s * w * v ** .55, k + (e - k) * v ** 1.6, (u - .5) * LONG])
def out(u, v, s):
    """The way out of the hull."""
    u, v = min(max(u, .004), .985), min(max(v, .02), .99); d = np.cross(skin(u + .003, v, s) - skin(u - .003, v, s), skin(u, v + .008, s) - skin(u, v - .008, s)); d /= np.linalg.norm(d); return d * (1 if d[0] * s > 0 else -1)
def on(u, v, s, o=0.): return skin(u, v, s) + out(u, v, s) * o
def level(u, y): w, e, k = section(u); return max(0, (y - k) / (e - k)) ** (1 / 1.6)
def room(z, y, less=.03):
    """Half the free width inside at this height."""
    u = z / LONG + .5; v = level(u, y); return section(u)[0] * v ** .55 - less
def places(grain, a, b, wide, off=0.):
    """`a` = metres along, `b` = 0..1 across a piece of this width."""
    return Z.uv('boat', np.asarray(a, float), np.asarray(b, float) * wide, 0, wide, grain, off)

def net(P, grain, tint=W, wide=.15, off=None, flip=False, N=None, gloss=1., along=0):
    """A net of points [i][j]: i runs along the grain."""
    P = np.asarray(P, float); n, k = P.shape[:2]; off = R.random() if off is None else off
    if N is None: du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(du, dv); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; N = -N if flip else N
    N = np.asarray(N, float); g = np.cross(P[1:, :-1] - P[:-1, :-1], P[1:, 1:] - P[:-1, :-1]); flip = (g * N[:-1, :-1]).sum() < 0             # the good side is where the light comes from
    a = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, k // 2], axis=0), axis=1))]) + along; U = [places(grain, a[i], j / (k - 1), wide, off) for i in range(n) for j in range(k)]; F = []
    for i in range(n - 1):
        for j in range(k - 1): q = i * k + j; f = [(q, q + k, q + k + 1), (q, q + k + 1, q + 1)]; F += [(a, c, b) for a, b, c in f] if flip else f
    Z.put('boat', P.reshape(-1, 3), N.reshape(-1, 3), np.array(U), F, hexc(tint) if isinstance(tint, str) else tint, gloss)
def bar(path, side, up, w, h, grain='varnish', tint=W, bev=.006, caps=True, taper=None):
    """A bent bar: `side` and `up` = its directions at every point; edges a little lighter, because hands have worn them."""
    p = np.asarray(path, float); n = len(p); side = np.broadcast_to(np.asarray(side, float), p.shape); up = np.broadcast_to(np.asarray(up, float), p.shape); b = min(bev, w * .3, h * .3); base = hexc(tint) if isinstance(tint, str) else np.asarray(tint, float); base = base * R.uniform(.92, 1.06); off = R.random(); k = np.ones(n) if taper is None else np.asarray(taper, float)
    ring = [(-w / 2 + b, -h / 2), (w / 2 - b, -h / 2), (w / 2, -h / 2 + b), (w / 2, h / 2 - b), (w / 2 - b, h / 2), (-w / 2 + b, h / 2), (-w / 2, h / 2 - b), (-w / 2, -h / 2 + b)]; mid = p.mean(0)
    for i in range(8):
        (x0, y0), (x1, y1) = ring[i], ring[(i + 1) % 8]; q0, q1 = p + side * (x0 * k)[:, None] + up * (y0 * k)[:, None], p + side * (x1 * k)[:, None] + up * (y1 * k)[:, None]; nn = side * (y1 - y0) - up * (x1 - x0); nn = nn / np.linalg.norm(nn, axis=1, keepdims=True); e = math.hypot(x1 - x0, y1 - y0); P = np.stack([q0, q1], 1); d = np.gradient(p, axis=0)
        net(P, grain, base * (1.18 if i % 2 else 1), e, off + i * .13, np.einsum('ij,ij->i', np.cross(d, q1 - q0), nn).sum() < 0, np.stack([nn, nn], 1))
    if caps:
        for i, s in ((0, -1), (n - 1, 1)):
            d = p[min(i + 1, n - 1)] - p[max(i - 1, 0)]; d = d / np.linalg.norm(d) * s; q = np.array([p[i] + side[i] * x * k[i] + up[i] * y * k[i] for x, y in ring]); f = [(0, a, a + 1) for a in range(1, 7)]
            if np.cross(q[1] - q[0], q[2] - q[0]) @ d < 0: f = [(a, c, b) for a, b, c in f]
            Z.put('boat', q, np.tile(d, (8, 1)), places(grain, [a[0] * .2 for a in ring], [.5 + a[1] / .3 for a in ring], .1, off), f, base * .8)
def rope(pts, r=.009, tint=W, n=5):
    """A laid rope: the picture has its three strands."""
    p = np.array(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t[0], (0, 1, 0) if abs(t[0][1]) < .9 else (1, 0, 0)); P, N, U, F = [], [], [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))]) * .009 / r; a0, a1 = STRIPS['rope']; o = R.random()
    for i in range(len(p)):
        u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u) + 1e-9; v = np.cross(t[i], u)
        for j in range(n + 1): q = 2 * pi * j / n; m = u * math.cos(q) + v * math.sin(q); P.append(p[i] + m * r); N.append(m); U.append((L[i] / WIDE + o, a0 + (a1 - a0) * (.03 + .94 * j / n)))
    for i in range(len(p) - 1):
        for j in range(n): a = i * (n + 1) + j; b = a + n + 1; F += [(a, a + 1, b + 1), (a, b + 1, b)]
    Z.put('boat', P, N, U, F, hexc(tint) if isinstance(tint, str) else tint)
def bend(pts, n=24):
    """A soft line through these points."""
    p = np.array(pts, float); q = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]]); o = []
    for k in np.linspace(0, len(p) - 1 - 1e-6, n): i = int(k); t = k - i; a, b, c, d = q[i:i + 4]; o.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return np.array(o)
def read(bm, grain, tint, axis=0, wear=1.16, small=.02, off=None):
    """Out of a Blender mesh: every face keeps its own flat light; the narrow bevels are worn."""
    bm.normal_update(); bmesh.ops.triangulate(bm, faces=bm.faces[:]); P, N, U, F, C = [], [], [], [], []; mirror = Z.at.determinant() < 0; off = R.random() if off is None else off; co = np.array([v.co for v in bm.verts]); lo, hi = co.min(0), co.max(0); base = hexc(tint) if isinstance(tint, str) else np.asarray(tint, float); base = base * R.uniform(.92, 1.06)
    for f in bm.faces:
        m = np.array(f.normal); ax = int(np.abs(m).argmax()); al = axis if ax != axis else (axis + 1) % 3; ac = 3 - ax - al; k = len(P)
        for v in f.verts: q = np.array(v.co); P.append(q); N.append(m); U.append(places(grain, q[al] - lo[al], (q[ac] - lo[ac]) / max(hi[ac] - lo[ac], 1e-6), hi[ac] - lo[ac], off + ax * .21)); C.append(base * (wear if np.sort(np.abs(m))[1] > .35 and small else 1))
        F.append((k, k + 2, k + 1) if mirror else (k, k + 1, k + 2))
    Z.put('boat', P, N, np.array(U), F, np.array(C)); bm.free()
def cut(outline, thick, M=Matrix(), grain='varnish', tint=W, bevel=.006, axis=0):
    """A flat piece, sawn out along its outline (x, y) and planed at its edges; it lies between z = -thick / 2 and + thick / 2."""
    bm = bmesh.new(); f = bm.faces.new([bm.verts.new((x, y, -thick / 2)) for x, y in outline]); g = bmesh.ops.extrude_face_region(bm, geom=[f]); bmesh.ops.translate(bm, vec=(0, 0, thick), verts=[v for v in g['geom'] if isinstance(v, bmesh.types.BMVert)]); bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    sharp = [e for e in bm.edges if e.calc_face_angle(0) > .5]
    if bevel: bmesh.ops.bevel(bm, geom=sharp, offset=bevel, segments=1, profile=.5, affect='EDGES', clamp_overlap=True)
    keep = Z.at; Z.at = keep @ M; read(bm, grain, tint, axis); Z.at = keep
def side_view(x): return Matrix(((0, 0, 1, x), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))) # an outline (z, y) that stands along the boat
def flat(y): return Matrix(((1, 0, 0, 0), (0, 0, 1, y), (0, 1, 0, 0), (0, 0, 0, 1)))        # an outline (x, z) that lies
def block(x, y, z, w, h, d, grain='varnish', tint=W, bevel=.008, ry=0, **o): keep = Z.at; Z.at = keep @ T(x, y, z, ry); Z.box('boat', -w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2, tint=tint, grain=grain, bevel=bevel, **o); Z.at = keep
def disc(x, y, z, prof, grain, tint=W, n=14, M=None, gloss=1.): Z.turn(T(x, y, z) @ (M or Matrix()), prof, hexc(tint) if isinstance(tint, str) else tint, 'boat', n, grain=grain, smooth=False, gloss=gloss)
VARN, DARK, IRON = '#D8C6B4', '#A48E7C', '#C9C9C9'

# ---- the skin: nine boards on each side, every one lies over the next
BOARDS = [(0, .17, 'red'), (.17, .33, 'red'), (.33, .45, 'teal'), (.45, .58, 'teal2'), (.58, .69, 'teal'), (.69, .795, 'cream'), (.795, .9, 'cream2'), (.9, 1, 'varnish')]; HOLE = (.5, .7); STEP = .013
STEPS = [q / 40 for q in range(40)] + [.985, .996, 1.]
def lap(b, v): a, c, _ = b; return .003 + STEP * min(1, max(0, (c - v) / (c - a)))
def board(b, s, us, tint=W, ends=(), grain=None):
    """One board: outside, inside, and the edge that throws the shade."""
    v0, v1, g = b; g = grain or g; K = 3; vs = np.linspace(v0, v1, K + 1); wide = .15 if g != 'varnish' else .11; at = (us[0]) * LONG; off = (v0 * 5.3 + (s > 0) * .37); jig = R.uniform(.95, 1.04) * hexc(tint)
    P = np.array([[on(u, v, s, lap(b, v)) for v in vs[::-1]] for u in us]); N = np.array([[out(u, v, s) for v in vs[::-1]] for u in us]); net(P, g, jig, wide, off, s > 0, N, along=at)
    I = np.array([[on(u, max(v, .02), s, lap(b, v) - THICK) for v in vs[::-1]] for u in us]); inside = ('cream2', '#D9D8C6') if v0 >= .33 else ('old', '#9A8E7E'); inside = ('varnish', VARN) if v1 == 1 else inside; net(I, inside[0], hexc(inside[1]) * R.uniform(.94, 1.04), wide, off + .5, s < 0, -N, along=at)
    low = np.array([[on(u, v0, s, lap(b, v0)), on(u, v0, s, -.002)] for u in us]); dn = np.array([[(lambda t: t / np.linalg.norm(t))(skin(u, max(v0, .02), s) - skin(u, v0 + .06, s))] * 2 for u in us]); net(low, g, jig * .8, .012, off, s > 0, dn, along=at)
def whole_side(s, boards=BOARDS, us=STEPS, tint=lambda g: W): [board(b, s, us, tint(b[2])) for b in boards]
def rib(u, s, v0=.03, v1=.955, tint=VARN, w=.034): vs = np.linspace(v0, v1, 9 if v1 - v0 > .5 else 4); p = [on(u, v, s, -THICK - .007) for v in vs]; bar(p, (0, 0, 1), [-out(u, v, s) for v in vs], w, .02, tint=tint, bev=.004, caps=v0 > .1 or v1 < .9)

part('hull')
L0, L1 = [u for u in STEPS if u <= HOLE[0]], [u for u in STEPS if u >= HOLE[1]]; MID = [u for u in STEPS if HOLE[0] <= u <= HOLE[1]]
whole_side(1); [(board(b, -1, L0), board(b, -1, L1)) if .33 <= b[0] < .9 else board(b, -1, STEPS) for b in BOARDS]
RIBS = [.05 + .055 * i for i in range(17)]
for u in RIBS:
    for s in (-1, 1):
        if not (s < 0 and abs(u - .6) < .01): rib(u, s)
# the stern: the colours go round it
bk = lambda k, v, o=0.: np.array([k * section(0)[0] * v ** .55, skin(0, v, 1)[1], -2.5 - o])
for a, c, g in BOARDS: vs = np.linspace(c, max(a, .001), 4); net([[bk(k, v, .012) for v in vs] for k in np.linspace(-1, 1, 9)], g, W, .15, None, False, np.tile((0, 0, -1.), (9, 4, 1))); net([[bk(k, v, -.02) for v in vs] for k in np.linspace(-1, 1, 9)], 'old' if a < .33 else 'cream2' if c < 1 else 'varnish', '#C9C6B4', .15, None, True, np.tile((0, 0, 1.), (9, 4, 1)))
top0 = bk(1, 1); bar([(x, top0[1] + .012 + .035 * (1 - (x / .8) ** 2), -2.497) for x in np.linspace(-.79, .79, 13)], (0, 0, 1), (0, 1, 0), .06, .035, tint=VARN)
for s in (-1, 1): bar([bk(s * 1.0, v, .016) for v in np.linspace(.3, 1, 9)], (0, 0, 1), [out(0, v, s) for v in np.linspace(.3, 1, 9)], .03, .018, tint=DARK, bev=.004)
# rails: outside, inside, and a board on top of both
E = [u for u in STEPS if u < .99]; edge = lambda s, u, o, y: skin(u, 1, s) + np.array([s * o, y, 0])
def level_side(s, u): t = skin(min(u + .01, .99), 1, s) - skin(max(u - .01, 0), 1, s); q = np.array([t[2], 0, -t[0]]); q /= np.linalg.norm(q); return q if q[0] * s > 0 else -q
for s in (-1, 1):
    SD = [level_side(s, u) for u in E]; p = [skin(u, 1, s) for u in E]
    bar([a + d * .028 + np.array([0, -.03, 0]) for a, d in zip(p, SD)], SD, (0, 1, 0), .034, .05, tint=DARK); bar([a - d * .034 + np.array([0, -.03, 0]) for a, d in zip(p, SD)], SD, (0, 1, 0), .03, .045, tint=VARN); bar([a - d * .004 + np.array([0, .006, 0]) for a, d in zip(p, SD)], SD, (0, 1, 0), .098, .018, tint=VARN, bev=.005)
    q = [u for u in E if .08 < u < .8]; bar([on(u, level(u, .385), s, -.036) for u in q], [out(u, .7, s) for u in q], (0, 1, 0), .022, .05, tint=VARN, bev=.004)          # the thwarts lie on it
    bar([on(u, .331, s, .02) for u in STEPS[:-1]], [out(u, .331, s) for u in STEPS[:-1]], (0, 1, 0), .004, .012, 'cream', W, .001)              # a thin white line over the red
# keel and stem
K = [np.array([0, section(u)[2] - .012, (u - .5) * LONG]) for u in np.linspace(0, .93, 18)]; S = np.vstack([K[:-1], bend([K[-1], (0, .055, 2.35), (0, .125, 2.485), (0, .33, 2.535), (0, .62, 2.55), (0, .93, 2.562), (0, 1.03, 2.572)], 16)])
d = np.gradient(S, axis=0); d /= np.linalg.norm(d, axis=1, keepdims=True); u = np.cross(d, (1, 0, 0)); c = 24; bar(S[:c + 1], (1, 0, 0), u[:c + 1], .06, .1, 'red', '#D8C4BC'); bar(S[c:], (1, 0, 0), u[c:], .06, .1, tint=DARK)
cut([(-.45, -.31), (.05, -.31), (.05, -.42), (-.0, -.43)][::1], .045, side_view(0) @ T(-2.5 + .0, 0, 0) @ Matrix.Scale(-1, 4, (1, 0, 0)), 'red', '#C8B4AC')
cut([(-.032, 0), (.032, 0), (.032, .003), (-.032, .003)], .02, T(0, .99, 2.6), 'iron', IRON, 0)
# inside: floor boards, bearers, thwarts with their knees
FLOOR = .113; hw = lambda z: room(z, FLOOR - .02, .055); XS = [-.62, -.445, -.268, -.09, .09, .268, .445, .62]
for z0, z1 in ((-2.33, -1.0), (-.99, .56), (.57, 1.98)):
    for a, b in zip(XS[:-1], XS[1:]):
        zs = [z for z in np.linspace(z0 + R.uniform(0, .012), z1, 14) if min(b, hw(z)) - max(a, -hw(z)) > .05]
        if len(zs) < 3: continue
        o = [(min(b - .004, hw(z)), z) for z in zs] + [(max(a + .004, -hw(z)), z) for z in zs[::-1]]; o = [q for i, q in enumerate(o) if not (0 < i < len(o) - 1 and abs(q[0] - o[i - 1][0]) < 1e-6 and abs(q[0] - o[i + 1][0]) < 1e-6)]; cut(o, .02, flat(FLOOR - .01 + R.uniform(-.002, .002)), 'floor', tone(.86, 1.06, '#D9D2C6'), .004, 1)
for z in (-2.15, -1.12, -.86, .0, .45, .68, 1.3, 1.85): w = room(z, .07, .04); block(0, .075, z, 2 * w, .035, .05, 'old', '#A09484')
for x in (-.18, .18):
    for z in (-1.0, .565): disc(x, FLOOR + .001, z - .08, [(.017, 0), (.017, .002), (0, .0022)], 'iron', '#3A3835', 10)
def thwart(z, y, d, planks, grain='varnish', tint=VARN):
    for i in range(planks): q = d / planks; zz = z - d / 2 + q * (i + .5); w0, w1 = room(zz - q / 2, y, .026), room(zz + q / 2, y, .026); cut([(-w0, zz - q / 2 + .003), (w0, zz - q / 2 + .003), (w1, zz + q / 2 - .003), (-w1, zz + q / 2 - .003)], .034, flat(y + .003), grain, tint, .007)
    for s in (-1, 1): w = room(z, y + .06, .03); cut([(0, 0), (.15, 0), (.13, .022), (.07, .045), (.035, .09), (.028, .16), (-.005, .17)], .03, T(s * (w + .012), y + .02, z) @ Matrix.Rotation(-s * .13, 4, 'Z') @ Matrix.Scale(-s, 4, (1, 0, 0)), 'varnish', DARK, .004)
thwart(-1.55, .425, .36, 2); thwart(.13, .425, .3, 2); thwart(.8, .425, .3, 2)
for x in (-.13, .13): block(x, .27, .13, .04, .3, .05, 'varnish', DARK)
# the bow: a small deck, a post for the ropes; behind: two corner knees
deck = [u for u in np.linspace(.915, .985, 6)]; Y = section(.93)[1] - .03
for a, b in ((-1, -.34), (-.33, .33), (.34, 1)): o = [(b * max(.005, section(u)[0] - .03), (u - .5) * LONG) for u in deck] + [(a * max(.005, section(u)[0] - .03), (u - .5) * LONG) for u in deck[::-1]]; cut(o, .022, flat(Y), 'varnish', VARN, .004, 1)
bar([(x, Y - .012, 2.065) for x in np.linspace(-.3, .3, 5)], (0, 0, 1), (0, 1, 0), .03, .06, tint=DARK)
Z.at = T(0, Y, 2.3); cut([(-.028, -.03), (.028, -.03), (.028, .13), (.02, .145), (-.02, .145), (-.028, .13)], .05, Matrix(), 'varnish', DARK, .006, 1); Z.at = Matrix(); Z.rod((-.075, Y + .085, 2.3), (.075, Y + .085, 2.3), .009, hexc(IRON), 'boat', 8, grain='iron')
rope([(math.cos(a) * (.043 + .002 * (a % 2)), Y + .03 + .0095 * a / 2 / pi * 1.05, 2.3 + math.sin(a) * .041) for a in np.linspace(0, 6 * pi, 48)], .008)
for s in (-1, 1): x = section(.02)[0]; cut([(0, 0), (.24, 0), (.2, .03), (.07, .07), (.03, .2), (0, .24)], .03, T(s * (x - .04), section(.02)[1] - .035, -2.475) @ Matrix(((-s, 0, 0, 0), (0, 0, 1, 0), (0, 1, 0, 0), (0, 0, 0, 1))), 'varnish', VARN, .005)
# iron on her: where the ropes of the mast end, rings at bow and stern, two pairs of oarlocks
for s in (-1, 1):
    u = .78 / LONG + .5; a = skin(u, 1, s); bar([on(u, v, s, .012) for v in (.905, .95)] + [a + np.array([s * .05, -.02, 0]), a + np.array([s * .052, .06, 0])], (0, 0, 1), [out(u, .8, s)] * 2 + [np.array([s, 0, 0])] * 2, .03, .006, 'iron', IRON, .002)
    for z in (-.42,): u = z / LONG + .5; q = skin(u, 1, s) + np.array([-s * .004, .016, 0]); block(*(q + np.array([0, .006, 0])), .06, .014, .15, 'varnish', DARK); Z.tube([(q[0], q[1] + y, q[2] + x) for x, y in [(0, .0), (0, .035), (-.02, .05), (-.036, .075), (-.036, .11)]], .007, hexc('#6C6A66'), 'boat'); Z.tube([(q[0], q[1] + .035, q[2]), (q[0], q[1] + .05, q[2] + .02), (q[0], q[1] + .075, q[2] + .036), (q[0], q[1] + .11, q[2] + .036)], .007, hexc('#6C6A66'), 'boat')
def ring(x, y, z, r=.028, tilt=0.): Z.tube([(x + r * math.cos(a), y + r * math.sin(a) * math.cos(tilt), z + r * math.sin(a) * math.sin(tilt)) for a in np.linspace(0, 2 * pi, 15)], .005, hexc('#77736C'), 'boat')
# the foot of the mast, and the iron that holds it at the thwart
block(0, .15, .8, .26, .1, .3, 'varnish', DARK); disc(0, .443, .8, [(.064, 0), (.085, 0), (.085, .012), (.064, .012)], 'iron', IRON, 18)
for x in (-1, 1): disc(x * .1, .443, .8, [(.012, 0), (.01, .008), (0, .009)], 'iron', IRON, 6); block(x * .1, .448, .8, .06, .008, .03, 'iron', IRON, .001)
# the lantern on its bent iron
LX, LZ, LY = .4, -2.3, 1.45; Z.tube(bend([(LX + .16, .62, LZ - .17), (LX + .16, .8, LZ - .17), (LX + .155, 1.2, LZ - .16), (LX + .13, 1.6, LZ - .13), (LX + .05, 1.73, LZ - .04), (LX, 1.7, LZ)], 16), .011, hexc('#66635E'), 'boat', 6)
for y in (.64, .74): block(LX + .16, y, LZ - .178, .05, .02, .04, 'iron', IRON, .002)
disc(LX, LY, LZ, [(0, 0), (.055, 0), (.058, .012), (.05, .03), (.036, .036), (.036, .044)], 'iron', '#D9A85C', 14, gloss=.7); disc(LX, LY + .04, LZ, [(.036, 0), (.046, .035), (.046, .075), (.034, .115)], 'canvas', '#FFD890', 12, gloss=.25); disc(LX, LY + .15, LZ, [(.036, 0), (.056, .002), (.052, .016), (.028, .034), (.026, .05), (.012, .058), (0, .06)], 'iron', '#D9A85C', 14, gloss=.7)
for i in range(4): a = i * pi / 2 + .4; Z.tube([(LX + math.cos(a) * r, LY + y, LZ + math.sin(a) * r) for r, y in ((.052, .02), (.056, .06), (.056, .11), (.05, .155))], .0028, hexc('#B08A45'), 'boat', 4)
Z.tube([(LX + .03 * math.cos(a), LY + .205 + .04 * math.sin(a), LZ) for a in np.linspace(0, pi, 9)], .0035, hexc('#77736C'), 'boat', 4)

# ---- the place in her side: sound, torn by a rock, sawn clean
part('whole'); [board(b, -1, MID) for b in BOARDS if .33 <= b[0] < .9]; rib(.6, -1)
def bite(b, sawn):
    """How far a board is gone, as an outline (u, v)."""
    a, c, _ = b; r = random.Random(int(a * 1000) + 7); lo = a - .02
    if a < .4: lo = .41 if sawn else .415
    if sawn: return [(.6 - .052, lo), (.6 + .052, lo), (.6 + .052, c + .02), (.6 - .052, c + .02)]
    m = (max(lo, a) + c) / 2; half = .053 * math.sqrt(max(.2, 1 - ((m - .66) / .33) ** 2)); end = lambda t: [(.6 + t * (half + (r.uniform(-.004, .011) if i % 2 else r.uniform(-.026, -.002))), lo + (c + .02 - lo) * q) for i, q in enumerate([0, *sorted(r.uniform(.12, .88) for _ in range(r.choice((3, 4, 5)))), 1])]; L, Q = end(-1), end(1)
    if a < .4: return [(.572, c + .02), (.578, .43), (.589, .425), (.6, .405), (.611, .43), (.623, .42), (.63, c + .02)][::-1]
    return L[::-1] + Q
def solid(b, us, nv=4):
    """A piece of a board as a closed body of Blender: material 0 outside, 1 inside, 2 sawn or broken wood."""
    v0, v1, _ = b; vs = np.linspace(v0, v1, nv + 1); bm = bmesh.new(); G = [[[bm.verts.new(on(u, v, -1, lap(b, v) - THICK * k)) for v in vs] for u in us] for k in (0, 1)]; n, m = len(us), nv + 1
    def f(q, i): bm.faces.new(q).material_index = i
    for i in range(n - 1):
        for j in range(m - 1): f([G[0][i][j], G[0][i + 1][j], G[0][i + 1][j + 1], G[0][i][j + 1]], 0); f([G[1][i][j], G[1][i][j + 1], G[1][i + 1][j + 1], G[1][i + 1][j]], 1)
        for j in (0, m - 1): f([G[0][i][j], G[1][i][j], G[1][i + 1][j], G[0][i + 1][j]], 0)
    for i in (0, n - 1):
        for j in range(m - 1): f([G[0][i][j], G[0][i][j + 1], G[1][i][j + 1], G[1][i][j]], 2)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:]); return bm
def broken(b, sawn):
    a, c, g = b; body = solid(b, np.linspace(*HOLE, 33)); ol = bite(b, sawn); tool = bmesh.new(); A, B = ([tool.verts.new(on(u, min(v, 1), -1, o) + (np.array([0, (v - 1) * .8, 0]) if v > 1 else 0)) for u, v in ol] for o in (.09, -.09)); n = len(ol)
    tool.faces.new(A); tool.faces.new(B[::-1]); [tool.faces.new([A[i], B[i], B[(i + 1) % n], A[(i + 1) % n]]) for i in range(n)]; bmesh.ops.triangulate(tool, faces=tool.faces[:]); bmesh.ops.recalc_face_normals(tool, faces=tool.faces[:])
    obs = []
    for bm, name in ((body, 'body'), (tool, 'tool')): me = bpy.data.meshes.new(name); bm.to_mesh(me); [me.materials.append(bpy.data.materials.get(f'm{i}') or bpy.data.materials.new(f'm{i}')) for i in ((0, 1, 2) if name == 'body' else (2,))]; o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); obs.append(o); bm.free()
    md = obs[0].modifiers.new('cut', 'BOOLEAN'); md.operation = 'DIFFERENCE'; md.solver = 'EXACT'; md.object = obs[1]; md.material_mode = 'TRANSFER'; dg = bpy.context.evaluated_depsgraph_get(); me = obs[0].evaluated_get(dg).to_mesh(); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.triangulate(bm, faces=bm.faces[:]); bm.normal_update(); names = [m.name if m else 'm2' for m in obs[0].evaluated_get(dg).data.materials]
    H = {k: ([], [], [], []) for k in 'oir'}; off = a * 5.3
    for f in bm.faces:
        nm = names[f.material_index] if f.material_index < len(names) else 'm2'; k = 'r' if nm == 'm2' else 'i' if nm == 'm1' else 'o'; P, N, U, F = H[k]; q = len(P)
        for v in f.verts:
            p = np.array(v.co); u = p[2] / LONG + .5; vv = level(u, p[1]); m = out(u, min(max(vv, .02), .98), -1); P.append(p); n = np.array(f.normal); N.append(n if k == 'r' or abs(n @ m) < .7 else m * np.sign(n @ m)); U.append(places({'o': g, 'i': 'cream2', 'r': 'raw'}[k], u * LONG, min(1, max(0, (c - vv) / (c - a))) if k != 'r' else .3 + 2 * (p[0] + .8), .15, off + (.5 if k == 'i' else 0)))
        F.append((q, q + 1, q + 2))
    for k, t in (('o', hexc(W)), ('i', hexc('#D9D8C6')), ('r', hexc('#F4DFC0') * (1 if sawn else .85))):
        P, N, U, F = H[k]
        if F: Z.put('boat', P, N, np.array(U), F, t)
    bm.free(); [bpy.data.objects.remove(o) for o in obs]
bpy.ops.wm.read_factory_settings(use_empty=True)
for name, sawn in (('torn', False), ('sawn', True)):
    part(name); [broken(b, sawn) for b in BOARDS if .33 <= b[0] < .9]; rib(.6, -1, .03, .39 if sawn else .43); rib(.6, -1, .915 if sawn else .89, .955)
    if sawn: continue
    for i in range(9):                                                             # splinters, bent to the inside
        r = random.Random(40 + i); left = i % 2; v = .46 + .05 * i; a = on(.6 + (-1 if left else 1) * r.uniform(.05, .062), v, -1, .002); b = on(.6 + (-1 if left else 1) * r.uniform(.012, .035), v + r.uniform(-.03, .03), -1, r.uniform(-.13, .015)); m = (a + b) / 2 + out(.6, v, -1) * .012; bar([a, m, b], (0, 1, 0), np.tile(out(.6, v, -1), (3, 1)), r.uniform(.016, .034), .009, 'raw', tone(.8, 1, '#F0D8B4'), .002, taper=[1, .7, .12])

# ---- mast, stays, boom, sail when it is down
MZ, BREAK, TOP = .8, 1.35, 4.75; rad = lambda y: .058 - .017 * (y / TOP) ** 1.5
for q, c, g in (('new-', '#E8D6B8', 'raw'), ('', VARN, 'varnish')): part(q + 'mast'); ys = np.linspace(BREAK, TOP, 12); Z.turn(T(0, 0, MZ), [(rad(y), y) for y in ys] + [(.0, TOP + .001)], hexc(c), 'boat', 16, grain=g); part(q + 'stump'); ys = np.linspace(.2, BREAK, 6); Z.turn(T(0, 0, MZ), [(rad(y), y) for y in ys], hexc(c), 'boat', 16, grain=g)
for i in range(9): a = i * 2.4; r = random.Random(i); k = r.uniform(.008, .036); h = r.uniform(.06, .24); bar([(k * math.cos(a), BREAK - .04, MZ + k * math.sin(a)), (k * math.cos(a) * 1.05, BREAK + h * .5, MZ + k * math.sin(a) * 1.05), (k * math.cos(a) * 1.1, BREAK + h, MZ + k * math.sin(a) * 1.1)], (math.cos(a), 0, math.sin(a)), (-math.sin(a), 0, math.cos(a)), .017, .012, 'raw', tone(.8, 1, '#F0D8B4'), .002, taper=[1, .7, .1])
part('mast'); disc(0, BREAK - .003, MZ, [(0, -.02), (.04, 0), (rad(BREAK), .004)], 'raw', '#F0D8B4', 14)
for y, w in ((1.62, .03), (4.46, .045), (4.62, .03)): disc(0, y, MZ, [(rad(y), 0), (rad(y) + .005, .002), (rad(y) + .005, w), (rad(y), w + .002)], 'iron', IRON, 18)
part('rig'); disc(0, TOP, MZ, [(.03, -.004), (.05, 0), (.055, .014), (.04, .032), (0, .042)], 'varnish', DARK, 14)
def pulley(x, y, z, s=1., tilt=0.): cut([(math.cos(a) * .022 * s, math.sin(a) * .036 * s) for a in np.linspace(0, 2 * pi, 13)[:-1]], .024 * s, T(x, y, z, tilt), 'varnish', DARK, .005 * s, 1); Z.tube([(x, y - .04 * s, z), (x + .026 * s, y, z), (x, y + .045 * s, z), (x - .026 * s, y, z), (x, y - .04 * s, z)], .0035 * s, hexc('#77736C'), 'boat', 4)
for s in (-1, 1):                                                                  # shrouds: they end in two wooden eyes with a thin rope between them
    a, b = np.array([s * .038, 4.47, MZ]), np.array([s * (skin(.656, 1, 1)[0] + .05), .69, .78]); a[0] = s * .04; e = b + (a - b) * .105; rope(a + (e - a) * np.linspace(0, 1, 8)[:, None], .0085, '#8E8068'); d = (a - b) / np.linalg.norm(a - b); M = Matrix(Vector((0, 1, 0)).rotation_difference(Vector((1, 0, 0))).to_matrix()).to_4x4()
    for k in (.012, .094): q = b + (a - b) * k; disc(*q, [(0, -.012), (.02, -.012), (.031, -.006), (.026, 0), (.031, .006), (.02, .012), (0, .012)], 'varnish', DARK, 12, M)
    for x in (-.012, 0, .012): rope([b + (a - b) * k + np.array([0, 0, x]) for k in (.016, .055, .09)], .003, '#B8A67E', 4)
    rope(e + d * .02 + (np.array([[math.cos(q) * .012, q * .004, math.sin(q) * .012] for q in np.linspace(0, 26, 60)])), .0035, '#6E6248', 4)
f0, f1 = np.array([0, 4.52, MZ + .04]), np.array([0, 1.0, 2.5]); rope(f0 + (f1 - f0) * np.linspace(0, 1, 8)[:, None], .0085, '#8E8068'); disc(0, .985, 2.5, [(0, -.018), (.016, -.012), (.016, .012), (0, .018)], 'iron', IRON, 10)
B0, SPLIT = np.array([0, 4.52, MZ - .04]), np.array([0, 1.62, -1.86]); rope(B0 + (SPLIT - B0) * np.linspace(0, 1, 8)[:, None], .0085, '#8E8068'); ring(*SPLIT, .02)
for s in (-1, 1): q = np.array([s * .52, .77, -2.47]); rope(SPLIT + (q - SPLIT) * np.linspace(0, 1, 5)[:, None], .0075, '#8E8068'); ring(*(q + np.array([0, .0, 0])), .018)
pulley(.0, 4.36, MZ - .075); pulley(0, 4.3, MZ + .08)
for x, z, y0 in ((.05, MZ - .03, 1.45), (.062, MZ - .01, 1.45), (-.055, MZ + .02, 1.45)): rope([(x, y0, z), (x * 1.15, 2.4, z), (x * .9, 3.4, z), (0, 4.32, MZ + (.07 if x < 0 else -.07))], .0055, '#D9CBA8', 4)
for s in (-1, 1): keep = Z.at; Z.at = T(s * .062, 1.5, MZ); block(0, 0, 0, .02, .16, .02, 'varnish', DARK, .006); Z.at = keep; rope([(s * (.062 + .016 * math.cos(a * .5) ** 2), 1.5 + .05 * math.sin(a), MZ + .018 * math.cos(a)) for a in np.linspace(0, 8 * pi, 60)], .0055, '#D9CBA8', 4)
def loop(s): rope(bend([(s * .075, 1.52, MZ), (s * .1, 1.42, MZ + .02), (s * .095, 1.2, MZ + .04), (s * .085, 1.05, MZ + .01), (s * .078, 1.2, MZ - .03), (s * .08, 1.45, MZ - .01)], 26), .0055, '#D9CBA8', 4)
[loop(s) for s in (1, -1)]; Z.at = T(.004, .02, .006); [loop(s) for s in (1, -1)]; Z.at = Matrix()

part('boom'); BZ, BY = .75, 1.0; Z.rod((0, BY, BZ - .05), (0, BY, BZ - 2.75), .036, hexc(VARN), 'boat', 14, r2=.027, grain='varnish')
for s in (-1, 1): cut([(.13, -.03), (.06, -.036), (-.03, -.034), (-.2, -.02), (-.2, .02), (-.03, .034), (.06, .036), (.13, .03)], .022, T(s * .052, BY, BZ - .02) @ Matrix(((0, 0, 1, 0), (0, 1, 0, 0), (1, 0, 0, 0), (0, 0, 0, 1))), 'varnish', DARK, .006)
for z, r in ((-.2, .036), (-2.0, .031), (-2.7, .028)): disc(0, BY, BZ + z, [(r, -.012), (r + .005, -.01), (r + .005, .01), (r, .012)], 'iron', IRON, 14, T(rx=pi / 2))
pulley(0, BY - .075, BZ - 2.0, 1.1); Z.tube([(0, BY - .03, BZ - 2.0), (0, BY - .045, BZ - 2.0)], .006, hexc('#77736C'), 'boat', 4); rope([(math.cos(a) * .034, BY + math.sin(a) * .034, BZ - 2.62 - a * .003) for a in np.linspace(0, 8 * pi, 40)], .0055, '#D9CBA8', 4)
part('hoops')
for y in (1.35, 1.75, 2.15, 2.55, 2.95, 3.35, 3.75, 4.12): r = rad(y) + .014; keep = Z.at; Z.at = T(0, y, MZ - .008, 0, .16); disc(0, 0, 0, [(r, -.011), (r + .006, -.011), (r + .006, .011), (r, .011), (r, -.011)], 'varnish', DARK, 18); Z.at = keep; rope([(0, y - .012, MZ - .008 - r - .006), (0, y, MZ - .008 - r - .018), (0, y + .01, MZ - .115)], .004, '#D9CBA8', 4)
for i in range(9): z = BZ - .3 - i * .27; rope([(math.cos(a) * .038, BY + .02 + math.sin(a) * .048, z - .01 * math.sin(a * .5)) for a in np.linspace(0, 2 * pi, 12)], .0045, '#D9CBA8', 4)
part('roll'); TIES = [-.32, -.78, -1.24, -1.7, -2.16]
def fat(z): d = min(abs(z - t) for t in TIES); return (.105 + .035 * min(1, d / .2) ** .8) * (1 - .35 * max(0, (-z - 1.9) / .7)) * min(1, .45 + (-z) / .16)
n = 54; k = 26; P = np.zeros((n, k, 3))
for i, z in enumerate(np.linspace(-.05, -2.58, n)):
    r = fat(z); pinch = min(1, min(abs(z - t) for t in TIES) / .14)
    for j in range(k): a = 2 * pi * j / (k - 1); w = 1 + pinch * (.10 * math.sin(3 * a + z * 5) + .07 * math.sin(5 * a - z * 9 + 1) + .05 * math.sin(9 * a + z * 14)); P[i, j] = (math.cos(a) * r * w * 1.05, BY + .085 + math.sin(a) * r * w * .92 - .018 * pinch, BZ + z)
P[0, :] = P[0].mean(0); P[-1, :] = P[-1].mean(0); du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(du, dv); N *= np.sign(((P - P.mean(1, keepdims=True)) * N).sum(2, keepdims=True)); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; N[0], N[-1] = (0, 0, 1), (0, 0, -1); net(P, 'canvas', '#F4EDDD', .28, .1, False, N)
for t in TIES:
    r = .108 * (1 - .35 * max(0, (-t - 1.9) / .7)); [rope([(math.cos(a) * r * 1.08, BY + .06 + math.sin(a) * r * 1.22, BZ + t + .012 * q + .004 * math.sin(3 * a)) for a in np.linspace(0, 2 * pi, 22)], .006, '#C9B58A', 5) for q in (-1, 1)]; rope([(r * .7, BY + .13, BZ + t), (r * 1.1, BY + .1, BZ + t + .02), (r * 1.25, BY + .0, BZ + t + .03)], .005, '#C9B58A', 4)

# ---- rudder and tiller turn together around the irons at the stern (z = -2.55)
part('tiller'); RZ = -2.55
cut([(-.02, .93), (-.12, .93), (-.14, .8), (-.12, .5), (-.18, .2), (-.33, -.05), (-.36, -.3), (-.3, -.42), (-.16, -.46), (-.02, -.42)], .036, side_view(0) @ T(RZ, 0, 0), 'varnish', DARK, .009, 1)
for y in (.66, .1): cut([(.02, -.016), (.02, .016), (-.2, .012), (-.21, 0), (-.2, -.012)], .046, side_view(0) @ T(RZ, y, 0), 'iron', IRON, .002); Z.rod((0, y - .05, RZ + .012), (0, y + .04, RZ + .012), .009, hexc(IRON), 'boat', 8, grain='iron')
for s in (-1, 1): cut([(.06, -.03), (.06, .03), (-.13, .03), (-.13, -.03)], .014, side_view(s * .026) @ T(RZ, .88, 0), 'varnish', DARK, .004)
p = bend([(0, .885, RZ - .1), (0, .885, RZ + .1), (0, .87, RZ + .5), (0, .845, RZ + .9), (0, .86, RZ + 1.22)], 14); bar(p, (1, 0, 0), (0, 1, 0), .042, .036, 'varnish', VARN, .012, taper=np.linspace(1.05, .72, 14))
disc(0, .862, RZ + 1.22, [(0, -.03), (.018, -.026), (.022, 0), (.018, .026), (0, .03)], 'varnish', DARK, 12, T(rx=pi / 2)); Z.rod((-.045, .885, RZ - .04), (.045, .885, RZ - .04), .007, hexc(IRON), 'boat', 8, grain='iron')

# ---- what lies in her
part('gear')
def oar(a, b, turn):
    a, b = Vector(a), Vector(b); d = b - a; L = d.length; q = Vector((1, 0, 0)).rotation_difference(d).to_matrix().to_4x4(); keep = Z.at; Z.at = keep @ Matrix.Translation(a) @ q @ Matrix.Rotation(turn, 4, 'X'); Z.rod((.14, 0, 0), (L - .6, 0, 0), .021, hexc(VARN), 'boat', 10, r2=.018, grain='varnish'); Z.rod((0, 0, 0), (.15, 0, 0), .015, hexc('#E2D2BC'), 'boat', 10, grain='raw')
    disc(.7, 0, 0, [(.021, -.07), (.026, -.066), (.026, .066), (.021, .07)], 'tar', '#8A6A50', 10, T(rz=-pi / 2)); cut([(L - .64, -.016), (L - .5, -.045), (L - .3, -.066), (L - .02, -.06), (L, -.045), (L, .045), (L - .02, .06), (L - .3, .066), (L - .5, .045), (L - .64, .016)], .016, Matrix(), 'varnish', VARN, .005); cut([(L - .13, -.0665), (L - .015, -.0625), (L - .015, .0625), (L - .13, .0665)], .0175, Matrix(), 'red', W, 0); Z.at = keep
oar((.6, .475, -.55), (.29, .49, 1.66), .05); oar((.675, .475, -.6), (.36, .52, 1.6), -.06)
def box(x, y, z, w, h, d, ry):
    keep = Z.at; Z.at = keep @ T(x, y, z, ry)
    for s in (-1, 1):
        for k in range(3): q = h / 3; block(0, (k + .5) * q, s * d / 2, w, q - .006, .014, 'old', tone(.9, 1.1, '#E8D8BC'), .003); block(s * w / 2, (k + .5) * q, 0, .014, q - .006, d - .016, 'old', tone(.9, 1.1, '#E8D8BC'), .003)
        for t in (-1, 1): block(s * (w / 2 - .02), h / 2, t * (d / 2 - .02), .03, h, .02, 'old', '#C8B898', .003)
    block(0, .01, 0, w, .012, d, 'old', '#B8A888', .002); Z.at = keep
box(.18, FLOOR, 1.07, .3, .24, .25, .1)
for i, (x, z, c) in enumerate(((.1, 1.02, '#8C9A62'), (.22, 1.03, '#C7B27A'), (.16, 1.13, '#7F8C8E'))): disc(x, FLOOR + .015, z, [(0, 0), (.035, 0), (.037, .1), (.03, .17), (.014, .2), (.014, .235), (0, .236)] if i < 2 else [(0, 0), (.05, 0), (.05, .15), (.046, .152), (0, .153)], 'canvas' if i < 2 else 'iron', c, 12, gloss=.3)
def heap(x, z, rx, rz, hgt):
    k = 22; n = 26; P = np.zeros((n, k, 3))
    for i in range(n):
        for j in range(k): a = 2 * pi * j / (k - 1); r = i / (n - 1); e = 1 + .13 * math.sin(3 * a + 1) + .07 * math.sin(7 * a); q = np.array([math.cos(a) * r * e, 0, math.sin(a) * r * e]); y = hgt * (1 - r ** 2.4) * (1 + .22 * math.sin(4 * a + 6 * r) + .12 * math.sin(9 * a - 11 * r)); P[i, j] = (x + q[0] * rx, FLOOR - .004 + max(0, y), z + q[2] * rz)
    a0, a1 = STRIPS['net']; du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); N = np.cross(dv, du); N /= np.linalg.norm(N, axis=2, keepdims=True) + 1e-9; N *= np.sign(N[..., 1:2] + 1e-9); U = [(j / (k - 1) * 1.0 / WIDE * 1.3, a0 + (a1 - a0) * (.05 + .9 * abs(((i / 6) % 2) - 1))) for i in range(n) for j in range(k)]; F = []
    for i in range(n - 1):
        for j in range(k - 1): q = i * k + j; F += [(q, q + k + 1, q + k), (q, q + 1, q + k + 1)]
    Z.put('boat', P.reshape(-1, 3), N.reshape(-1, 3), U, F, hexc('#E8E4D4'))
    for i in range(9): a = i * 2.2; r = .35 + .5 * R.random(); q = (x + math.cos(a) * rx * r, FLOOR + hgt * (1 - r ** 2.4) + .015, z + math.sin(a) * rz * r); disc(*q, [(.008, -.016), (.03, -.013), (.034, 0), (.03, .013), (.008, .016)], 'raw', '#C08E62', 10, T(0, 0, 0, a, R.uniform(-.9, .9), R.uniform(-.6, .6)))
    rope(bend([(x + math.cos(a) * rx * (.3 + .6 * abs(math.sin(a * 1.7))), FLOOR + .03 + hgt * (1 - (.3 + .6 * abs(math.sin(a * 1.7))) ** 2.4), z + math.sin(a) * rz * (.3 + .6 * abs(math.sin(a * 1.7)))) for a in np.linspace(0, 9, 12)], 60), .006, '#C9B58A', 4)
heap(-.27, .46, .2, .17, .16)
# a bucket of zinc with a rope, the coil of the long rope, the anchor against the deck, a wooden scoop
BX, BZZ = .4, -.42; Z.at = T(BX, FLOOR, BZZ, .5); disc(0, 0, 0, [(0, .004), (.092, 0), (.096, .006), (.128, .23), (.135, .235), (.131, .243), (.124, .238), (.092, .014), (0, .013)], 'iron', '#E8EEF0', 22, gloss=.7)
for y in (.075, .165): disc(0, y, 0, [(.0965 + y * .137, -.005), (.101 + y * .137, 0), (.0965 + y * .137, .005)], 'iron', '#C8CED0', 22, gloss=.7)
Z.tube([(math.cos(a) * .13, .235 - .115 * math.sin(a) * .55, .02 + math.sin(a) * .118) for a in np.linspace(0, pi, 13)], .0045, hexc('#77736C'), 'boat', 5); Z.at = Matrix()
CX, CZ = -.2, 1.12; rope([(CX + (.155 - .02 * ((i // 30) % 2) + .006 * math.sin(i * 1.1)) * math.cos(i * 2 * pi / 30), FLOOR + .012 + .017 * (i // 60) + .0003 * (i % 60), CZ + (.155 - .02 * ((i // 30) % 2) + .006 * math.cos(i * .9)) * math.sin(i * 2 * pi / 30)) for i in range(240)], .0105)
rope(bend([(CX + .15, FLOOR + .07, CZ), (CX + .1, FLOOR + .08, CZ + .14), (CX - .02, FLOOR + .05, CZ + .2), (CX + .1, FLOOR + .02, CZ + .34), (-.06, FLOOR + .012, 1.78)], 24), .0105)
Z.at = T(.27, FLOOR + .03, .22, .12, pi / 2)
Z.rod((0, -.02, 0), (0, .42, 0), .013, hexc('#8E8A84'), 'boat', 8, grain='iron'); Z.rod((.024, .14, 0), (.024, .4, 0), .009, hexc('#8E8A84'), 'boat', 8, grain='iron'); Z.tube(bend([(-.15, .09, 0), (-.11, .015, 0), (0, -.025, 0), (.11, .015, 0), (.15, .09, 0)], 13), .013, hexc('#8E8A84'), 'boat', 7)
for s in (-1, 1): cut([(-.035, -.03), (.035, -.03), (.0, .055)], .012, T(s * .152, .095, 0, pi / 2) @ Matrix.Rotation(-s * .3, 4, 'X'), 'iron', '#B8B4AE', .002, 1)
Z.tube([(.028 * math.cos(a), .445 + .028 * math.sin(a), 0) for a in np.linspace(0, 2 * pi, 13)], .005, hexc('#77736C'), 'boat', 5); Z.at = Matrix()
part('moored')
for s in (-1, 1):
    for z in (-1.05, 1.35):
        if s < 0 and z > 0: z = 1.5
        u = z / LONG + .5; q = skin(u, 1, s) + np.array([s * .052, 0, 0]); w = on(u, .72, s, .0); x = max(abs(q[0]), abs(w[0])) + .045; rope([(q[0] - s * .1, q[1] + .02, z), (q[0], q[1] + .024, z), (s * x, q[1] - .08, z)], .007, '#C9B58A'); disc(s * x, q[1] - .4, z, [(0, 0), (.03, .008), (.052, .05), (.056, .16), (.052, .27), (.03, .31), (.012, .33)], 'rope', '#C4B48C', 14)
        for k in range(9): rope([(s * x + math.cos(a) * .0545, q[1] - .355 + k * .026 + .006 * math.sin(a), z + math.sin(a) * .0545) for a in np.linspace(0, 2 * pi, 13)], .0125, '#B8A67E', 4)
sheet0, sheet1 = np.array([0, BY - .11, BZ - 2.0]), np.array([-.3, .8, -2.46]); [rope([sheet0 + np.array([o, 0, 0]), sheet1 + np.array([o, .03, 0])], .0065, '#D9CBA8') for o in (-.012, .012)]; pulley(*(sheet1 + np.array([0, .01, 0])), 1.0, .4)
rope(bend([sheet1 + np.array([0, .02, .02]), (-.32, .78, -2.35), (-.42, .5, -2.2), (-.4, .16, -2.1), (-.3, FLOOR + .01, -2.02), (-.18, FLOOR + .01, -2.1), (-.25, FLOOR + .012, -2.22), (-.4, FLOOR + .012, -2.16), (-.42, FLOOR + .02, -2.0), (-.28, FLOOR + .025, -1.93), (-.14, FLOOR + .02, -2.02)], 50), .0065, '#D9CBA8')

# ---- on the beach
part('pole'); Z.turn(T(0, .2, MZ), [(.062 - .014 * k, 4.6 * k) for k in np.linspace(0, 1, 9)] + [(0, 4.602)], hexc('#F2E2C8'), 'boat', 14, grain='raw'); disc(0, 4.58, MZ, [(.048, 0), (.056, .004), (.056, .05), (.048, .054)], 'varnish', DARK, 16)
SIZES = dict(narrow=(90, 34), small=(56, 42), right=(66, 50)); HU, HV = .6, .66
def bent(w, h, o0, o1, tint=W):
    """Boards that are bent over the hole. In reality they are straight; their nails pull them in."""
    n = 2 if h > 40 else 1
    for k in range(n):
        us = np.linspace(HU - w / 1000, HU + w / 1000, 13); a, b = HV - h / 152 + h / 76 * k / n + .004, HV - h / 152 + h / 76 * (k + 1) / n - .004; vs = np.clip(np.linspace(b, a, 6), 0, .985); t = tone(.96, 1.05, '#FFF6E6'); off = k * .37 + w; G = lambda o: np.array([[on(u, v, -1, o) for v in vs] for u in us]); N = np.array([[out(u, v, -1) for v in vs] for u in us]); net(G(o1), 'raw', t, h / 100 / n, off, False, N); net(G(o0), 'raw', t * .8, h / 100 / n, off, True, -N)
        A, B = G(o1), G(o0)
        for q in (0, -1): e = np.stack([A[:, q], B[:, q]], 1); d = A[:, q] - A[:, 2 if q == 0 else -3]; d /= np.linalg.norm(d, axis=1, keepdims=True); net(e, 'raw', t * 1.05, .03, off, np.cross(e[1, 0] - e[0, 0], e[0, 1] - e[0, 0]) @ d[0] < 0, np.stack([d, d], 1)); e = np.stack([A[q], B[q]], 1); d = np.tile((0, 0, -1. if q == 0 else 1.), (len(e), 2, 1)); net(e, 'raw', t * .75, .03, off, np.cross(e[1, 0] - e[0, 0], e[0, 1] - e[0, 0]) @ d[0, 0] < 0, d)
for name, (w, h) in SIZES.items():
    part('held-' + name); bent(w, h, .012, .036); part('flat-' + name); n = 2 if h > 40 else 1
    for k in range(n): block(0, 0, (k - (n - 1) / 2) * h / 100 / n, w / 100, .024, h / 100 / n - .006, 'raw', tone(.96, 1.05, '#FFF6E6'), .004)
part('nails'); w, h = SIZES['right']
for i in range(10): a = i / 10 * 2 * pi; u, v = HU + math.cos(a) * w / 500 * .44, HV + math.sin(a) * h / 76 * .42; q = Matrix.Translation(on(u, min(v, .98), -1, .036)) @ Vector((0, 1, 0)).rotation_difference(Vector(out(u, v, -1))).to_matrix().to_4x4(); Z.turn(q, [(.011, 0), (.009, .003), (0, .004)], hexc('#8E8A84'), 'boat', 8, grain='iron')
def tar(u, v, ru, rv, seed):
    """Tar, laid on with an old brush: thick in the middle, with noses that ran down."""
    r = random.Random(seed); n = 26; rr = [.86 + .2 * r.random() for _ in range(n)]; P, N, U = [], [], []; F = []; rings = (0, .55, .85, 1)
    for i, k in enumerate(rings):
        for j in range(n): a = j / n * 2 * pi; down = max(0, -math.sin(a)); q = rr[j] * k * (1 + (down > .5) * .5 * (j % 3 == 0)); uu, vv = u + math.cos(a) * ru * q, min(.99, max(.02, v + math.sin(a) * rv * q)); P.append(on(uu, vv, -1, (.049, .046, .042, .012)[i])); N.append(out(uu, vv, -1) + (0 if i < 2 else (P[-1] - np.array(P[0])) * (4 if i == 2 else 9))); U.append(places('tar', uu * 5, .5 + .4 * math.sin(a) * k, .04))
        if i:
            for j in range(n): a, b = (i - 1) * n + j, (i - 1) * n + (j + 1) % n; F += [(a, b, b + n), (a, b + n, a + n)]
    f = F[n * 2]; p = np.array(P); F = [(a, c, b) for a, b, c in F] if np.cross(p[f[1]] - p[f[0]], p[f[2]] - p[f[0]]) @ N[0] < 0 else F; Z.put('boat', P, N, np.array(U), F, hexc('#FFFFFF'))
for i, (name, u, v) in enumerate((('low-back', .55, .35), ('low-front', .65, .37), ('keel', .4, .33), ('top', .665, .8))): part('tar-' + name); tar(u, v, .017, .06, i)

# ---- the stern of a small blue boat; the break looks to +z
part('half'); PAINT = {'red': '#8A7A68', 'teal': '#4E86B4', 'teal2': '#5790BE', 'cream': '#F2F4F4', 'cream2': '#F2F4F4', 'varnish': '#B4A490'}; r = random.Random(9)
for s in (-1, 1):
    for i, b in enumerate(BOARDS): e = .57 + r.uniform(-.09, .07); us = [q for q in STEPS if q < e - .01] + [e]; g = {'teal': 'cream', 'teal2': 'cream2', 'red': 'old'}.get(b[2], b[2]); board(b, s, us, PAINT[b[2]], grain=g); m = (b[0] + b[1]) / 2; [bar([on(e - .01, m + d, s, 0), on(e + .02, m + d, s, r.uniform(-.02, .03)), on(e + r.uniform(.022, .045), m + d, s, r.uniform(-.03, .04))], (0, 1, 0), np.tile(out(e, m, s), (3, 1)), .035, .012, 'raw', '#C8B498', .002, taper=[1, .7, .1]) for d in (-.034, r.uniform(0, .034))]
    for u in RIBS:
        if u < .52: rib(u, s, tint='#A89884')
    rib(.545, s, .03, .6, '#A89884'); rib(.6, s, .03, .36 if s > 0 else .7, '#A89884'); us = [u for u in E if u < .5]; SD = [level_side(s, u) for u in us]; bar([skin(u, 1, s) + np.array([0, .0, 0]) for u in us], SD, (0, 1, 0), .09, .03, tint='#A08E7C')
for a, c, g in BOARDS: vs = np.linspace(c, max(a, .001), 4); gg = {'teal': 'cream', 'teal2': 'cream2', 'red': 'old'}.get(g, g); [net([[bk(k, v, o) for v in vs] for k in np.linspace(-1, 1, 9)], gg, hexc(PAINT[g]) * t, .15, None, o < 0, np.tile((0, 0, -1. if o > 0 else 1.), (9, 4, 1))) for o, t in ((.012, 1), (-.02, .8))]
bar([p for p in K if p[2] < .6], (1, 0, 0), (0, 1, 0), .06, .07, 'old', '#A09080'); thwart(-1.55, .425, .34, 2, 'old', '#B8A890'); thwart(-.3, .425, .3, 1, 'old', '#B8A890')
for i, (a, b) in enumerate(zip(XS[1:-2], XS[2:-1])): e = r.uniform(-.2, .75); cut([(a + .004, -2.0), (b - .004, -2.0), (b - .004, e), ((a + b) / 2, e + .12), (a + .004, e - .06)], .02, flat(.1), 'old', '#A89A86', .003, 1)
cut([(-.02, .8), (-.14, .8), (-.12, .5), (-.33, -.05), (-.36, -.3), (-.16, -.46), (-.02, -.42)], .036, side_view(0) @ T(-2.55, 0, 0), 'old', '#B0A08C', .008, 1)
Z.rod((.75, .62, -.7), (1.05, .38, 1.75), .055, hexc('#B8A890'), 'boat', 12, r2=.045, grain='old')

def weather(P, N, C, mat, p, ao):
    x, y, z = P.T; n = rnd3(P, 2.1) + .5 * rnd3(P, 6.5, 3); fine = rnd3(P, 14, 5); up = np.clip(N[:, 1], 0, 1); outside = N[:, 0] * x > 0
    C[:, :3] *= (1 + .05 * n + .025 * fine)[:, None]
    if p in ('hull', 'whole', 'torn', 'sawn', 'half'):
        hw_ = np.abs(x) > .2; line = np.exp(-((y - .05 - .02 * n) / .045) ** 2) * outside * hw_; C[:, :3] += (line * .10)[:, None] * hexc('#CFCBB8')                              # salt where the water ends
        slime = np.clip(1 - (y + .02 - .03 * n) / .06, 0, 1) * outside * hw_ * .4; C[:, :3] = C[:, :3] * (1 - slime[:, None]) + slime[:, None] * hexc('#5E6B40') * (.4 + C[:, 1:2])
        inside = ~outside & (y < .5); wet = np.clip(1 - (y + .02 * n) / .12, 0, 1) * inside; C[:, :3] *= (1 - .5 * wet)[:, None]; C[:, 3] *= 1 - .5 * wet
    if p == 'hull': tread = np.exp(-((x - .1 * np.sin(z * 2)) / .3) ** 2) * (np.abs(y - .113) < .012) * up; C[:, :3] *= (1 + .16 * tread)[:, None]; seat = np.exp(-(x / .45) ** 2) * (np.abs(y - .445) < .012) * up; C[:, :3] *= (1 + .16 * seat)[:, None]; C[:, 3] *= 1 - .3 * seat
    if p == 'half': grey = C[:, :3].mean(1, keepdims=True); C[:, :3] = C[:, :3] * .7 + .3 * grey; g = np.clip((n - .2) * .7, 0, .5)[:, None]; C[:, :3] = C[:, :3] * (1 - g) + g * hexc('#66703E') * .8
    if p == 'tiller': C[:, 3] *= np.where(z > -1.9, .6, 1); s = np.clip(1 - (y + .05) / .12, 0, 1); C[:, :3] *= (1 - .35 * s)[:, None]
HULL = ('hull', 'whole', 'stump'); with_ = lambda mine, more: (lambda p: p in mine, lambda p: p in mine or p in more)
VIEWS = (with_(HULL, ()), with_(('gear',), HULL), with_(('moored',), HULL), with_(('torn',), ('hull',)), with_(('sawn',), ('hull',)), with_(('mast', 'rig', 'boom', 'hoops'), ()), with_(('new-mast',), ('rig',)), with_(('new-stump',), ('hull', 'whole')), with_(('roll',), ('boom',)), with_(('tiller',), HULL), with_(('held-right', 'nails'), HULL), with_(('held-small',), HULL), with_(('held-narrow',), HULL), with_(tuple('tar-' + q for q in ('low-back', 'low-front', 'keel', 'top')), HULL), *(with_((q,), ()) for q in ('pole', 'half', 'flat-narrow', 'flat-small', 'flat-right')))
Z.finish('boat', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.68, reach=.35, ground=False, samples=32, views=VIEWS)
