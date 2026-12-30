"""Blender (bpy): the tools with which the buildings of the island are made, and the way out of Blender into the game.
A zone is a set of parts; every part has one mesh per surface (surfaces.py). Coordinates are those of the game: metres, y up, +z to the south.
Bevelled edges are lighter where hands and weather have worn them, feet of walls are dirty, corners get their shade from Cycles.
Run a zone with: python3 -m venv v && v/bin/pip install bpy==5.3.1 numpy pillow && v/bin/python scripts/art/workshop.py public/art [file.blend]"""
import sys, os, gzip, json, math, struct, random
import numpy as np, bpy
from strips import STRIPS, WIDE
from mathutils import Matrix, Vector
pi = math.pi; R = random.Random(5)
SPAN = dict(stone=2, plaster=3, lime=3, rock=2, tiles=2, wood=2.2, brick=1.2, glass=1); STRIP = dict(light=(.015, .29), dark=(.325, .6)); IRON = (.83, .97); LONGWISE = ('wood', 'boat')

def hexc(s):
    """A colour as light, the way three.js multiplies it."""
    return np.array([(lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(s[i:i + 2], 16) / 255) for i in (1, 3, 5)])
def rnd3(p, f, s=0):
    """Soft noise in space, about -1..1."""
    x, y, z = (p[..., i] * f + s * 7.3 for i in range(3)); return (np.sin(x * 1.7 + 1.3 * np.sin(z * 1.1 + y * .9)) + np.sin(y * 2.1 + 1.7 * np.sin(x * .8)) + np.sin(z * 1.9 + 1.1 * np.sin(y * 1.3 + x))) / 2.4
def T(x=0, y=0, z=0, ry=0, rx=0, rz=0, s=1): return Matrix.Translation((x, y, z)) @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Scale(s, 4)

class Zone:
    def __init__(self): self.heaps = {}; self.part = 'body'; self.at = Matrix(); self.dirt = .5; self.old = 1; self.n = 0; self.paint = 'plaster'
    def put(self, mat, P, N, U, F, tint, gloss=1.):
        """Points, normals, picture places and triangles; `tint` = one colour or one per point; `gloss` < 1 = wet or worn smooth. Plain painted things use the picture `paint`."""
        mat = self.paint if mat == 'plaster' else mat; P = np.asarray(P, float); N = np.asarray(N, float); M = np.array(self.at); P = P @ M[:3, :3].T + M[:3, 3]; N = N @ np.linalg.inv(M[:3, :3]); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-12
        h = self.heaps.setdefault((self.part, mat), dict(P=[], N=[], U=[], C=[], F=[], n=0)); c = np.broadcast_to(np.asarray(tint, float), (len(P), 3)); g = np.broadcast_to(np.asarray(gloss, float), (len(P),))
        for k, v in (('P', P), ('N', N), ('U', np.asarray(U, float)), ('C', np.concatenate([c, g[:, None]], 1)), ('F', np.asarray(F, int) + h['n'])): h[k].append(v)
        h['n'] += len(P); self.n += 1
    def uv(self, mat, a, b, sa, sb, grain, off):
        """Places in the picture for a side: `a` runs along it, `b` across, in metres."""
        if mat == 'boat': s0, s1 = STRIPS[grain]; e = .004 / WIDE; s0, s1 = s0 + e, s1 - e; w = min(1, sb / WIDE / (s1 - s0)); return np.stack([a / WIDE + off * 7, s0 + (s1 - s0) * ((1 - w) * (off % 1) + w * (b / max(sb, 1e-6)))], -1)
        if mat == 'wood': s0, s1 = IRON if grain == 'iron' else STRIP[grain]; w = min(1, sb / .7); at = s0 + (s1 - s0) * (1 - w) * off; return np.stack([a / 2.2 + off * 7, at + (s1 - s0) * w * (b / max(sb, 1e-6))], -1)
        if mat == 'rock' and grain == 'slab': return np.stack([a / 2 + off, .345 + .22 * b / max(sb, 1e-6)], -1)          # one long slab
        if mat == 'rock': return np.stack([a / 2 + off, 1 - .4 * np.minimum(1, b / 1.05)], -1)
        return np.stack([a / SPAN[mat], -b / SPAN[mat]], -1)
    def box(self, mat, x0, y0, z0, x1, y1, z1, tint='#FFFFFF', grain='light', bevel=.012, skip='', cell=.5, wob=0., wear=1.22):
        """A box between two corners. `skip` = sides nobody sees (n s e w u d); `wob` = how crooked its corners are (metres)."""
        lo, hi = np.array([x0, y0, z0], float), np.array([x1, y1, z1], float); size = hi - lo; b = min(bevel, size.min() * .32); base = hexc(tint) if isinstance(tint, str) else np.asarray(tint); off = R.random(); vary = 1 + (.2 * R.random() - .1) * (mat in LONGWISE); long = int(size.argmax())
        off3 = np.array([[[[R.uniform(-wob, wob) for _ in range(3)] for _ in 'ab'] for _ in 'ab'] for _ in 'ab']) if wob else None
        def bend(p):
            if off3 is None: return p
            t = np.clip((p - lo) / size, 0, 1); out = p.copy()
            for i in (0, 1):
                for j in (0, 1):
                    for k in (0, 1): out += ((t[:, 0] if i else 1 - t[:, 0]) * (t[:, 1] if j else 1 - t[:, 1]) * (t[:, 2] if k else 1 - t[:, 2]))[:, None] * off3[i, j, k]
            return out
        def places(ax, p):
            al, up = (2, 1) if ax == 0 else (0, 2) if ax == 1 else (0, 1)
            if mat in LONGWISE and long == up: al, up = up, al
            q = p if mat not in ('wood', 'rock', 'boat') else p - lo; return self.uv(mat, p[:, al], q[:, up], size[al], size[up], grain, off)
        P, N, U, F, C = [], [], [], [], []; n = 0; corner = {}
        for ax in range(3):
            i, j = [k for k in range(3) if k != ax]
            for s, name in ((0, 'wdn'[ax]), (1, 'eus'[ax])):
                if name in skip: continue
                nu, nv = max(1, math.ceil(size[i] / cell)), max(1, math.ceil(size[j] / cell)); g = np.stack(np.meshgrid(np.linspace(lo[i] + b, hi[i] - b, nu + 1), np.linspace(lo[j] + b, hi[j] - b, nv + 1), indexing='ij'), -1).reshape(-1, 2); p = np.empty((len(g), 3)); p[:, i], p[:, j], p[:, ax] = g[:, 0], g[:, 1], (lo, hi)[s][ax]; m = np.zeros(3); m[ax] = 2 * s - 1
                flip = (s == 1) ^ (ax == 1)
                for a in range(nu):
                    for c in range(nv): q = n + a * (nv + 1) + c; k = (q, q + nv + 1, q + nv + 2, q + 1); F += [(k[0], k[1], k[2]), (k[0], k[2], k[3])] if flip else [(k[0], k[2], k[1]), (k[0], k[3], k[2])]
                for a in (0, 1):
                    for c in (0, 1): e = [0, 0, 0]; e[i], e[j], e[ax] = a, c, s; corner[(ax, *e)] = n + a * nu * (nv + 1) + c * nv
                P.append(p); N.append(np.tile(m, (len(p), 1))); U.append(places(ax, p)); C.append(np.tile(base * vary, (len(p), 1))); n += len(p)
        if b > .002:                                                              # the worn edges: from the corner of one side to the corner of the next
            def add(ids, mids):
                nonlocal n; q = np.concatenate(P); v = q[ids]; m = np.concatenate(N)[ids]; ax = int(np.abs(m[0]).argmax()); f = [(n, n + 1, n + 2)] + ([(n, n + 2, n + 3)] if len(ids) == 4 else []); face = np.cross(v[1] - v[0], v[2] - v[0])
                if face @ m.mean(0) < 0: f = [(a, d, c) for a, c, d in f]
                P.append(v); N.append(m); U.append(places(ax, v)); C.append(np.tile(base * vary * wear, (len(ids), 1))); F.extend(f); n += len(ids)
            for ax in range(3):
                i, j = [k for k in range(3) if k != ax]
                for a in (0, 1):
                    for c in (0, 1):
                        e0 = [0, 0, 0]; e0[i], e0[j] = a, c; e1 = list(e0); e1[ax] = 1; ks = [(i, *e0), (i, *e1), (j, *e1), (j, *e0)]
                        if all(k in corner for k in ks): add([corner[k] for k in ks], None)
            for e in np.ndindex(2, 2, 2):
                ks = [(ax, *e) for ax in range(3)]
                if all(k in corner for k in ks): add([corner[k] for k in ks], None)
        self.put(mat, bend(np.concatenate(P)), np.concatenate(N), np.concatenate(U), F, np.concatenate(C)); return self
    def block(self, mat, x, y, z, w, h, d, **o): return self.box(mat, x - w / 2, y, z - d / 2, x + w / 2, y + h, z + d / 2, **o)
    def beam(self, a, b, w, h, mat='wood', **o):
        """A plank or beam between two points."""
        a, b = Vector(a), Vector(b); d = (b - a); L = d.length; d.normalize(); up = Vector((1, 0, 0)) if abs(d.y) > .95 else Vector((0, 1, 0)); u = (up - d * up.dot(d)).normalized(); s = d.cross(u); keep = self.at
        self.at = keep @ Matrix(((d.x, u.x, s.x, a.x), (d.y, u.y, s.y, a.y), (d.z, u.z, s.z, a.z), (0, 0, 0, 1))); o.setdefault('grain', 'dark'); self.box(mat, 0, -h / 2, -w / 2, L, h / 2, w / 2, **o); self.at = keep; return self
    def turn(self, at, prof, tint, mat='plaster', n=14, grain='light', gloss=1., smooth=True, sides=2 * pi):
        """A shape that is turned around its axis (y): `prof` = [(radius, height)...] from the bottom up the outside."""
        prof = np.array(prof, float); k = len(prof); a = np.linspace(0, sides, n + 1); d = np.gradient(prof, axis=0); nr, ny = d[:, 1], -d[:, 0]; l = np.hypot(nr, ny) + 1e-9; nr, ny = nr / l, ny / l; ln = np.concatenate([[0], np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]); off = R.random(); P, N, U, F = [], [], [], []
        def ring(i, nx, nyy):
            for q in a: P.append((prof[i, 0] * math.cos(q), prof[i, 1], prof[i, 0] * math.sin(q))); N.append((nx * math.cos(q), nyy, nx * math.sin(q))); r = max(prof[:, 0]); U.append(tuple(self.uv(mat, np.array(ln[i]), np.array(q * r), ln[-1], 2 * pi * r, grain, off)) if mat in LONGWISE else (q * r / SPAN[mat], -ln[i] / SPAN[mat]))
        w = n + 1
        for i in range(k - 1):
            if smooth: 
                if i == 0: ring(0, nr[0], ny[0])
                ring(i + 1, nr[i + 1], ny[i + 1]); b0, b1 = i * w, (i + 1) * w
            else: e = prof[i + 1] - prof[i]; q = math.hypot(*e) + 1e-9; ring(i, e[1] / q, -e[0] / q); ring(i + 1, e[1] / q, -e[0] / q); b0, b1 = 2 * i * w, (2 * i + 1) * w
            for j in range(n): F += [(b0 + j, b1 + j, b1 + j + 1), (b0 + j, b1 + j + 1, b0 + j + 1)]
        keep = self.at; self.at = keep @ at; self.put(mat, P, N, U, F, hexc(tint) if isinstance(tint, str) else tint, gloss); self.at = keep; return self
    def rod(self, a, b, r, tint, mat='plaster', n=7, r2=None, **o):
        """A round stick, a pipe, a handle, between two points."""
        a, b = Vector(a), Vector(b); d = b - a; q = Vector((0, 1, 0)).rotation_difference(d).to_matrix().to_4x4(); L = d.length; r2 = r if r2 is None else r2; return self.turn(Matrix.Translation(a) @ q, [(0, 0), (r, 0), (r2, L), (0, L)], tint, mat, n, smooth=False, **o)
    def tube(self, pts, r, tint, mat='plaster', n=6, gloss=1.):
        """A rope, a cable or a bent wire through many points."""
        p = np.array(pts, float); t = np.gradient(p, axis=0); t /= np.linalg.norm(t, axis=1, keepdims=True) + 1e-9; u = np.cross(t[0], (0, 1, 0) if abs(t[0][1]) < .9 else (1, 0, 0)); P, N, U, F = [], [], [], []; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(p, axis=0), axis=1))])
        for i in range(len(p)):
            u = u - t[i] * (u @ t[i]); u /= np.linalg.norm(u) + 1e-9; v = np.cross(t[i], u)
            for j in range(n + 1): q = 2 * pi * j / n; m = u * math.cos(q) + v * math.sin(q); P.append(p[i] + m * r); N.append(m); U.append((L[i] / 2, j / n * .1))
        for i in range(len(p) - 1):
            for j in range(n): a = i * (n + 1) + j; b = a + n + 1; F += [(a, a + 1, b + 1), (a, b + 1, b)]
        self.put(mat, P, N, U, F, hexc(tint) if isinstance(tint, str) else tint, gloss); return self
    def grid(self, f, nu, nv, tint, mat='plaster', uv=None, both=False, face=None):
        """A bent sheet: f(u, v) gives the points, 0..1 both ways; `face` = where its good side looks."""
        g = np.array([[f(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)], float); du, dv = np.gradient(g, axis=0), np.gradient(g, axis=1); m = np.cross(dv, du).reshape(-1, 3); m /= np.linalg.norm(m, axis=1, keepdims=True) + 1e-9; P = g.reshape(-1, 3); U = [uv(i / nu, j / nv) if uv else (P[i * (nv + 1) + j][0] / 3, P[i * (nv + 1) + j][2] / 3) for i in range(nu + 1) for j in range(nv + 1)]; F = []
        for i in range(nu):
            for j in range(nv): a = i * (nv + 1) + j; b = a + nv + 1; F += [(a, b + 1, b), (a, a + 1, b + 1)]
        if face is not None and (m.mean(0) @ np.array(face)) < 0: m = -m; F = [(a, c, b) for a, b, c in F]
        self.put(mat, P, m, U, F, hexc(tint) if isinstance(tint, str) else tint)
        if both: self.put(mat, P, -m, U, [(a, c, b) for a, b, c in F], hexc(tint) if isinstance(tint, str) else tint)
        return self

    # ---- into Blender and out again
    def finish(self, name, out, blend=None, reach=.7, dark=.72, weather=None, ground=True, samples=48, lift=1.75, views=((lambda p: True, lambda p: True),)):
        """Shade from Cycles (up to `reach` metres), then dirt (`weather(P, N, C, surface, part)` changes the colours), then the (packed) file for the game.
        `views` = (which parts get their shade, which parts stand around them): parts that never stand together must not darken each other."""
        bpy.ops.wm.read_factory_settings(use_empty=True); S = bpy.context.scene; S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.device = 'CPU'; S.world = bpy.data.worlds.new('w'); S.world.light_settings.distance = reach; obs = []; art = os.path.dirname(os.path.abspath(out + '/x'))
        for (part, mat), h in self.heaps.items():
            for k in 'PNUCF': h[k] = np.concatenate(h[k])
            q = h['P']; me = bpy.data.meshes.new(f'{part}.{mat}'); me.from_pydata(np.stack([q[:, 0], -q[:, 2], q[:, 1]], 1).tolist(), [], h['F'].tolist()); me.shade_smooth(); n = h['N']; me.normals_split_custom_set_from_vertices(np.stack([n[:, 0], -n[:, 2], n[:, 1]], 1).tolist()); u = me.uv_layers.new(name='UV'); f = h['F'].ravel(); uv = h['U'][f].copy(); uv[:, 1] = 1 - uv[:, 1]; u.data.foreach_set('uv', uv.ravel().astype(np.float32))
            m = bpy.data.materials.get(mat)
            if not m:
                m = bpy.data.materials.new(mat); m.use_nodes = True; t = m.node_tree; bs = next(x for x in t.nodes if x.type == 'BSDF_PRINCIPLED'); L = t.links.new
                def pic(s, data):
                    i = t.nodes.new('ShaderNodeTexImage'); i.image = bpy.data.images.load(f'{art}/v-{mat}{s}.webp', check_existing=True); i.image.colorspace_settings.name = 'Non-Color' if data else 'sRGB'; return i
                if os.path.exists(f'{art}/v-{mat}-n.webp'):
                    col, nor, rgh = pic('', 0), pic('-n', 1), pic('-r', 1); vc = t.nodes.new('ShaderNodeVertexColor'); vc.layer_name = 'shade'; mx = t.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs['Factor'].default_value = 1; ci = [x for x in mx.inputs if x.type == 'RGBA']; L(col.outputs[0], ci[0]); L(vc.outputs[0], ci[1]); L(next(x for x in mx.outputs if x.type == 'RGBA'), bs.inputs['Base Color'])
                    sp = t.nodes.new('ShaderNodeSeparateColor'); L(rgh.outputs[0], sp.inputs[0]); L(sp.outputs[1], bs.inputs['Roughness']); nm = t.nodes.new('ShaderNodeNormalMap'); nm.convention = 'DIRECTX'; L(nor.outputs[0], nm.inputs['Color']); L(nm.outputs[0], bs.inputs['Normal'])
            me.materials.append(m); o = bpy.data.objects.new(me.name, me); S.collection.objects.link(o); ao = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ao; obs.append((o, h))
        if ground: bpy.ops.mesh.primitive_plane_add(size=60, location=(0, 0, -.02)); g = bpy.context.object; g.name = 'ground'
        bpy.ops.object.select_all(action='DESELECT')
        for mine, there in views:
            for o, h in obs: p = o.name.split('.')[0]; o.hide_render = not there(p); o.select_set(mine(p))
            bpy.context.view_layer.objects.active = next(o for o, h in obs if mine(o.name.split('.')[0])); bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
        for o, h in obs: o.hide_render = False
        head, blob = [], b''; big = max(np.abs(h['P']).max() for _, h in obs); step = 32000 / big; tris = 0
        for o, h in obs:
            me = o.data; a = np.empty(len(me.vertices) * 4, np.float32); me.color_attributes['ao'].data.foreach_get('color', a); a = np.clip(a.reshape(-1, 4)[:, 0], 0, 1); part, mat = o.name.split('.')[:2]; C = h['C'].copy(); C[:, :3] *= ((1 - dark) + dark * a ** .8)[:, None]
            if mat == 'wood': C[:, :3] = (C[:, :3] * .6 + .4 * C[:, :3].mean(1, keepdims=True)) * lift            # the wood of the pictures is dark already
            if weather: weather(h['P'], h['N'], C, mat, part, a)
            c = me.color_attributes.new('shade', 'FLOAT_COLOR', 'POINT'); c.data.foreach_set('color', np.clip(C, 0, 1).ravel().astype(np.float32)); me.color_attributes.active_color = c
            h['C'] = C
        for mat in dict.fromkeys(m for _, m in self.heaps):                       # one mesh per surface; its parts lie one after the other, so the game can leave some away
            hs = [(p, self.heaps[p, m]) for p, m in self.heaps if m == mat]; recs, faces, base = [], [], 0
            for p, h in hs:
                n = len(h['C']); rec = np.zeros(n, np.dtype([('p', '<i2', 4), ('u', '<f4', 2), ('n', 'i1', 4), ('c', 'u1', 4)])); rec['p'][:, :3] = np.round(h['P'] * step); rec['u'] = h['U']; rec['n'][:, :3] = np.round(np.clip(h['N'], -1, 1) * 127); s = np.clip(h['C'], 0, 1); s[:, :3] = s[:, :3] ** (1 / 2.2); rec['c'] = np.round(s * 255); recs.append(rec); faces.append(h['F'] + base); base += n
            q, inv = np.unique(np.concatenate(recs), return_inverse=True); inv = inv.reshape(-1); idx, cuts = [], {}
            for (p, _), f in zip(hs, faces): i = inv[f]; i = i[(i[:, 0] != i[:, 1]) & (i[:, 1] != i[:, 2]) & (i[:, 0] != i[:, 2])].ravel(); cuts[p] = len(i); idx.append(i)
            i = np.concatenate(idx); wide = len(q) > 65535; at = len(blob); blob += q.tobytes(); x = len(blob); blob += i.astype('<u4' if wide else '<u2').tobytes(); blob += b'\0' * (-len(blob) % 4); tris += len(i) // 3; head.append(dict(mat=mat, v=len(q), at=at, i=len(i), x=x, wide=wide, cuts=cuts))
        j = json.dumps(dict(step=step, meshes=head), separators=(',', ':')).encode(); j += b' ' * (-(4 + len(j)) % 4); open(f'{out}/{name}.bin', 'wb').write(gzip.compress(struct.pack('<I', len(j)) + j + blob, 9, mtime=0)); print(name, len(head), 'meshes', tris, 'triangles', round(len(blob) / 1e3), 'KB')
        if blend: bpy.ops.file.pack_all(); bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(blend), compress=True)
        return self
