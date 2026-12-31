"""Download every Hisnul Muslim entry once and save it as one raw file."""
import requests, re, json, concurrent.futures as cf, pathlib
RAW = pathlib.Path(__file__).resolve().parent.parent / 'content' / 'raw'
S = requests.Session()
def get(u): return S.get(u.replace('http:', 'https:'), timeout=30).content.decode('utf-8-sig')
idx = json.loads(get('https://www.hisnmuslim.com/api/en/husn_en.json'), strict=False)['English']
def chapter(c):
    t = get(c['TEXT'])
    try: items = list(json.loads(t, strict=False).values())[0]
    except Exception: items = []; print('needs hand fix:', c['ID'], c['TITLE'])
    return [{'chapter': c['ID'], 'chapterTitle': c['TITLE'].strip(), 'id': d['ID'],
             'arabic': (d.get('ARABIC_TEXT') or d.get('Text') or '').strip(),
             'latin': (d.get('LANGUAGE_ARABIC_TRANSLATED_TEXT') or '').strip(),
             'english': (d.get('TRANSLATED_TEXT') or '').strip(),
             'repeat': d.get('REPEAT', 1), 'audio': d.get('AUDIO', '').replace('http:', 'https:')} for d in items]
with cf.ThreadPoolExecutor(8) as p: out = [x for r in p.map(chapter, idx) for x in r]
(RAW / 'hisn.json').write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
print('saved', len(out))
