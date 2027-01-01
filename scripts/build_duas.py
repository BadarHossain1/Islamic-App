"""Build src/data/duas.json from the raw sources. Every dua keeps its reference and says where its Arabic audio comes from."""
import json, re, pathlib, sys, unicodedata
sys.path.insert(0, str(pathlib.Path(__file__).parent))
ROOT = pathlib.Path(__file__).resolve().parent.parent; RAW = ROOT / 'content' / 'raw'
load = lambda n: json.load(open(RAW / n, encoding='utf-8'))
HISN = {d['id']: d for d in load('hisn.json')}
FIT = {c: load(f'fit-{c}.json') for c in ['morning-dhikr', 'evening-dhikr', 'daily-dua', 'selected-dua', 'dhikr-after-salah']}
REFS = load('refs.json')
Q = {k: {(v['chapter'], v['verse']): re.sub('([\u064b\u08f0]\u0651?) (?=[\u0627\u0649][\u06d6-\u06ed]*(?:\\s|$))', r'\1', v['text'].strip()) for v in load(f'q-{f}.json')['quran']} for k, f in {'ar': 'ara-quranuthmanihaf', 'la': 'ara-quran-la', 'en': 'eng-ummmuhammad'}.items()}
MUSLIM = {h['hadithnumber']: int(float(h['arabicnumber'])) for h in load('h-ara-muslim.json')['hadiths'] if 'arabicnumber' in h}
BOOK = {'bukhari': 'Sahih al-Bukhari', 'muslim': 'Sahih Muslim', 'abudawud': 'Sunan Abi Dawud', 'tirmidhi': 'Jami` at-Tirmidhi', 'ibnmajah': 'Sunan Ibn Majah', 'nasai': "Sunan an-Nasa'i"}
SURAH = {1: 'Al-Fatihah', 2: 'Al-Baqarah', 3: 'Ali Imran', 7: "Al-A'raf", 9: 'At-Tawbah', 11: 'Hud', 14: 'Ibrahim', 17: 'Al-Isra', 18: 'Al-Kahf', 20: 'Ta-Ha', 21: 'Al-Anbiya', 23: "Al-Mu'minun", 25: 'Al-Furqan', 27: 'An-Naml', 28: 'Al-Qasas', 40: 'Ghafir', 46: 'Al-Ahqaf', 59: 'Al-Hashr', 66: 'At-Tahrim', 71: 'Nuh', 112: 'Al-Ikhlas', 113: 'Al-Falaq', 114: 'An-Nas'}

def tidy_ar(s):
    s = re.sub(r'\((?:ثلاث|مائة|مِائَةَ|عشر|عشرَ|ثَلاَثَ|ثلاثاً|أربع|سبع|سبعَ)[^)]*\)', '', s)
    s = re.sub(r'[()\[\]{}«»"“”﴿﴾]', ' ', s); s = re.sub(r'\s+([،.؛:!])', r'\1', s)
    return re.sub(r'\s+', ' ', s).strip(' .،!') 
def tidy_la(s):
    s = re.sub(r'\((?:three|one hundred|ten|seven|four)[^)]*\)?', '', s, flags=re.I); s = re.sub(r'\[[^\]]*times[^\]]*\]', '', s)
    s = s.replace('AAa', "'a").replace('AAA', "'A").replace('AA', "'").replace('/', "'"); s = re.sub(r'[()\[\]]', '', s)
    s = re.sub(r'\s+', ' ', s).strip(' .!'); return s[:1].upper() + s[1:]
def tidy_en(s):
    s = re.sub(r'\((?:three|one hundred|ten|seven|four) times[^)]*\)?', '', s, flags=re.I)
    s = s.replace('�', '').replace('``', '"').replace('AAa', 'A'); s = re.sub(r'\s+', ' ', s).strip()
    if s.startswith('(') and s.count('(') >= 1: s = re.sub(r'^\(|\)\.?$', '', s)
    s = s.strip(' .()‘’'); return (s[:1].upper() + s[1:] + '.') if s else s
def close(t):
    t = t.rstrip(' .') + ('' if t[-1:] in '?!' else '.')
    return t + '"' if t.count('"') % 2 else t
def tidy_quran_la(s): return re.sub(r'\bAA', "'", s).replace('AA', "'")
def refs(key, least=.6, most=2):
    out = []
    for r, share in REFS.get(key, []):
        b, n = r.split(); n = int(n)
        if share < least: continue
        if b == 'muslim': n = MUSLIM.get(n)
        if n: out.append(f'{BOOK[b]} {n}')
    return '; '.join(dict.fromkeys(out[:most]))
CITE = [(r"(?:in )?(?:Sahih )?al-Adab al-Mufrad", 'Al-Adab al-Mufrad'), (r"(?:al-)?Bukhari(?! in)", 'Sahih al-Bukhari'), (r"(?<!Sharh )Muslim", 'Sahih Muslim'), (r"Abu D[aw]+u?d", 'Sunan Abi Dawud'), (r"at-Tirmid[zh]i", 'Jami` at-Tirmidhi'), (r"Ibnu? Majah", 'Sunan Ibn Majah'), (r"Ahmad(?: No\.?)?", 'Musnad Ahmad')]
def cite(src, most=3):
    """'HR. Muslim No. 2723 (75), Abu Dawud No. 5071 ...' -> 'Sahih Muslim 2723; Sunan Abi Dawud 5071'"""
    t = re.sub(r'\bNo\.? ?', '', src or ''); found = []
    for pat, name in CITE:
        for m in re.finditer(pat + r":?,? (?:[IVXL]+/\d+ )?\(?(\d{1,4})\)?(?![/\d])", t):
            if not (name == 'Sahih al-Bukhari' and 'Mufrad' in t[max(0, m.start()-2):m.end()]): found.append((m.start(), f'{name} {m.group(1)}'))
    return '; '.join(dict.fromkeys(c for _, c in sorted(found)[:most]))
def fit_source(s):
    short = cite(s)
    if short: return short
    s = re.sub(r'^(HR\.?|QS\.?)\s*', '', s or ''); s = re.sub(r'\bNo\.? ?', '', s)
    for a, b in [('at-Tirmidzi', 'at-Tirmidhi'), ('al-Bukari', 'al-Bukhari')]: s = s.replace(a, b)
    return s.strip()

# audio: 'hisn:ID' = Hisnul Muslim recording, 'quran:S:A[-B]' = reciter, 'tts' = computer voice
def from_hisn(i, title, **o):
    d = dict(HISN[i])
    ref = o.get('ref') or refs(f'hisn:{i}')
    return dict(title=title, ar=o.get('ar') or tidy_ar(d['arabic']), la=o.get('la') or tidy_la(d['latin']), en=o.get('en') or tidy_en(d['english']),
                ref=ref, times=o.get('times') or int(d['repeat'] or 1), audio=o.get('audio') or f'hisn:{i}', note=o.get('note', ''))
def from_fit(c, i, title=None, **o):
    d = FIT[c][i]; m = re.search(r'(\d+)\s*x', d.get('notes') or '')
    en = d['translation'].strip()
    return dict(title=title or d['title'].strip(), ar=o.get('ar') or tidy_ar(d['arabic']), la=(d['latin'][:1].upper() + d['latin'][1:]).strip(), en=en if en[-1:] in '.!?"\'' else en + '.',
                ref=o.get('ref') or fit_source(d.get('source')) or refs(f'fit:{c}:{i}'), times=o.get('times') or (int(m.group(1)) if m else 1), audio=o.get('audio', 'tts'), note=o.get('note', ''), why=(d.get('benefits') or '').strip())
def from_quran(s, a, title, b=None, **o):
    r = range(a, (b or a) + 1); en = '. '.join(Q['en'][s, v].rstrip('.') for v in r).replace(' ,', ',').replace('?.', '?').replace(',.', ',').replace('".', '."')
    return dict(title=title, ar=o.get('ar') or ' \u06dd '.join(Q['ar'][s, v] for v in r), la=o.get('la') or tidy_quran_la('. '.join(Q['la'][s, v] for v in r)), en=o.get('en') or close(en),
                ref=f"Quran {s}:{a}" + (f'-{b}' if b else '') + f" ({SURAH[s]})", times=o.get('times', 1), audio=f'quran:{s}:{a}' + (f'-{b}' if b else ''), note=o.get('note', ''))

def adhkar(c, tag, audio, titles):
    out = []
    for i, t in enumerate(titles):
        if i in (0, 1, 2, 3):
            s, a, b = [(2, 255, None), (112, 1, 4), (113, 1, 5), (114, 1, 6)][i]
            d = from_quran(s, a, t, b, times=1 if i == 0 else 3); d['why'] = (FIT[c][i].get('benefits') or '').strip(); d['ref'] += '; ' + fit_source(FIT[c][i]['source'])
        else: d = from_fit(c, i, t, audio=f'hisn:{audio[i]}')
        out.append((f'{tag}-{i+1}', [c.split('-')[0]], d))
    return out
A = {4: 77, 5: 78, 6: 79, 7: 82, 8: 84, 9: 109, 10: 86, 11: 87, 12: 88, 13: 90, 14: 93, 15: 94, 16: 95, 17: 91, 18: 96}
MT = ['Ayat al-Kursi', 'Surah Al-Ikhlas', 'Surah Al-Falaq', 'Surah An-Nas', 'Starting the morning with Allah', 'By You we enter the morning', 'The best way to ask forgiveness', 'For health in body, hearing and sight', 'For safety in this life and the next', 'Protection from Shaytan and from myself', 'Nothing can harm with His name', 'Pleased with Allah, Islam and Muhammad ﷺ', 'Set right all my affairs', 'On the natural way of Islam', 'The great words of Tawheed', 'As many as His creation', 'For knowledge, provision and accepted deeds', 'Glory and praise, 100 times', 'Istighfar, 100 times']
ET = MT[:4] + ['Starting the evening with Allah', 'By You we enter the evening'] + MT[6:16] + MT[17:19] + ['Protection from every evil at night']
EA = {**{k: v for k, v in A.items() if k < 16}, 16: 91, 17: 96, 18: 216}
ITEMS = adhkar('morning-dhikr', 'morning', A, MT) + adhkar('evening-dhikr', 'evening', EA, ET)
h, f, q = from_hisn, from_fit, from_quran
def add(id, groups, d): ITEMS.append((id, groups.split(), d))

# Before sleeping and waking
add('sleep-name', 'sleep', h(105, 'In Your name I die and live'))
add('sleep-kursi', 'sleep', {**q(2, 255, 'Ayat al-Kursi'), 'ref': 'Quran 2:255; Sahih al-Bukhari 2311'})
add('sleep-baqarah', 'sleep', {**q(2, 285, 'The last two verses of Al-Baqarah', 286), 'ref': 'Quran 2:285-286; Sahih al-Bukhari 5009'})
add('sleep-side', 'sleep', h(102, 'In Your name, my Lord, I lie down'))
add('sleep-soul', 'sleep', h(103, 'You created my soul'))
add('sleep-punishment', 'sleep', h(104, 'Protect me on the Day of Rising', times=3))
add('sleep-tasbih', 'sleep', h(106, 'Tasbih of Fatimah: 33, 33, 34', times=1, note='SubhanAllah 33 times, Alhamdulillah 33 times, Allahu Akbar 34 times.'))
add('sleep-lord', 'sleep', h(107, 'Lord of the seven heavens'))
add('sleep-fed', 'sleep', h(108, 'Thanks for food, drink and shelter'))
add('sleep-submit', 'sleep', h(111, 'I give myself to You', note='Make these your last words before you sleep.'))
add('sleep-fear', 'sleep hardship', h(113, 'If you feel afraid or alone at night'))
add('wake-life', 'waking', h(1, 'Thanks for life after sleep'))
add('wake-health', 'waking', h(3, 'Thanks for my body and soul'))
add('wake-night', 'waking', h(2, 'If you wake up in the night'))
# After prayer
P = ['Astaghfirullah, three times', 'You are Peace', 'None can hold back what You give', 'None but Him do we worship', 'SubhanAllah, 33 times', 'Alhamdulillah, 33 times', 'Allahu Akbar, 33 times', 'To complete one hundred', 'Ayat al-Kursi', 'Surah Al-Ikhlas', 'Surah Al-Falaq', 'Surah An-Nas', 'After Fajr: knowledge, provision, deeds']
PA = {1: 'hisn:66', 2: 'hisn:67', 3: 'hisn:68', 4: 'hisn:240', 6: 'hisn:241', 7: 'hisn:93', 12: 'hisn:95'}
for i, t in enumerate(P):
    if 8 <= i <= 11:
        s, a, b = [(2, 255, None), (112, 1, 4), (113, 1, 5), (114, 1, 6)][i - 8]; d = q(s, a, t, b); d['why'] = (FIT['dhikr-after-salah'][i].get('benefits') or '').strip(); d['ref'] += '; ' + fit_source(FIT['dhikr-after-salah'][i]['source'])
    else: d = f('dhikr-after-salah', i, t, audio=PA.get(i, 'tts'), ref={4: 'Sahih Muslim 597', 5: 'Sahih Muslim 597', 6: 'Sahih Muslim 597', 7: 'Sahih Muslim 597'}.get(i), times={0: 3, 4: 33, 5: 33, 6: 33}.get(i))
    add(f'salah-{i+1}', 'after-prayer', d)
# Worry, grief and hard times
add('hard-sorrow', 'hardship money', h(121, 'Against worry, sadness and debt'))
add('hard-servant', 'hardship', h(120, 'When grief is heavy', ref='Musnad Ahmad 3712'))
add('hard-distress', 'hardship', h(122, 'In deep distress'))
add('hard-mercy', 'hardship forgiveness', h(123, 'Do not leave me to myself'))
add('hard-yunus', 'hardship forgiveness', q(21, 87, 'The dua of Yunus in the whale', la="La ilaha illa anta subhanaka innee kuntu mina alththalimeen", ar='لَّآ إِلَٰهَ إِلَّآ أَنتَ سُبۡحَٰنَكَ إِنِّي كُنتُ مِنَ ٱلظَّٰلِمِينَ', en='There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.', note='The recording plays the full verse.'))
add('hard-lord', 'hardship', h(125, 'Allah, Allah is my Lord'))
add('hard-hasbuna', 'hardship', h(128, 'Allah is enough for us'))
add('hard-easy', 'hardship work', h(139, 'When something is difficult', ref='Sahih Ibn Hibban 974'))
add('hard-istikhara', 'hardship work', h(74, 'Istikhara: when you must decide', ref='Sahih al-Bukhari 1162', note='Pray two rakats that are not obligatory, then say this and name your matter.'))
add('hard-qadr', 'hardship', h(144, 'When things do not go your way', note='Do not say "if only". Say this.'))
add('hard-loss', 'hardship death', h(154, 'When tragedy strikes'))
add('hard-burden', 'hardship forgiveness', q(2, 286, 'Do not burden us beyond our strength', note='The recording plays the full verse.'))
add('hard-ayyub', 'hardship sickness', q(21, 83, 'The dua of Ayyub in illness', ar='أَنِّي مَسَّنِيَ ٱلضُّرُّ وَأَنتَ أَرۡحَمُ ٱلرَّٰحِمِينَ', la='Annee massaniya alddurru waanta arhamu alrrahimeen', en='Indeed, adversity has touched me, and You are the Most Merciful of the merciful.', note='The recording plays the full verse.'))
# Money, debt and work
add('money-debt', 'money', h(136, 'To be free of debt'))
add('money-need', 'money work', q(28, 24, 'The dua of Musa when he had nothing', ar='رَبِّ إِنِّي لِمَآ أَنزَلۡتَ إِلَيَّ مِنۡ خَيۡرࣲ فَقِيرࣱ', la='Rabbi innee lima anzalta ilayya min khayrin faqeer', en='My Lord, indeed I am, for whatever good You would send down to me, in need.', note='He had no home, food or work. After this dua, Allah gave him all three. The recording plays the full verse.'))
add('money-provision', 'money work', f('dhikr-after-salah', 12, 'For good provision and useful knowledge', audio='hisn:95'))
add('money-lender', 'money people', h(202, 'For someone who lends you money'))
add('money-share', 'money people', h(201, 'For someone who offers to share wealth'))
add('money-market', 'money', h(209, 'Entering a market'))
# Good news and gratitude
add('joy-news', 'joy', f('selected-dua', 7, 'When something makes you happy'))
add('joy-sulayman', 'joy', q(27, 19, 'The thankful dua of Sulayman', note='The recording plays the full verse.'))
add('joy-parents', 'joy family', q(46, 15, 'Thanks for myself, my parents and my children', note='The recording plays the full verse.'))
add('joy-thanks', 'joy people', h(198, 'Thanking someone', ar='جَزَاكَ اللَّهُ خَيْراً', la='Jazakal-lahu khayran', en='May Allah reward you with good.', ref='Jami` at-Tirmidhi 2035', audio='tts'))
add('joy-wow', 'joy', h(240, 'When something amazes you', ref='Sahih al-Bukhari 115'))
# Sickness
add('sick-visit', 'sickness people', h(147, 'Visiting someone who is sick'))
add('sick-cure', 'sickness people', h(148, 'Asking Allah to cure someone', times=7))
add('sick-pain', 'sickness', h(243, 'When your body hurts', ar='بِسْمِ اللَّهِ. أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ', la="Bismil-lah. A'oothu billahi waqudratihi min sharri ma ajidu wa-ohathir", en='In the name of Allah. I seek refuge in Allah and His power from the evil of what I feel and what I fear.', ref='Sahih Muslim 2202', note='Put your hand where it hurts. Say Bismillah 3 times, then the rest 7 times.'))
add('sick-health', 'sickness', f('morning-dhikr', 7, 'For health in body, hearing and sight', audio='hisn:82'))
# Death and visiting graves
add('grave-visit', 'death', h(165, 'Visiting a grave', ref='Sahih Muslim 975; Sunan Ibn Majah 1547'))
add('grave-place', 'death', h(163, 'Placing someone in the grave'))
add('grave-after', 'death', h(164, 'After the burial', ref='Sunan Abi Dawud 3221', note='The Prophet ﷺ asked people to pray for forgiveness and firmness for the person who was just buried.'))
add('grave-eyes', 'death', h(155, 'Closing the eyes of the dead', note='Say the name of the person where it says fulan.'))
add('grave-janazah', 'death', h(156, 'Funeral prayer: forgive and have mercy'))
add('grave-janazah-all', 'death', h(157, 'Funeral prayer: for our living and our dead'))
add('grave-comfort', 'death people', h(162, 'Comforting someone who lost a loved one', ref='Sahih al-Bukhari 1284'))
# Home, clothes, bathroom, wudu
add('home-leave', 'home', h(16, 'Leaving home')); add('home-leave-2', 'home', h(17, 'Leaving home: protect me from mistakes'))
add('home-enter', 'home', h(18, 'Entering home'))
add('home-clothes', 'home', h(5, 'Getting dressed')); add('home-new', 'home joy', h(6, 'Wearing new clothes'))
add('wudu-in', 'wudu', h(10, 'Entering the bathroom')); add('wudu-out', 'wudu', h(11, 'Leaving the bathroom', ref='Sunan Abi Dawud 30'))
add('wudu-start', 'wudu', h(12, 'Before wudu', ref='Sunan Abi Dawud 101')); add('wudu-end', 'wudu', h(13, 'After wudu: the testimony')); add('wudu-end-2', 'wudu forgiveness', h(14, 'After wudu: make me pure'))
# Mosque and adhan
add('masjid-in', 'mosque', h(20, 'Entering the mosque', ref='Sunan Abi Dawud 466; Sahih Muslim 713')); add('masjid-out', 'mosque', h(21, 'Leaving the mosque', ref='Sahih Muslim 713; Sunan Ibn Majah 773'))
add('adhan-after', 'mosque', h(25, 'After the adhan', ref='Sahih al-Bukhari 614'))
# Food and fasting
add('food-start', 'food', f('daily-dua', 4, 'Before eating', audio='hisn:210')); add('food-forgot', 'food', f('daily-dua', 5, 'If you forgot Bismillah', ref='Sunan Abi Dawud 3767'))
add('food-end', 'food', h(180, 'After eating')); add('food-host', 'food people', h(182, 'For the person who fed you'))
add('fast-open', 'fasting', h(176, 'Breaking your fast')); add('fast-host', 'fasting food', h(184, 'When someone gives you iftar'))
def from_book(book, n, title, ar, la, en, **o):
    """A dua that is only in the hadith itself. The build stops when the words are not in the book."""
    for lang, words in (('ara', ar), ('eng', en)):
        text = next(x['text'] for x in load(f'h-{lang}-{book}.json')['hadiths'] if x['hadithnumber'] == n); same = lambda s: re.sub(r'\s+', ' ', unicodedata.normalize('NFC', s))
        assert same(words) in same(text), (book, n, lang)
    return dict(title=title, ar=ar, la=la, en=en + '.', times=1, audio='tts', **o)
add('fast-qadr', 'fasting forgiveness', from_book('ibnmajah', 3850, 'On Laylat al-Qadr', 'اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', "Allahumma innaka 'afuwwun tuhibbul-'afwa, fa'fu 'anni", 'O Allah, You are Forgiving and love forgiveness, so forgive me', ref='Sunan Ibn Majah 3850; Jami` at-Tirmidhi 3513', note='For the last ten nights of Ramadan.'))
# Travel
add('travel-ride', 'travel', h(206, 'Getting into a car or vehicle')); add('travel-journey', 'travel', h(207, 'Starting a journey', ref='Sahih Muslim 1342'))
add('travel-family', 'travel family', h(211, 'To the family you leave behind')); add('travel-traveller', 'travel people', h(212, 'To someone who is leaving'))
add('travel-stop', 'travel', h(216, 'Stopping or staying somewhere new'))
# Family
add('family-wedding', 'family joy', h(190, 'For a newly married couple')); add('family-parents', 'family', q(17, 24, 'Mercy for my parents', ar='رَّبِّ ٱرۡحَمۡهُمَا كَمَا رَبَّيَانِي صَغِيرࣰا', la='Rabbi irhamhuma kama rabbayanee sagheera', en='My Lord, have mercy upon them as they brought me up [when I was] small.', note='The recording plays the full verse.'))
add('family-coolness', 'family', q(25, 74, 'A family that brings joy to the eyes', ar='رَبَّنَا هَبۡ لَنَا مِنۡ أَزۡوَٰجِنَا وَذُرِّيَّٰتِنَا قُرَّةَ أَعۡيُنࣲ وَٱجۡعَلۡنَا لِلۡمُتَّقِينَ إِمَامًا', la="Rabbana hab lana min azwajina wathurriyyatina qurrata a'yunin waij'alna lilmuttaqeena imama", en='Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.', note='The recording plays the full verse.'))
add('family-prayer', 'family', q(14, 40, 'Make me and my children steady in prayer'))
add('family-protect', 'family', h(146, 'Protecting children', ar='أُعِيذُكُمَا بِكَلِمَاتِ اللَّهِ التَّامَّةِ مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لاَمَّةٍ', la="O'eethukuma bikalimatil-lahit-tammah, min kulli shaytanin wahammah, wamin kulli 'aynin lammah", en='I seek protection for you both in the perfect words of Allah from every devil and every beast, and from every envious eye.', ref='Sahih al-Bukhari 3371', note='Said for two children. The Prophet ﷺ said it for Hasan and Husayn.'))
# People and anger
add('people-anger', 'people', h(193, 'When you are angry')); add('people-gathering', 'people forgiveness', h(196, 'At the end of a gathering'))
add('people-sneeze', 'people', f('daily-dua', 31, 'When you sneeze', ref='Sahih al-Bukhari 6224')); add('people-sneeze-reply', 'people', f('daily-dua', 32, 'When someone else sneezes', ref='Sahih al-Bukhari 6224')); add('people-sneeze-back', 'people', h(189, 'The answer after that'))
add('people-love', 'people', h(200, 'When someone loves you for the sake of Allah')); add('people-afflicted', 'people', h(194, 'When you see someone in hardship', note='Say this quietly, so you do not hurt them.'))
# Weather
add('sky-wind', 'weather', h(167, 'Strong wind')); add('sky-thunder', 'weather', h(168, 'Thunder', ref="Muwatta Malik, Book 56, 26")); add('sky-rain', 'weather', h(172, 'When it rains', ref='Sahih al-Bukhari 1032'))
add('sky-after', 'weather', h(173, 'After the rain')); add('sky-heavy', 'weather', h(174, 'Too much rain')); add('sky-moon', 'weather fasting', h(175, 'Seeing the new moon', ref='Jami` at-Tirmidhi 3451'))
# Forgiveness and guidance
add('forgive-adam', 'forgiveness', q(7, 23, 'The dua of Adam and Hawwa', ar='رَبَّنَا ظَلَمۡنَآ أَنفُسَنَا وَإِن لَّمۡ تَغۡفِرۡ لَنَا وَتَرۡحَمۡنَا لَنَكُونَنَّ مِنَ ٱلۡخَٰسِرِينَ', la='Rabbana thalamna anfusana wain lam taghfir lana watarhamna lanakoonanna mina alkhasireen', en='Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.', note='The recording plays the full verse.'))
add('forgive-mercy', 'forgiveness', q(23, 118, 'Forgive and have mercy', ar='رَّبِّ ٱغۡفِرۡ وَٱرۡحَمۡ وَأَنتَ خَيۡرُ ٱلرَّٰحِمِينَ', la='Rabbi ighfir wairham waanta khayru alrrahimeen', en='My Lord, forgive and have mercy, and You are the best of the merciful.', note='The recording plays the full verse.'))
add('forgive-all', 'forgiveness family', q(14, 41, 'Forgive me, my parents and the believers'))
add('forgive-best', 'forgiveness', f('daily-dua', 26, 'The best way to ask forgiveness', audio='hisn:79', ref='Sahih al-Bukhari 6306'))
add('guide-world', 'guidance', q(2, 201, 'Good in this world and the next', ar='رَبَّنَآ ءَاتِنَا فِي ٱلدُّنۡيَا حَسَنَةࣰ وَفِي ٱلۡأٓخِرَةِ حَسَنَةࣰ وَقِنَا عَذَابَ ٱلنَّارِ', la="Rabbana atina fee alddunya hasanatan wafee alakhirati hasanatan waqina 'athaba alnnar", en='Our Lord, give us in this world good and in the Hereafter good and protect us from the punishment of the Fire.', note='Anas said this was the dua the Prophet ﷺ made most (Sahih al-Bukhari 6389). The recording plays the full verse.'))
add('guide-heart', 'guidance forgiveness', q(3, 8, 'Do not let our hearts turn away')); add('guide-firm', 'guidance', f('selected-dua', 1, 'Keep my heart firm', ref='Jami` at-Tirmidhi 3522'))
add('guide-knowledge', 'guidance work', q(20, 114, 'Increase me in knowledge', ar='رَّبِّ زِدۡنِي عِلۡمࣰا', la="Rabbi zidnee 'ilma", en='My Lord, increase me in knowledge.', note='The recording plays the full verse.'))
add('guide-musa', 'guidance work', q(20, 25, 'Before speaking: the dua of Musa', 28, ar='رَبِّ ٱشۡرَحۡ لِي صَدۡرِي وَيَسِّرۡ لِيٓ أَمۡرِي وَٱحۡلُلۡ عُقۡدَةࣰ مِّن لِّسَانِي يَفۡقَهُواْ قَوۡلِي', la="Rabbi ishrah lee sadree wayassir lee amree waohlul 'uqdatan min lisanee yafqahoo qawlee", en='My Lord, expand for me my breast [with assurance], and ease for me my task, and untie the knot from my tongue, that they may understand my speech.'))
add('guide-kahf', 'guidance hardship forgiveness', q(18, 10, 'Mercy and the right way', ar='رَبَّنَآ ءَاتِنَا مِن لَّدُنكَ رَحۡمَةࣰ وَهَيِّئۡ لَنَا مِنۡ أَمۡرِنَا رَشَدࣰا', la='Rabbana atina min ladunka rahmatan wahayyi/ lana min amrina rashada'.replace('/', "'"), en='Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.', note='The recording plays the full verse.'))

# Tawbah: the duas of forgiveness and mercy in the Quran, then those of the Prophet
def part(s, v, title, a, b, en, shift=0, **o):
    """Only the dua inside a verse: words a to b. The meaning must be in the source word for word."""
    assert en in Q['en'][s, v], (s, v); ar = ' '.join(Q['ar'][s, v].split()[a:b]).strip('\u200f\u06d6\u06da '); w = tidy_quran_la(Q['la'][s, v]).split()
    la = ' '.join(w[a + shift:b and b + shift]); return q(s, v, title, ar=ar, la=la[:1].upper() + la[1:], en=en[:1].upper() + en[1:] + '.', note='The recording plays the full verse.', **o)
def piece(i, title, ar, la, en, **o):
    """Only the dua inside a longer entry of Hisnul Muslim: first and last words."""
    nfc = lambda s: unicodedata.normalize('NFC', s).replace(unicodedata.normalize('NFC', 'القَيّوُمُ'), 'القَيُّومُ').replace('اغْفِرِ لِي', 'اغْفِرْ لِي')   # two typing mistakes in the source
    def cut(text, spec):
        text, (a, b) = nfc(text), nfc(spec).split(' ... '); x = text.find(a); assert x >= 0, (i, a); y = text.find(b, x); assert y >= 0, (i, b); return text[x:y + len(b)]
    d = HISN[i]; return h(i, title, ar=cut(tidy_ar(d['arabic']), ar) if ar else None, la=cut(tidy_la(d['latin']), la) if la else None, en=cut(tidy_en(d['english']), en) + '.', **o)
add('tawbah-accept', 'forgiveness', part(2, 128, 'Accept our repentance: Ibrahim and Ismail', 11, None, 'accept our repentance. Indeed, You are the Accepting of repentance, the Merciful'))
add('tawbah-hear', 'forgiveness', part(2, 285, 'We hear and we obey', 21, None, 'We hear and we obey. [We seek] Your forgiveness, our Lord, and to You is the [final] destination'))
add('tawbah-believed', 'forgiveness', part(3, 16, 'Forgive our sins and save us from the Fire', 2, None, 'Our Lord, indeed we have believed, so forgive us our sins and protect us from the punishment of the Fire'))
add('tawbah-excess', 'forgiveness', part(3, 147, 'Forgive our sins and where we went too far', 6, None, 'Our Lord, forgive us our sins and the excess [committed] in our affairs and plant firmly our feet and give us victory over the disbelieving people'))
add('tawbah-righteous', 'forgiveness', part(3, 193, 'Remove our bad deeds and let us die with the good', 10, None, 'Our Lord, so forgive us our sins and remove from us our misdeeds and cause us to die with the righteous'))
add('tawbah-brother', 'forgiveness family', part(7, 151, 'The dua of Musa for himself and his brother', 1, None, 'My Lord, forgive me and my brother and admit us into Your mercy, for You are the most merciful of the merciful'))
add('tawbah-protector', 'forgiveness', part(7, 155, 'You are the best of those who forgive', 33, None, 'You are our Protector, so forgive us and have mercy upon us; and You are the best of forgivers'))
add('tawbah-nuh', 'forgiveness', part(11, 47, 'The dua of Nuh', 1, None, 'My Lord, I seek refuge in You from asking that of which I have no knowledge. And unless You forgive me and have mercy upon me, I will be among the losers'))
add('tawbah-merciful', 'forgiveness', part(23, 109, 'We believe, so forgive us and have mercy', 6, None, 'Our Lord, we have believed, so forgive us and have mercy upon us, and You are the best of the merciful'))
add('tawbah-musa', 'forgiveness', part(28, 16, 'The dua of Musa after his mistake', 1, 7, 'My Lord, indeed I have wronged myself, so forgive me'))
add('tawbah-angels', 'forgiveness', part(40, 7, 'What the angels ask for those who repent', 13, None, 'Our Lord, You have encompassed all things in mercy and knowledge, so forgive those who have repented and followed Your way and protect them from the punishment of Hellfire'))
add('tawbah-resentment', 'forgiveness people', part(59, 10, 'Forgive us and those before us, and clean our hearts', 5, None, 'Our Lord, forgive us and our brothers who preceded us in faith and put not in our hearts [any] resentment toward those who have believed. Our Lord, indeed You are Kind and Merciful'))
add('tawbah-light', 'forgiveness', part(66, 8, 'Complete our light and forgive us', 34, None, 'Our Lord, perfect for us our light and forgive us. Indeed, You are over all things competent', 1))
add('tawbah-parents', 'forgiveness family', part(71, 28, 'Forgive me, my parents and all believers: Nuh', 0, 10, 'My Lord, forgive me and my parents and whoever enters my house a believer and the believing men and believing women'))
add('tawbah-abu-bakr', 'forgiveness', piece(57, 'The dua he ﷺ taught Abu Bakr', '', '', 'O Allah, I have ... The Most-Merciful', ref='Sahih al-Bukhari 834, 6326', note='Say it in your prayer, near the end, before the salam.'))
add('tawbah-everything', 'forgiveness', piece(58, 'Forgive what I did in secret and in the open', '', '', 'O Allah, forgive ... worshipped except You', ref='Sahih Muslim 771', note='Said in prayer, after the tashahhud and before the salam.'))
add('tawbah-sujud', 'forgiveness', h(46, 'In sujud: forgive all my sins', ref='Sahih Muslim 483', note='Said in sujud.'))
add('tawbah-pleasure', 'forgiveness', h(47, 'I seek refuge in Your pleasure from Your anger', ref='Sahih Muslim 486', note='Said in sujud, at night.'))
add('tawbah-ruku', 'forgiveness', h(34, 'In ruku and sujud', ref='Sahih al-Bukhari 794, 817', note='Said in ruku and in sujud.'))
add('tawbah-between', 'forgiveness', h(48, 'Between the two sujud: forgive me', ref='Sunan Abi Dawud 874; Sunan Ibn Majah 897', note='Said while sitting between the two sujud.'))
add('tawbah-seven', 'forgiveness', h(49, 'Between the two sujud: forgive me and have mercy', ref='Sunan Abi Dawud 850; Jami` at-Tirmidhi 284; Sunan Ibn Majah 898', note='Said while sitting between the two sujud.'))
add('tawbah-wash', 'forgiveness', h(27, 'Wash my sins away', ref='Sahih al-Bukhari 744', note='Said quietly at the start of the prayer, before Al-Fatihah.'))
add('tawbah-living', 'forgiveness', piece(250, 'Forgiven, even for a very great sin', 'أَسْتَغْفِرُ ... إِلَيهِ', 'Astaghfirul ... ilayh', 'I seek Allah’s ... in repentance', ref='Jami` at-Tirmidhi 3577; Sunan Abi Dawud 1517', audio='tts', note='The Prophet ﷺ said that whoever says this is forgiven, even if he ran away from battle.'))
add('tawbah-hundred', 'forgiveness', piece(195, 'One hundred times in one sitting', 'رَبِّ اغْفِرْ ... الغَفُورُ', 'Rabbigh-fir ... ghafoor', 'O my Lord, forgive ... The Oft-Forgiving', ref='Jami` at-Tirmidhi 3434', times=100, audio='tts', note='The companions counted the Prophet ﷺ saying this a hundred times before he stood up.'))
add('tawbah-five', 'forgiveness', piece(263, 'Forgive me, have mercy on me, guide me', 'اللَّهُمَّ اغْفِر ... وَارْزُقْنِي', 'Allahummagh-fir ... warzuqnee', 'O Allah, forgive ... sustenance', ref='Sahih Muslim 2697', audio='tts', note='The Prophet ﷺ taught this to people who had just become Muslim.'))
add('tawbah-iftar', 'forgiveness fasting', h(177, 'By Your mercy, forgive me', ref='Sunan Ibn Majah 1753', note='Abdullah ibn Amr used to say this when he broke his fast.'))

GROUPS = [('morning', 'Morning', 'After Fajr'), ('evening', 'Evening', 'From Asr to Maghrib'), ('sleep', 'Before sleep', 'When you lie down'), ('waking', 'Waking up', 'First words of the day'), ('after-prayer', 'After prayer', 'Once you finish salah'),
 ('hardship', 'Worry and hard times', 'Grief, fear, big decisions'), ('money', 'Money and debt', 'When things are tight'), ('joy', 'Good news and thanks', 'Happy moments'), ('sickness', 'Sickness and pain', 'For you or someone else'), ('death', 'Graves and funerals', 'Visiting a grave, comforting others'),
 ('forgiveness', 'Tawbah and forgiveness', 'Turning back to Allah, asking for mercy'), ('guidance', 'Guidance and knowledge', 'Heart, study, speaking'), ('work', 'Work and study', 'Tasks, exams, decisions'), ('family', 'Family', 'Parents, marriage, children'), ('people', 'People and manners', 'Anger, thanks, sneezing'),
 ('home', 'Home and clothes', 'Leaving, entering, dressing'), ('wudu', 'Bathroom and wudu', 'Before and after'), ('mosque', 'Mosque and adhan', 'Going in, going out'), ('food', 'Food', 'Before and after eating'), ('fasting', 'Fasting', 'Iftar, new moon and Laylat al-Qadr'), ('travel', 'Travel', 'Car, journey, new places'), ('weather', 'Weather', 'Rain, wind, thunder')]
DAILY = {'morning', 'evening', 'sleep', 'waking', 'after-prayer', 'home', 'wudu', 'food'}

# small hand fixes: leftover notes inside the source texts
FIX = json.load(open(ROOT / 'content/overrides/duas.json', encoding='utf-8'))

if __name__ == '__main__':
    out, bad = [], []
    for id, groups, d in ITEMS:
        d = {'id': id, 'groups': groups, 'daily': bool(DAILY & set(groups)), **{k: v for k, v in d.items() if v not in ('', None)}}
        d.update(FIX.get(id, {}))
        for k in ('title', 'ar', 'la', 'en', 'ref', 'audio'):
            if not d.get(k): bad.append((id, k))
        d['ar'] = unicodedata.normalize('NFC', d['ar'])
        out.append(d)
    ids = [d['id'] for d in out]; assert len(ids) == len(set(ids)), 'duplicate ids'
    used = {g for d in out for g in d['groups']}; assert used == {g[0] for g in GROUPS}, used ^ {g[0] for g in GROUPS}
    (ROOT / 'src/data/duas.json').write_text(json.dumps({'groups': [dict(id=a, name=b, hint=c) for a, b, c in GROUPS], 'duas': out}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(out), 'duas in', len(GROUPS), 'groups | missing:', bad, '| computer voice:', [d['id'] for d in out if d['audio'] == 'tts'])
