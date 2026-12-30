"""Things that stand around in more than one building: crates, tins, ropes, logs, barrels, balusters."""
from zone import *
STEEL, RUST, BRASS, OAK = hexc('#8F989B'), hexc('#7A4A30'), hexc('#B08A45'), hexc('#D2B48A')
def tone(lo=.78, hi=1.08, c='#E9DCC2'): return hexc(c) * R.uniform(lo, hi) ** 2.2 * np.array([1, R.uniform(.96, 1.03), R.uniform(.92, 1.04)])
def crate(Z, x, y, z, w, h, d, ry, c):
    keep = Z.at; Z.at = T(x, y, z, ry)
    for s in (-1, 1):
        for k in range(3): q = h / 3; Z.box('wood', -w / 2, k * q + .004, s * d / 2 - .01, w / 2, (k + 1) * q - .006, s * d / 2 + .01, tint=tone(.75, 1, c), bevel=.004); Z.box('wood', s * w / 2 - .01, k * q + .004, -d / 2 + .012, s * w / 2 + .01, (k + 1) * q - .006, d / 2 - .012, tint=tone(.75, 1, c), bevel=.004)
        for t in (-1, 1): Z.block('wood', s * (w / 2 - .035), 0, t * (d / 2 - .02), .05, h + .004, .025, tint=c, grain='dark', bevel=.004)
    Z.box('wood', -w / 2, .01, -d / 2, w / 2, .03, d / 2, tint=c, bevel=.004); Z.at = keep
def tin(Z, x, y, z, r, h, c, lid=True): Z.turn(T(x, y, z, R.random() * 6), [(0, 0), (r, 0), (r, .006), (r * .97, .01), (r * .97, h - .012), (r * 1.02, h - .008), (r * 1.02, h), (0, h)] if lid else [(0, .01), (r, 0), (r, h), (r * .94, h), (r * .9, .02), (0, .02)], hexc(c), n=14, smooth=False, gloss=.65)
def coil(Z, M, r, n, c, t=.014):
    pts = [M @ Vector(((r + .012 * math.sin(i * .9)) * math.cos(i * .42), .012 * i * .42 / 2 / pi * 2 + .004 * math.sin(i * 1.7), (r + .012 * math.cos(i * .7)) * math.sin(i * .42))) for i in range(int(n * 15))]; Z.tube(pts, t, hexc(c), n=5)
def log(Z, a, b, r): c = hexc(R.choice(['#7A6550', '#6C5946', '#85705A'])); Z.rod(a, b, r, c * 1.3, 'wood', 7, r2=r * R.uniform(.85, 1)); d = Vector(b) - Vector(a); q = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); Z.turn(Matrix.Translation(Vector(b) + d.normalized() * .002) @ q, [(r * .92, 0), (0, .001)], hexc('#D8B98A') * R.uniform(.8, 1.1), 'plaster', 7)
def barrel(Z, x, y, z, h, r, c, water=None):
    """A barrel on its end; `water` = how high it is filled (a part of its height)."""
    M = T(x, y, z, R.random() * 6); k = h / .86; prof = [(0, .02), (r * .86, 0), (r, .2 * k), (r * 1.07, .42 * k), (r, .66 * k), (r * .88, .86 * k), (r * .8, .86 * k), (r * .9, .66 * k), (r * .93, .5 * k)] if water else [(0, .0), (r * .86, 0), (r, .2 * k), (r * 1.07, .42 * k), (r, .66 * k), (r * .88, .86 * k), (r * .8, .86 * k), (r * .8, .82 * k), (0, .82 * k)]
    Z.turn(M, prof, hexc(c), 'wood', 16, smooth=False)
    for q, w in ((.14, .97), (.42, 1.085), (.72, .97)): Z.turn(M, [(r * w - .01, q * k - .025), (r * w + .004, q * k - .022), (r * w + .004, q * k + .022), (r * w - .01, q * k + .025)], hexc('#7E746B'), 'wood', 16, grain='iron', smooth=False)
    if water: Z.turn(M, [(r * .92, water * h), (0, water * h + .002)], hexc('#26332F'), n=16, gloss=.12)
def sheet(Z, mat, f, nu, nv, tint, face, keep=None, gloss=1., uv=None):
    """A wall that is bent: f(u, v) = a point for u, v in 0..1; `face(p)` = the way out of it; `keep(u, v)` leaves holes."""
    us, vs = (np.linspace(0, 1, nu + 1) if np.isscalar(nu) else np.asarray(nu)), (np.linspace(0, 1, nv + 1) if np.isscalar(nv) else np.asarray(nv)); P = np.array([[f(u, v) for v in vs] for u in us], float); N = np.array([face(p) for p in P.reshape(-1, 3)], float); S = SPAN[mat]
    a = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P[:, 0], axis=0), axis=1))]); U = np.array([uv(p) if uv else (a[i] / S, -P[i, j][1] / S) for i in range(len(us)) for j, p in enumerate(P[i])]); F = []; w = len(vs)
    for i in range(len(us) - 1):
        for j in range(w - 1):
            if keep and not keep((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2): continue
            q = [i * w + j, (i + 1) * w + j, (i + 1) * w + j + 1, i * w + j + 1]; p = P.reshape(-1, 3)[q]
            if np.cross(p[1] - p[0], p[2] - p[0]) @ N[q[0]] < 0: q = q[::-1]
            F += [(q[0], q[1], q[2]), (q[0], q[2], q[3])]
    Z.put(mat, P.reshape(-1, 3), N, U, F, hexc(tint) if isinstance(tint, str) else tint, gloss)
def wall(Z, mat, ax, at, thick, a0, a1, y0, y1, holes=(), tint='#FFFFFF', cell=.5, back=True, sides=False):
    """A straight wall along x or z ('x'/'z') between `at` (its outside) and `at + thick`, with square holes (from, to, foot, head). Every side is one net, so nothing shines through. Without its `back` it is only a skin; `sides` = with the inner sides of its holes."""
    us = sorted({*np.linspace(a0, a1, max(1, math.ceil((a1 - a0) / cell)) + 1).round(4), *(round(q, 4) for h in holes for q in h[:2])}); vs = sorted({*np.linspace(y0, y1, max(1, math.ceil((y1 - y0) / cell)) + 1).round(4), *(round(q, 4) for h in holes for q in h[2:])}); full = lambda u, v: not any(h[0] < u < h[1] and h[2] < v < h[3] for h in holes)
    P = lambda a, y, t: (a, y, at + thick * t) if ax == 'x' else (at + thick * t, y, a); D = lambda a, y, t: np.array(P(a, y, 0)) * 0 + (np.array([a, y, t * np.sign(thick)]) if ax == 'x' else np.array([t * np.sign(thick), y, a]))
    n = lambda q, l: (np.asarray(q, float) - l[0]) / (l[-1] - l[0]); f = lambda t: lambda u, v: P(us[0] + (us[-1] - us[0]) * u, vs[0] + (vs[-1] - vs[0]) * v, t); k = lambda u, v: full(us[0] + (us[-1] - us[0]) * u, vs[0] + (vs[-1] - vs[0]) * v)
    for t in (0, 1) if back else (0,): sheet(Z, mat, f(t), n(us, us), n(vs, vs), tint, lambda p, t=t: D(0, 0, 2 * t - 1), k)
    if not (back or sides): return
    for h in (*holes, *(((a0, a1, y0, y1),) if back else ())):
        s = 1 if h in holes else -1
        for a, q in ((h[0], s), (h[1], -s)): sheet(Z, mat, lambda u, v: P(a, h[2] + (h[3] - h[2]) * v, u), 1, max(1, round((h[3] - h[2]) / cell)), tint, lambda p, q=q: D(q, 0, 0))
        for y, q in ((h[2], s), (h[3], -s)): sheet(Z, mat, lambda u, v: P(h[0] + (h[1] - h[0]) * v, y, u), 1, max(1, round((h[1] - h[0]) / cell)), tint, lambda p, q=q: D(0, q, 0), uv=lambda p: (p[0] / 3, p[2] / 3)) if h in holes else None
