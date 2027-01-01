# Noor

A daily companion for Muslims in Bangladesh. It is a website you can add to your phone's home screen and use like an app, also offline. Everything is in Bangla and English.

![Today and Duas in Bangla, Ramadan and Tasbeeh in English](docs/screens.png)

- **Today:** the prayer now, how long is left, a small daily list, the extra prayers that fit now, the surahs for the day, a hadith, a dua, a name of Allah, a story from the life of the Prophet ﷺ and one from an earlier prophet.
- **Tasbeeh:** 10 dhikr on a string of beads. Count to 33, 100, 200, 500 or 1000. Counts are saved.
- **Duas:** 179 duas for 22 situations, in Arabic, with how to say it and what it means in Bangla or English, each with its source and sound. Keep the ones you like in "My duas".
- **Surahs:** 15 surahs with the time to read them, followed word by word: the word you hear is marked in the Arabic and in the pronunciation. A short list shows what to read each day.
- **Extra prayers:** Duha, Tahajjud, Witr, the sunnah prayers, the prayer of tawbah and more, with their rakats, today's times, how to pray them and the hadith.
- **Learn:** duas in small pieces with memory hints, the 99 names, 36 stories from the life of the Prophet ﷺ, 33 from the earlier prophets, 101 hadith and a short weekly quiz.
- **Ramadan:** the last time to eat and iftar for your district, 30 days to mark, Taraweeh, and the last ten nights.
- **Islamic date and fasts:** the date in Bangladesh, a question about the new moon on the 29th, the sunnah fasts, and the days when fasting is not allowed.
- **Missed prayers and fasts, and zakat:** a simple count to make up, and a zakat sum with your yearly date.
- **Prayer times and alerts:** all 64 districts. Alerts when a prayer starts and before it ends, and for morning, evening and sleep duas, Surah Al-Mulk and Al-Kahf.

## Run it on your computer

You need Node 22 or newer.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm test` | Checks prayer times, alert timing, the alert server and saved data |
| `npm run build` then `npm run e2e` | Uses the app in Chrome like a person would, and checks every page for readability |
| `npm run content` | Builds the duas, hadith and lessons again from their sources, in both languages (Python) |
| `npm run audio` | Makes missing computer-voice sound files in English, Bangla and Arabic (Python, `edge-tts`, `ffmpeg`) |
| `npm run keys` | Prints new secret keys for alerts |

To put it online, follow [docs/deploy.md](docs/deploy.md).

## Privacy

There is no login. Counts, prayers and progress stay on the phone. To move them to a new phone, save them as a file in Settings and open that file there. If someone turns alerts on, the server keeps only the phone's alert address, the district, the alert choices and which recent prayers were marked, so it does not remind them again.

## Where the content comes from

Duas and their recordings: Hisnul Muslim, [hisnmuslim.com](https://www.hisnmuslim.com). Quran recitation: Mishary Alafasy, [everyayah.com](https://everyayah.com). Recordings are played from those sites and are not copied here. The time of each word in the recitation: [quran-align](https://github.com/cpfair/quran-align) by Colin Fair, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), with the words matched to the text used here. Hadith and Quran text: [hadith-api](https://github.com/fawazahmed0/hadith-api) and [quran-api](https://github.com/fawazahmed0/quran-api). Bangla: the Quran translation by Dr. Abu Bakr Muhammad Zakaria and the hadith from the same two projects, and the duas from [dua-api](https://github.com/riadmonir/dua-api). Districts: [bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode). Prayer times: [adhan](https://github.com/batoulapps/adhan-js), Karachi method, Hanafi Asr.

Stories, lessons and memory hints are short summaries written for this app, in both languages. Two texts have no trusted Bangla yet, so the app shows them in English and says so. [docs/review.md](docs/review.md) lists what a person with knowledge should still check.
