"""Make the computer-voice audio with edge-tts. Files are named by their text, so only new or changed text is made again.
python scripts/make_audio.py                    every file that is missing (Bangla too, once BN names a voice)
python scripts/make_audio.py --samples <folder>  a few Bangla pieces in both voices, to listen to first"""
import asyncio, hashlib, json, pathlib, re, sys, tempfile, unicodedata
import edge_tts
ROOT = pathlib.Path(__file__).resolve().parent.parent; D = ROOT / 'src/data'; OUT = ROOT / 'public/audio'; OUT.mkdir(parents=True, exist_ok=True)
EN, AR = 'en-US-AndrewMultilingualNeural', 'ar-SA-HamedNeural'
BN = 'bn-BD-NabanitaNeural'   # chosen by listening to the samples
BN_VOICES = {'woman-Nabanita': 'bn-BD-NabanitaNeural', 'man-Pradeep': 'bn-BD-PradeepNeural'}
SAMPLES = ['dua:masjid-in', 'dua:hard-yunus', 'hadith:b10', 'story:orphan', 'story:funeral', 'name:1']
get = lambda n: json.load(open(D / n, encoding='utf-8'))
def say(t):
    t = re.sub(r'\(ﷺ\)|ﷺ', ', peace be upon him,', t); t = re.sub(r'\(See [^)]*\)', '', t)
    t = re.sub(r'[\[\]`]', '', t).replace('i.e.', 'that is'); return re.sub(r'\s+([,.])', r'\1', re.sub(r'\s+', ' ', t)).replace(',,', ',').strip()
W = r"(?:আয়েশা|আয়িশা|আয়িশাহ|খাদিজা|ফাতিমা|উম্মে সালামা|জুওয়াইরিয়া)"
TWO = r"(?:ইবনু?|ইবনে) [‘']?(?:আব্বাস|উমার|উমর|আমর)(?: (?:ইবনু?|ইবনে|ইবনুল) (?:আল-খাত্তাব|আস))?|জাবির ইবনু ‘আবদুল্লাহ|ইবনে জুবাইর|ইবন আলী ইবন আবী তালিব|সা‘ঈদ খুদরী ও আবূ হুরাইরাহ"
def say_bn(t):
    """Short blessings are said in full: (রা.) for a man, a woman, or a father and son."""
    n = lambda x: unicodedata.normalize('NFC', x); t = n(t)
    t = re.sub(n(rf'({W}) \((?:রা\.|রাঃ)\)'), n(r'\1 রাদিয়াল্লাহু আনহা'), t); t = re.sub(n(rf'({TWO}) \((?:রা\.|রাঃ)\)'), n(r'\1 রাদিয়াল্লাহু আনহুমা'), t)
    t = t.replace(n('হাওয়া (আ.)'), n('হাওয়া আলাইহিমাস সালাম'))
    for a, b in [(r'\((?:রা\.|রাঃ)\)', 'রাদিয়াল্লাহু আনহু'), (r'\((?:আ\.|আঃ)\)', 'আলাইহিস সালাম'), (r'\(রহ\.\)', 'রাহিমাহুল্লাহ'), (r'\s*\(?ﷺ\)?', ' সাল্লাল্লাহু আলাইহি ওয়া সাল্লাম')]: t = re.sub(n(a), n(b), t)
    t = re.sub(r'[‘’“”"\[\]]', '', t).replace('/', n(' বা ')); t = re.sub(r'\s*[—–]\s*|(?<=\S)-\s+', ', ', t)
    return re.sub(r'\s+([,।?!])', r'\1', re.sub(r'\s+', ' ', t)).strip()
def jobs_bn(v):
    """The same keys in Bangla. A meaning that is still in English keeps its English voice."""
    J = {}; bn = lambda n: json.load(open(D / 'bn' / n, encoding='utf-8')); P = lambda t, rate='-4%': (v, say_bn(t), rate); stop = lambda t: t.rstrip(' ।') + '।'
    for d in bn('duas.json')['duas']:
        if d.get('en') and not d.get('english'): J['dua:' + d['id']] = [P(d['en'], '-6%')]
    for h in bn('hadith.json'): J['hadith:' + h['id']] = [P((h['who'].rstrip(' :,') + '। ' if h.get('who') else '') + h['text'])]
    for kind, s, e in [('story', *x) for x in zip(bn('stories.json'), get('stories.json'))] + [('prophet', *x) for x in zip(bn('prophets.json'), get('prophets.json'))]:
        assert s['id'] == e['id']; q = s.get('quote') or {}; start, end = f"{stop(s['title'])} {s['body']}", f"আমরা যা শিখি: {s['lesson']}"
        src = 'কুরআনে আছে' if e['quote']['ref'].startswith('Quran') else 'সহিহ বুখারিতে আছে'
        J[f"{kind}:{s['id']}"] = [P(f"{start} {src}: {stop(q['text'])} {end}")] if q.get('text') and not q.get('english') else [P(f'{start} {src}:'), (EN, say(e['quote']['text']), '-4%'), P(end)]
    for n, e in zip(bn('names.json'), get('names.json')): J[f"name:{n['n']}"] = [(AR, e['ar'], '-20%'), P(f"{stop(n['en'])} {n['live']}")]
    return J
def jobs():
    """key -> list of (voice, text, speed)"""
    J = {}
    for d in get('duas.json')['duas']:
        J['dua:' + d['id']] = [(EN, say(d['en']), '-6%')]
        if d['audio'] == 'tts': J['ar:' + d['id']] = [(AR, d['ar'], '-15%')]
    for d in get('dhikr.json'):
        if d['audio'] == 'tts': J['ar:dhikr-' + d['id']] = [(AR, d['ar'], '-15%')]
    for h in get('hadith.json'): J['hadith:' + h['id']] = [(EN, say((h['who'] + ': ' if h['who'] else '') + h['text']), '-4%')]
    for kind, s in [('story', x) for x in get('stories.json')] + [('prophet', x) for x in get('prophets.json')]:
        q = say(s['quote']['text']); src = 'The Quran says' if s['quote']['ref'].startswith('Quran') else 'From Sahih al-Bukhari'
        J[f"{kind}:{s['id']}"] = [(EN, say(f"{s['title']}. {s['body']} {src}: {q} What we learn: {s['lesson']}"), '-4%')]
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
def names(J): return {k: hashlib.sha1(json.dumps(p, ensure_ascii=False).encode()).hexdigest()[:12] for k, p in J.items()}
async def samples(folder):
    folder.mkdir(parents=True, exist_ok=True); gate = asyncio.Semaphore(4)
    await asyncio.gather(*(speak(jobs_bn(v)[k], folder / f"{i}-{k.replace(':', '-')}-{who}.mp3", gate) for i, k in enumerate(SAMPLES, 1) for who, v in BN_VOICES.items())); print('samples in', folder)
async def main():
    if '--samples' in sys.argv: return await samples(pathlib.Path(sys.argv[sys.argv.index('--samples') + 1]))
    J, B = jobs(), jobs_bn(BN) if BN else {}; index, index_bn = names(J), names(B); keep = {*index.values(), *index_bn.values()}
    todo = {}
    for ix, jx in ((index, J), (index_bn, B)):
        for k, h in ix.items():
            if not (OUT / f'{h}.mp3').exists(): todo[h] = jx[k]
    print(len(index), 'items,', len(index_bn), 'in Bangla,', len(keep), 'files,', len(todo), 'to make', flush=True)
    gate = asyncio.Semaphore(8); done = 0
    async def one(h, p):
        nonlocal done
        await speak(p, OUT / f'{h}.mp3', gate); done += 1
        if done % 50 == 0: print(done, flush=True)
    res = await asyncio.gather(*(one(h, p) for h, p in todo.items()), return_exceptions=True)
    bad = [r for r in res if isinstance(r, Exception)]; print('failed:', len(bad), bad[:2])
    for f in OUT.glob('*.mp3'):
        if f.stem not in keep: f.unlink()   # only files this script made earlier for old text
    for f, ix in (('audio.json', index), ('bn/audio.json', index_bn)): (D / f).write_text(json.dumps(ix, separators=(',', ':')), encoding='utf-8')
    print('total MB', round(sum(f.stat().st_size for f in OUT.glob('*.mp3')) / 1e6, 1)); sys.exit(1 if bad else 0)
if __name__ == '__main__': asyncio.run(main())
