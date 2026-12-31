"""Find each dua inside the real Arabic hadith books and record the best references.

Reads the six books in parallel and only keeps phrases that appear in our duas.
"""
import json, re, pathlib
from concurrent.futures import ProcessPoolExecutor
RAW = pathlib.Path(__file__).resolve().parent.parent / 'content' / 'raw'
BOOKS = ['bukhari', 'muslim', 'abudawud', 'tirmidhi', 'ibnmajah', 'nasai']
FIT = ['morning-dhikr', 'evening-dhikr', 'daily-dua', 'selected-dua', 'dhikr-after-salah']
MARKS = re.compile(r'[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200c-\u200f]')
LETTERS = str.maketrans('\u0622\u0623\u0625\u0671\u0649\u0629\u0624\u0626', '\u0627\u0627\u0627\u0627\u064a\u0647\u0648\u064a')
OTHER = re.compile(r'[^\u0621-\u064a]+')
def norm(s): return OTHER.sub(' ', MARKS.sub('', s).translate(LETTERS)).split()
def grams(w, n): return {' '.join(w[i:i+n]) for i in range(max(1, len(w)-n+1))}
def scan(job):
    book, wanted = job; hits = {}
    for h in json.load(open(RAW / f'h-ara-{book}.json', encoding='utf-8'))['hadiths']:
        w = norm(h['text'])
        for n in (2, 3):
            for g in grams(w, n) & wanted[n]: hits.setdefault(g, []).append((book, h['hadithnumber']))
    return hits
def match(texts, top=3):
    """texts: {key: arabic}. Returns {key: [(ref, share of the dua found), ...]}"""
    need = {}
    for k, t in texts.items():
        w = norm(t); need[k] = grams(w, 3 if len(w) >= 5 else 2)
    wanted = {2: {g for s in need.values() for g in s if g.count(' ') < 2}, 3: {g for s in need.values() for g in s if g.count(' ') == 2}}
    index = {}
    with ProcessPoolExecutor(3) as p:
        for hits in p.map(scan, [(b, wanted) for b in BOOKS]):
            for g, v in hits.items(): index.setdefault(g, []).extend(v)
    out = {}
    for k, gs in need.items():
        score = {}
        for g in gs:
            for ref in index.get(g, ()): score[ref] = score.get(ref, 0) + 1
        best = sorted(score.items(), key=lambda kv: (-kv[1], BOOKS.index(kv[0][0]), kv[0][1]))[:top]
        out[k] = [(f'{b} {n}', round(c / len(gs), 2)) for (b, n), c in best]
    return out
if __name__ == '__main__':
    texts = {f"hisn:{d['id']}": d['arabic'] for d in json.load(open(RAW / 'hisn.json', encoding='utf-8'))}
    for c in FIT:
        for i, d in enumerate(json.load(open(RAW / f'fit-{c}.json', encoding='utf-8'))): texts[f'fit:{c}:{i}'] = d['arabic']
    out = match(texts)
    old = json.loads((RAW / 'refs.json').read_text(encoding='utf-8')) if (RAW / 'refs.json').exists() else None
    (RAW / 'refs.json').write_text(json.dumps(out, ensure_ascii=False, indent=0), encoding='utf-8')
    print(len(out), 'entries,', sum(1 for v in out.values() if v and v[0][1] >= .8), 'matched at 80% or better')
    if old: print('same as last run:', json.loads(json.dumps(out)) == old)
