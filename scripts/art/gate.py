"""The gate of the bay: two tall rocks that stand in the sea like brothers, and the Tooth, a small one that hides between them (src/terrain/buildings.ts, src/landing/index.ts).
Zero is the middle between them, y = 0 is the water. Parts: `tall` = both of them with the boulders at their feet, `tooth`."""
from zone import *
Z = Zone(); GREY, WARM, DARK = hexc('#A39A8C'), hexc('#C0AE92'), hexc('#6E6A64')
def crag(cx, cz, foot, tall, wide, deep, lean, seed, nu, nv, low=-5., flat=.32):
    """One body of rock. `foot` = its radius in the water, `wide`/`deep` = longer one way than the other, `lean` = where the top hangs over; layers of stone run through it, a little tilted."""
    def at(u, v):
        a = v * 2 * pi; ca, sa = math.cos(a), math.sin(a); y = low + (tall - low) * (u ** .92); k = max(0, y / tall); q = np.array([ca * 2, y * .45, sa * 2])
        big = float(rnd3(q, .8, seed)); mid = float(rnd3(q, 2.1, seed + 3)); fine = float(rnd3(q * np.array([1, 2.4, 1]), 3.9, seed + 6)); tilt = y + .35 * ca + .2 * sa
        step = tilt / 1.35 + seed; ledge = (step % 1); ledge = min(1, ledge * 3.2) - max(0, (ledge - .82) / .18) * .9                                     # each layer comes out slowly and ends in an edge
        rib = abs(math.sin(a * 2.5 + seed + .4 * big)) ** 3; top = max(0, (k - .72) / .28)
        r = foot * (1 + .3 * max(0, -y / 5)) * (1 - .5 * k ** 1.25) * (1 - top ** 2.6 * (1 - flat)) * (1 + .2 * big + .1 * mid + .05 * fine) + .16 * ledge - .3 * rib * (1 - k * .5)
        if u >= 1: r *= .05
        return (cx + ca * r * wide + lean[0] * k * k, y + (.35 * mid - .6 * top * abs(ca - .3)) * min(1, k * 2), cz + sa * r * deep + lean[1] * k * k)
    P = np.array([[at(i / nu, j / nv) for j in range(nv + 1)] for i in range(nu + 1)]); long = np.arange(nv + 1) / nv * 2 * pi * foot * .8
    # flat faces with sharp edges between them, as stone breaks: every corner belongs to its own triangle, its light half to the rock around it
    du, dv = np.gradient(P, axis=0), np.gradient(P, axis=1); dv[:, 0] = dv[:, -1] = (P[:, 1] - P[:, -2]) / 2; m = np.cross(du, dv); m /= np.linalg.norm(m, axis=2, keepdims=True) + 1e-9; V, N, U, F = [], [], [], []; out = P[nu // 2, 0] - np.array([cx, P[nu // 2, 0][1], cz])
    if m[nu // 2, 0] @ out < 0: m = -m
    for i in range(nu):
        for j in range(nv):
            for t in (((0, 0), (1, 0), (1, 1)), ((0, 0), (1, 1), (0, 1))):
                p = [P[i + a, j + b] for a, b in t]; f = np.cross(p[1] - p[0], p[2] - p[0]); l = np.linalg.norm(f)
                if l < 1e-7: continue
                f /= l; mean = sum(m[i + a, j + b] for a, b in t); flip = f @ mean < 0; f = -f if flip else f; o = [0, 2, 1] if flip else [0, 1, 2]; n = len(V)
                for q in o: a, b = t[q]; g = .55 * f + .45 * m[i + a, j + b]; V.append(p[q]); N.append(g / np.linalg.norm(g)); U.append((long[j + b] / 2.6, P[i + a, j + b][1] / 2.6))
                F.append((n, n + 1, n + 2))
    Z.put('rock', V, N, U, F, GREY)
Z.part = 'tall'
crag(-9.4, .4, 4.1, 11.6, 1.0, 1.15, (.9, -.3), 1.7, 34, 46); crag(9.6, -.7, 3.7, 9.0, 1.1, .95, (-.7, .4), 5.2, 30, 42, flat=.24)
for x, z, r, h, s in ((-5.9, 3.1, 1.2, 1.3, 9), (-13.4, -2.2, 1.5, 1.9, 11), (-7.1, -4.0, 1.0, .8, 13), (13.4, 1.9, 1.3, 1.5, 15), (6.6, -4.1, 1.1, 1.0, 17), (7.2, 2.7, .8, .5, 19)): crag(x, z, r, h, 1.1, .9, (.1, .1), s, 10, 16, low=-2.2, flat=.4)
Z.part = 'tooth'; crag(0, -1.4, 1.05, 1.15, 1.15, .85, (.22, .1), 23, 16, 22, low=-2.6, flat=.12); crag(.95, -1.0, .6, .4, 1, 1, (0, 0), 27, 9, 14, low=-2, flat=.3)
def weather(P, N, C, mat, part, ao):
    x, y, z = P.T; n = rnd3(P, .5, 2); fine = rnd3(P, 2.2, 5); up = np.clip(N[:, 1], 0, 1); layer = .5 + .5 * np.sin((y + .3 * n) * 4.6 + x * .25)
    C[:, :3] = C[:, :3] * (.86 + .2 * layer + .1 * fine)[:, None]; w = np.clip(.35 + .5 * n, 0, .8)[:, None]; C[:, :3] = C[:, :3] * (1 - w) + w * WARM * (.85 + .15 * layer)[:, None]
    wet = np.clip(1 - (y - .35 - .35 * n) / .55, 0, 1); C[:, :3] = C[:, :3] * (1 - .62 * wet)[:, None]; C[:, 3] *= 1 - .6 * wet                          # the waves reach so high
    weed = np.clip((.55 + .5 * fine) * np.exp(-((y - .1) / .45) ** 2), 0, .7)[:, None]; C[:, :3] = C[:, :3] * (1 - weed) + weed * hexc('#3F4A2C') * .8
    if part == 'tall':
        birds = np.clip((up - .55) * 1.6, 0, 1) * np.clip((y - 4) / 4, 0, 1) * np.clip(.4 + fine, 0, 1); C[:, :3] = C[:, :3] * (1 - .55 * birds)[:, None] + .55 * birds[:, None] * hexc('#E4E0D2')
        green = np.clip((up - .5) * 1.4, 0, 1) * np.clip(.25 + n, 0, .7) * (y > 2.5); C[:, :3] = C[:, :3] * (1 - green)[:, None] + green[:, None] * hexc('#77803F') * .7
if __name__ == '__main__': Z.finish('gate', sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else None, weather=weather, dark=.5, ground=False, samples=32, reach=1.6)
