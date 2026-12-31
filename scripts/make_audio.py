"""Make the computer-voice audio with edge-tts. Files are named by their text, so only new or changed text is made again."""
import asyncio, hashlib, json, pathlib, re, subprocess, sys, tempfile
import edge_tts
ROOT = pathlib.Path(__file__).resolve().parent.parent; D = ROOT / 'src/data'; OUT = ROOT / 'public/audio'; OUT.mkdir(parents=True, exist_ok=True)
EN, AR = 'en-US-AndrewMultilingualNeural', 'ar-SA-HamedNeural'
get = lambda n: json.load(open(D / n, encoding='utf-8'))
def say(t):
    t = re.sub(r'\(ﷺ\)|ﷺ', ', peace be upon him,', t); t = re.sub(r'\(See [^)]*\)', '', t)
    t = re.sub(r'[\[\]`]', '', t).replace('i.e.', 'that is'); return re.sub(r'\s+([,.])', r'\1', re.sub(r'\s+', ' ', t)).replace(',,', ',').strip()
def jobs():
    """key -> list of (voice, text, speed)"""
    J = {}
    for d in get('duas.json')['duas']:
        J['dua:' + d['id']] = [(EN, say(d['en']), '-6%')]
        if d['audio'] == 'tts': J['ar:' + d['id']] = [(AR, d['ar'], '-15%')]
    for d in get('dhikr.json'):
        if d['audio'] == 'tts': J['ar:dhikr-' + d['id']] = [(AR, d['ar'], '-15%')]
    for h in get('hadith.json'): J['hadith:' + h['id']] = [(EN, say((h['who'] + ': ' if h['who'] else '') + h['text']), '-4%')]
    for s in get('stories.json'):
        q = say(s['quote']['text']); src = 'The Quran says' if s['quote']['ref'].startswith('Quran') else 'From Sahih al-Bukhari'
        J['story:' + s['id']] = [(EN, say(f"{s['title']}. {s['body']} {src}: {q} What we learn: {s['lesson']}"), '-4%')]
    for n in get('names.json'): J[f"name:{n['n']}"] = [(AR, n['ar'], '-20%'), (EN, say(f"{n['en']}. {n['live']}"), '-4%')]
    return J
async def speak(parts, path, gate):
    async with gate:
        with tempfile.TemporaryDirectory() as tmp:
            files = []
            for i, (voice, text, rate) in enumerate(parts):
                f = pathlib.Path(tmp) / f'{i}.mp3'
                for attempt in range(4):
                    try: await edge_tts.Communicate(text, voice, rate=rate).save(str(f)); break
                    except Exception:
                        if attempt == 3: raise
                        await asyncio.sleep(2 * (attempt + 1))
                files.append(f)
            cmd = ['ffmpeg', '-y', '-loglevel', 'error']; [cmd.extend(['-i', str(f)]) for f in files]
            pads = ''.join(f'[{i}:a]apad=pad_dur=0.35[a{i}];' for i in range(len(files))); names = ''.join(f'[a{i}]' for i in range(len(files)))
            cmd += ['-filter_complex', f'{pads}{names}concat=n={len(files)}:v=0:a=1[o]', '-map', '[o]', '-ac', '1', '-ar', '24000', '-b:a', '32k', str(path)]
            p = await asyncio.create_subprocess_exec(*cmd); assert await p.wait() == 0, path
async def main():
    J = jobs(); index = {k: hashlib.sha1(json.dumps(p, ensure_ascii=False).encode()).hexdigest()[:12] for k, p in J.items()}
    todo = {}
    for k, h in index.items():
        if not (OUT / f'{h}.mp3').exists(): todo[h] = J[k]
    print(len(index), 'items,', len(set(index.values())), 'files,', len(todo), 'to make', flush=True)
    gate = asyncio.Semaphore(8); done = 0
    async def one(h, p):
        nonlocal done
        await speak(p, OUT / f'{h}.mp3', gate); done += 1
        if done % 50 == 0: print(done, flush=True)
    res = await asyncio.gather(*(one(h, p) for h, p in todo.items()), return_exceptions=True)
    bad = [r for r in res if isinstance(r, Exception)]; print('failed:', len(bad), bad[:2])
    for f in OUT.glob('*.mp3'):
        if f.stem not in set(index.values()): f.unlink()   # only files this script made earlier for old text
    (D / 'audio.json').write_text(json.dumps(index, separators=(',', ':')), encoding='utf-8')
    print('total MB', round(sum(f.stat().st_size for f in OUT.glob('*.mp3')) / 1e6, 1)); sys.exit(1 if bad else 0)
asyncio.run(main())
