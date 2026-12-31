# Noor: eight new features

## Context

The first version of Noor is built, tested and pushed. You picked eight features to add **before** putting it online: Ramadan mode, missed prayers, Islamic date and sunnah fasts, Bangla, weekly quiz, favourite duas, move to a new phone, and zakat calculator.

**Date that matters:** Ramadan probably starts **9 February 2027** in Bangladesh. The app should be online by mid-January, so alerts can be tested on real phones first.

**One mistake to fix first.** I compared the app with the official Islamic Foundation times for Dhaka. The app shows the end of sehri **1 minute too late**, and Fajr **2 minutes before** the official azan. Iftar matches exactly.

## What each feature does

| Feature | What you will see |
|---|---|
| **Islamic date** | Shown on Today, changing at Maghrib. On the 29th the app asks "Was the moon seen?", so a month can have 29 or 30 days. |
| **Sunnah fasts** | A list of the next ones: Mondays, Thursdays, 13th to 15th, Arafah, Ashura, six of Shawwal. Each shows its hadith. Optional reminder the evening before. Never on days when fasting is not allowed. |
| **Ramadan mode** | Turns on by itself. Countdown to sehri end and iftar, the iftar dua, 30 days to tick, Taraweeh on the daily list, a card for the last ten nights. Alerts: wake for sehri, sehri ends soon, iftar. |
| **Missed prayers** | One number for each prayer, Witr and fasts. Type how many you owe, then tap when you make one up. Nothing is added without asking you. |
| **Favourite duas** | A heart on each dua, and a "My duas" list at the top of Duas. |
| **Move to a new phone** | "Save my data" makes a file, "Bring my data back" reads it. It shows what is inside and asks before replacing anything. |
| **Weekly quiz** | 7 questions from the names, duas and stories you have seen. A dua you get wrong comes back sooner for practice. Also offered on Today every Friday. |
| **Zakat calculator** | Cash, gold and silver in bhori, business goods, debts. You type today's price per bhori. Shows the 2.5% and saves your zakat date. |
| **Bangla** | Every screen, alert, dua, hadith and story in Bangla. Picked on first open, changed in Settings. |

The five tabs stay. Ramadan, fasts, missed prayers and zakat get a small "More" section on Today.

## Bangla: where the words come from

| Text | Source | Covered |
|---|---|---|
| Hadith | Bangla Bukhari, Muslim and Nawawi in `hadith-api` | 95 of 101 |
| Duas from the Quran, and the surahs | Abu Bakr Zakaria's translation in `quran-api` | all (31 duas, 15 surahs) |
| Other duas | `riadmonir/dua-api` (Hisnul Muslim in Bangla, with pronunciation) | 107 match closely, 9 are part of a longer dua, 5 have no match |
| Titles, stories, lessons, hints, names, buttons | Written by me, in simple Bangla | all, **you check them** |

- **I never translate a hadith or a dua myself.** Where there is no trusted Bangla, the app shows the English with a small note.
- A close match is not always the same dua, so I compare the Arabic of each one. If the words differ in meaning, it counts as "no match".
- **Known weakness:** the dua collection has no scholar's review that I could find, and its licence is only stated in its README. All its text goes in `docs/review.md` for a person to check.

## My calls (change any of them)

1. **Bangla voice** is included: the meaning, hadith and stories read by a Bangla computer voice. It adds about 29 MB, which still fits the free hosting limit. You hear samples before I make them all. The Arabic stays as it is.
2. **Moon dates:** each month starts one day after the Saudi calendar, unless you answer the moon question differently. Each phone answers for itself.
3. **Zakat limit** uses silver (52.5 bhori), because it is lower and safer. One tap changes it to gold (7.5 bhori). A note says to ask a scholar for your own case.
4. **Missed fasts:** a day marked "not fasting" can be added to the make-up number. The app never asks why.
5. **Defaults:** Ramadan alerts on, sunnah fast reminders off.
6. **Sehri alert:** the app tells people to set a phone alarm too, because battery saver can delay alerts.

## Build order

Each phase ends with tests, a commit and a push to `main`. I do the work myself, with no subagents.

1. **Fix the sehri and Fajr times.**
2. **Bangla base:** language setting, Bangla font, all buttons and alerts in both languages. This comes early so new screens are made in both languages once.
3. **Islamic date and sunnah fasts.**
4. **Ramadan mode.**
5. **Missed prayers, favourites, move to a new phone.**
6. **Weekly quiz and zakat calculator.**
7. **Bangla content**, then **voice samples (stop: you listen)**, then all the voice files.
8. **Full check**, new screenshots, `README.md`, `docs/deploy.md` and `docs/review.md`.

## Technical notes

**Times** (`shared/prayer.ts`): `dayTimes` gets `dawn` (calculated), `sehriEnd = dawn - 1 min` and `fajr = dawn + 2 min`, next to the existing `MAGHRIB_MARGIN`. Night maths and the end of Isha keep using `dawn`. Update the readers: `prayerNow`, `appDay` in `src/lib/store.ts`, `src/ui/Sky.tsx`, and the rows and hint in `src/pages/Prayer.tsx`.

**Islamic date** (new `shared/hijri.ts`): a small table of month starts made once from Node's `islamic-umalqura` calendar, so every phone and the server agree. Default start is the table plus 1 day. Moon answers are saved as `moon: { '1448-9': '2027-02-09' }`, and a month is always kept to 29 or 30 days. `fastsFor(key)` returns sunnah fasts and forbidden days.

**Alerts** (`shared/alerts.ts`): new prefs `lang`, `moon`, `sehri`, `sehriEnd`, `iftar`, `fasts`. In Ramadan the iftar alert replaces the Maghrib one, so two never come together. `cleanPrefs` checks every new field, and `tick` in `server/handlers.ts` must also run it on saved phones, so old records do not crash.

**Store** (`src/lib/store.ts`): new fields `lang`, `moon`, `fasts`, `owed`, `favs`, `quiz`, `zakat`, with defaults in `FIRST`. The checking part of `load()` becomes one function, used for both starting the app and reading a moved file. The file leaves out `alertsOn`, because alerts belong to one phone.

**Language** (new `src/lib/lang.ts`, `src/lang/bn.ts`): `t('English text')` returns the Bangla, and a test fails if any is missing. Bangla content sits in `src/data/bn/*.json` with the same shape and ids. `useData` in `src/lib/data.ts` lays it over the English, so pages barely change. Bangla font, words and content load only when Bangla is on. Numbers and times use Bangla digits.

**New pages:** `Ramadan`, `Fasts`, `Owed`, `Quiz`, `Zakat`, plus `/duas/mine`. They reuse `Head`, `Sheet`, `Switch`, `Check`, `Source`, `PlayButton`, `DuaCard`, `Refs`, `useNow`, `pickDaily` and `reviewed()`. `src/lib/plan.ts` gets the Ramadan and quiz tasks. The look stays as it is, using the tokens in `src/styles/tokens.css`. Reload the hallmark skill before screen work.

**Quiz:** the same questions all week. Wrong answers are always other real items, never changed Arabic or changed hadith.

**Content scripts:** new `scripts/build_bangla.py` (download, match, trim publisher notes, list the gaps). Extend `scripts/make_audio.py` (voice `bn-BD-NabanitaNeural` or `bn-BD-PradeepNeural`) and `scripts/check_content.py`. New hadith for the fasts, last ten nights and zakat are copied from the source files with their number, like the others.

## How I check it

- **Times:** the official 30-day Ramadan table for Dhaka, plus several other districts. Sehri end is never later than official, and iftar never earlier.
- **Dates:** month starts against the Islamic Foundation's 2027 dates, 29 and 30 day months, moon answers, no reminder on forbidden days.
- **Alerts:** due at the right minute in both languages, no doubles at iftar, old saved phones still work.
- **Data:** a saved file comes back exactly the same. A broken or wrong file changes nothing.
- **Zakat:** worked examples just below, on and above the limit.
- **Bangla:** every item has Bangla or a clear English note. No missing button text.
- **Browser tests:** each new screen at 320 px and up, light and dark, both languages, with the accessibility check. A test clock set to Ramadan, the 29th evening, Eid day and a Friday. All 38 unit and 46 browser tests must still pass.
- **By eye:** screenshots of each new screen in Bangla and English.
- **After you put it online:** I write you a step-by-step phone check with the real link.

## What I need from you

- **During phase 7:** listen to the Bangla voice samples.
- **Before sharing with family:** check the Bangla and the list in `docs/review.md`, ideally with someone who has Islamic knowledge.
- **By mid-January:** put it online with `docs/deploy.md`.

## Not included

Full Quran, Learn to pray, Qibla and Family circle (you did not pick them). Live gold prices, logins, syncing between phones, full azan sound.
