"""The tools of the tailor (people.py): bodies read from the packs, cloth that is laid around a body, cut, folded and hemmed, and the way into the file of the game.
Coordinates are those of the packs: metres, y up, the face looks to +z, arms stretched out along x."""
import bpy, bmesh, json, struct, gzip, math, os, numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
from scipy.spatial import cKDTree
from scipy import sparse
from fabrics_index import TILES
SIDE = ['clavicle', 'upperarm', 'lowerarm', 'hand', 'thigh', 'calf', 'foot', 'ball']
BONES = ['pelvis', 'spine_01', 'spine_02', 'spine_03', 'neck_01', 'Head', *[b + '_l' for b in SIDE], *[b + '_r' for b in SIDE]]; IX = {b: i for i, b in enumerate(BONES)}
DYES = dict(raw=0, skin=1, top=2, hair=3, trim=4, hat=5, bottom=6, shoes=7, scarf=10); pi2 = 2 * math.pi            # trim = the second colour of a top: stripes
SIZE = dict(skin=.12, jersey=.09, denim=.1, canvas=.1, cotton=.12, plaid=.17, knit=.13, cable=.2, leather=.16, oilskin=.3, hair=.09, straw=.1, fleece=.13, metal=.08, sole=.09, eye=1.)          # metres of cloth in one picture
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)]) ** 2.2
def unit(v): return v / np.maximum(np.linalg.norm(v, axis=-1, keepdims=True), 1e-9)
def wobble(p, f, seed):
    """Soft noise (-1..1) at points p; f = waves per metre along x, y, z."""
    r = np.random.default_rng(seed); q = np.asarray(p) * np.asarray(f) * pi2; out = 0
    for i in range(5): d = r.normal(size=3); d /= np.linalg.norm(d); out = out + np.sin(q @ d * (1 + .35 * i) + r.uniform(0, 9) + .8 * np.sin(q @ r.normal(size=3) * .4 + i))
    return out / 2.6

class Mesh:
    """Points P with the bones that carry them W, triangles F; every triangle has a cloth T, a dye D and a colour K (factor on the dye, or the colour itself)."""
    def __init__(s, P, W, F, tile='skin', dye='skin', k=1., uv=None):
        s.P, s.W, s.F = np.asarray(P, float), np.asarray(W, float), np.asarray(F, int).reshape(-1, 3); n = len(s.F); s.T = np.full(n, TILES.index(tile)); s.D = np.full(n, DYES[dye]); s.K = np.ones((n, 3)) * k; s.UV = uv; s.N = None; s.G = np.zeros(n, int); s.C = None
    def copy(s): m = Mesh(s.P.copy(), s.W.copy(), s.F.copy()); m.T, m.D, m.K, m.G = s.T.copy(), s.D.copy(), s.K.copy(), s.G.copy(); m.UV = None if s.UV is None else s.UV.copy(); m.N = None if s.N is None else s.N.copy(); m.C = None if s.C is None else s.C.copy(); return m
    def keep(s, faces, tidy=True):
        s.F, s.T, s.D, s.K, s.G = s.F[faces], s.T[faces], s.D[faces], s.K[faces], s.G[faces]
        if s.UV is not None: s.UV = s.UV[faces]
        if tidy and len(s.F):
            u, i = np.unique(s.F, return_inverse=True); s.P, s.W, s.F = s.P[u], s.W[u], i.reshape(-1, 3)
            if s.N is not None: s.N = s.N[u]
            if s.C is not None: s.C = s.C[u]
        return s
    def cut(s, f, side=True):
        """Cut along f = 0 (f: a value for every point, or a function of the points). side=True keeps f > 0; None keeps both and returns which triangles lie above."""
        f = np.asarray(f(s.P) if callable(f) else f, float).copy(); f[np.abs(f) < 1e-5] = 1e-5; pos = f[s.F] > 0; n = pos.sum(1); whole = (n == 0) | (n == 3); c = np.where(~whole)[0]
        if len(c):
            lone = np.where(n[c] == 1, np.argmax(pos[c], 1), np.argmin(pos[c], 1)); V = np.stack([s.F[c, (lone + i) % 3] for i in range(3)], 1); ends = np.concatenate([V[:, [0, 1]], V[:, [0, 2]]]); q, inv = np.unique(np.sort(ends, 1), axis=0, return_inverse=True); inv = inv.reshape(-1); a, b = q[:, 0], q[:, 1]; t = (f[a] / (f[a] - f[b]))[:, None]; base = len(s.P)
            s.P = np.concatenate([s.P, s.P[a] + (s.P[b] - s.P[a]) * t]); s.W = np.concatenate([s.W, s.W[a] + (s.W[b] - s.W[a]) * t])
            if s.N is not None: s.N = np.concatenate([s.N, unit(s.N[a] + (s.N[b] - s.N[a]) * t)])
            if s.C is not None: s.C = np.concatenate([s.C, s.C[a] + (s.C[b] - s.C[a]) * t[:, 0]])
            m = len(c); ab, ac = base + inv[:m], base + inv[m:]; new = np.concatenate([np.stack([V[:, 0], ab, ac], 1), np.stack([ab, V[:, 1], V[:, 2]], 1), np.stack([ab, V[:, 2], ac], 1)]); w = np.where(whole)[0]
            up = np.concatenate([n[w] == 3, n[c] == 1, n[c] == 2, n[c] == 2]); src = np.concatenate([w, c, c, c])
            if s.UV is not None:
                cu = np.stack([s.UV[c, (lone + i) % 3] for i in range(3)], 1); fa = f[V]; k1 = (fa[:, 0] / (fa[:, 0] - fa[:, 1]))[:, None]; k2 = (fa[:, 0] / (fa[:, 0] - fa[:, 2]))[:, None]; e1 = cu[:, 0] + (cu[:, 1] - cu[:, 0]) * k1; e2 = cu[:, 0] + (cu[:, 2] - cu[:, 0]) * k2
                s.UV = np.concatenate([s.UV[w], np.stack([cu[:, 0], e1, e2], 1), np.stack([e1, cu[:, 1], cu[:, 2]], 1), np.stack([e1, cu[:, 2], e2], 1)])
            s.F = np.concatenate([s.F[w], new]); s.T, s.D, s.K, s.G = s.T[src], s.D[src], s.K[src], s.G[src]
        else: up = n == 3
        return up if side is None else s.keep(up if side else ~up)
    def finer(s):
        """Every triangle becomes four."""
        e = np.sort(np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]), 1); q, i = np.unique(e, axis=0, return_inverse=True); m = len(s.F); i = i.reshape(-1) + len(s.P); ab, bc, ca = i[:m], i[m:2 * m], i[2 * m:]
        s.P = np.concatenate([s.P, s.P[q].mean(1)]); s.W = np.concatenate([s.W, s.W[q].mean(1)]); a, b, c = s.F.T; s.F = np.concatenate([np.stack(x, 1) for x in ((a, ab, ca), (ab, b, bc), (ca, bc, c), (ab, bc, ca))])
        for k in 'TDKG': setattr(s, k, np.concatenate([getattr(s, k)] * 4))
        return s
    def edges(s):
        """All edges, and those at the rim (they belong to one triangle), in the direction of their triangle."""
        d = np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]], s.F[:, [2, 0]]]); q, i, n = np.unique(np.sort(d, 1), axis=0, return_inverse=True, return_counts=True); return q, d[n[i.reshape(-1)] == 1]
    def iron(s, n, hold=0., rim=True):
        """Lay the cloth smooth, n times; points at the rim only follow their neighbours at the rim."""
        q, r = s.edges(); on = np.zeros(len(s.P), bool); on[r.ravel()] = True; e = q[~(on[q[:, 0]] | on[q[:, 1]])]; one = q[on[q[:, 0]] != on[q[:, 1]]]; inner = np.where(on[one[:, 0]], one[:, 1], one[:, 0]); outer = np.where(on[one[:, 0]], one[:, 0], one[:, 1])
        I = np.concatenate([e[:, 0], e[:, 1], inner, *([r[:, 0], r[:, 1]] if rim else [])]); J = np.concatenate([e[:, 1], e[:, 0], outer, *([r[:, 1], r[:, 0]] if rim else [])]); A = sparse.csr_matrix((np.ones(len(I)), (I, J)), shape=(len(s.P),) * 2); d = np.asarray(A.sum(1)).ravel(); some = d > 0
        for _ in range(n): m = (A @ s.P)[some] / d[some, None]; s.P[some] += (m - s.P[some]) * .6 * (1 - hold)
        return s
    def normals(s):
        a, b, c = s.P[s.F[:, 0]], s.P[s.F[:, 1]], s.P[s.F[:, 2]]; f = np.cross(b - a, c - a); _, inv = np.unique(np.round(s.P, 5), axis=0, return_inverse=True); inv = inv.reshape(-1); n = np.zeros((inv.max() + 1, 3))
        for i in range(3): np.add.at(n, inv[s.F[:, i]], f)
        return unit(n)[inv]
    def fewer(s, tris):
        """The same shape with fewer triangles; its light still comes from the fine one."""
        fine = cKDTree(s.P); N = s.normals(); me = bpy.data.meshes.new('x'); me.from_pydata(s.P.tolist(), [], s.F.tolist()); o = bpy.data.objects.new('x', me); bpy.context.scene.collection.objects.link(o); m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(s.F)); m.use_collapse_triangulate = True
        e = o.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh(); P = np.empty(len(e.vertices) * 3); e.vertices.foreach_get('co', P); P = P.reshape(-1, 3); e.calc_loop_triangles(); F = np.empty(len(e.loop_triangles) * 3, int); e.loop_triangles.foreach_get('vertices', F); bpy.data.objects.remove(o); bpy.data.meshes.remove(me)
        d, i = fine.query(P, k=4); w = 1 / (d + 1e-4); w /= w.sum(1, keepdims=True); r = Mesh(P, (s.W[i] * w[..., None]).sum(1), F.reshape(-1, 3)); r.N = unit((N[i] * w[..., None]).sum(1)); r.T[:], r.D[:], r.K[:] = s.T[0], s.D[0], s.K[0]
        if s.C is not None: r.C = (s.C[i] * w).sum(1)
        return r
    def loops(s):
        """The rims, each as a closed row of points."""
        _, r = s.edges(); go = {}
        for a, b in r: go.setdefault(int(a), []).append(int(b))
        out = []
        while go:
            a = next(iter(go)); row = [a]
            while True:
                n = go.get(row[-1]);
                if not n: break
                b = n.pop();
                if not n: del go[row[-1]]
                if b == row[0]: break
                row.append(b)
            if len(row) > 6: out.append(row)
        return out
    def whole(s):
        """Only the biggest piece; loose snippets go."""
        from scipy.sparse.csgraph import connected_components as cc
        n = len(s.P); e = np.concatenate([s.F[:, [0, 1]], s.F[:, [1, 2]]]); _, l = cc(sparse.csr_matrix((np.ones(len(e)), (e[:, 0], e[:, 1])), shape=(n, n)), False); f = l[s.F[:, 0]]; return s.keep(f == np.bincount(f).argmax())
    def look(s, tile=None, dye=None, k=None, where=slice(None)):
        if tile: s.T[where] = TILES.index(tile)
        if dye: s.D[where] = DYES[dye]
        if k is not None: s.K[where] = k
        return s
def join(ms):
    ms = [m for m in ms if m is not None and len(m.F)]; at = np.cumsum([0] + [len(m.P) for m in ms]); r = Mesh(np.concatenate([m.P for m in ms]), np.concatenate([m.W for m in ms]), np.concatenate([m.F + a for m, a in zip(ms, at)]))
    for k in 'TDKG': setattr(r, k, np.concatenate([getattr(m, k) for m in ms]))
    r.N = np.concatenate([m.normals() if m.N is None else m.N for m in ms]); r.C = np.concatenate([np.ones(len(m.P)) if m.C is None else m.C for m in ms]); r.UV = np.concatenate([wrap(m) if m.UV is None else m.UV for m in ms]); return r

def wrap(m, axis=None):
    """How the cloth lies: around the body, around each arm and each leg, so that rows of stitches run the right way."""
    uv = np.zeros((len(m.F), 3, 2)); c = m.P[m.F].mean(1); size = np.array([SIZE[t] for t in TILES] + [1.] * 4)[m.T]; P = m.P[m.F]; n = unit(np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])); arm = (np.abs(c[:, 0]) > .2) & (c[:, 1] > 1.2); leg = (c[:, 1] < .82) & (np.abs(c[:, 0]) > .02) & ~arm; up = (np.abs(n[:, 1]) > .8) & ~arm & (c[:, 1] > .2); sg = np.sign(c[:, 0])[:, None]
    def around(a, b, girth, along, w):
        k = np.maximum(1, np.round(girth / size[w]))[:, None]; t = np.arctan2(a, b) / pi2; t = t - np.round(t - t[:, :1]); uv[w] = np.stack([t * k, along / size[w][:, None]], 2)
    w = ~arm & ~leg; around(P[w][..., 0], P[w][..., 2] + .02, .95, -P[w][..., 1], w); w = arm; around(P[w][..., 2] + .06, P[w][..., 1] - 1.43, .36, np.abs(P[w][..., 0]), w); w = leg; around(P[w][..., 0] - sg[w] * .1, P[w][..., 2] + .04, .46, -P[w][..., 1], w)
    w = up; uv[w] = np.stack([P[w][..., 0], P[w][..., 2]], 2) / size[w][:, None, None]; return uv

def gltf(path):
    """The meshes of a pack file: (name, material, points, uv, weights by bone name, triangles), and where its joints rest."""
    g = json.load(open(path)); buf = [open(os.path.join(os.path.dirname(path), b['uri']), 'rb').read() for b in g['buffers']]; kind = {5120: 'i1', 5121: 'u1', 5122: '<i2', 5123: '<u2', 5125: '<u4', 5126: '<f4'}; wide = dict(SCALAR=1, VEC2=2, VEC3=3, VEC4=4, MAT4=16)
    def acc(i):
        a = g['accessors'][i]; v = g['bufferViews'][a['bufferView']]; t = np.dtype(kind[a['componentType']]); n = wide[a['type']]; at = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or t.itemsize * n; raw = np.frombuffer(buf[v['buffer']], 'u1')[at:at + st * (a['count'] - 1) + t.itemsize * n]
        r = np.stack([np.frombuffer(raw.tobytes(), 'u1')[np.arange(a['count'])[:, None] * st + np.arange(t.itemsize * n)]]).reshape(a['count'], -1).copy().view(t); return r.astype(float) / (np.iinfo(t).max if a.get('normalized') else 1)
    N = g['nodes']; par = {c: i for i, n in enumerate(N) for c in n.get('children', [])}
    def M(i):
        n = N[i]; x, y, z, w = n.get('rotation', [0, 0, 0, 1]); m = np.eye(4); m[:3, :3] = np.array([[1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)], [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)], [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)]]) * np.array(n.get('scale', [1, 1, 1])); m[:3, 3] = n.get('translation', [0, 0, 0]); return M(par[i]) @ m if i in par else m
    joints = {n['name']: M(i)[:3, 3] for i, n in enumerate(N) if 'name' in n}; out = []
    for n in N:
        if 'mesh' in n and 'skin' in n:
            names = [N[j]['name'] for j in g['skins'][n['skin']]['joints']]
            for p in g['meshes'][n['mesh']]['primitives']:
                a = p['attributes']; J = acc(a['JOINTS_0']).astype(int); w = acc(a['WEIGHTS_0']); W = np.zeros((len(J), len(names))); np.add.at(W, (np.arange(len(J))[:, None], J), w); W /= W.sum(1, keepdims=True); out.append((n['name'], g['materials'][p['material']]['name'], acc(a['POSITION']), acc(a['TEXCOORD_0']), {k: W[:, i] for i, k in enumerate(names) if W[:, i].any()}, acc(p['indices']).astype(int).reshape(-1, 3)))
    return out, joints
def weld(P, F, tol=1e-4):
    q, a, i = np.unique(np.round(P / tol), axis=0, return_index=True, return_inverse=True); f = i.reshape(-1)[F]; ok = (f[:, 0] != f[:, 1]) & (f[:, 1] != f[:, 2]) & (f[:, 0] != f[:, 2]); return a, f, ok
def bone(n): return n if n in IX else 'pelvis' if n == 'root' else 'ball_' + n[-1] if n.startswith('ball_leaf') else 'hand_' + n[-1] if n.split('_')[0] in ('thumb', 'index', 'middle', 'ring', 'pinky') else None
def carried(w, n):
    W = np.zeros((n, 22))
    for k, v in w.items(): W[:, IX[bone(k)]] += v
    return W

class Skin:
    """A body to lay cloth on: how far a point is from it, and which bones carry what lies there."""
    def __init__(s, m):
        f = m.copy(); f.finer(); f.finer(); s.P, s.N, s.W = f.P, f.normals(), f.W; s.t = cKDTree(s.P); s.m = m
    def off(s, P, d, only=None):
        """Push points out until they are d away from the skin."""
        dist, i = s.t.query(P); n = s.N[i]; h = ((P - s.P[i]) * n).sum(1); need = np.maximum(0, d - h)[:, None] * n; return P + need
    def carry(s, P, k=24):
        d, i = s.t.query(P, k=k); w = np.exp(-(d / (d[:, :1] + .02)) ** 2 * 1.5); W = (s.W[i] * w[..., None]).sum(1); return W / W.sum(1, keepdims=True)

def tree(m): return BVHTree.FromPolygons(m.P.tolist(), m.F.tolist())
def rows(grid, W, closed=False, flip=False, **k):
    """A surface from rows of points: grid (n, m, 3)."""
    n, m = grid.shape[:2]; i, j = np.meshgrid(np.arange(n - 1), np.arange(m if closed else m - 1), indexing='ij'); i, j = i.ravel(), j.ravel(); q = (j + 1) % m; a, b, c, d = i * m + j, i * m + q, (i + 1) * m + q, (i + 1) * m + j; F = np.concatenate([np.stack([a, b, c], 1), np.stack([a, c, d], 1)]); F = F[:, ::-1] if flip else F; return Mesh(grid.reshape(-1, 3), W.reshape(-1, 22), F, **k)
def tube(pts, r, W, sides=6, flat=1., caps=True, up=(0, 1, 0), **k):
    """A cord along points; r may change along the way, flat < 1 presses it."""
    p = np.asarray(pts, float); n = len(p); t = unit(np.gradient(p, axis=0)); r = np.broadcast_to(r, n); u = np.asarray(up, float); g = []; a = np.arange(sides) / sides * pi2
    for i in range(n): x = np.cross(u, t[i]); x = x if np.linalg.norm(x) > 1e-3 else np.cross((1, 0, .1), t[i]); x = unit(x); y = np.cross(t[i], x); u = y; g.append(p[i] + r[i] * (np.cos(a)[:, None] * x + flat * np.sin(a)[:, None] * y))
    g = np.array(g); W = np.broadcast_to(np.asarray(W)[:, None] if np.ndim(W) == 2 else W, (n, sides, 22)).copy(); m = rows(g, W, closed=True, **k)
    if caps:
        c = [Mesh(np.concatenate([g[e], p[e:e + 1] if e == 0 else p[-1:]]), np.concatenate([W[e], W[e, :1]]), [(j, sides, (j + 1) % sides) if e == 0 else ((j + 1) % sides, sides, j) for j in range(sides)], **k) for e in (0, -1)]; return [m, *c]
    return [m]

def write(path, pieces, rest, scale):
    """pieces: name -> (Mesh, whose skeleton). One record per corner that differs: place, light, cloth, dye, colour, bones. Stored column by column as differences, which packs to half the size."""
    head, blob, tris, verts = [], b'', 0, 0; col = lambda a, t: np.diff(np.asarray(a, np.int64), axis=0, prepend=0).T.astype(t).tobytes()
    for name, (m, who) in pieces.items():
        c = m.F.ravel(); f = np.repeat(np.arange(len(m.F)), 3); uv = wrap(m) if m.UV is None else m.UV; uv = uv - np.floor(uv.min(1, keepdims=True)); shade = np.ones(len(m.P)) if m.C is None else m.C; k = m.K[f] * shade[c][:, None]; k = np.where((m.D[f] == 0)[:, None], k, k / 2); w = m.W[c]; o = np.argsort(-w, 1, kind='stable')[:, :4]; v = np.take_along_axis(w, o, 1); v /= v.sum(1, keepdims=True); q = np.round(v * 51).astype(int); q[:, 0] += 51 - q.sum(1)
        r = np.concatenate([np.round(m.P[c] * scale[who] / 2.5 * 8191), np.round(np.clip(uv.reshape(-1, 2), 0, 7.9) * 256), np.round(np.clip(m.N[c], -1, 1) * 127), np.round(np.sqrt(np.clip(k, 0, 1)) * 127), m.T[f][:, None], m.D[f][:, None], np.where(q > 0, o, 0), q * 5], 1).astype(int)          # 3 place, 2 cloth, 3 light, 3 colour, tile, dye, 4 bones, 4 weights
        g = r[:, 1] // 160; u, i = np.unique(np.concatenate([g[:, None], r], 1), axis=0, return_inverse=True); u = u[:, 1:]; i = i.reshape(-1, 3); i = i[np.argsort(i.min(1), kind='stable')]; t = np.argmin(i, 1); i = np.stack([i[np.arange(len(i)), (t + j) % 3] for j in range(3)], 1); assert len(u) < 65536, name
        head.append(dict(n=name, who=who, v=len(u), i=i.size)); blob += col(u[:, :5], '<i2') + col(u[:, 5:], 'i1') + np.diff(i[:, 0], prepend=0).astype('<i2').tobytes() + (i[:, 1:] - i[:, :1]).T.astype('<u2').tobytes(); tris += len(i); verts += len(u)
    j = json.dumps(dict(bones=BONES, rest={k: np.round(v * scale[k], 4).tolist() for k, v in rest.items()}, pieces=head), separators=(',', ':')).encode(); z = gzip.compress(struct.pack('<I', len(j)) + j + blob, 9, mtime=0); open(path, 'wb').write(z); print(os.path.basename(path), len(head), 'pieces', tris, 'triangles', verts, 'points', len(z) // 1024, 'KB')
