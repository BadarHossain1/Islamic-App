"""Content check. For every reference in the six hadith books, make sure the dua really appears in that hadith."""
import json, re, sys, pathlib
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from find_refs import norm, grams, RAW
ROOT = RAW.parent.parent; D = ROOT / 'src/data'
BOOK = {'Sahih al-Bukhari': 'bukhari', 'Sahih Muslim': 'muslim', 'Sunan Abi Dawud': 'abudawud', 'Jami` at-Tirmidhi': 'tirmidhi', 'Sunan Ibn Majah': 'ibnmajah', "Sunan an-Nasa'i": 'nasai'}
get = lambda n: json.load(open(D / n, encoding='utf-8'))
def books(need):
    text = {}
    for b in {x[0] for x in need}:
        for h in json.load(open(RAW / f'h-ara-{b}.json', encoding='utf-8'))['hadiths']:
            k = (b, str(h.get('arabicnumber', h['hadithnumber'])).split('.')[0])
            if k in need: text.setdefault(k, []).append(norm(h['text']))
    return text
def main():
    items = [(d['id'], d['ar'], d['ref']) for d in get('duas.json')['duas'] if not d['audio'].startswith('quran')] + [('dhikr-' + d['id'], d['ar'], d['ref']) for d in get('dhikr.json')]
    jobs = []
    for id, ar, ref in items:
        for part in re.split(r';\s*', ref):
            m = re.match(r"(.+?) (\d+)((?:, \d+)*)$", part)
            if m and m.group(1) in BOOK: jobs += [(id, ar, (BOOK[m.group(1)], n)) for n in [m.group(2)] + re.findall(r'\d+', m.group(3))]
    text = books({j[2] for j in jobs}); weak = []
    for id, ar, key in jobs:
        w = norm(ar); n = 2 if len(w) > 2 else 1; g = grams(w, n)
        best = max((len(g & grams(t, n)) / len(g) for t in text.get(key, [])), default=0)
        if best < .5: weak.append((id, f'{key[0]} {key[1]}', round(best, 2)))
    print(f'{len(jobs)} references checked, {len(jobs) - len(weak)} confirmed'); [print('  look at:', *w) for w in weak]
    missing = [d['id'] for d in get('duas.json')['duas'] if not all(d.get(k) for k in ('ar', 'la', 'en', 'ref', 'audio'))]
    assert not missing, missing
    return weak
if __name__ == '__main__': main()
