"""The tools with which the surfaces are painted (surfaces.py, boat_surface.py): noise that repeats, and the way out into colour, relief and roughness."""
import os, sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import cKDTree
OUT = sys.argv[1]; N = int(os.environ.get('N', 1024)); R = np.random.default_rng(7)
V, U = np.mgrid[0:N, 0:N] / N

def noise(fx, fy=None, oct=4, seed=0, gain=.5):
    """Cloudy noise around zero (about -1..1) that repeats; fx, fy = how many waves fit into the picture."""
    fy = fy or fx; r = np.random.default_rng(seed); ky, kx = np.meshgrid(np.fft.fftfreq(N, 1 / N), np.fft.fftfreq(N, 1 / N), indexing='ij'); k = np.maximum(np.hypot(kx / fx, ky / fy), 1e-9)
    out = np.real(np.fft.ifft2(np.fft.fft2(r.normal(size=(N, N))) * np.where(k < 1, np.exp(-((1 - k) / .6) ** 2), k ** (np.log2(gain) - 1)) * np.exp(-(k / 2 ** oct) ** 2)))
    return out / out.std() / 2.2
def step(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def mix(a, b, k): return a * (1 - k[..., None]) + np.asarray(b) * k[..., None]
def hexc(s): return np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
def cells(px, py, squash):
    """The nearest and second nearest stone of every point; the picture repeats. `squash` = how much wider than high."""
    q = np.stack([(px + i) for i in (-1, 0, 1) for _ in (0, 1, 2)], 0).ravel(), np.stack([(py + j) for _ in (0, 1, 2) for j in (-1, 0, 1)], 0).ravel(); t = cKDTree(np.stack([q[0], q[1] * squash], 1)); wob = .010
    d, i = t.query(np.stack([(U + noise(9, oct=3, seed=91) * wob).ravel(), ((V + noise(9, oct=3, seed=92) * wob) * squash).ravel()], 1), k=2, workers=-1); return d[:, 0].reshape(N, N), d[:, 1].reshape(N, N), (i[:, 0] % len(px)).reshape(N, N)

def save(name, col, h, rough, deep, ao=None):
    """`h` = height in the unit of a pixel; `deep` = how strong the relief looks."""
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / 2 * deep; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) / 2 * deep; n = np.stack([-gx, -gy, np.ones_like(gx)], 2); n /= np.linalg.norm(n, axis=2, keepdims=True)
    if ao is None: ao = np.clip(1 - np.clip(gaussian_filter(h, 14, mode='wrap') - h, 0, None) * .16, .25, 1)
    col = np.clip(col * (.55 + .45 * ao[..., None]), 0, 1); img = lambda a, q, s=N: Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).resize((s, s), Image.LANCZOS)
    img(col, 0).save(f'{OUT}/v-{name}.webp', quality=80, method=6); img(n * .5 + .5, 0).save(f'{OUT}/v-{name}-n.webp', quality=82, method=6)
    img(np.stack([ao, np.clip(rough, .04, 1), np.zeros_like(ao)], 2), 0, 512).save(f'{OUT}/v-{name}-r.webp', quality=75, method=6)
