"""Records every line of lines.json with Kokoro (Apache 2.0) and packs the recordings for the game.
  python record.py lines.json model-folder cache-folder public/voices [part/parts]
The cache keeps one MP3 for each sentence, so that a changed sentence is the only one that is recorded again. With `part/parts` only that share is recorded, and nothing is packed."""
import hashlib, json, os, re, subprocess, sys
import numpy as np

# voice, speed, pitch, language: chosen by ear
CAST = {'tamo': ('am_onyx', .88, .97, 'en-us'), 'mira': ('bf_isabella', .88, .96, 'en-gb'), 'cousin': ('am_puck', 1.06, 1.04, 'en-us'), 'girl': ('af_heart', 1, 1.06, 'en-us'), 'boy': ('am_liam', 1, 1.1, 'en-us')}
lines, model, cache, out = sys.argv[1:5]
part, parts = map(int, sys.argv[5].split('/')) if len(sys.argv) > 5 else (0, 1)
os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True)
jobs = [(v, l) for l in json.load(open(lines)) for v in (['girl', 'boy'] if l['who'] == 'hero' else [l['who']])]
name = lambda v, l: os.path.join(cache, hashlib.sha1(json.dumps([CAST[v], l['text']]).encode()).hexdigest()[:20] + '.mp3')
kokoro = None
for i, (v, l) in enumerate(jobs):
    path = name(v, l)
    if i % parts != part or os.path.exists(path): continue
    if kokoro is None:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro
        o = rt.SessionOptions(); o.intra_op_num_threads = 1; kokoro = Kokoro.from_session(rt.InferenceSession(f'{model}/kokoro-v1.0.onnx', o), f'{model}/voices-v1.0.bin')
    voice, speed, pitch, lang = CAST[v]; text = l['text'].replace('...', '…')
    a, rate = kokoro.create(text, voice=voice, speed=speed / pitch, lang=lang)
    loud = np.flatnonzero(np.abs(a) > .008); a = a[max(0, loud[0] - 900):loud[-1] + 2400] if len(loud) else a      # the silence around it
    f = f'asetrate={int(rate * pitch)},aresample=24000,volume={.11 / max(.01, float(np.sqrt(np.mean(a[np.abs(a) > .01] ** 2))) if len(loud) else 1):.3f},alimiter=limit=0.9:level=false'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f, '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', path + '.part.mp3'], input=a.astype('<f4').tobytes(), check=True)
    os.replace(path + '.part.mp3', path)
if len(sys.argv) > 5: sys.exit()
# sentences of one scene lie together, the two heroes apart from each other; no file is much larger than a megabyte
groups = {}
for v, l in jobs: groups.setdefault((l['file'], v if v in ('girl', 'boy') else 'others'), []).append((v, l))
index, files, blob = {}, 0, b''
for f in os.listdir(out): os.remove(os.path.join(out, f))
def write():
    global files, blob
    if blob: open(f'{out}/{files}.bin', 'wb').write(blob); files += 1; blob = b''
for key in sorted(groups, key=lambda k: (k[1], k[0])):
    if blob and (len(blob) > 250_000 or key[1] != last): write()
    last = key[1]
    for v, l in groups[key]:
        d = open(name(v, l), 'rb').read(); index[re.sub(r'^\w+', v, l['key'])] = [files, len(blob), len(d)]; blob += d
        if len(blob) > 900_000: write()
write(); json.dump(index, open(f'{out}/index.json', 'w'), separators=(',', ':')); print(len(index), 'sentences,', files, 'files,', sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1000, 'kB')
