"""Build src/data/bn: the Bangla for all content. Same order and ids as the English files, with only the fields that change.
The meaning of Quran, hadith and duas is copied from published Bangla translations, never written here. If a piece is not found, the build stops.
Titles, notes, lessons and stories are our own words, from content/authored/bn."""
import json, re, sys, pathlib, unicodedata
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_duas import ROOT, load as load_raw
from build_learn import PROOFS, save
def nfc(x):
    """Some Bangla letters can be stored in two ways. Use one way everywhere, so texts can be compared."""
    return unicodedata.normalize('NFC', x) if isinstance(x, str) else [nfc(y) for y in x] if isinstance(x, list) else {k: nfc(v) for k, v in x.items()} if isinstance(x, dict) else x
load = lambda n: nfc(load_raw(n))
AUTH = ROOT / 'content/authored/bn'; get = lambda n: json.load(open(ROOT / 'src/data' / n, encoding='utf-8'))
bnum = lambda n: str(n).translate(str.maketrans('0123456789', '০১২৩৪৫৬৭৮৯'))
def rows(name): return [r for r in nfc((AUTH / name).read_text(encoding='utf-8')).splitlines() if r.strip() and not r.startswith('#')]
def cut(t, spec, name):
    a, dots, b = spec.partition(' ... '); b = b if dots else a
    i = t.find(a); assert i >= 0, f'{name}: start not found: {a}'
    j = t.find(b, i); assert j >= 0, f'{name}: end not found: {b}'
    return t[i:j + len(b)]
# Typing mistakes in the published files, put right here. They are listed in docs/review.md.
TYPOS = {'জয়জুক্ত': 'জয়যুক্ত', 'শেষ রাতে জগতে': 'শেষ রাতে জাগতে', 'আমদের তাওবা': 'আমাদের তাওবা', 'আল’লামু': 'আ‘লামু', 'ৰ': 'র', 'ত্রমণ': 'ভ্রমণ', 'দুক্ষি-কষ্টে': 'দুঃখ-কষ্টে', 'আমারা নিজেদের': 'আমরা নিজেদের', 'প্রত্তাবর্তন': 'প্রত্যাবর্তন', 'মক্কা্বাসী': 'মক্কাবাসী', 'আল্লাহরপবিত্রতা': 'আল্লাহর পবিত্রতা', 'ধৈয্যধারণ': 'ধৈর্যধারণ', 'উপেদশ': 'উপদেশ', 'শক্রতা': 'শত্রুতা', 'পূর্ববতী': 'পূর্ববর্তী', 'সম্ভষ্টি': 'সন্তুষ্টি', 'অশ্বস্তি': 'অস্বস্তি', "‘সামাদ'": '‘সামাদ’', 'গ্রহন করে': 'গ্রহণ করে', 'কয়েমকারী': 'কায়েমকারী'}
def tidy(t):
    t = re.sub('[\u200b\u200d\u200e\u200f\ufeff]', '', t).replace('হ্\u200cর', 'হর')      # আল্লাহ্‌র is আল্লাহর
    for a, b in TYPOS.items(): t = t.replace(a, b)
    t = re.sub(r'\s*\[[০-৯0-9]+\]', '', t)                                  # footnote numbers
    t = re.sub(r'([।!?,;])(?=[^\s।!?,;’”"\')\]–—-])', r'\1 ', t)                 # a space after each sentence
    return re.sub(r'\s+([।!?,;])', r'\1', re.sub(r'\s+', ' ', t)).replace('( ', '(').strip()
def close(t):
    """End with a full stop, and drop a quote mark that lost its partner."""
    t = t.strip(' –—-*'); t = re.sub(r'^[‘“]\s*(?=[^’”]*$)', '', t); t = re.sub(r'^([^‘“]*)[’”]([।!?]*)\s*$', r'\1\2', t).strip()
    if '“' not in t or '”' not in t: t = t.strip('“”')
    return t if re.search(r'[।!?][’”"\')\]]*$', t) else t.rstrip(' ,;:।') + '।'

# ---- Quran
Q = {(v['chapter'], v['verse']): tidy(v['text']) for v in load('q-ben-abubakrzakaria.json')['quran']}
def marks(t):
    """These verses use ‘ for quotes and also in names. Drop only quote marks at the edge of a verse."""
    t = re.sub(r"^[‘'’]\s*", '', t); t = re.sub(r"([।!?])\s*['’]+\s*।?$", r'\1', t)
    a, b = len(re.findall(r'(?:(?<=\s)|^)‘', t)), len(re.findall(r'’(?=[\s।,;!?]|$)', t))
    if a > b: t = re.sub(r'(^|\s)‘(?=[^‘]*$)', r'\1', t, count=a - b)
    t = re.sub(r'\s+([।!?])', r'\1', t).replace('‘ ', '‘')
    r = close(t); return r if re.search(r'[।!?]', t[-4:]) else r.rstrip('।')      # many verses go on into the next one, so no full stop is added
# Only the words of the dua, when the verse also tells a story
Q_FROM = {'hard-yunus': 'আপনি ব্যতীত কোনো সত্য', 'hard-burden': 'হে আমাদের রব! যদি আমরা বিস্মৃত', 'hard-ayyub': 'আমি তো দুঃখ-কষ্টে', 'guide-knowledge': 'হে আমার রব! আমাকে জ্ঞানে'}
Q_CALL = ['money-need', 'joy-sulayman', 'joy-parents', 'family-parents', 'family-coolness', 'guide-world', 'guide-kahf', 'forgive-adam', 'forgive-mercy', 'guide-musa', 'family-prayer', 'forgive-all', 'guide-heart']
# id: first words ... last words, for the tawbah duas that are a part of a verse
Q_PART = {'tawbah-accept': 'আমাদের তাওবা কবুল করুন। ... পরম দয়ালু', 'tawbah-hear': 'আমরা শুনেছি ও মেনে নিয়েছি। ... প্রত্যাবর্তনস্থল', 'tawbah-righteous': 'হে আমাদের রব! আপনি আমাদের পাপরাশি ... মৃত্যু দিন', 'tawbah-protector': 'আপনিই তো আমাদের অভিভাবক ... আপনিই তো শ্রেষ্ঠ',
 'tawbah-believed': 'হে আমাদের রব! ... রক্ষা করুন', 'tawbah-excess': 'হে আমাদের রব! ... সাহায্য করুন', 'tawbah-brother': 'হে আমার রব! ... শ্রেষ্ঠ দয়ালু', 'tawbah-nuh': 'হে আমার রব! ... অন্তর্ভুক্ত হব', 'tawbah-merciful': 'হে আমাদের রব! ... সর্বশ্রেষ্ঠ দয়ালু', 'tawbah-musa': 'হে আমার রব! ... ক্ষমা করুন',
 'tawbah-angels': 'হে আমাদের রব! ... রক্ষা করুন', 'tawbah-resentment': 'হে আমাদের রব! ... পরম দয়ালু', 'tawbah-light': 'হে আমাদের রব! ... ক্ষমতাবান', 'tawbah-parents': 'হে আমার রব! ... মুমিন নারীদেরকে'}
def quran(s, a, b=None): return [marks(Q[s, v]) for v in range(a, (b or a) + 1)]
def verses(s, a, b=None):
    """Verses one after the other, as one text. In the last two surahs one sentence runs through all of them."""
    return close(' '.join(v if re.search(r'[।!?,;:]$', v) else v + (',' if s > 112 else '।') for v in quran(s, a, b)))
def dua_quran(d):
    _, s, v = d['audio'].split(':'); a, _, b = v.partition('-'); t = verses(int(s), int(a), int(b or a))
    if d['id'] in Q_PART: return close(cut(Q[int(s), int(a)], nfc(Q_PART[d['id']]), d['id']))
    start = Q_FROM.get(d['id'], 'হে আমা' if d['id'] in Q_CALL else '')
    i = t.find(start); assert i >= 0, d['id']
    return close(t[i:].replace('রব !', 'রব!').rstrip("’'"))

# ---- duas, from the Bangla Hisnul Muslim. "id number", and then how to cut the meaning and the pronunciation when the entry holds more than our dua
HISN = {d['global_id']: d for d in load('deenone.json')['duas']}
SAME = '''7 77|8 80|9 82|10 83|11 84|12 85|13 86|15 90|16 91'''
NUMBERS = {f'{t}-{a}': int(b) for t in ('morning', 'evening') for a, b in (x.split() for x in SAME.split('|'))} | {'morning-17': 70, 'morning-18': 89, 'morning-19': 93, 'evening-17': 89, 'evening-18': 93, 'evening-19': 94}
NUMBERS |= {k: int(v) for k, v in (x.split() for x in '''tawbah-abu-bakr 54|tawbah-everything 55|tawbah-sujud 43|tawbah-pleasure 44|tawbah-ruku 31|tawbah-between 45|tawbah-seven 46|tawbah-wash 24|tawbah-living 236|tawbah-hundred 190|tawbah-five 245|tawbah-iftar 172|sleep-name 102|sleep-side 99|sleep-soul 100|sleep-punishment 101|sleep-lord 104|sleep-fed 105|sleep-submit 108|sleep-fear 110|wake-life 2|wake-health 4|wake-night 3|salah-1 359|salah-3 64|salah-4 65|salah-5 241|salah-7 223|salah-8 90|salah-13 70|hard-sorrow 117|hard-servant 116|hard-distress 118|hard-mercy 119|hard-lord 121|hard-hasbuna 124|hard-easy 134|hard-loss 147|money-debt 131|money-provision 70|money-lender 197|money-share 196|money-market 204|joy-thanks 193|joy-wow 241|sick-visit 141|sick-cure 142|sick-pain 231|sick-health 80|grave-visit 160|grave-place 158|grave-after 159|grave-eyes 148|grave-janazah 149|grave-janazah-all 150|grave-comfort 156|home-leave 17|home-leave-2 18|home-enter 19|home-clothes 6|home-new 7|wudu-in 11|wudu-out 12|wudu-end 14|wudu-end-2 15|masjid-in 21|food-end 175|food-host 177|fast-open 171|fast-host 179|travel-ride 201|travel-family 206|travel-traveller 207|travel-stop 94|family-wedding 185|family-protect 139|people-anger 133|people-gathering 16|people-sneeze-back 184|people-love 195|people-afflicted 189|sky-wind 162|sky-thunder 163|sky-rain 167|sky-after 168|sky-heavy 169|sky-moon 170|forgive-best 77'''.split('|'))}
CUTS = {  # id: number, meaning, pronunciation
 'morning-5': (75, 'আমরা আল্লাহর জন্য সকালে ... কবরে আযাব হওয়া থেকে।', 'আসবাহ্‌না ... ফিল ক্বাবরি'),
 'evening-5': (75, 'আমরা আল্লাহর জন্য বিকালে ... কবরে আযাব হওয়া থেকে।', 'আমসাইনা ... ফিল ক্বাবরি'),
 'morning-6': (76, 'হে আল্লাহ! আমরা আপনার জন্য সকালে ... উত্থিত হব।', 'আল্লা-হুম্মা বিকা আসবাহ্‌না ... নুশূর'),
 'evening-6': (76, 'হে আল্লাহ! আমরা আপনার জন্য বিকালে ... প্রত্যাবর্তিত হব।', 'আল্লা-হুম্মা বিকা আমসাইনা ... মাসীর'),
 'morning-14': (88, 'আমরা সকালে ... অন্তর্ভুক্ত ছিলেন না', 'আসবাহনা ... মুশরিকীন'),
 'evening-14': (88, 'আমরা বিকালে ... অন্তর্ভুক্ত ছিলেন না', 'আমসাইনা ... মুশরিকীন'),
 'hard-qadr': (137, 'এটি আল্লাহ্‌র ফয়সালা ... ইচ্ছা করেছেন।', 'কাদারুল্লা-হ ... ফা‘আলা'),
 'joy-news': (213, 'আল্লাহ্‌র জন্য সমস্ত ... পরিপূর্ণ হয়।', 'আলহামদু ... সা-লিহা-ত'),
 'adhan-after': (23, 'হে আল্লাহ! এই পরিপূর্ণ ... আপনি তাঁকে দিয়েছেন।', 'আল্লা-হুম্মা রববা ... ওয়া‘আদতাহ'),
 'food-forgot': (173, 'এর শুরু ও শেষ আল্লাহ্‌র নামে।', 'বিস্‌মিল্লাহি ফী ... আখিরিহী'),
 'food-start': (10, 'আল্লাহ্‌র নামে', 'বিসমিল্লাহ'), 'wudu-start': (10, 'আল্লাহ্‌র নামে', 'বিসমিল্লাহ'),
 'salah-6': (183, 'সকল প্রশংসা আল্লাহ্‌র', 'আলহামদু লিল্লা-হ'), 'people-sneeze': (183, 'সকল প্রশংসা আল্লাহ্‌র', 'আলহামদু লিল্লা-হ'),
 'people-sneeze-reply': (183, 'আল্লাহ আপনাকে রহমত করুন', 'ইয়ারহামুকাল্লা-হ'),
 'guide-firm': (401, 'হে অন্তরসমূহের ... দীনের উপর।', 'ইয়া- মুক্কাল্লিবাল ... দীনিক'),
 'hard-istikhara': (71, 'হে আল্লাহ! আমি আপনার জ্ঞানের ... আমাকে সন্তুষ্ট রাখুন।', 'আল্লা-হুম্মা ইন্নী ... আরদ্বিনী বিহ'),
}
def spread(n, field, swaps):
    """Entries that need words repeated or taken out, all with words of the entry itself."""
    t = tidy(HISN[n][field])
    for a, b in swaps: assert a in t, f'{n}: {a}'; t = t.replace(a, b, 1)
    return t
SWAPS = {  # id: number, changes in the meaning, changes in the pronunciation
 'sleep-tasbih': (103, [('পবিত্র সকল', 'পবিত্র। সকল'), ('জন্য আল্লাহ', 'জন্য। আল্লাহ')], [('হ আল', 'হ, আল'), ('হ আল্লা', 'হ, আল্লা')]),
 'fast-qadr': (327, [(' (উদার)', '')], [(' (কারীমুন)', ''), ('আল্লা-হুম্মা,', 'আল্লা-হুম্মা'), ('ফা‘অ্ফু', 'ফা‘ফু')]),
 'travel-journey': (202, [('আল্লাহ সবচেয়ে বড় ', 'আল্লাহ সবচেয়ে বড়, আল্লাহ সবচেয়ে বড়, আল্লাহ সবচেয়ে বড়। ')], [('আল্লা-হু আকবার ', 'আল্লা-হু আকবার, আল্লা-হু আকবার, আল্লা-হু আকবার, '), ('আহল আ-ইবূনা', 'আহল, আ-ইবূনা')]),
 'salah-2': (63, None, [('আস্তাগফিরুল্লা-হ', '')]),
}
LA_ONLY = {'masjid-out': 22}   # its meaning in the collection is for different words, so the meaning stays in English
Q_LA = {'morning-1': 68, 'evening-1': 68, 'sleep-kursi': 68, 'salah-9': 68, 'morning-2': 374, 'evening-2': 374, 'salah-10': 374, 'morning-3': 414, 'evening-3': 414, 'salah-11': 414, 'morning-4': 414, 'evening-4': 414, 'salah-12': 414, 'sleep-baqarah': 98, 'hard-ayyub': 292}
def latin(t):
    t = tidy(t).replace('–', '-').replace('ক্ক', 'ক্ব'); t = re.sub(r'\bখা ইরা\b', 'খাইরা', t)
    return re.sub(r'[\s।.,\[]+$', '', t).strip()
def dua_text(id):
    if id in CUTS:
        n, en, la = CUTS[id]; x = HISN[n]; clean = lambda s: tidy(s); return close(cut(tidy(x['translation']), clean(en), id)), latin(cut(tidy(x['transliteration']), clean(la), id))
    if id in SWAPS:
        n, en, la = SWAPS[id]; t = spread(n, 'translation', en) if en is not None else re.sub(r'^[^।]*।\s*', '', tidy(HISN[n]['translation'])); return close(t), latin(spread(n, 'transliteration', la))
    x = HISN[NUMBERS[id]]; return close(tidy(x['translation'])), latin(x['transliteration'])
def duas(lessons):
    own = {k: {} for k in ('group', 'title', 'note', 'why', 'la')}
    for r in rows('duas.txt'):
        kind, rest = r.split(' ', 1); ids, _, text = rest.partition(' | ')
        for i in ids.split(','): assert i not in own[kind], (kind, i); own[kind][i] = text
    src = get('duas.json'); pieces = {l['dua']: ' '.join(c['la'] for c in l['chunks']) for l in lessons}; out = []; used = {k: set() for k in own}
    def mine(kind, id): used[kind].add(id); return own[kind][id]
    for d in src['duas']:
        id = d['id']; x = dict(id=id, title=mine('title', id))
        if d['audio'].startswith('quran'):
            x['en'] = dua_quran(d)
            if id in own['la']: x['la'] = mine('la', id)
            elif id in Q_LA:
                la = HISN[Q_LA[id]]['transliteration']
                if Q_LA[id] == 414: a, b = tidy(la).split('ক্বুল ‘আউযু বিরাব্বিন্না', 1); la = a if d['title'] == 'Surah Al-Falaq' else 'ক্বুল ‘আউযু বিরাব্বিন্না' + b
                x['la'] = latin(tidy(la).replace('বিসমিল্লাহির রাহমানির রাহীম। ', ''))
            else: x['la'] = pieces[id]
        elif id in LA_ONLY: x |= dict(la=latin(HISN[LA_ONLY[id]]['transliteration']), english=True)
        else: x['en'], x['la'] = dua_text(id)
        for k in ('note', 'why'):
            if d.get(k): x[k] = mine(k, id)
            else: assert id not in own[k], (k, id)
        out.append(x)
    groups = []
    for g in src['groups']: name, hint = mine('group', g['id']).split(' | '); groups.append(dict(id=g['id'], name=name, hint=hint))
    for k in own: assert used[k] == set(own[k]), (k, set(own[k]) - used[k])
    return dict(groups=groups, duas=out)

# ---- hadith
B = {b: {h['hadithnumber']: h['text'] for h in load(f'h-ben-{b}.json')['hadiths']} for b in ('bukhari', 'muslim', 'nawawi', 'abudawud', 'tirmidhi')}
NOTE = r'মুসলিম|মুসলিমঃ|বুখারী|তিরমিযী|তিরমিজী|মাজাহ|আবূ? দাউদ|আহমাদ|হাঃ|হাদীস|প্রকাশনী|ফাউন্ডেশন|নাসা|দারাকুতনী|বায়হাকী|দারেমী|[০-৯]{3,}'
def honour(t):
    t = re.sub(r'সাল্লাল্লা-?হু (?:আল্লাহু )?[‘\']?আলাইহি ওয়া ?সাল্লাম', 'ﷺ', t); t = re.sub(r'\((?:সাঃ|ﷺ)\)', 'ﷺ', t)
    t = t.replace('ﷺ -', 'ﷺ-')
    return re.sub(r'\((?:রাযিঃ|রাযি\.|রাযি|রাঃ|রা\.)\)', '(রা.)', t)
def clean(book, n):
    t = B[book][n]
    if book == 'bukhari':
        i = t.rfind(f'{bnum(n)}. ')                                          # some start with the title of the chapter
        if i >= 0: t = t[i + len(bnum(n)) + 2:]
    t = re.sub(r'\(?\s*(আধুনিক প্রকাশনী|ইসলামিক ফাউন্ডেশন).*$', '', t, flags=re.S)
    t = re.sub('[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufefe]+[\u0600-\u06ff\ufb50-\ufdff\ufe70-\ufefe\\s.,:]*', ' ', t)
    t = honour(t); t = re.sub(rf'\[[^\[\]]*(?:{NOTE})[^\[\]]*\]', '', t)
    t = re.sub(rf'[\[(][^\[\]()]*(?:{NOTE})[^\[\]()]*[\])]', '', t)              # where the publisher says it is also found
    i = t.rfind('[')                                                          # the last note is often not closed
    if book == 'nawawi' and i > len(t) * .4 and re.search(rf'{NOTE}|দারা', t[i:]) and len(t) - i < 260 and 'সূরা' not in t[i:]: t = t[:i]
    t = re.sub(r'\([০-৯,; ]+\)', '', t)
    return tidy(t.replace('*', '')).rstrip(' ([').strip()
def narrator(t, book):
    if book == 'muslim': t = re.sub(r'^.*?\.{4,}\s*', '', t)
    if book == 'nawawi':
        m = re.match(r'^(.{3,110}?\((?:রা\.|রাদিয়াল্লাহু[^)]*)\))[\s,ঃ:-]*', t); return (m.group(1) + ' থেকে বর্ণিত', t[m.end():]) if m else ('', t)
    m = re.match(r'^([^।]{3,90}?(?:\(রা\.\)|\(রহঃ\)|\(রহ\.\))?\s*(?:হতে|থেকে) (?:বর্ণিত|বর্ণনা করেন)|[^।]{3,60}?\(রা\.\)(?= বলেন যে))[\s,।:ঃ-]*(?:বলেন যে)?[\s,।:ঃ-]*(?:যে,\s*)?', t)
    return (re.sub(r'বর্ণনা করেন$', 'বর্ণিত', m.group(1)).replace(' হতে ', ' থেকে '), t[m.end():]) if m else ('', t)
H_END = {'b5376': 'গ্রহণ করতাম।', 'b6412': 'অবসর।', 'm7430': 'উত্তম পন্থা।'}   # id: the last words, when a note of the narrators follows
H_OUT = {'b5991': ['রাবী সুফ্ইয়ান ... হিসেবে বর্ণনা করেছেন।'], 'n13': ['রাসূলুল্লাহ্ ﷺ-এর খাদেম ']}   # id: words of the narrators in the middle
H_WHO = {   # id: the first words, and the name in them
 'b6471': ('মুগীরাহ ইবনু শু‘বাহ (রা.)-কে বর্ণনা করতে শুনেছি। তিনি বলেন, ', 'মুগীরাহ ইবনু শু‘বাহ'), 'b6465': ('‘আয়িশাহ (রা.) বর্ণনা করেন। ', '‘আয়িশাহ'), 'n21': ('সুফিয়ান ইবন আব্দুল্লাহ্ ', 'সুফিয়ান ইবন আব্দুল্লাহ্')}
def hadith():
    out = []
    for h in get('hadith.json'):
        book, n = {'n': 'nawawi', 'b': 'bukhari', 'm': 'muslim'}[h['id'][0]], int(h['id'][1:]); t = clean(book, n)
        for part in H_OUT.get(h['id'], []): t = t.replace(cut(t, part, h['id']), '', 1)
        if h['id'] in H_END: e = H_END[h['id']]; i = t.find(e); assert i >= 0, f"{h['id']}: end not found"; t = t[:i + len(e)]
        if h['id'] in H_WHO: a, b = H_WHO[h['id']]; assert t.startswith(a), h['id']; t = f'{b} (রা.) ' + ('' if book == 'nawawi' else 'থেকে বর্ণিত। ') + t[len(a):]
        who, text = narrator(t, book); assert who, h['id']
        if not who.endswith('বর্ণিত'): who += ' থেকে বর্ণিত'
        if '(র' not in who: who = who.replace(' থেকে বর্ণিত', ' (রা.) থেকে বর্ণিত')
        out.append(dict(id=h['id'], who=who, text=close(tidy(text))))
    return out
# ---- the hadith behind a feature. Same ids as PROOFS in build_learn: who | first words ... last words
P_BN = {
 'monday': 'আবূ হুরাইরাহ (রা.) | প্রতি সোমবার ... পছন্দনীয়।', 'white': 'আবূ যার (রা.) | হে আবু যার! ... তা পালন কর।',
 'arafah': 'আবূ কাতাদাহ (রা.) | আরাফাহ দিবসের সওম ... ক্ষতিপূরণ হয়ে যাবে।', 'ashura': 'আবূ কাতাদাহ (রা.) | আশুরার সওম সম্পর্কে ... কাফফারাহ হয়ে যাবে।',
 'ashura9': 'আবদুল্লাহ ইবনু আব্বাস (রা.) | আমি যদি ... পালন করব।', 'shawwal': 'আবূ আইয়ূব আল আনসারী (রা.) | *', 'eid': 'আবূ হুরায়রাহ (রা.) | *', 'tashriq': 'নুবায়শাহ আল হুযালী (রা.) | *',
 'ramadan': 'আবূ হুরাইরাহ (রা.) | *', 'sehri': 'আনাস ইবনু মালিক (রা.) | *', 'iftar': 'সাহল ইবনু সা‘দ (রা.) | *', 'taraweeh': 'আবূ হুরাইরাহ (রা.) | *', 'ten': '‘আয়িশাহ (রা.) | *', 'qadr': '‘আয়িশাহ (রা.) | *',
 'missed': 'আনাস (রা.) | যদি কেউ কোনো ... কাফ্ফারা নেই।', 'made-up': '‘আয়িশাহ (রা.) | আমার উপর ... পারতাম না।', 'zakat': 'আলী ইবনু আবূ তালিব (রা.) | তোমার কাছে দুইশো ... অর্ধ দীনার যাকাত দিতে হবে।',
 'twelve': 'উম্মু হাবীবা (রা.) | যে ব্যক্তি দিন রাতে বার ... পূর্বে দুই রাকাআত', 'fajr-two': '‘আয়িশাহ (রা.) | ফজরের দু\' রাকাআত ... থেকে উত্তম', 'duha': 'আবূ যার (রা.) | প্রতিটি দিন শুরু ... সমকক্ষ হতে পারে',
 'last-third': 'আবূ হুরাইরাহ (রা.) | মহামহিম ... ক্ষমা করব', 'night': 'ইবনু ‘উমার (রা.) | রাতের সালাত দু’ দু’ ... বিতর হয়ে যাবে', 'eleven': '‘আয়িশাহ (রা.) | আল্লাহর রাসূল ﷺ রমাযান মাসে এবং ... (বিতর) সালাত আদায় করতেন', 'witr': 'জাবির ইবনু আবদুল্লাহ (রা.) | তোমাদের কেউ যদি শেষ রাতে ... সর্বাপেক্ষা উত্তমও বটে',
 'jumuah': 'সালমান ফারিসী (রা.) | যে ব্যক্তি জুমু‘আহর দিন ... মাফ করে দেয়া হয়', 'jumuah-four': 'আবূ হুরায়রাহ (রা.) | তোমাদের কেউ যখন ... চার রাকাআত (সুন্নাত) সালাত আদায় করে', 'asr-four': 'ইবনু উমার (রা.) | যে ব্যক্তি আসরের ... অনুগ্রহ করুন', 'tawbah-two': 'আবূ বাকর (রা.) | যখন কোনো বান্দা ... ক্ষমা করেন',
 'istikhara': 'জাবির ইবনু ‘আবদুল্লাহ (রা.) | তোমাদের কেউ কোন কাজের ... এ দু’আ পড়ে', 'wudu-two': 'আবূ হুরাইরাহ (রা.) | হে বিলাল! ... আমার তাক্দীরে লেখা ছিল', 'mosque-two': 'আবূ কাতাদাহ সালামী (রা.) | তোমাদের কেউ মসজিদে ... আদায় করে নেয়', 'eid-two': 'ইবনু ‘আব্বাস (রা.) | নবী ﷺ ‘ঈদুল ফিত্রে ... আদায় করেননি',
 'no-prayer': 'আবূ সা‘ঈদ খুদরী (রা.) | ফজরের পর ... কোন সালাত নেই', 'three-times': 'উকবাহ ইবনু আমির আল জুহানী (রা.) | রসূলুল্লাহ ﷺ তিনটি সময়ে ... অস্ত যাওয়া পর্যন্ত'}
def proofs():
    out = {}
    for line in PROOFS.splitlines():
        id, src = [x.strip() for x in line.split('|')][:2]; book, n = src.split(); n = n.split('=')[0]; who, spec = P_BN[id].split(' | '); t = clean(book, int(n))
        out[id] = dict(who=who.strip(), text=close(narrator(t, book)[1] if spec == '*' else cut(t, spec, id)))
    return out

# ---- our own words
def dhikr():
    why = dict(r.split(' | ') for r in rows('dhikr.txt')); out = []
    at = {'subhanallah': 241, 'allahuakbar': 223, 'tahlil': 146, 'istighfar': 93, 'bihamdihi': 89, 'azeem': 331, 'hawqala': 243, 'tawheed': 90, 'salawat': 95}
    for d in get('dhikr.json'):
        x = HISN.get(at.get(d['id'])); en, la = dua_text('salah-6') if d['id'] == 'alhamdulillah' else (x['translation'], x['transliteration'])
        out.append(dict(id=d['id'], la=latin(la), en=close(tidy(en)), why=why.pop(d['id'])))
    assert not why; return out
def surahs():
    mine = {int(r.split(' | ')[0]): r.split(' | ')[1:] for r in rows('surahs.txt')}
    return [dict(n=s['n'], name=mine[s['n']][0], title=mine[s['n']][1], why=mine[s['n']][2]) for s in get('surahs.json')]
def names():
    r = [x.split('|') for x in rows('names.txt')]; assert len(r) == 99; return [dict(n=i + 1, la=a, en=b, live=c) for i, (a, b, c) in enumerate(r)]
def lessons():
    mine = {r.split(' | ')[0]: r.split(' | ')[1:] for r in rows('learn.txt')}; out = []
    for l in get('lessons.json'):
        hint, parts = mine.pop(l['dua']); c = [dict(zip(('la', 'en'), p.split(';'))) for p in parts.split(' / ')]
        assert len(c) == len(l['chunks']) and all(len(x) == 2 for x in c), l['dua']; out.append(dict(dua=l['dua'], hint=hint, chunks=c))
    assert not mine; return out
def stories(name='stories'):
    blocks = {}
    for b in nfc((AUTH / f'{name}.txt').read_text(encoding='utf-8')).split('@ ')[1:]:
        head, body, lesson, q = [x.strip() for x in re.match(r'(.*?)\n(.*?)\n> (.*?)\n= (.*)', b.strip(), re.S).groups()]; id, *head = head.split(' | '); blocks[id] = (head, body, lesson, q)
    out = []
    for s in get(f'{name}.json'):
        (kind, title, when), body, lesson, q = blocks.pop(s['id'])
        if q == 'english': quote = dict(english=True)
        elif q == 'quran': a, v = re.match(r'Quran (\d+):([\d-]+)', s['quote']['ref']).groups(); v, _, w = v.partition('-'); text = verses(int(a), int(v), int(w or v)); quote = dict(text=text + (next((c for o, c in ("''", '‘’') if len(re.findall(rf'(?:(?<=\s)|^){o}', text)) > len(re.findall(rf'{c}(?=[\s।,;!?]|$)', text))), '') if name == 'prophets' else ''))   # a speech that ends with the verse
        else:
            src, spec = q.split(' | '); n = int(src.split()[1]); quote = dict(text=close(cut(clean('bukhari', n), honour(spec), s['id'])))
            if s['quote']['ref'] != f'Sahih al-Bukhari {n}': quote |= dict(ref=f'Sahih al-Bukhari {n}', url=f'https://sunnah.com/bukhari:{n}')
        out.append(dict(id=s['id'], kind=kind, title=title, when=when, body=body, lesson=lesson, quote=quote))
    assert not blocks; return out
if __name__ == '__main__':
    L = lessons(); D = dict(duas=duas(L), dhikr=dhikr(), hadith=hadith(), stories=stories(), prophets=stories('prophets'), names=names(), lessons=L, surahs=surahs(), proofs=proofs())
    for k, v in D.items(): save(f'bn/{k}.json', nfc(v))
    for s in get('surahs.json'): save(f"bn/surah/{s['n']}.json", nfc([dict(en=v) for v in quran(s['n'], 1, s['verses'])]))
    gaps = [d['id'] for d in D['duas']['duas'] if d.get('english')] + ['story ' + s['id'] for s in D['stories'] if s['quote'].get('english')]
    print('Bangla:', ', '.join(f'{len(v)} {k}' for k, v in D.items()), '| meaning stays in English for:', ', '.join(gaps))
