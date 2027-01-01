"""Build hadith, stories, names, dua lessons, surahs, dhikr and districts. Quotes are cut from the source files, so a wrong quote stops the build."""
import json, re, pathlib, sys, unicodedata
sys.path.insert(0, str(pathlib.Path(__file__).parent))
from build_duas import Q, SURAH, load, tidy_quran_la, close, ROOT, HISN, tidy_ar
import pick_hadith as P
OUT = ROOT / 'src/data'; AUTH = ROOT / 'content/authored'
def save(name, data):
    p = OUT / name; p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(data, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
squash = lambda t: re.sub(r'\s+', ' ', t).strip()
BUK = {h['hadithnumber']: squash(h['text']) for h in load('h-eng-bukhari.json')['hadiths']}
MUS = {}
for h in load('h-eng-muslim.json')['hadiths']: MUS[h['hadithnumber']] = (str(h.get('arabicnumber', '')).split('.')[0], squash(h['text']))
NAW = {h['hadithnumber']: squash(h['text']) for h in load('h-eng-nawawi.json')['hadiths']}

def finish(t):
    """The source drops the last full stop and quote mark. Put them back."""
    t = t.replace('``', '"').rstrip(' .'); t += '' if t[-1:] in '?!"\'' else '.'
    return t + '"' if t.count('"') % 2 else t
def split_narrator(t):
    m = re.match(r'^(Narrated [^:]{2,70}|[^:]{3,150}(?:reported|reported Allah\'s Messenger \(ﷺ\) as saying|said|observed)):\s*', t)
    return (m.group(1).strip(), t[m.end():]) if m else ('', t)
def hadith():
    out = []
    for n in P.NAWAWI:
        who, text = split_narrator(NAW[n]); out.append(dict(id=f'n{n}', ref=f"An-Nawawi's Forty Hadith {n}", url=f'https://sunnah.com/nawawi40:{n}', who=who, text=finish(text)))
    for n in P.BUKHARI:
        who, text = split_narrator(BUK[n]); out.append(dict(id=f'b{n}', ref=f'Sahih al-Bukhari {n}', url=f'https://sunnah.com/bukhari:{n}', who=who, text=finish(text)))
    for seq in P.MUSLIM:
        num, raw = MUS[seq]; who, text = split_narrator(raw); out.append(dict(id=f'm{seq}', ref=f'Sahih Muslim {num}', url=f'https://sunnah.com/muslim:{num}', who=who, text=finish(text)))
    # mix the three books so two days in a row do not feel the same
    a, b = out[:len(P.NAWAWI)], out[len(P.NAWAWI):]; mixed = []
    while a or b:
        if b: mixed.append(b.pop(0))
        if a: mixed.append(a.pop(0))
    return mixed
def quote(line):
    kind, rest = line.split(' ', 1)
    if kind == 'quran':
        s, v = rest.split(':'); a, _, b = v.partition('-'); r = range(int(a), int(b or a) + 1)
        en = close('. '.join(Q['en'][int(s), i].rstrip('.') for i in r).replace('?.', '?').replace(',.', ',').replace('" .', '"'))
        return dict(text=en, ar=' \u06dd '.join(Q['ar'][int(s), i] for i in r), ref=f'Quran {rest} ({NAMES[int(s)]})', url=f'https://quran.com/{s}/{v}')
    num, _, cut = rest.partition(' | '); n = int(num); t = BUK[n]; a, b = cut.split(' ... ') if ' ... ' in cut else (cut, cut)
    i = t.find(a); assert i >= 0, f'bukhari {n}: start not found: {a}'
    j = t.find(b, i); assert j >= 0, f'bukhari {n}: end not found: {b}'
    q = t[i:j + len(b)].strip(' "\'')
    return dict(text=finish(q).strip('"') if q.count('"') % 2 else finish(q), ref=f'Sahih al-Bukhari {n}', url=f'https://sunnah.com/bukhari:{n}')
NAMES = {**SURAH, 12: 'Yusuf', 19: 'Maryam', 26: "Ash-Shu'ara", 34: 'Saba', 37: 'As-Saffat', 51: 'Adh-Dhariyat', 17: 'Al-Isra', 48: 'Al-Fath', 93: 'Ad-Duha', 96: "Al-'Alaq", 32: 'As-Sajdah', 36: 'Ya-Sin', 55: 'Ar-Rahman', 56: "Al-Waqi'ah", 67: 'Al-Mulk', 87: "Al-A'la", 94: 'Ash-Sharh', 97: 'Al-Qadr', 103: "Al-'Asr", 108: 'Al-Kawthar', 109: 'Al-Kafirun', 110: 'An-Nasr'}
BOOKS = {'tirmidhi': ('Jami` at-Tirmidhi', 'tirmidhi'), 'abudawud': ('Sunan Abi Dawud', 'abudawud')}
# id | book number (place in the file=printed number, when the file is off) | who said it | first words ... last words. Muslim uses the place in the file, like in pick_hadith.
PROOFS = '''monday | tirmidhi 747 | Abu Hurairah | Deeds are presented ... while I am fasting
white | tirmidhi 761 | Abu Dharr | O Abu Dharr! ... and fifteenth
arafah | muslim 2746 | Abu Qatada | I seek from Allah that fasting on the day of 'Arafa ... the coming years
ashura | muslim 2746 | Abu Qatada | I seek from Allah that fasting on the day of Ashura ... the preceding year
ashura9 | muslim 2667 | Abdullah ibn Abbas | If I live till the next ... on the 9th
shawwal | muslim 2758 | Abu Ayyub al-Ansari | He who observed the fast of Ramadan ... as if he fasted perpetually
eid | muslim 2672 | | Abu Huraira (Allah be pleased with him) reported ... 'Id-ul-Fitr
tashriq | muslim 2677 | Nubaisha al-Hudhali | The days of Tashriq ... eating and drinking
ramadan | bukhari 38 | Abu Huraira | Whoever observes fasts ... will be forgiven
sehri | bukhari 1923 | Anas bin Malik | Take Suhur ... a blessing in it
iftar | bukhari 1957 | Sahl bin Sa`d | The people will remain ... breaking of the fast
taraweeh | bukhari 37 | Abu Huraira | Whoever establishes prayers ... will be forgiven
ten | bukhari 2024 | | With the start of the last ten days ... awake for the prayers
qadr | bukhari 2017 | `Aisha | Search for the Night of Qadr ... days of Ramadan
missed | bukhari 597 | Anas | If anyone forgets a prayer ... except to pray the same
made-up | bukhari 1950 | | Sometimes I missed some days ... month of Sha'ban
zakat | abudawud 1573 | Ali ibn Abi Talib | When you possess two hundred dirhams ... half a dinar is payable
twelve | tirmidhi 415 | Umm Habibah | Whoever prays twelve ... before Fajr in the morning Salat
fajr-two | muslim 1688 | A'isha | The two rak'ahs at dawn ... what it contains
duha | muslim 1671 | Abu Dharr | In the morning charity ... in the forenoon will suffice
last-third | bukhari 1145 | Abu Huraira | Our Lord, the Blessed ... so that I may forgive him?
night | bukhari 990 | Ibn `Umar | The night prayer is offered ... which he has prayed before
eleven | bukhari 1147 | `Aisha | Allah's Messenger (ﷺ) never exceeded ... then three rak`at
witr | muslim 1767 | Jabir | He who amongst you is afraid ... and that is better
jumuah | bukhari 883 | Salman al-Farsi | Whoever takes a bath on Friday ... would be forgiven
jumuah-four | muslim 2036 | Abu Huraira | When any one of you observes ... afterwards
asr-four | tirmidhi 430 | Ibn Umar | May Allah have mercy ... before Al-Asr
tawbah-two | abudawud 1521 | Abu Bakr as-Siddiq | When a servant (of Allah) commits ... Allah pardons him
istikhara | bukhari 1166=1162 | Jabir bin `Abdullah | If anyone of you thinks ... compulsory ones
wudu-two | bukhari 1149 | Abu Huraira | Tell me of the best deed ... as was written for me
mosque-two | bukhari 444 | Abu Qatada | If anyone of you enters ... before sitting
eid-two | bukhari 964 | Ibn `Abbas | The Prophet (ﷺ) offered ... before or after it
no-prayer | bukhari 586 | Abu Sa`id al-Khudri | There is no prayer ... till the sun sets
three-times | muslim 1929 | Uqba ibn Amir | There were three times ... setting till it sets'''
def proofs():
    more = {b: {h['hadithnumber']: squash(h['text']) for h in load(f'h-eng-{b}.json')['hadiths']} for b in BOOKS}; out = {}
    for line in PROOFS.splitlines():
        id, src, who, cut = [x.strip() for x in line.split('|')]; book, n = src.split(); n, _, real = n.partition('='); n = int(n); a, b = cut.split(' ... ')
        t, num = (BUK[n], n) if book == 'bukhari' else (MUS[n][1], MUS[n][0]) if book == 'muslim' else (more[book][n], n)
        i = t.find(a); assert i >= 0, f'{id}: start not found'; j = t.find(b, i); assert j >= 0, f'{id}: end not found'
        name, slug = {'bukhari': ('Sahih al-Bukhari', 'bukhari'), 'muslim': ('Sahih Muslim', 'muslim'), **BOOKS}[book]
        num = real or num; out[id] = dict(who=who, text=finish(t[i:j + len(b)].replace('*', '')), ref=f'{name} {num}', url=f'https://sunnah.com/{slug}:{num}')
    return out
def stories(name='stories'):
    out = []
    for block in (AUTH / f'{name}.txt').read_text(encoding='utf-8').split('@ ')[1:]:
        head, body, lesson, q = [x.strip() for x in re.match(r'(.*?)\n(.*?)\n> (.*?)\n= (.*)', block.strip(), re.S).groups()]
        id, kind, title, when = [x.strip() for x in head.split(' | ')]
        out.append(dict(id=id, kind=kind, title=title, when=when, body=body, lesson=lesson, quote=quote(q)))
    return out
def names():
    rows = [r.split('|') for r in (AUTH / 'names.txt').read_text(encoding='utf-8').strip().splitlines()]; src = load('names.json')['data']
    assert len(rows) == len(src) == 99
    return [dict(n=i + 1, ar=s['name'], la=la, en=en, live=live, src=s['transliteration']) for i, (s, (la, en, live)) in enumerate(zip(src, rows))]
def lessons():
    duas = {d['id']: d for d in json.load(open(OUT / 'duas.json', encoding='utf-8'))['duas']}; out = []
    for row in (AUTH / 'learn.txt').read_text(encoding='utf-8').splitlines():
        if not row.strip() or row.startswith('#'): continue
        id, hint, parts = [x.strip() for x in row.split(' | ')]; words = duas[id]['ar'].split(); i = 0; chunks = []
        for part in parts.split(' / '):
            n, la, en = part.split(';'); n = int(n); chunks.append(dict(ar=' '.join(words[i:i + n]), la=la, en=en)); i += n
        assert i == len(words), f'{id}: pieces cover {i} of {len(words)} words'
        out.append(dict(dua=id, hint=hint, chunks=chunks))
    return out
SURAHS = [  # number, verses (None = all), when, short reason, evidence
 (67, None, 'night', 'Every night before you sleep', 'A surah of thirty verses that asks for forgiveness for its reader until he is forgiven. The Prophet ﷺ did not sleep until he had read it and As-Sajdah.', 'Jami` at-Tirmidhi 2891, 2892'),
 (32, None, 'night', 'At night, with Al-Mulk', 'The Prophet ﷺ did not sleep until he had read As-Sajdah and Al-Mulk. He also read it in Fajr on Fridays.', 'Jami` at-Tirmidhi 2892; Sahih al-Bukhari 891'),
 (109, None, 'night', 'The last thing before sleep', 'Read it, then sleep at its end, for it clears you of shirk (worshipping others with Allah).', 'Sunan Abi Dawud 5055'),
 (18, None, 'friday', 'Every Friday', 'Whoever reads it on Friday is given light until the next Friday. Whoever learns its first ten verses is protected from the Dajjal.', 'Al-Hakim 2/399 (Friday); Sahih Muslim 809 (ten verses)'),
 (87, None, 'friday', 'Friday and Eid', 'The Prophet ﷺ used to read it in the Friday and Eid prayers.', 'Sahih Muslim 878'),
 (112, None, 'daily', 'Morning, evening and before sleep', 'It equals a third of the Quran. Read it with Al-Falaq and An-Nas, three times in the morning and evening.', 'Sahih al-Bukhari 5013; Sunan Abi Dawud 5082'),
 (113, None, 'daily', 'Morning, evening and before sleep', 'Read three times in the morning and evening, and after each prayer, for protection.', 'Sunan Abi Dawud 5082, 1523'),
 (114, None, 'daily', 'Morning, evening and before sleep', 'Read three times in the morning and evening, and after each prayer, for protection.', 'Sunan Abi Dawud 5082, 1523'),
 (1, None, 'daily', 'In every prayer', 'The greatest surah in the Quran. There is no prayer without it.', 'Sahih al-Bukhari 4474, 756'),
 (36, None, 'any', 'Many people read it in the morning', 'There is no set time from strong hadith. Many scholars grade the reports about its special rewards as weak, so read it for the reward of the Quran itself.', ''),
 (56, None, 'any', 'Many people read it at night', 'The report that it protects from poverty is graded weak by many scholars. Read it to remember the Day it describes.', ''),
 (55, None, 'any', 'Any time', 'It asks one question 31 times: which of the favours of your Lord will you deny?', ''),
 (93, None, 'any', 'When you feel low', 'Allah sent it to comfort the Prophet ﷺ after a time of silence.', 'Sahih al-Bukhari 4950'),
 (94, None, 'any', 'When things are hard', 'It promises, twice, that ease comes with hardship.', ''),
 (103, None, 'any', 'Any time', 'Three short verses about time, faith, good deeds, truth and patience.', '')]
def word_times():
    """When each word of Mishary Alafasy's recitation starts, in milliseconds: {(surah, verse): [ms, ...]}. From cpfair/quran-align, made for the same files the app plays."""
    return {(v['surah'], v['ayah']): v['segments'] for v in load('align-alafasy.json')}
def timed(s, v, la, times):
    """The start of each Arabic word, and how many words of the pronunciation belong to it (only when that is not one each)."""
    words = Q['ar'][s, v].split(); seg = times[s, v]
    if (s, v) == (36, 22): assert len(seg) == len(words) + 1 and la.startswith('Wama liya'); seg = [[0, 1, seg[0][2], seg[1][3]]] + [[a - 1, b - 1, c, d] for a, b, c, d in seg[2:]]
    t = [None] * len(words)
    for a, b, start, end in seg:
        for i in range(a, b): assert t[i] is None, (s, v, i); t[i] = start if i == a else round(start + (end - start) * (i - a) / (b - a))   # a few words share one time
    for i, x in enumerate(t):
        if x is None: assert i, (s, v); t[i] = t[i - 1]
    assert all(a <= b for a, b in zip(t, t[1:])), (s, v, t)
    n = la.split(); w = []; i = 0
    for word in words:                                          # يَٰأَهْلَ is one word in Arabic and two in the pronunciation: "Ya ahla"
        k = 2 if len(n) > len(words) and ((n[i] == 'Ya' or n[i] == 'ya') and word.startswith('\u064a\u064e\u0670') or (s, v, n[i]) in ((114, 6, 'wa'), (56, 48, 'Awa'), (36, 22, 'Wama'))) else 1
        w.append(k); i += k
    assert i == len(n), (s, v, i, len(n), la)
    return dict(t=t) | (dict(w=w) if set(w) != {1} else {})
def surahs():
    index = []; count = {}; times = word_times()
    for s, v in Q['ar']: count[s] = max(count.get(s, 0), v)
    for s, _, when, title, why, ref in SURAHS:
        verses = [dict(ar=Q['ar'][s, v], la=(la := tidy_quran_la(Q['la'][s, v])), en=close(Q['en'][s, v]), **timed(s, v, la, times)) for v in range(1, count[s] + 1)]
        save(f'surah/{s}.json', verses); index.append(dict(n=s, name=NAMES[s], verses=count[s], when=when, title=title, why=why, ref=ref))
    return index
def dhikr():
    h = lambda i: f'hisn:{i}'
    D = [('subhanallah', 'سُبْحَانَ اللَّهِ', 'SubhanAllah', 'Glory be to Allah', 33, 'After every prayer, 33 times.', 'Sahih Muslim 597', h(240)),
     ('alhamdulillah', 'الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'All praise is for Allah', 33, 'It fills the scale of good deeds.', 'Sahih Muslim 223, 597', 'tts'),
     ('allahuakbar', 'اللَّهُ أَكْبَرُ', 'Allahu Akbar', 'Allah is the greatest', 34, 'Before sleep, 34 times.', 'Sahih al-Bukhari 3113', h(241)),
     ('tahlil', 'لَا إِلَٰهَ إِلَّا اللَّهُ', 'La ilaha illallah', 'There is no god but Allah', 100, 'The best remembrance.', 'Jami` at-Tirmidhi 3383', 'tts'),
     ('istighfar', 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ', 'Astaghfirullah wa atubu ilayh', 'I ask Allah for forgiveness and turn back to Him', 100, 'The Prophet ﷺ said it more than 70 times a day.', 'Sahih al-Bukhari 6307', h(96)),
     ('bihamdihi', 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ', 'SubhanAllahi wa bihamdihi', 'Glory and praise be to Allah', 100, 'Said 100 times a day, sins are forgiven even if they are like the foam of the sea.', 'Sahih al-Bukhari 6405', h(91)),
     ('azeem', 'سُبْحَانَ اللَّهِ الْعَظِيمِ', "SubhanAllahil 'Adheem", 'Glory be to Allah, the Supreme', 100, 'Light on the tongue, heavy on the scale, loved by the Most Merciful. Say it with SubhanAllahi wa bihamdihi.', 'Sahih al-Bukhari 6406', 'tts'),
     ('hawqala', 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ', 'La hawla wa la quwwata illa billah', 'There is no might and no power except with Allah', 100, 'A treasure from the treasures of Paradise.', 'Sahih al-Bukhari 6384', 'tts'),
     ('tawheed', tidy_ar(HISN[93]['arabic']), "La ilaha illallahu wahdahu la sharika lah, lahul-mulku wa lahul-hamdu, wa huwa 'ala kulli shay'in qadeer", 'There is no god but Allah alone, with no partner. His is the kingdom and His is the praise, and He is able to do all things', 100, 'Said 100 times a day, it protects from Shaytan until the evening.', 'Sahih al-Bukhari 3293', h(93)),
     ('salawat', tidy_ar(HISN[98]['arabic']), "Allahumma salli wa sallim 'ala nabiyyina Muhammad", 'O Allah, send prayers and peace upon our Prophet Muhammad', 100, 'Whoever sends one prayer on him, Allah sends ten on that person.', 'Sahih Muslim 408', h(98))]
    return [dict(zip(('id', 'ar', 'la', 'en', 'target', 'why', 'ref', 'audio'), d)) for d in D]
def districts():
    rows = [x for x in load('districts.json') if x.get('type') == 'table'][0]['data']
    return sorted([dict(id=int(r['id']), name=r['name'], bn=r['bn_name'], lat=round(float(r['lat']), 4), lon=round(float(r['lon']), 4)) for r in rows], key=lambda r: r['name'])
if __name__ == '__main__':
    H, S, X, N, L, U, D, T, F = hadith(), stories(), stories('prophets'), names(), lessons(), surahs(), dhikr(), districts(), proofs()
    for n, d in dict(hadith=H, stories=S, prophets=X, names=N, lessons=L, surahs=U, dhikr=D, districts=T, proofs=F).items(): save(n + '.json', d)
    assert all(x['ref'] for x in H + D) and all(s['quote']['ref'] for s in S + X)
    print(len(H), 'hadith,', len(S), 'stories,', len(X), 'prophet stories,', len(N), 'names,', len(L), 'dua lessons,', len(U), 'surahs,', len(D), 'dhikr,', len(T), 'districts,', len(F), 'proofs')
