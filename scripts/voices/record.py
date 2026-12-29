"""Records every line of lines.json with Kokoro (heroes) and Qwen3-TTS (the family; both Apache 2.0) and packs the recordings for the game.
  python record.py lines.json model-folder cache-folder public/voices [part/parts]
The cache keeps one MP3 for each sentence, so that a changed sentence is the only one that is recorded again. With `part/parts` only that share is recorded, and nothing is packed.
The model folder holds Kokoro's two files, `Base` (Qwen3-TTS-12Hz-1.7B-Base) and `wh` (faster-whisper small.en, which listens to every new sentence of the family)."""
import difflib, hashlib, json, os, re, subprocess, sys
import numpy as np

# voice, speed, pitch, language. A voice with .wav is a designed one: people/ holds the recording that every sentence copies, SAID what is said in it
CAST = {'tamo': ('adam.wav', 1, 1, 'English'), 'mira': ('amira.wav', 1, 1, 'English'), 'cousin': ('samy.wav', 1, 1, 'English'), 'girl': ('af_heart', 1, 1.06, 'en-us'), 'boy': ('am_liam', 1, 1.1, 'en-us')}
SAID = {'adam.wav': 'Light on before it is dark. Every evening. Someone out there is always looking for it.', 'amira.wav': 'Good night, dear. Eat enough, and close the window.',
        'samy.wav': 'I should have come with you. I have calculated it. The chance that something happens to me there is small.'}
lines, model, cache, out = sys.argv[1:5]
part, parts = map(int, sys.argv[5].split('/')) if len(sys.argv) > 5 else (0, 1)
os.makedirs(cache, exist_ok=True); os.makedirs(out, exist_ok=True)
jobs = [(v, l) for l in json.load(open(lines)) for v in (['girl', 'boy'] if l['who'] == 'hero' else [l['who']])]
name = lambda v, l: os.path.join(cache, hashlib.sha1(json.dumps([CAST[v], l['text']]).encode()).hexdigest()[:20] + '.mp3')
def keep(path, a, rate, pitch=1):
    loud = np.flatnonzero(np.abs(a) > .008); a = a[max(0, loud[0] - 900):loud[-1] + 2400] if len(loud) else a      # the silence around it
    f = f'asetrate={int(rate * pitch)},aresample=24000,volume={.11 / max(.01, float(np.sqrt(np.mean(a[np.abs(a) > .01] ** 2))) if len(loud) else 1):.3f},alimiter=limit=0.9:level=false'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f, '-c:a', 'libmp3lame', '-b:a', '32k', '-write_xing', '0', '-id3v2_version', '0', path + '.part.mp3'], input=a.astype('<f4').tobytes(), check=True)
    os.replace(path + '.part.mp3', path)
todo = {}
for i, (v, l) in enumerate(jobs):
    if i % parts == part and not os.path.exists(name(v, l)): todo[name(v, l)] = (*CAST[v], l['text'].replace('...', '…'))
kokoro = None
for path, (voice, speed, pitch, lang, text) in todo.items():
    if voice.endswith('.wav'): continue
    if kokoro is None:
        import onnxruntime as rt
        from kokoro_onnx import Kokoro
        o = rt.SessionOptions(); o.intra_op_num_threads = 1; kokoro = Kokoro.from_session(rt.InferenceSession(f'{model}/kokoro-v1.0.onnx', o), f'{model}/voices-v1.0.bin')
    keep(path, *kokoro.create(text, voice=voice, speed=speed / pitch, lang=lang), pitch)
# Designed voices: sixteen sentences at a time. The model sometimes swallows or adds words, so every take is listened to; a bad one is said again, up to five times, and the best stays.
NUMBERS = {w: str(i) for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split())}
plain = lambda t: ' '.join(NUMBERS.get(w, w) for w in re.sub(r"[^a-z0-9 ]", '', re.sub(r'[-—…]', ' ', t.lower())).split())
left = {p: (t[0], t[3], t[4]) for p, t in todo.items() if t[0].endswith('.wav')}; best = {}
if left:
    import torch
    from faster_whisper import WhisperModel
    from qwen_tts import Qwen3TTSModel
    qwen = Qwen3TTSModel.from_pretrained(f'{model}/Base', device_map='cpu', dtype=torch.bfloat16); ears = WhisperModel(f'{model}/wh', device='cpu', compute_type='int8')
    people = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people')
    prompts = {w: qwen.create_voice_clone_prompt(ref_audio=f'{people}/{w}', ref_text=SAID[w]) for w in {x[0] for x in left.values()}}
    for take in range(5):
        order = sorted(left, key=lambda p: (left[p][0], len(left[p][2])))
        for i in range(0, len(order), 16):
            some = order[i:i + 16]; texts = [left[p][2] for p in some]; torch.manual_seed(take)
            sound, rate = qwen.generate_voice_clone(text=texts, language=[left[p][1] for p in some], voice_clone_prompt=[prompts[left[p][0]][0] for p in some], max_new_tokens=60 + 2 * max(map(len, texts)))
            for p, text, a in zip(some, texts, sound):
                a = np.asarray(a, 'float32'); x = np.interp(np.arange(0, len(a), rate / 16000), np.arange(len(a)), a).astype('float32')
                got = difflib.SequenceMatcher(None, plain(text), plain(' '.join(s.text for s in ears.transcribe(x, language='en')[0]))).ratio()
                if len(a) / rate > 2.5 + len(text) / 7: got -= .3      # a long silence or a loop
                if got > best.get(p, (-1,))[0]: best[p] = (got, a)
                if got > .93: keep(p, best.pop(p)[1], rate); del left[p]
            print('take', take + 1, len(left), 'left', flush=True)
        if not left: break
    for p, (got, a) in best.items(): keep(p, a, rate); print(f'check by ear {got:.2f}', *left[p], os.path.basename(p), flush=True)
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
