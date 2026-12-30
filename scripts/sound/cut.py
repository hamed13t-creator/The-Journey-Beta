"""Cuts the real sounds of the game out of their recordings (public/art/CREDITS.md says who made them): python cut.py folder-with-<number>.mp3 public/sound [only these names]
A bed is a loop: its end fades into its beginning, and a little of the next round follows, so that MP3's own silence at the edges is never heard."""
import subprocess, sys
import numpy as np
RATE = 32000
BEDS = {'rain': (79272, 40, 20), 'fire': (484338, 20, 20), 'birds': (679109, 47, 22), 'harbour': (829207, 30, 24), 'storm': (331435, 44, 24), 'wind': (84914, 3, 26)}
ONCE = {'wave-1': (431851, 3.4, 8), 'sail-1': (57280, 2, 5), 'creak-1': (426738, 0, 5.5), 'gate-1': (683012, 0, 10.8), 'thunder-1': (511348, 5.8, 9), 'howl-1': (562342, 13.2, 6.2), 'howl-2': (562342, 25.6, 5.4), 'howl-3': (562342, 7.4, 5.2), 'under-1': (713996, 90.6, 2.3), 'dolphin-1': (456151, 0, 2.5), 'splash-1': (553563, 0, 2.2)}
# without the rumble under so many hertz: small speakers cannot play it; and so much slower than it was
HIGH = {'wind': 230, 'howl-1': 260, 'howl-2': 260, 'howl-3': 260, 'under-1': 150, 'thunder-1': 130}; LOUD = {'thunder-1': .17}; SLOW = {'under-1': .6}; FAR = {'rain': 1700}   # FAR: behind walls and tiles, nothing sharp above so many hertz
# many short ones of the same kind, so that no two steps sound alike: recording, seconds of one, where each of them has its loudest moment
MANY = {'wood': (835154, .5, [.63, 2.37, 4.06, 5.91, 6.85, 9.75]), 'sand': (244247, .5, [1.23, 3.87, 4.65, 8.03, 9.73, 13.04]), 'grass': (880335, .55, [1.34, 4.3, 5.26, 13.29, 15.26, 19.98]), 'stone': (521590, .45, [.12, .72, 1.28, 1.83, 2.42, 3.04]),
        'oar': (249707, 1.9, [.49, 3.16, 5.96, 8.73, 17.07, 24.41]), 'bowl': (528894, 1.0, [1.86, 4.92, 8.0]), 'breath': (542078, 1.7, [3.16, 7.19, 10.2, 14.26, 19.33]), 'spoon': (554557, .6, [33.8, 36.09, 42.22]), 'drag': (481862, 1.5, [.45, 3.65, 10.49]), 'cold': (761567, 3.2, [.29])}
src, out, only = sys.argv[1], sys.argv[2], sys.argv[3:]
if only: BEDS, ONCE, MANY = ({k: v for k, v in d.items() if k in only} for d in (BEDS, ONCE, MANY))
def read(n, at, long): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), '-t', str(long), '-i', f'{src}/{n}.mp3', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').copy()
def shaped(name, a):
    if name in HIGH: s = np.fft.rfft(a); f = np.fft.rfftfreq(len(a), 1 / RATE); a = np.fft.irfft(s / np.sqrt(1 + (HIGH[name] / np.maximum(f, 1)) ** 6), len(a))
    if name in FAR: s = np.fft.rfft(a); f = np.fft.rfftfreq(len(a), 1 / RATE); a = np.fft.irfft(s / np.sqrt(1 + (f / FAR[name]) ** 4), len(a))
    if name in SLOW: a = np.interp(np.arange(0, len(a) - 1, SLOW[name]), np.arange(len(a)), a)
    return a
def write(name, a, loud):
    a = a * loud / np.sqrt(np.mean(a ** 2)); a = np.tanh(a / .9) * .9
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', f'{out}/{name}.mp3'], input=a.astype('<f4').tobytes(), check=True)
for name, (n, at, long) in BEDS.items():
    a = shaped(name, read(n, at, long + 1)); k = np.sin(np.linspace(0, np.pi / 2, RATE)); loop = a[:long * RATE].copy(); loop[:RATE] = loop[:RATE] * k + a[long * RATE:(long + 1) * RATE] * np.cos(np.linspace(0, np.pi / 2, RATE)); write(name, np.concatenate([loop, loop[:RATE // 2]]), .035 if name in FAR else .06)
for name, (n, at, long) in ONCE.items():
    a = shaped(name, read(n, at, long)); soft = name.startswith(('howl', 'under')); f = int((1.3 if soft else .4) * RATE); g = int(.9 * RATE) if soft else 800; a[-f:] *= np.linspace(1, 0, f); a[:g] *= np.linspace(0, 1, g); write(name, a, LOUD.get(name, .09))
for name, (n, long, tops) in MANY.items():
    for i, top in enumerate(tops):
        a = read(n, max(0, top - long * .22), long); k = int(.012 * RATE); f = int(min(.4, long * .45) * RATE); a[:k] *= np.linspace(0, 1, k); a[-f:] *= np.linspace(1, 0, f) ** 1.5; write(f'{name}-{i + 1}', a, .07)
