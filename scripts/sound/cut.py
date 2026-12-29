"""Cuts the real sounds of the game out of their recordings (public/art/CREDITS.md says who made them): python cut.py folder-with-<number>.mp3 public/sound
A bed is a loop: its end fades into its beginning, and a little of the next round follows, so that MP3's own silence at the edges is never heard."""
import subprocess, sys
import numpy as np
RATE = 32000
BEDS = {'rain': (79272, 40, 20), 'fire': (484338, 20, 20), 'birds': (679109, 47, 22), 'harbour': (829207, 30, 24), 'storm': (331435, 44, 24)}
ONCE = {'creak-1': (426738, 0, 5.5), 'gate-1': (683012, 0, 10.8), 'thunder-1': (511348, 5.8, 9)}
src, out = sys.argv[1:3]
def read(n, at, long): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-ss', str(at), '-t', str(long), '-i', f'{src}/{n}.mp3', '-ac', '1', '-ar', str(RATE), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, '<f4').copy()
def write(name, a, loud):
    a = a * loud / np.sqrt(np.mean(a ** 2)); a = np.tanh(a / .9) * .9
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', str(RATE), '-ac', '1', '-i', '-', '-c:a', 'libmp3lame', '-b:a', '56k', f'{out}/{name}.mp3'], input=a.astype('<f4').tobytes(), check=True)
for name, (n, at, long) in BEDS.items():
    a = read(n, at, long + 1); k = np.sin(np.linspace(0, np.pi / 2, RATE)); loop = a[:long * RATE].copy(); loop[:RATE] = loop[:RATE] * k + a[long * RATE:(long + 1) * RATE] * np.cos(np.linspace(0, np.pi / 2, RATE)); write(name, np.concatenate([loop, loop[:RATE // 2]]), .06)
for name, (n, at, long) in ONCE.items():
    a = read(n, at, long); f = int(.4 * RATE); a[-f:] *= np.linspace(1, 0, f); a[:800] *= np.linspace(0, 1, 800); write(name, a, .09)
