"""The people of the island and everything they wear, sewn around the CC0 bodies of Quaternius' "Universal Base Characters": public/art/people.bin.
Run: python scripts/art/people.py <pack folder> <out folder> [piece ...]   (a Python with bpy 5.3; the pictures come from fabrics.py)
The bodies are drawn as young, soft people instead of fighters. Every garment is cut out of a layer around the body, so it bends with it."""
import sys
from tailor import *
PACK, OUT = sys.argv[1], sys.argv[2]; HEAD, HAND = 1.3, 1.05
BODY = PACK + '/Base Characters/Godot - UE/Superhero_%s_FullBody.gltf'; HAIR = PACK + '/Hairstyles/Origin at 0/glTF (Godot)/%s.gltf'

# ---------------------------------------------------------------- bodies
def rotate(axis, deg): a = math.radians(deg); x, y, z = axis; K = np.array([[0, -z, y], [z, 0, -x], [-y, x, 0]]); return np.eye(3) + math.sin(a) * K + (1 - math.cos(a)) * K @ K
class Who:
    def __init__(s, sex):
        s.sex, s.f = sex, sex == 'f'; ms, s.J = gltf(BODY % ('Female' if s.f else 'Male')); _, _, P, uv, w, F = ms[2]; a, f, ok = weld(P, F); P = P[a]; w = {k: v[a] for k, v in w.items()}
        s.ms = ms; W = carried(w, len(P)); P = s.fingers(P, w); m = Mesh(P, W, f[ok], uv=uv[F[ok]]); s.head_w = W[:, IX['Head']]; s.soft(m); hu = m.UV.max(1); c = m.P[m.F].mean(1); m.G[(hu < .36).all(1) & (np.abs(c[:, 0]) < .3) & (c[:, 1] > s.J['Head'][1] - .1)] = 1; m.P = s.grow(m.P, s.head_w); s.m = m
        for q in 'lr': h, c = IX['hand_' + q], s.J['hand_' + q]; m.P += (m.P - c) * (HAND - 1) * m.W[:, h:h + 1]
        s.N = m.normals(); b = m.copy(); b.G = m.G; b.keep(m.W[m.F].mean(1)[:, IX['Head']] < .5); b.UV = None; s.skin = Skin(b); s.top = m.P[:, 1].max(); s.floor = m.P[:, 1].min(); s.scale = 2.2 / (s.top - s.floor); s.eyes()
    def fingers(s, P, w):
        """Hands that hang loosely instead of flat boards."""
        out = P.copy()
        for q, sg in (('l', 1), ('r', -1)):
            for name, turn in (('index', (16, 26, 16)), ('middle', (22, 30, 18)), ('ring', (27, 32, 20)), ('pinky', (32, 32, 20)), ('thumb', (14, 16, 14))):
                M = np.eye(4)
                for i, deg in enumerate((*turn, 0), 1):
                    k = f'{name}_0{i}_{q}' if f'{name}_0{i}_{q}' in s.J else f'{name}_0{i}_leaf_{q}'; j = s.J[k]; R = np.eye(4); ax = (0, 0, 1) if name != 'thumb' else (0, -.94, .34); R[:3, :3] = rotate(ax, -sg * deg); R[:3, 3] = j - R[:3, :3] @ j; M = M @ R
                    if k in w: out += w[k][:, None] * ((P @ M[:3, :3].T + M[:3, 3]) - P)
        return out
    def soft(s, m):
        """Muscles become a young body; hands, feet and head keep their shape."""
        W = m.W; J = s.J; still = W[:, [IX[b] for b in ('Head', 'hand_l', 'hand_r', 'foot_l', 'foot_r', 'ball_l', 'ball_r')]].sum(1); q = m.copy(); q.iron(14 if s.f else 22); m.P += (q.P - m.P) * np.clip(1 - 1.3 * still, 0, 1)[:, None]
        for side in 'lr':
            for a, b, k in (('upperarm', 'lowerarm', 1. if s.f else .92), ('lowerarm', 'hand', 1. if s.f else .93), ('thigh', 'calf', .97 if s.f else .96)):
                p, d = J[f'{a}_{side}'], unit(J[f'{b}_{side}'] - J[f'{a}_{side}']); v = m.P - p; r = v - (v @ d)[:, None] * d; m.P += r * (k - 1) * W[:, IX[f'{a}_{side}']][:, None]
        n, c = W[:, IX['neck_01']], J['neck_01']; k = .97 if s.f else .9; m.P[:, 0] += m.P[:, 0] * (k - 1) * n; m.P[:, 2] += (m.P[:, 2] - c[2]) * (k - 1) * n
        t = W[:, IX['spine_03']] + W[:, IX['clavicle_l']] + W[:, IX['clavicle_r']] + W[:, IX['spine_02']]; m.P[:, 2] += (m.P[:, 2] - .0) * ((.9 if s.f else .93) - 1) * np.clip(t, 0, 1)
    def grow(s, P, w): c = s.J['Head']; return P + (P - c) * (HEAD - 1) * np.asarray(w)[:, None]
    def eyes(s):
        s.balls = []
        for n, mt, P, uv, w, F in s.ms[:2]:
            m = Mesh(s.grow(P, np.ones(len(P))), carried(w, len(P)), F, 'eye' if 'Eye' in mt else 'hair', 'raw' if 'Eye' in mt else 'hair', uv=uv[F] if 'Eye' in mt else None); s.balls.append(m)
    def face(s, P):
        """Kinder faces: calm brows, open eyes, corners of the mouth a little up, softer jaw. P in the grown head."""
        e = next(b for b in s.balls if b.D[0] == 0); ex, ey = np.abs(e.P[:, 0]).mean(), e.P[:, 1].mean(); P = P.copy(); x, y, z = P.T; ax = np.abs(x); f = smooth(.02, .06, z - s.J['Head'][2]); bell = lambda cx, cy, rx, ry: np.exp(-((ax - cx) / rx) ** 2 - ((y - cy) / ry) ** 2) * f; my = ey - .09
        P[:, 1] = y + bell(ex, ey, .026, .018) * (y - ey) * .42 - bell(ex + .026, ey + .004, .012, .012) * .0035 + smooth(ey + .016, ey + .026, y) * smooth(ey + .075, ey + .05, y) * f * np.clip((ex + .001 - ax) / .03, -1, .8) * .0062 + bell(.035, my, .014, .014) * .0055
        P[:, 0] *= 1 - (.02 if s.f else .06) * smooth(my + .03, my - .03, y) * smooth(s.J['Head'][1] - .03, s.J['Head'][1] + .01, y); return P

def bits(w):
    """The parts of the body that a garment may leave uncovered."""
    m = w.m; J = w.J; N = w.N; o = {}
    def part(f, tris=None):
        p = m.copy(); p.N = N.copy(); p.cut(f(p.P)); return p
    y0 = J['neck_01'][1]; head = part(lambda P: np.minimum(P[:, 1] - (y0 - .15), np.maximum(.15 - np.abs(P[:, 0]), P[:, 1] - y0 - .12))); head.T[head.G == 1] = 16 if w.f else 17; un = head.G != 1; q = head.copy(); q.UV = None; uv = wrap(q); head.UV = np.where((head.G == 1)[:, None, None], head.UV / .35, uv); head.P = w.face(head.P); balls = [b.copy() for b in w.balls]
    k = smooth(J['Head'][1] + .02, J['Head'][1] + .07, head.P[:, 1])[:, None]; head.W = head.W * (1 - k) + onhead(head.P) * k                 # the skull is stiff, so that no skin comes through the hair when the neck bends
    for b in balls: b.P = w.face(b.P); b.N = b.normals()
    o['head_' + w.sex] = join([head, *balls])
    xs, wr = J['upperarm_l'][0], J['hand_l'][0]
    o['hands_' + w.sex] = part(lambda P: np.abs(P[:, 0]) - (wr - .07)); o['arms_' + w.sex] = part(lambda P: np.minimum(np.abs(P[:, 0]) - (xs + .06), wr - .065 - np.abs(P[:, 0]))); o['legs_' + w.sex] = part(lambda P: np.minimum(.66 - P[:, 1], P[:, 1] - .05))
    for k in ('hands_', 'arms_', 'legs_'): o[k + w.sex].UV = None
    return o

# ---------------------------------------------------------------- cloth around the body
def turn(m, row, prof, tile=None, dye=None, k=None, close=True):
    """New cloth from a rim: rows (out, along) from each point of the rim; along points away from the cloth."""
    row = np.asarray(row); p = m.P[row]; N = (m.N if m.N is not None else m.normals())[row]; t = unit(np.roll(p, -1, 0) - np.roll(p, 1, 0)); d = np.cross(t, N)
    for _ in range(3): d = unit(d + .5 * (np.roll(d, 1, 0) + np.roll(d, -1, 0))); N = unit(N + .5 * (np.roll(N, 1, 0) + np.roll(N, -1, 0)))
    g = np.array([p + N * a + d * b for a, b in prof]); W = np.repeat(m.W[row][None], len(prof), 0); r = rows(g, W, closed=close, flip=True); r.look(TILES[m.T[0]] if tile is None else tile, next(q for q, v in DYES.items() if v == m.D[0]) if dye is None else dye, m.K[0] if k is None else k); return r
def rim(m, f): return [l for l in m.loops() if f(m.P[l].mean(0))]
def hems(m, but=lambda c: False): return [turn(m, l, [(0, 0), (-.003, .004), (-.007, .001), (-.008, -.014)]) for l in m.loops() if not but(m.P[l].mean(0))]
def patch(m, f, up=.004, tile=None, dye=None, k=None, edge=.6):
    """A piece of cloth sewn on top: what lies on the good side of every cut in f (each one nearly a straight line, so the edges stay clean on big triangles)."""
    p = m.copy(); p.UV = None
    for q in f: p.cut(q(p.P))
    if not len(p.F): return None
    n = p.N; p.P = p.P + n * up; p.C = np.ones(len(p.P)); p.look(tile, dye, k); sides = []
    for l in p.loops(): r = turn(p, l, [(0, 0), (-.25 * up, .15 * up), (-up - .002, .3 * up)]); r.C = np.repeat([1, .9, edge], len(l)); sides.append(r)
    return join([p, *sides])
FRONT, BACK = lambda P: P[:, 2], lambda P: -P[:, 2] - .03
def low(y): return lambda P: P[:, 1] - y
def high(y): return lambda P: y - P[:, 1]
def side(x, w): return [lambda P: P[:, 0] - x + w, lambda P: x + w - P[:, 0]]
def box(x, y, w, h, corner=.012, z=FRONT): return [z, *side(x, w), low(y - h), high(y + h), *([lambda P, g=g: (w + h - corner - g * (P[:, 0] - x) + (P[:, 1] - y)) * .7 for g in (-1, 1)] if corner else [])]
def on(m, x, y, z=1):
    """The point of the cloth seen at (x, y) from the front (z=1) or the back (-1): place, light, bones."""
    t = tree(m); h, n, i, d = t.ray_cast(Vector((x, y, z)), Vector((0, 0, -z))); f = m.F[i]; return np.array(h), unit(m.N[f].sum(0)), m.W[f].mean(0)
def button(m, x, y, r=.0075, col='#3A2A1C', z=1, up=0.):
    p, n, w = on(m, x, y, z); p = p + n * up; a = np.arange(8) / 8 * pi2; u = unit(np.cross((0, 1, 0), n)); v = np.cross(n, u); ring = lambda q, h: p + n * h + q * (np.cos(a)[:, None] * u + np.sin(a)[:, None] * v); g = np.array([ring(r, 0), ring(r, .004), ring(r * .7, .0055), ring(.0001, .0045)]); return rows(g, np.broadcast_to(w, (4, 8, 22)), closed=True, tile='leather', dye='raw', k=hexc(col))
def cloth(w, sleeve=None, hem=.86, neck=None, v=None, ease=.012, cuff=0., belly=.6, folds=1., tile='jersey', dye='top', tris=3000, high=0., seed=1):
    """A top: sleeve = |x| where it ends, hem = height, neck = half widths of the opening (v = how deep it opens in front), belly 0..1 how straight it hangs."""
    J = w.J; ny = J['neck_01'][1]; zn = J['neck_01'][2] + .012; m = w.m.copy(); m.UV = None; m.keep(m.W[m.F].mean(1)[:, [IX['Head'], IX['hand_l'], IX['hand_r']]].sum(1) < .6); m.keep(m.P[m.F][..., 1].min(1) > hem - .12); m.finer(); m.iron(4)
    sleeve = J['hand_l'][0] - .015 if sleeve is None else sleeve; S = w.skin
    if neck is None: neck = (.075, .08) if w.f else (.088, .092)
    def cutter(P):
        x, y, z = P.T; ax = np.abs(x); rho = np.minimum(ny - .012 - .32 * (z - zn) + .045 * (ax / neck[0]) ** 2.4 - y, np.where(ax < .1, ny + .05 - y, .2))                # a round neckline, lower in front
        if high: rho = np.where(y > ny - .06, ny + high - y + .25 * np.minimum(0, -(z - zn)), .2)                # a neck that is closed all around, lower in front
        f = np.minimum(np.minimum(sleeve - ax, rho), y - hem)
        if v: f = np.minimum(f, np.where((z > 0) & (y > ny - v - .02), (ax * v / neck[0] - (y - (ny - v))) * .5, .2))
        return f
    n = m.normals(); arm = smooth(J['upperarm_l'][0] + .02, J['upperarm_l'][0] + .1, np.abs(m.P[:, 0])) * (m.P[:, 1] > 1.2); long = np.clip((np.abs(m.P[:, 0]) - J['upperarm_l'][0]) / .5, 0, 1); d = ease + arm * (.004 + cuff * long); m.P = m.P + n * d[:, None]
    # below the chest the cloth falls: every point as far out as what lies above it
    ang = np.arctan2(m.P[:, 0], m.P[:, 2] + .02); r = np.hypot(m.P[:, 0], m.P[:, 2] + .02); body = (arm < .02) & (m.P[:, 1] < J['spine_03'][1] + .03); K = 48; ys = np.arange(J['spine_03'][1] + .03, hem - .14, -.02); T = np.zeros((len(ys), K))
    for i, y in enumerate(ys):
        s = body & (np.abs(m.P[:, 1] - y) < .016); b = ((ang[s] / pi2 % 1) * K).astype(int) % K
        for c in range(K): z = r[s][(b == c)]; T[i, c] = z.max() if len(z) else 0
        z = T[i] == 0; T[i] = np.where(z, np.median(T[i][~z]) if (~z).any() else 0, T[i])
    H = np.maximum.accumulate(T, 0); H = (H + np.roll(H, 1, 1) + np.roll(H, -1, 1)) / 3
    def fall(P, bl, more=0.):
        """Hang the cloth from the widest place above it; around the hips the legs no longer show."""
        ang = np.arctan2(P[:, 0], P[:, 2] + .02); r = np.maximum(np.hypot(P[:, 0], P[:, 2] + .02), .02); yi = np.clip((ys[0] - P[:, 1]) / .02, 0, len(ys) - 1.001); a = (ang / pi2 % 1) * K - .5; i0 = yi.astype(int); a0 = np.floor(a).astype(int); fa, fy = a - a0, yi - i0; at = lambda i, c: H[i, c % K]; h = (at(i0, a0) * (1 - fa) + at(i0, a0 + 1) * fa) * (1 - fy) + (at(i0 + 1, a0) * (1 - fa) + at(i0 + 1, a0 + 1) * fa) * fy + more
        hip = body * smooth(1.06, .97, P[:, 1]); k = (1 + (np.maximum(h, r) / r - 1) * bl) * (1 - hip) + hip * h / r; return np.stack([P[:, 0] * k, P[:, 1], (P[:, 2] + .02) * k - .02], 1)
    bl = body * smooth(J['spine_03'][1] + .03, J['spine_03'][1] - .06, m.P[:, 1]) * belly; m.P = fall(m.P, bl)
    for _ in range(3): m.iron(6); m.P = S.off(m.P, ease * .75 + .016 * body * smooth(1.08, 1.0, m.P[:, 1]))
    # folds: rings at the elbows, long soft ones over the belly, short ones at the armpits
    n = m.normals(); P = m.P; ax = np.abs(P[:, 0]); el = J['lowerarm_l'][0]; q = np.exp(-((ax - el) / .07) ** 2) * (P[:, 1] > 1.2); wr = smooth(sleeve - .12, sleeve - .03, ax) * (P[:, 1] > 1.2) * (sleeve > el + .1); pit = np.exp(-((ax - J['upperarm_l'][0] - .01) / .06) ** 2) * smooth(1.2, 1.34, P[:, 1]); low = body * smooth(J['spine_03'][1] - .05, hem, P[:, 1])
    f = q * .009 * wobble(P, (13, 5, 5), seed) + wr * .008 * wobble(P, (18, 5, 5), seed + 1) + pit * .007 * wobble(P, (13, 9, 4), seed + 2) + low * .009 * wobble(P, (6, 2.4, 6), seed + 3) + .002 * wobble(P, (6, 6, 6), seed + 4); m.P = P + n * (f * folds)[:, None]; m.iron(1); m.P = S.off(m.P, .005 + .014 * body * smooth(1.08, 1.0, m.P[:, 1])); m.P = fall(m.P, 0, .012 + .006 * wobble(m.P, (6, 1.5, 6), seed + 3) * folds); m.cut(cutter(m.P)); m.whole(); m.iron(1); m.look(tile, dye, 1.); return m.fewer(tris)
def ring(m, l, wide, thick=.005, tile=None, dye=None, k=.92, taper=0.):
    """A cuff or a waistband that goes on where the cloth ends."""
    return turn(m, l, [(-.002, -.004), (thick, -.003), (thick * 1.2, wide * .5), (thick - taper, wide), (-.002 - taper, wide + .003), (-.006 - taper, wide * .5)], tile, dye, k)
def cuffs(m, wide, **k): return [ring(m, l, wide, **k) for l in m.loops() if abs(m.P[l].mean(0)[0]) > .2]
def waist(m, wide, **k): return [ring(m, l, wide, **k) for l in m.loops() if abs(m.P[l].mean(0)[0]) < .1 and m.P[l].mean(0)[1] < 1.2]
def necks(m): return [l for l in m.loops() if abs(m.P[l].mean(0)[0]) < .1 and m.P[l].mean(0)[1] > 1.25]
def collar(m, stand=.028, fall=.045, gap=.022, tile=None, dye=None, k=.96, over=0.):
    """A shirt collar: stands up around the neck, folds over and falls, open in front."""
    l = np.asarray(necks(m)[0]); p = m.P[l]; i = int(np.argmin(np.abs(p[:, 0]) - p[:, 2] * 5)); l = np.roll(l, -i); p = m.P[l]; c = p.mean(0); a = np.arctan2(p[:, 0], p[:, 2] - c[2]); keep = np.abs(a) > gap / .07; l = l[keep]; p, W = m.P[l], m.W[l]; a = np.abs(a[keep]); o = unit((p - c) * (1, 0, 1)); tip = smooth(1.4, .3, a)[:, None]; up = np.array([0, 1., 0])
    s = stand * (1 - .35 * tip); f = fall * (1 + .45 * tip); g = np.array([p - o * .002, p + up * s * .6 - o * .004, p + up * s - o * .001, p + up * (s + .002) + o * .005, p + up * (s - f * .5) + o * (.013 + .004 * tip), p + up * (s - f) + o * (.018 + .012 * tip + over * (.5 + .5 * tip)) + np.array([0, 0, .006]) * tip, p + up * (s - f * .98) + o * (.013 + .012 * tip + over * (.5 + .5 * tip))]); r = rows(g, np.repeat(W[None], len(g), 0)); r.look(TILES[m.T[0]] if tile is None else tile, 'top' if dye is None else dye, k)
    if np.dot(r.normals()[len(l) * 4 + len(l) // 2], o[len(l) // 2]) < 0: r.F = r.F[:, ::-1]
    r.collar = True; return r

def support(P, a, y, h=.025):
    """How far the outline of the points at height y lies from the middle, in the directions a."""
    s = np.abs(P[:, 1] - y) < h; q = P[s] if s.any() else P[np.argsort(np.abs(P[:, 1] - y))[:40]]; t = np.arange(72) / 72 * pi2; h_ = (q[:, [0, 2]] @ np.stack([np.sin(t), np.cos(t)])).max(0); c = np.cos(np.asarray(a)[:, None] - t); return np.where(c > .05, h_ / np.maximum(c, .05), 9).min(1)
def drape(w, top, low, flare=.2, ease=.014, gap=0., n=44, waves=7, deep=.012, tile='canvas', dye='top', k=1., steps=9, seed=2, tris=1800, start=0.):
    """Cloth that hangs from the hips: a skirt, the tails of a coat (gap = how far it opens in front, metres at the hem)."""
    B = w.skin.m; P = B.P[(np.abs(B.P[:, 0]) < .3) & (B.P[:, 1] < 1.2)]; a = np.linspace(0, pi2, n * 2, endpoint=gap > 0); ys = np.linspace(top, low, steps * 2 + 1); z0 = -.02; Q = P + (0, 0, -z0); r = None; g, W = [], []; leg = lambda y: smooth(top, .5, y)
    for i, y in enumerate(ys):
        s = support(Q, a, y) if y > .5 else np.zeros(len(a)); r = s if r is None else np.maximum(r, s); r = (r * 2 + np.roll(r, 1) + np.roll(r, -1)) / 4 if gap == 0 else r; u = (top - y) / (top - low); R = r + ease + start + flare * u * (top - low) + deep * u ** .8 * (np.sin(a * waves + 1.5 * np.sin(a * 2 + seed)) + .5 * np.sin(a * (waves * 2 + 1) + seed)); b = a + (gap * u ** 1.2 / R) * (1 - a / np.pi) if gap else a; pt = np.stack([np.sin(b) * R, np.full(len(a), y), np.cos(b) * R + z0], 1); g.append(pt); t = np.clip(u * (top - low) / .3, 0, 1) * .92; q = smooth(-.12, .12, pt[:, 0]); row = np.zeros((len(a), 22)); row[:, IX['pelvis']] = 1 - t; row[:, IX['thigh_l']] = t * q; row[:, IX['thigh_r']] = t * (1 - q); W.append(row)
    m = rows(np.array(g), np.array(W), closed=gap == 0, flip=True); m.look(tile, dye, k); return m.fewer(tris) if tris else m

def trousers(w, low=.045, ease=.012, wide=.018, top=1.0, folds=1., tile='denim', dye='bottom', tris=2800, seed=5, gather=0.):
    """Two legs that hang from hip and knee."""
    J = w.J; m = w.m.copy(); m.UV = None; m.keep((m.P[m.F][..., 1].max(1) < top + .12) & (np.abs(m.P[m.F][..., 0]).max(1) < .4)); m.finer(); m.iron(6); S = w.skin; P = m.P; hip, knee = J['thigh_l'], J['calf_l']; n = m.normals(); leg = smooth(.86, .7, P[:, 1]); m.P = P + n * (ease * (1 + .4 * leg))[:, None]
    for sg in (-1, 1):                                          # each leg becomes a tube around its bone, a little wider than the widest part above
        s = np.where((m.P[:, 0] * sg > 0) & (m.P[:, 1] < .80))[0]; y = m.P[s, 1]; cz = np.interp(y, [.07, knee[1], hip[1]], [J['foot_l'][2] + .02, knee[2] + .01, hip[2] + .02]); cx = sg * np.interp(y, [.07, .8], [hip[0] + .002, hip[0] - .004]); dx, dz = m.P[s, 0] - cx, m.P[s, 2] - cz; r = np.hypot(dx, dz); t = smooth(.74, .5, y); R = np.interp(y, [low, .2, .3, knee[1], .7], [.05 + wide, .05 + wide, .055 + wide, .064 + wide * .8, .085 + wide * .4]) * (1 + .05 * np.cos(np.arctan2(dx, dz) * 2)); low_ = y < .12; R2 = np.where(low_, R, np.maximum(r * .55 + R * .5, np.minimum(R, r + .05))); k = 1 + (R2 / np.maximum(r, .01) - 1) * t; m.P[s, 0] = cx + dx * k; m.P[s, 2] = cz + dz * k
    m.keep(m.P[m.F][..., 1].max(1) > low - .06)
    for _ in range(3): m.iron(8); m.P = np.where((m.P[:, 1] > .12)[:, None], S.off(m.P, ease * .7), m.P)
    n = m.normals(); P = m.P; y = P[:, 1]; kn = np.exp(-((y - knee[1]) / .07) ** 2); an = smooth(low + .2, low, y); cr = np.exp(-((y - .84) / .07) ** 2) * (P[:, 2] > -.06); f = kn * .008 * wobble(P, (4, 12, 4), seed) + an * .006 * wobble(P, (4, 13, 4), seed + 1) + cr * .005 * wobble(P, (9, 9, 3), seed + 2) + .003 * wobble(P, (6, 2, 6), seed + 3); m.P = P + n * (f * folds)[:, None]
    m.cut(np.minimum(m.P[:, 1] - low, top + .012 * np.sin(np.arctan2(m.P[:, 0], m.P[:, 2]) + np.pi) - m.P[:, 1])); m.iron(1); m.look(tile, dye, 1.); return m.fewer(tris)
def fly(m, top, k=.93, seams=True):
    """What makes trousers of a tube: waistband, belt loops, fly, pockets, and seams down the sides."""
    o = [patch(m, [low(top - .035)], .004, k=k), *[patch(m, box(x, top - .018, .006, .02, 0), .008, k=k) for x in (-.075, .075)], patch(m, box(.004, top - .1, .014, .06), .003, k=.97), button(m, .002, top - .018, col='#8A7348')]
    for x in (-.085, .085): g = np.sign(x); o += [patch(m, box(x, top - .135, .048, .055, .02, BACK), .0035, k=.95), patch(m, [FRONT, low(top - .125), high(top - .037), lambda P: .008 - (P[:, 0] - x * 1.2) * g - (P[:, 1] - top + .08) * .6, lambda P: .008 + (P[:, 0] - x * 1.2) * g + (P[:, 1] - top + .08) * .6], .003, k=.86)]
    return o

# ---------------------------------------------------------------- shoes
def shoe(w, shaft=.13, ease=.008, flare=0., tile='leather', dye='shoes', k=1., sole='#2B241D', thick=.022, tris=620, puff=0.):
    """One foot after the other: the outline of everything above gives the shape, from the leg down to the toes."""
    out = []; F0 = w.floor
    for q, sg in (('l', 1), ('r', -1)):
        S = w.m.P[(w.m.P[:, 0] * sg > 0) & (w.m.P[:, 1] < shaft + .12) & (np.abs(w.m.P[:, 0]) < .3)]; J = w.J; foot = S[S[:, 1] < .12]; cx = foot[:, 0].mean(); zt, zh = foot[:, 2].max(), foot[:, 2].min(); ank = np.array([w.J['foot_' + q][0], w.J['foot_' + q][2] + .008]); n = 28; a = np.arange(n) / n * pi2; ys = np.concatenate([np.linspace(shaft, .1, max(3, int((shaft - .1) / .03) + 1))[:-1], [.1, .085, .07, .056, .042, .03, .018, .006]]) + F0; g = []; r = None; c0 = np.array([ank[0], ank[1]])
        for y in ys:
            t = smooth(.12, .04, y - F0); c = c0 * (1 - t) + np.array([cx, (zt * .45 + zh * .55)]) * t; Q = S - (c[0], 0, c[1]); s = support(Q, a, y, .012 if y - F0 < .1 else .03)
            if g: s = np.maximum(s, support(np.stack([last[0] - c[0], np.zeros(n), last[1] - c[1]], 1), a, 0, 1) - .0008)                  # what lies above keeps its room below
            last = (c[0] + np.sin(a) * s, c[1] + np.cos(a) * s); e = ease + flare * smooth(.16, shaft, y - F0) + puff * np.sin(np.clip((y - F0) / shaft, 0, 1) * np.pi); s = s + e; pt = np.stack([c[0] + np.sin(a) * s, np.full(n, y), c[1] + np.cos(a) * s], 1); g.append(pt)
        g = np.array(g)
        for _ in range(2): g[1:-1] = g[1:-1] * .5 + (g[:-2] + g[2:]) * .25; g = g * .6 + (np.roll(g, 1, 1) + np.roll(g, -1, 1)) * .2
        def bones(P): y = P[..., 1] - F0; z = P[..., 2]; W = np.zeros((*y.shape, 22)); cal = smooth(.07, .14, y); b = smooth(J['ball_l'][2] - .025, J['ball_l'][2] + .03, z) * smooth(.12, .07, y); W[..., IX['calf_' + q]] = cal; W[..., IX['ball_' + q]] = b * (1 - cal); W[..., IX['foot_' + q]] = (1 - b) * (1 - cal); return W
        m = rows(g, bones(g), closed=True, flip=True); m.look(tile, dye, k); m.N = m.normals(); edge = g[-1]; c = edge.mean(0); o = edge - c; s = lambda f, y: np.stack([c[0] + o[:, 0] * f, np.full(n, y), c[2] + o[:, 2] * (1 + (f - 1) * .6)], 1); G = np.array([s(1.0, F0 + thick + .004), s(1.075, F0 + thick), s(1.09, F0 + thick * .5), s(1.06, F0 - .002), s(.0, F0 - .002)]); so = rows(G, bones(G), closed=True, flip=True, tile='sole', dye='raw', k=hexc(sole)); lip = m.loops(); lip = [l for l in lip if m.P[l].mean(0)[1] > F0 + .05]; out.append((m, so, lip, g))
    return out
def laces(w, m, g, q, col, rows_=5, z0=.55, wide=.02):
    """Cords across the front of a shoe."""
    o = []; idx = np.linspace(2, len(g) - 5, rows_).astype(int)
    for i in idx:
        c = [np.array(g[i][j % 28]) for j in (-3, -1, 0, 1, 3)]; ce = g[i].mean(0); c = [p + unit((p - ce) * (1, 0, 1)) * .003 + (0, .002, 0) for p in c]; W = np.zeros(22); W[IX['foot_' + q]] = .5 if c[0][1] > w.floor + .1 else 1; W[IX['calf_' + q]] = 1 - W[IX['foot_' + q]]; o += tube(c, .0032, W, 4, caps=False, tile='cotton', dye='raw', k=hexc(col))
    return o

def shirting(c): return hems(c, lambda q: q[1] > 1.25 and abs(q[0]) < .1)
def placket(c, top, low, w=.015, n=5, col='#3A2A1C', r=.0065, k=.97, x=0.):
    """The buttoned strip down the front."""
    ys = np.linspace(top - .03, low + .05, n); return [patch(c, [FRONT, *side(x, w), high(top + .05), lambda P: P[:, 1] - low + .1], .003, k=k), *[button(c, x, y, r, col) for y in ys]]
def pocket(c, x, y, w, h, flap=0., k=.96, up=.004, col=None):
    o = [patch(c, box(x, y, w, h), up, k=k)]
    if flap: o += [patch(c, box(x, y + h - flap * .5, w * 1.08, flap), up * 1.9, k=k * .96)] + ([button(o[-1], x, y + h - flap, .006, col)] if col else [])
    return o
def hood(w, m, tile, dye='top', k=.97, big=1.):
    """A hood that lies on the shoulders behind the neck."""
    J = w.J; n = J['neck_01']; a = np.linspace(-2.35, 2.35, 26); b = np.arange(12) / 12 * pi2; g = []
    for t in a:
        q = np.pi + t; back = math.cos(t / 2.35 * np.pi / 2) ** .7; c = np.array([math.sin(q) * (.088 + .008 * back), n[1] + .012 - .05 * (1 - back) - .012 * back, n[2] + .012 + math.cos(q) * (.075 + .022 * back)]) * (1, 1, 1); o = np.array([math.sin(q), 0, math.cos(q)]); r1, r2 = (.013 + .034 * back) * big, (.018 + .062 * back) * big
        g.append(c + (np.cos(b) * r1)[:, None] * o + (np.sin(b) * r2)[:, None] * (0, 1, 0) + (back * .02 * (np.sin(b) < 0) * -np.sin(b))[:, None] * o)
    g = np.array(g); g = np.concatenate([g[:1].mean(1, keepdims=True).repeat(12, 1), g, g[-1:].mean(1, keepdims=True).repeat(12, 1)]); W = np.zeros((*g.shape[:2], 22)); W[..., IX['spine_03']] = .8; W[..., IX['neck_01']] = .2; r = rows(g, W, closed=True, tile=tile, dye=dye, k=k); r.P += r.normals() * (.004 * wobble(r.P, (9, 5, 9), 4))[:, None]
    if (r.normals() * (r.P - (0, n[1], n[2]))).sum() < 0: r.F = r.F[:, ::-1]
    r.collar = True; return r
def cords(c, y, col='#E6DCC4', dx=.03, long=.1): o = []; [o.extend(tube([p + n * .004 for p, n, _ in (on(c, x * (1 + .1 * i), y - long * i / 4) for i in range(5))], .003, on(c, x, y - .04)[2], 5, tile='cotton', dye='raw', k=hexc(col))) for x in (-dx, dx)]; return o
def belt(c, y, h=.017, up=.007, col='#5A3A22', gold='#A8894E'): return [patch(c, [low(y - h), high(y + h)], up, 'leather', 'raw', hexc(col)), patch(c, box(0, y, .021, h + .005), up + .003, 'metal', 'raw', hexc(gold)), patch(c, box(0, y, .012, h - .004, 0), up + .0045, 'leather', 'raw', hexc(col))]

def tops(w):
    J = w.J; xs, el, wr, ny = J['upperarm_l'][0], J['lowerarm_l'][0], J['hand_l'][0], J['neck_01'][1]; f = w.f; o = {}
    def tee(): c = cloth(w, xs + .14, .895, cuff=.03, seed=3); return [c, *shirting(c), *[ring(c, l, .014, .004, 'knit', k=.93) for l in necks(c)]]
    def tunic():
        c = cloth(w, el - .015, .895, v=.075, ease=.013, cuff=.012, tile='plaid', seed=11, belly=.7); return [c, *[h for h in hems(c, lambda q: q[1] > 1.2)], *[ring(c, l, q, t, k=.95) for l in c.loops() if abs(c.P[l].mean(0)[0]) > .2 for q, t in ((.028, .008), (.018, .013))], collar(c, tile='cotton', k=.94), *placket(c, ny - .07, .93, n=5, col='#EFE6D2'), *pocket(c, .068, 1.27, .036, .04, k=.97)]
    def breton():
        c = cloth(w, wr - .05, .895, neck=(.088, .084) if f else (.1, .096), cuff=.008, seed=21, tris=1900); arm = c.cut(np.abs(c.P[:, 0]) - xs - .03, None) ; c.K[:] = hexc('#EFE8DA'); c.D[:] = 0; e = c.P[c.F].mean(1); arm = np.abs(e[:, 0]) > xs + .03; a, b = c.copy(), c.copy(); a.keep(arm, False); b.keep(~arm, False); parts = []
        for q, ax, levels in ((a, 0, np.arange(xs + .06, wr - .04, .021)), (b, 1, np.arange(.905, ny - .13, .021))):
            for t in levels: q.cut(np.abs(q.P[:, ax]) - t, None)
            t = np.floor((np.abs(q.P[q.F].mean(1)[:, ax]) - levels[0]) / .021).astype(int); up = (t >= 0) & (t < len(levels) - 1) & (t % 2 == 0); q.D[up] = DYES['top']; q.K[up] = 1; parts.append(q)
        return [*parts, *[ring(c, l, .014, .003, 'knit', 'raw', hexc('#E6DECE')) for l in c.loops()]]
    def hoodie():
        c = cloth(w, wr - .045, .915, ease=.019, cuff=.012, tile='fleece', belly=.8, seed=31, neck=(.082, .086) if f else (.094, .096)); return [c, *cuffs(c, .045, tile='knit', taper=.006), *waist(c, .04, tile='knit', taper=.004), *[ring(c, l, .012, .004) for l in necks(c)], hood(w, c, 'fleece'), *cords(c, ny - .075), patch(c, [FRONT, low(.935), high(1.075), *side(0, .12), *[lambda P, g=g: (.12 - g * P[:, 0] - (P[:, 1] - 1.0) * .8) * .8 for g in (-1, 1)]], .006, k=.97)]
    def jumper():
        c = cloth(w, wr - .045, .915, ease=.02, cuff=.012, tile='knit', belly=.8, seed=41, folds=.8); [c.cut(q(c.P), None) for q in side(0, .075)]; e = c.P[c.F].mean(1); c.T[(np.abs(e[:, 0]) < .075) & (e[:, 2] > .02)] = TILES.index('cable'); return [c, *cuffs(c, .05, tile='knit', taper=.007, k=.9), *waist(c, .05, tile='knit', taper=.004, k=.9), *[turn(c, l, [(-.002, 0), (.006, .002), (.008, .02), (.002, .03), (-.006, .022), (-.006, .004)], 'knit', k=.9) for l in necks(c)]]
    def ranger():
        c = cloth(w, wr - .035, .955, v=.06, ease=.018, cuff=.014, tile='canvas', belly=.35, seed=51); d = drape(w, .99, .665 if f else .76, .15 if f else .03, .019, gap=.045, waves=6, deep=.01 if f else .005, tile='canvas'); body = [c, d, *hems(d), *[ring(c, l, .034, .006, 'canvas', k=.88) for l in c.loops() if abs(c.P[l].mean(0)[0]) > .2]]
        cape = patch(c, [*side(0, .155), *[lambda P, g=g: P[:, 1] - 1.29 - .25 * g * P[:, 0] for g in (-1, 1)]], .006, k=.96)                 # a shoulder yoke that keeps the rain off
        return [*body, cape, collar(c, .036, .06, .03, k=.9), *placket(cape, ny - .06, 1.27, .02, 2, '#C9A85A', .008, .95, .012), *placket(c, 1.27, 1.03, .02, 3, '#C9A85A', .008, .95, .012), *belt(c, .982, .018, .012), *pocket(c, .075, 1.225, .036, .036, .022, col='#C9A85A'), *[q for x in (-.1, .1) for q in pocket(d, x, .87, .045, .055, .03, up=.006, col='#C9A85A')]]
    def raincoat():
        c = cloth(w, wr - .03, .95, ease=.024, cuff=.022, tile='oilskin', belly=.9, seed=61, folds=.8, neck=(.082, .086) if f else (.094, .096)); d = drape(w, .985, .6 if f else .66, .11 if f else .06, .027, gap=.012, waves=5, deep=.008 if f else .005, tile='oilskin'); return [c, d, *hems(d), *cuffs(c, .012), hood(w, c, 'oilskin', big=1.12), *[turn(c, l, [(0, 0), (.004, .003), (.004, .026), (-.004, .028), (-.006, .004)], k=.94) for l in necks(c)], patch(c, [high(.985)], .007, k=.9), *placket(c, ny - .06, .985, .02, 4, '#E6DCC4', .009, .95), *[q for x in (-.1, .1) for q in pocket(d, x, .82, .052, .06, .034, up=.006)]]
    def inner(k, neck=None): c = cloth(w, xs + .02, .95, ease=.003, folds=0, tile='jersey', tris=1500, neck=neck); c.cut(np.minimum(np.where(c.P[:, 2] > -.02, .11 - np.abs(c.P[:, 0]), -.01), c.P[:, 1] - .95)); c.look('jersey', 'raw', hexc(k)); return [c, *[ring(c, l, .01, .003, 'knit') for l in necks(c)[:1]]]
    def cardigan():
        c = cloth(w, wr - .045, .9, ease=.02, cuff=.012, tile='knit', belly=.7, seed=71); c.cut(c.P[:, 0], None); c.cut(c.P[:, 1] - 1.2, None); c.cut(c.P[:, 2], None); c.cut(np.where(c.P[:, 2] > -.0, np.abs(c.P[:, 0]) - .03 - .05 * smooth(1.2, ny - .02, c.P[:, 1]), .2)); rimmed = [turn(c, l, [(-.003, -.002), (.005, 0), (.006, .014), (0, .02), (-.005, .01)], 'knit', k=.88) for l in c.loops()]; pk = [q for x in (-.105, .105) for q in pocket(c, x, .945, .04, .045, up=.005, k=.95)]; return [c, *rimmed, *pk, *[button(c, -.036, y, .008, '#5A3A22') for y in (1.2, 1.1, 1.0, .9)], *inner('#EFE6D2')]
    def waistcoat():
        s = cloth(w, el - .03, .9, v=.06, ease=.011, cuff=.012, tile='cotton', dye='trim', seed=81); c = cloth(w, xs + .012, .93, v=.17, ease=.024, tile='canvas', belly=.5, seed=82, folds=.6, tris=2200); return [s, *[ring(s, l, q, t, dye='trim', k=.95) for l in s.loops() if abs(s.P[l].mean(0)[0]) > .2 for q, t in ((.028, .007), (.018, .012))], collar(s, .028, .036, dye='trim', k=.96, over=.034), c, *hems(c), *placket(c, 1.27, .98, .016, 4, '#3A2A1C', .0075, .95), *[q for x in (-.08, .08) for q in pocket(c, x, 1.02, .034, .026, k=.92)]]
    def dress(end=.5, sleeve=None, name=0):
        c = cloth(w, sleeve or xs + .1, .985, ease=.012, cuff=.024 if not sleeve else .03, tile='cotton', belly=.25 if not name else .6, seed=91 + name); d = drape(w, 1.02, end, .22 if not name else .16, .016, waves=9 if not name else 7, deep=.016, tile='cotton', steps=9 if not name else 14, tris=2200); d.C = None; return [c, d, *hems(d), *[turn(c, l, [(0, 0), (-.003, .004), (-.007, .001), (-.008, -.014)]) for l in c.loops() if abs(c.P[l].mean(0)[0]) > .2], *[ring(c, l, .012, .003, k=.9) for l in necks(c)], patch(c, [low(.992), high(1.032)], .009, k=.82)]
    o = dict(tee=tee, tunic=tunic, stripes=breton, hoodie=hoodie, jumper=jumper, ranger=ranger, raincoat=raincoat, cardigan=cardigan, waistcoat=waistcoat)
    if f: o.update(dress=dress, abaya=lambda: dress(.075, wr - .03, 1))
    return {f'top_{k}_{w.sex}': v for k, v in o.items()}

def bottoms(w):
    def legs(p, wide=.02): return [turn(p, l, [(0, 0), (.0035, -.002), (.0035, wide), (-.006, wide - .002)], k=.95) for l in p.loops() if p.P[l].mean(0)[1] < .8]
    def pants(): p = trousers(w, .035); return [p, *fly(p, 1.0), *legs(p)]
    def tucked(): p = trousers(w, .235, wide=.006, seed=7); return [p, *fly(p, 1.0)]
    def shorts(): p = trousers(w, .5, wide=.034, tile='canvas', seed=9, tris=1900); return [p, *fly(p, 1.0), *legs(p, .028)]
    def skirt(): d = drape(w, 1.0, .5, .24, .012, waves=8, deep=.016, tile='canvas', dye='bottom'); return [d, *hems(d), patch(d, [low(.965)], .005, k=.88)]
    def bib():
        c = cloth(w, .135, .965, ease=.026, tile='denim', dye='bottom', folds=.3, tris=2600, belly=.2); ny = w.J['neck_01'][1]; X = lambda P, z: P[:, 2] > z; b = patch(c, [high(1.27), *[lambda P, g=g: np.where(P[:, 2] > -.02, .098 - g * P[:, 0] + .4 * np.clip(1.12 - P[:, 1], 0, .2), 1.05 - P[:, 1]) for g in (-1, 1)], lambda P: np.where(P[:, 2] > -.02, .2, 1.05 - P[:, 1])], .004); mid = lambda P, x: x * np.where(P[:, 2] > 0, .078, np.interp(P[:, 1], [1.03, 1.42], [.0, .085])); s = [patch(c, [lambda P, x=x: P[:, 0] - mid(P, x) + .016, lambda P, x=x: mid(P, x) + .016 - P[:, 0], lambda P: P[:, 1] - np.where(P[:, 2] > 0, 1.235, 1.03)], .007, k=.95) for x in (-1, 1)]; return [b, *s, *pocket(b, 0, 1.17, .05, .042, k=.95), *[button(c, x * .078, 1.25, .011, '#A8894E', up=.007) for x in (-1, 1)]]
    return {f'{k}_{w.sex}': v for k, v in dict(pants=pants, tucked=tucked, shorts=shorts, bib=bib, **(dict(skirt=skirt) if w.f else {})).items()}

def feet(w):
    def boots():
        o = []
        for (m, so, lip, g), q in zip(shoe(w, .27, .013, puff=.002), 'lr'): o += [m, so, *[turn(m, l, [(-.002, -.004), (.006, -.002), (.009, .012), (.004, .02), (-.006, .01), (-.008, -.03)], k=.82) for l in lip], *laces(w, m, g, q, '#C9B48A', 6), patch(m, [low(w.floor + .227), high(w.floor + .243)], .005, k=.75)]
        return o
    def sneakers():
        o = []
        for (m, so, lip, g), q in zip(shoe(w, .1, .008, tile='canvas', sole='#EDE7DA', thick=.026), 'lr'): cap = patch(m, [lambda P: P[:, 2] - g[-1][:, 2].max() + .05, high(.06 + w.floor)], .003, 'sole', 'raw', hexc('#EDE7DA')); o += [m, so, cap, *[ring(m, l, .012, .005, k=.85) for l in lip], *laces(w, m, g, q, '#F2EEE4', 4)]
        return o
    def wellies():
        o = []
        for (m, so, lip, g), q in zip(shoe(w, .33, .02, .014 if w.f else .026, tile='oilskin', sole='#4A3B2C', thick=.028), 'lr'): o += [m, so, *[turn(m, l, [(-.002, -.004), (.004, -.002), (.005, .012), (-.004, .013), (-.006, -.03)], k=.8) for l in lip]]
        return o
    return {f'feet_{k}_{w.sex}': v for k, v in dict(boots=boots, sneakers=sneakers, wellies=wellies).items()}

# ---------------------------------------------------------------- hair and hats, made for the woman's head; the game moves them onto the other one
def onhead(P): W = np.zeros((len(P), 22)); W[:, IX['Head']] = 1; return W
def pack(w, name, k=1.):
    """Hair of the pack, on the grown head it was made for."""
    g = json.load(open(HAIR % name)); n = g['nodes'][0]; p = g['meshes'][0]['primitives'][0]; b = open(os.path.join(os.path.dirname(HAIR), g['buffers'][0]['uri']), 'rb').read(); t = {5123: '<u2', 5125: '<u4', 5126: '<f4'}
    def acc(i): a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; return np.frombuffer(b, t[a['componentType']], a['count'] * (3 if a['type'] == 'VEC3' else 1), v.get('byteOffset', 0) + a.get('byteOffset', 0)).astype(float)
    P = acc(p['attributes']['POSITION']).reshape(-1, 3); F = acc(p['indices']).astype(int).reshape(-1, 3)
    if 'rotation' in n: P = np.stack([P[:, 0], -P[:, 2], P[:, 1]], 1) / 100
    a, f, ok = weld(P, F); P = w.grow(P[a], np.ones(len(a))); return Mesh(P, onhead(P), f[ok], 'hair', 'hair')
def strands(m, c, n=7):
    """The strands run down from the crown."""
    P = m.P[m.F] - c; u = np.arctan2(P[..., 0], P[..., 2]) / pi2; u = (u - np.round(u - u[:, :1])) * n; pol = np.arccos(np.clip(unit(P)[..., 1] + 0, -1, 1)); m.UV = np.stack([u, pol * 1.1 - P[..., 1] * 3], 2); return m
def lock(p, d, bend, long, wide, flat=.45, n=5, sides=6, k=1.):
    """One tuft: from p in direction d, pulled towards bend, ending in a point."""
    t = np.linspace(0, 1, n); d, b = np.asarray(d, float), np.asarray(bend, float); q = np.asarray(p) + long * (d * t[:, None] + b * (t ** 2)[:, None]); r = wide * np.array([.75, 1, .85, .5, .06])[:n]; W = np.zeros(22); W[IX['Head']] = 1; o = tube(q, r, W, sides, flat, caps=False, up=unit(np.cross(d, b) + 1e-6), tile='hair', dye='hair', k=k)
    for m in o: i = np.arange(len(m.P)); uv = np.stack([(i % sides) / sides * 1.2, (i // sides) * long / n / .09], 1); m.UV = uv[m.F]; w = m.UV[..., 0]; m.UV[..., 0] = np.where((w.max(1) - w.min(1) > .7)[:, None] & (w < .5), w + 1.2, w)
    return o
def blob(m, voxel, tris):
    me = bpy.data.meshes.new('x'); me.from_pydata(m.P.tolist(), [], m.F.tolist()); o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); r = o.modifiers.new('r', 'REMESH'); r.mode = 'VOXEL'; r.voxel_size = voxel; e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); e.calc_loop_triangles(); F = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', F); bpy.data.objects.remove(o); bpy.data.meshes.remove(me); return Mesh(P, onhead(P), F.reshape(-1, 3), 'hair', 'hair')
def hairs(w):
    H = w.m.P[w.head_w > .5]; e = next(b for b in w.balls if b.D[0] == 0).P; ey = e[:, 1].mean(); top = H[:, 1].max(); c = np.array([0, ey + .035, -.02]); T = tree(w.m); rng = np.random.default_rng(4)
    def scalp(n, up=0.):
        """Points spread over the part of the head where hair grows: (point, direction out)."""
        o = []
        for i in range(n):
            y = 1 - 2 * (i + .5) / n; q = math.sqrt(1 - y * y); a = i * 2.39996; d = np.array([math.sin(a) * q, y, math.cos(a) * q]); h, m, *_ = T.ray_cast(Vector(c + d * .4), Vector(-d))
            if h is None: continue
            h = np.array(h); f = d[2] / max(.05, math.hypot(d[0], d[2])); line = ey + np.interp(f, [-1, -.2, .3, .8, 1], [-.085, -.03, .03, .062, .068]) + up
            if h[1] > line: o.append((h, d))
        return o
    base = lambda: strands(pack(w, 'Hair_BuzzedFemale'), c)
    def swept(): m = pack(w, 'Hair_Buns'); return split(m)
    def split(m):
        from scipy.sparse.csgraph import connected_components as cc
        n = len(m.P); e_ = np.concatenate([m.F[:, [0, 1]], m.F[:, [1, 2]]]); k, l = cc(sparse.csr_matrix((np.ones(len(e_)), (e_[:, 0], e_[:, 1])), shape=(n, n)), False); a, b = [], []
        for i in range(k):
            q = m.P[l == i]; s = np.ptp(q, axis=0); (b if s[0] < .11 * HEAD and q[:, 2].max() < -.0 else a).append(m.copy().keep(l[m.F[:, 0]] == i))
        return join(a), join(b) if b else None
    def tidy(m, tris): m.UV = None; m = m.fewer(tris) if len(m.F) > tris else m; return strands(m, c)
    def spiky():
        o = [base()]
        for i, (p, d) in enumerate(scalp(150, -.008)):
            s = np.sign(d[0]) if abs(d[0]) > .1 else (-1) ** i; j = rng.normal(0, .12, 3); hi = smooth(ey + .06, top, p[1]); front_ = d[2] > .55 and p[1] < ey + .1
            if front_: o += lock(p - d * .008 + (0, .012, -.006), unit(d * .7 + (.45 * s, .5, .2) + j), (.25 * s, -.98, .22), .074 + .022 * rng.random(), .0205, .5, k=.95 + .1 * rng.random())
            else: o += lock(p - d * .006, unit(d * (.3 + .4 * hi) + (.0, .5 * hi - .5 * (1 - hi), -.5 - .15 * hi) + j), (.12 * s * hi, .1 * hi - .28 * (1 - hi), -.3 * hi + .12 * (1 - hi)), .066 + .02 * hi + .024 * rng.random(), .0225, .42, k=.92 + .16 * rng.random())
        return o
    def curls(r, out, n, tris, seed):
        me = bpy.data.meshes.new('i'); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=1); b.to_mesh(me); b.free(); S = np.array([v.co[:] for v in me.vertices]); F = np.array([p.vertices[:] for p in me.polygons]); ms = []
        for i, (p, d) in enumerate(scalp(n, .006)): k = r * (.8 + .45 * rng.random()); ms.append(Mesh(p + d * out * (.75 + .4 * smooth(ey, top, p[1])) + S * k, onhead(S), F))
        m = blob(join(ms), .0055, tris); n_ = m.normals(); m.P += n_ * (.0045 * np.sin(m.P[:, 0] * 230 + 2 * np.sin(m.P[:, 1] * 170)) * np.sin(m.P[:, 1] * 240 + 2 * np.sin(m.P[:, 2] * 180)))[:, None]; N = m.normals(); m = m.fewer(tris); m.C = np.clip(.82 + .5 * wobble(m.P, (28, 28, 28), seed), .5, 1.12); return [base(), m]
    def braids():
        a, b = swept(); o = [tidy(a, 2200)]
        for s in (-1, 1):
            t = np.linspace(0, 1, 34); mid = np.stack([s * (.078 + .036 * np.sin(np.minimum(1, t * 2.2) * 1.57)), ey - .05 - .26 * t, -.05 + .145 * smooth(.0, .6, t)], 1); mid[:, 2] += -.02; w_ = .0165 * (1 - .35 * t)
            for q in range(3): f = t * 5.2 * pi2 / 1.5 + q * pi2 / 3; p = mid + np.stack([np.sin(f) * w_ * .95, 0 * t, np.sin(2 * f) * w_ * .5], 1); W = np.zeros(22); W[IX['Head']] = 1; o += tube(p, .0125 * (1 - .4 * t), W, 6, .8, tile='hair', dye='hair')
            p = mid[-1]; o += tube([p + (0, .006, 0), p - (0, .006, 0)], .0125, W, 8, tile='cotton', dye='raw', k=hexc('#B8483A')); [o.extend(lock(p, (.3 * math.sin(a), -1, .3 * math.cos(a)), (0, -.1, 0), .045, .007)) for a in np.arange(5) * 1.26]
        return o
    def pony():
        a, b = swept(); o = [tidy(a, 2200)]; p = np.array([0, ey + .055, H[:, 2].min() - .012]); W = onhead(p[None])[0]; o += tube([p + (0, .004, .012), p + (0, .0, -.008)], .019, W, 10, tile='cotton', dye='raw', k=hexc('#B8483A'))
        for i in range(15): a_ = i * 2.4; r = .3 * math.sqrt(i / 15); o += lock(p + (.012 * math.sin(a_) * r * 3, .012 * math.cos(a_) * r * 3, 0), unit((.5 * math.sin(a_) * r, .25 + .5 * math.cos(a_) * r, -1)), (.2 * math.sin(a_) * r, -1.45 - .2 * r, .52), .17 + .03 * math.sin(i * 5), .0235, .75, k=.93 + .14 * rng.random())
        return o
    def bob(): m = pack(w, 'Hair_Long'); m.cut(m.P[:, 1] - (ey - .125)); t = smooth(ey - .03, ey - .125, m.P[:, 1]) * (m.P[:, 2] < .03); m.P[:, 0] *= 1 - .2 * t; m.P[:, 2] += (-.02 - m.P[:, 2]) * .22 * t; return [tidy(m, 2300)]
    return dict(hair_buzz=lambda: [base()], hair_long=lambda: [tidy(pack(w, 'Hair_Long'), 2900)], hair_bob=bob, hair_buns=lambda: [tidy(join([q for q in swept() if q]), 3000)], hair_pony=pony, hair_braids=braids, hair_spiky=spiky, hair_curly=lambda: curls(.021, .014, 330, 3000, 5), hair_afro=lambda: curls(.034, .04, 260, 2600, 6))
def hairs_m(w):
    e = next(b for b in w.balls if b.D[0] == 0).P; c = np.array([0, e[:, 1].mean() + .035, -.02]); return dict(hair_short=lambda: [strands(pack(w, 'Hair_Buzzed'), c), strands(pack(w, 'Hair_SimpleParted'), c)], beard=lambda: [beard(w, c)])
def beard(w, c): m = pack(w, 'Hair_Beard'); m.P = w.face(m.P); return strands(m, c)

def hats(w):
    H = np.concatenate([w.m.P[w.head_w > .5], pack(w, 'Hair_BuzzedFemale').P]); e = next(b for b in w.balls if b.D[0] == 0).P; ey = e[:, 1].mean(); top = H[:, 1].max(); K = 36; a = np.arange(K) / K * pi2; z0 = -.012; Q = H - (0, 0, z0); o = {}
    out = lambda y: support(Q, a, y, .012); at = lambda r, y: np.stack([np.sin(a) * r, np.broadcast_to(y, K), np.cos(a) * r + z0], 1)
    def grid(g, tile, dye='hat', k=1., around=8, closed=True): g = np.array(g); n, m_ = g.shape[:2]; m = rows(g, onhead(g.reshape(-1, 3)).reshape(n, m_, 22), closed=closed, flip=True, tile=tile, dye=dye, k=k); v = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(g, axis=0), axis=2).mean(1))]) / SIZE[tile]; i = m.F // m_; j = m.F % m_; j = np.where((j.max(1) - j.min(1) > m_ / 2)[:, None] & (j < m_ / 2), j + m_, j) if closed else j; m.UV = np.stack([j / m_ * around, v[i]], 2); return m
    def dome(y0, ease, lift, n=9):
        ys = np.linspace(y0, top - .004, n); r = None; g = []
        for y in ys: s = out(y); r = s if r is None else np.minimum(r, s * .3 + r * .7 if y < top - .05 else s); g.append(at(r + ease, y + lift * ((y - y0) / (top - y0)) ** 2))
        g.append(at(np.full(K, .02), top + lift + ease * .7)); g.append(at(np.full(K, .0001), top + lift + ease * .8)); return g
    y0 = ey + .052; tilt = lambda g, k=.18: [q + np.stack([0 * a, (q[:, 2] - z0) * k, 0 * a], 1) for q in g]
    def cap():
        g = tilt(dome(y0 - .004, .011, .008), .1); m = grid(g, 'canvas'); f = np.linspace(-1., 1., 17); r0 = np.interp(f % pi2, np.append(a, pi2), np.append(out(y0), out(y0)[0])) + .012; v = []
        for up, t in ((1, 0), (1, .5), (1, 1), (0, 1.02), (0, .5), (0, 0)): d = r0 + t * .078 * np.cos(f * 1.45) ** .6; x = np.sin(f) * d; v.append(np.stack([x, y0 - .003 + (np.cos(f) * r0) * .1 - .022 * t - 1.7 * x ** 2 * (.35 + .65 * t) + (.003 if up else -.003), np.cos(f) * d + z0], 1))
        b = grid(v, 'canvas', k=.93, around=3, closed=False); st = [grid([q + (0, .002, 0) for q in (g[0] + unit(g[0] - (0, y0, z0)) * .002, g[0] * (1, 1, 1) + (0, .014, 0) + unit(g[0] - (0, y0, z0)) * .003)], 'canvas', k=.85)]; W = onhead(g[0][:1])[0]; return [m, b, *st, *tube([(0, top + .012, z0), (0, top + .022, z0)], .008, W, 8, tile='canvas', dye='hat', k=.85)]
    def beanie(): g = tilt(dome(y0 - .01, .015, .02)); m = grid(g, 'knit'); m.P += m.normals() * (.002 * wobble(m.P, (9, 9, 9), 3))[:, None]; q = g[0]; r = unit((q - q.mean(0)) * (1, 0, 1)); return [m, grid([q + r * d + (0, h, 0) for d, h in ((-.004, .004), (.004, -.004), (.011, .002), (.012, .022), (.008, .038), (.0, .037))], 'knit', k=.88)]
    def straw():
        r = out(y0) + .012; g = [at(r * s * f + wv, y0 + h + dr) for s, h, f, wv, dr in ((1, .0, 1, .118, -.022 + .012 * np.sin(a * 2 + 1) + .004 * np.sin(a * 5)), (1, 0, 1, .06, -.008 + .006 * np.sin(a * 2 + 1)), (1, 0, 1, .008, 0), (1, .012, 1, .0, 0), (.99, .045, 1, 0, 0), (.95, .085, 1, 0, 0), (.86, .108, 1, 0, 0), (.6, .117, 1, 0, 0), (.25, .113, 1, 0, 0), (.001, .112, 1, 0, 0))]; g = tilt(g, .08); m = grid(g, 'straw', around=10); b = grid([(q * (1, 1, 1)) + unit((q - q.mean(0)) * (1, 0, 1)) * .003 for q in (g[3], g[3] + (g[4] - g[3]) * .75)], 'cotton', 'raw', hexc('#8C4238')); u = grid([g[0], g[0] - (0, .003, 0), g[1] - (0, .003, 0)], 'straw', k=.8, around=10); return [m, b, u]
    def band(): g = [at(out(y0 + .0) + d, y0 + h) for d, h in ((.002, -.014), (.009, -.012), (.0105, 0), (.009, .012), (.002, .014))]; return [grid(tilt(g, .32), 'jersey')]
    def hijab():
        m = w.m.copy(); m.UV = None; m.keep(w.head_w[m.F].min(1) > .35); m.finer(); yc = ey - .02; n = m.normals(); r = np.hypot(m.P[:, 0], m.P[:, 2] - z0); m.P += n * .012; hb = w.m.P[w.head_w > .5] - (0, 0, z0); lv = np.linspace(ey - .1, top - .01, 14); hl = np.array([support(hb, a, y, .015) for y in lv]); an = np.arctan2(m.P[:, 0], m.P[:, 2] - z0) % pi2; hh = np.array([np.interp(q, np.append(a, pi2), np.append(h_, h_[0])) for q, h_ in zip(an, hl[np.clip(np.searchsorted(lv, m.P[:, 1]), 0, 13)])]); t = np.where((m.P[:, 1] > lv[0]) & (m.P[:, 1] < lv[-1]) & (m.P[:, 2] < .05), np.maximum(1, (hh + .012) / np.maximum(r, .03)), 1); m.P[:, 0] *= t; m.P[:, 2] = (m.P[:, 2] - z0) * t + z0; m.iron(14); m.P = Skin(w.m).off(m.P, .012); m.iron(3); face_ = lambda P: np.where(P[:, 2] > .0, (np.sqrt((P[:, 0] / .083) ** 2 + ((P[:, 1] - yc) / .112) ** 2) - 1) * .08, .2); m.cut(face_(m.P)); m.whole(); m.look('jersey', 'hat', 1.); m = m.fewer(1500); l = max(m.loops(), key=lambda q: m.P[q][:, 2].mean()); J = w.J; ny = J['neck_01'][1]; B = w.m.P[np.abs(w.m.P[:, 0]) < .17]; g = []; W = []
        for i, y in enumerate(np.linspace(ey - .1, ny - .085, 9)):
            t = i / 8; s = support(B - (0, 0, z0), a, y, .02); s = np.minimum(s, .145) * (1 - .22 * (1 - t) ** 2) + .012 + .03 * t + .008 * np.sin(a * 5 + 9 * t + 2 * np.sin(a)) * np.sin(np.pi * min(1, t + .15)); q = at(s, y + (.0 if i else .01) - .04 * t * np.maximum(0, np.cos(a))); g.append(q); r_ = np.zeros((K, 22)); h = 1 - smooth(0, .5, t); r_[:, IX['Head']] = h; r_[:, IX['neck_01']] = (1 - h) * (1 - t); r_[:, IX['spine_03']] = (1 - h) * t; W.append(r_)
        d = rows(np.array(g), np.array(W), closed=True, flip=True, tile='jersey', dye='hat'); return [m, d, *hems(d, lambda c_: c_[1] > ny), turn(m, l, [(0, 0), (.004, .001), (.003, .008), (-.006, .009), (-.008, 0)], k=.82)]
    return dict(hat_cap=cap, hat_beanie=beanie, hat_straw=straw, hat_band=band, hat_hijab=hijab)
def scarves(w):
    def wound():
        J = w.J; ny = J['neck_01'][1]; K = 30; a = np.arange(K) / K * pi2; b = np.arange(12) / 12 * pi2; zn = J['neck_01'][2] + .012; o = []
        for lift, r0, thick, tall, turn_, k in ((.012, .0, .021, .034, 0., 1.), (-.018, .017, .019, .028, 1.3, .9)):
            s = support(w.m.P[(np.abs(w.m.P[:, 0]) < .13) & (w.head_w < .3)] - (0, 0, zn), a, ny + .035, .02); R = s + .02 + r0; g = []
            for i, t in enumerate(a): d = np.array([math.sin(t), 0, math.cos(t)]); c = d * R[i] + (0, ny + .03 + lift - .034 * max(0, math.cos(t)) + .008 * math.sin(t * 2 + turn_), zn); f = 1 + .13 * np.sin(b * 3 + t * 4 + turn_) + .07 * np.sin(b * 5 - t * 3); g.append(c + (np.cos(b) * thick * f)[:, None] * d + (np.sin(b) * tall * f)[:, None] * (0, 1, 0))
            g = np.array(g); W = np.zeros((K, 12, 22)); W[..., IX['spine_03']] = .55; W[..., IX['neck_01']] = .45; g = np.concatenate([g, g[:1]]); W = np.concatenate([W, W[:1]]); r = rows(g, W, closed=True, tile='knit', dye='scarf', k=k); i, j = r.F // 12, r.F % 12; j = np.where((j.max(1) - j.min(1) > 6)[:, None] & (j < 6), j + 12, j); r.UV = np.stack([j / 12 * 2, i / K * 5], 2)
            if (r.normals() * (r.P - g.mean((0, 1)))).sum() < 0: r.F = r.F[:, ::-1]; r.UV = r.UV[:, ::-1]
            o.append(r)
        return o
    return {'scarf_' + w.sex: wound}

def shade(m, w, own=True):
    """Less light in folds, under collars and between arm and body."""
    T = [tree(m)] + ([w.tree] if own else []); r = np.random.default_rng(1); D = r.normal(size=(20, 3)); D /= np.linalg.norm(D, axis=1, keepdims=True); N = m.N; u, i = np.unique(np.round(np.concatenate([m.P, N], 1), 4), axis=0, return_inverse=True); o = np.zeros(len(u))
    for a, q in enumerate(u):
        n = q[3:]; d = unit(D + n * 1.02); p = Vector(q[:3] + n * .003); o[a] = sum(1 for x in d if all(t.ray_cast(p, Vector(x), .1)[0] is None for t in T)) / len(d)
    s = .5 + .5 * o[i.reshape(-1)] ** .8; m.C = s if m.C is None else m.C * s; return m

if __name__ == '__main__':
    want = sys.argv[3:]; pieces = {}; rest = {}; size = {}
    for sex in 'fm':
        w = Who(sex); w.tree = tree(w.skin.m); rest[sex] = np.array([w.J[b] - (0, w.floor, 0) for b in BONES]); size[sex] = w.scale
        for k, m in bits(w).items(): pieces[k] = (shade(m, w, False), sex)
        for k, f in {**tops(w), **bottoms(w), **feet(w), **scarves(w), **({**hairs(w), **hats(w)} if sex == 'f' else hairs_m(w))}.items():
            if want and not any(k.startswith(x) for x in want): continue
            parts = sorted(f(), key=lambda p: hasattr(p, 'collar')); m = shade(join(parts), w, not k.startswith(('hair', 'hat', 'beard'))); n = sum(len(p.F) for p in parts if hasattr(p, 'collar'))
            if n: c = m.copy(); own = np.arange(len(m.F)) >= len(m.F) - n; c.keep(own); m.keep(~own); pieces[k.replace('top_', 'collar_')] = (c, sex)                 # a scarf takes the place of a collar or a hood
            pieces[k] = (m, sex); print(k, len(m.F), n, flush=True)
        for k, (m, s) in pieces.items():
            if s == sex: m.P = m.P - (0, w.floor, 0)
    if os.environ.get('KEEP'): import pickle; pickle.dump((pieces, rest, size), open(os.environ['KEEP'], 'wb'))
    write(OUT + '/people.bin', pieces, rest, size)
