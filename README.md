# Noor

A daily companion for Muslims in Bangladesh. It is a website you can add to your phone's home screen and use like an app, also offline.

![Today, Tasbeeh, Duas and Prayer times](docs/screens.png)

- **Today:** the prayer now, how long is left, a small daily list, a hadith, a dua, a name of Allah and a story from the life of the Prophet ﷺ.
- **Tasbeeh:** 10 dhikr on a string of beads. Counts are saved.
- **Duas:** 152 duas for 22 situations, in Arabic, English spelling and English, each with its source and sound.
- **Surahs:** 15 surahs with the time to read them, followed verse by verse.
- **Learn:** duas in small pieces with memory hints, the 99 names, 36 stories and 101 hadith.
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
| `npm run content` | Builds the duas, hadith and lessons again from their sources (Python) |
| `npm run audio` | Makes missing English and computer-voice sound files (Python, `edge-tts`, `ffmpeg`) |
| `npm run keys` | Prints new secret keys for alerts |

To put it online, follow [docs/deploy.md](docs/deploy.md).

## Privacy

There is no login. Counts, prayers and progress stay on the phone. If someone turns alerts on, the server keeps only the phone's alert address, the district, the alert choices and which recent prayers were marked, so it does not remind them again.

## Where the content comes from

Duas and their recordings: Hisnul Muslim, [hisnmuslim.com](https://www.hisnmuslim.com). Quran recitation: Mishary Alafasy, [everyayah.com](https://everyayah.com). Recordings are played from those sites and are not copied here. Hadith and Quran text: [hadith-api](https://github.com/fawazahmed0/hadith-api) and [quran-api](https://github.com/fawazahmed0/quran-api). Districts: [bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode). Prayer times: [adhan](https://github.com/batoulapps/adhan-js), Karachi method, Hanafi Asr.

Stories, lessons and memory hints are short summaries written for this app. [docs/review.md](docs/review.md) lists what a person with knowledge should still check.
