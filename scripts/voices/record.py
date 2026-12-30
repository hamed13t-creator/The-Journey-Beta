"""Records every line of lines.json that has no recording yet, with Qwen3-TTS (Apache 2.0): every voice copies its designed recording in people/, or the one for the mood of the line.
  python record.py lines.json model-folder public/voices [part/parts]
The model folder holds `Base` (Qwen3-TTS-12Hz-1.7B-Base) and `wh` (faster-whisper small.en, which listens to every take). Recordings of lines that are not in lines.json any more are deleted."""
import difflib, json, os, re, subprocess, sys
import librosa
import numpy as np
import torch
from faster_whisper import WhisperModel
from qwen_tts import Qwen3TTSModel

# what is said in the recording that a voice copies
SAID = {'tamo': ('adam', 'Light on before it is dark. Every evening. Someone out there is always looking for it.'), 'mira': ('amira', 'Good night, dear. Eat enough, and close the window.'),
        'cousin': ('samy', 'I should have come with you. I have calculated it. The chance that something happens to me there is small.'),
        'boy': ('boy', "A storm, a broken boat, and no light. That's a good start."), 'girl': ('girl', "A storm, a broken boat, and no light. That's a good start.")}
SAID |= {'tamo-quiet': ('adam-quiet', 'I never told anybody. It was easier not to talk about it. The house was so quiet.'), 'tamo-urgent': ('adam-urgent', 'Listen to me. Take the rope, tie it down, and hold on. Do not wait. Do it now.'), 'tamo-warm': ('adam-warm', 'That is it. You see? You have always known how to do this. I am proud of you.'),
         'mira-quiet': ('amira-quiet', 'I do not want to talk about it tonight. It was a long time ago. We were happy there.'), 'cousin-quiet': ('samy-quiet', 'I know what I heard that night. Nobody believed me. But I did not dream it.'),
         'little-fear': ('little-fear', 'I want to go home. There is something here. I can hear it. Please stay with me.'), 'little-joy': ('little-joy', 'Look at that! Look, look! It is all over the wall! Do it one more time!')}
for g in ('boy', 'girl'): SAID |= {g + '-quiet': (g + '-quiet', 'It was so long ago. I had almost forgotten this place. It still smells the same.'), g + '-worn': (g + '-worn', 'We made it. We are on land. Look at me. We really made it, my friend.')}
lines, model, out = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3]
part, parts = map(int, sys.argv[4].split('/')) if len(sys.argv) > 4 else (0, 1)
os.makedirs(out, exist_ok=True); keys = {l['key'] for l in lines}
for f in os.listdir(out):
    if f[:-4] not in keys and '.part' not in f: os.remove(os.path.join(out, f))
def keep(key, a, rate):
    loud = np.flatnonzero(np.abs(a) > .008); a = a[max(0, loud[0] - 900):loud[-1] + 2400] if len(loud) else a      # the silence around it
    f = f'aresample=24000,volume={.11 / max(.01, float(np.sqrt(np.mean(a[np.abs(a) > .01] ** 2))) if len(loud) else 1):.3f},alimiter=limit=0.9:level=false'; path = f'{out}/{key}'
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-af', f, '-c:a', 'libmp3lame', '-b:a', '48k', '-write_xing', '0', '-id3v2_version', '0', path + '.part.mp3'], input=a.astype('<f4').tobytes(), check=True)
    os.replace(path + '.part.mp3', path + '.mp3')
NUMBERS = {w: str(i) for i, w in enumerate('zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split())}
plain = lambda t: ' '.join(NUMBERS.get(w, w) for w in re.sub(r"[^a-z0-9 ]", '', re.sub(r'[-—…]', ' ', t.lower())).split())
ask = lambda l: f"{l['voice']}-{l['mood']}" if f"{l['voice']}-{l.get('mood')}" in SAID else l['voice']
left = {l['key']: (ask(l), l['text'].replace('...', '…')) for i, l in enumerate(lines) if i % parts == part and not os.path.exists(f"{out}/{l['key']}.mp3")}; best = {}
qwen = Qwen3TTSModel.from_pretrained(f'{model}/Base', device_map='cpu', dtype=torch.bfloat16); ears = WhisperModel(f'{model}/wh', device='cpu', compute_type='int8')
people = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'people')
prompts = {w: qwen.create_voice_clone_prompt(ref_audio=f'{people}/{SAID[w][0]}.wav', ref_text=SAID[w][1]) for w in {x[0] for x in left.values()}}
pitch = lambda y: float(np.nanmedian(librosa.pyin(y, fmin=65, fmax=450, sr=16000)[0])); high = {w: pitch(librosa.load(f'{people}/{SAID[w][0]}.wav', sr=16000)[0]) for w in prompts}
# The model sometimes swallows or adds words, so every take is listened to; a bad one is said again, up to five times, and the best stays.
for take in range(5):
    order = sorted(left, key=lambda p: (left[p][0], len(left[p][1])))
    for i in range(0, len(order), 8):
        some = order[i:i + 8]; texts = [left[p][1] for p in some]; torch.manual_seed(take)
        sound, rate = qwen.generate_voice_clone(text=texts, language=['English'] * len(some), voice_clone_prompt=[prompts[left[p][0]][0] for p in some], max_new_tokens=60 + 2 * max(map(len, texts)))
        for p, text, a in zip(some, texts, sound):
            a = np.asarray(a, 'float32'); x = np.interp(np.arange(0, len(a), rate / 16000), np.arange(len(a)), a).astype('float32')
            got = difflib.SequenceMatcher(None, plain(text), plain(' '.join(s.text for s in ears.transcribe(x, language='en')[0]))).ratio()
            if len(a) / rate > 2.5 + len(text) / 7: got -= .3      # a long silence or a loop
            if not .85 < pitch(x) / high[left[p][0]] < 1.18: got -= .3      # it sounds like somebody else
            if got > best.get(p, (-1,))[0]: best[p] = (got, a)
            if got > .95: keep(p, best.pop(p)[1], rate); del left[p]
        print('take', take + 1, len(left), 'left', flush=True)
    if not left: break
for p, (got, a) in best.items(): keep(p, a, rate); print(f'check by ear {got:.2f}', *left[p], p, flush=True)
