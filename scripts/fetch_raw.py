"""Download every source file into content/raw (not stored in git). Run this first."""
import pathlib, requests, concurrent.futures as cf, subprocess, sys
RAW = pathlib.Path(__file__).resolve().parent.parent / 'content' / 'raw'; RAW.mkdir(parents=True, exist_ok=True)
FIT = 'https://raw.githubusercontent.com/fitrahive/dua-dhikr/main/data/dua-dhikr'
HAD = 'https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions'
QUR = 'https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1/editions'
FILES = {'names.json': 'https://api.aladhan.com/v1/asmaAlHusna', 'districts.json': 'https://raw.githubusercontent.com/nuhil/bangladesh-geocode/master/districts/districts.json'}
FILES |= {f'fit-{c}.json': f'{FIT}/{c}/en.json' for c in ['morning-dhikr', 'evening-dhikr', 'daily-dua', 'selected-dua', 'dhikr-after-salah']}
FILES |= {f'h-eng-{b}.json': f'{HAD}/eng-{b}.min.json' for b in ['bukhari', 'muslim', 'nawawi', 'tirmidhi', 'abudawud', 'ibnmajah', 'nasai']}
FILES |= {f'h-ara-{b}.json': f'{HAD}/ara-{b}.min.json' for b in ['bukhari', 'muslim', 'tirmidhi', 'abudawud', 'ibnmajah', 'nasai']}
FILES |= {f'q-{e}.json': f'{QUR}/{e}.min.json' for e in ['ara-quranuthmanihaf', 'eng-ummmuhammad', 'ara-quran-la']}
# Bangla: hadith, the Quran by Dr Abu Bakr Muhammad Zakaria, and the duas of Hisnul Muslim
FILES |= {f'h-ben-{b}.json': f'{HAD}/ben-{b}.min.json' for b in ['bukhari', 'muslim', 'nawawi', 'tirmidhi', 'abudawud']}
FILES |= {'q-ben-abubakrzakaria.json': f'{QUR}/ben-abubakrzakaria.min.json', 'deenone.json': 'https://raw.githubusercontent.com/riadmonir/dua-api/main/deenone_all_duas.json'}
def grab(item):
    name, url = item; path = RAW / name
    if path.exists(): return
    r = requests.get(url, timeout=90); r.raise_for_status(); path.write_bytes(r.content); print('saved', name)
with cf.ThreadPoolExecutor(8) as p: list(p.map(grab, FILES.items()))
here = pathlib.Path(__file__).parent
if not (RAW / 'hisn.json').exists(): subprocess.run([sys.executable, here / 'fetch_hisn.py'], check=True)
if not (RAW / 'refs.json').exists(): subprocess.run([sys.executable, here / 'find_refs.py'], check=True)
