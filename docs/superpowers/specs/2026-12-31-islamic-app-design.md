# Islamic app: design

**Why:** help the owner, their family and friends become better Muslims: pray on time, keep daily adhkar, recite the right surahs, learn duas by heart, and know Allah and His Messenger ﷺ better.

**Users:** family and friends. No login. Bangladesh.

## Features
1. **Today:** current prayer, time left, next prayer, a daily checklist and streak, and what to do now (morning duas, evening duas, sleep duas, surah).
2. **Tasbeeh:** 10 dhikr. Big beads on a string; each tap pulls one bead past the thumb. Counts are saved.
3. **Duas:** 152 duas in 22 situations with Arabic, transliteration, English, reference and audio. Daily filter and search.
4. **Surahs:** surahs for a set time (Al-Mulk at night, Al-Kahf on Friday...), with a reciter and verse-by-verse highlight.
5. **Learn:** dua of the day with small pieces and memory hints, 99 names of Allah, a story from the life of the Prophet ﷺ, and a hadith each day.
6. **Prayer times:** 64 districts, Karachi method, Hanafi Asr.
7. **Alerts:** prayer start, minutes left before a prayer ends, morning and evening duas, sleep duas, surah reminder, daily learning. Each can be switched off.

## Decisions
- **Hosting:** Vercel (app and API). Vercel's free plan cannot run a job every minute, so an outside timer calls `/api/tick` once a minute.
- **Storage:** counts and progress stay on the phone. A small Redis database holds only the notification address, district and alert choices.
- **Audio:** real recordings for Arabic duas and Quran, played from their own sites and saved on the phone after the first play. They are not copied into this repo. English is made with a Python voice. A few short Arabic phrases have no recording, use a computer voice, and are labelled.
- **Stack:** React, Vite, TypeScript, plain CSS with tokens, vite-plugin-pwa, adhan, web-push.
- **Approaches considered:** app without alerts (simplest), app first and alerts later (sooner to share), app with alerts from day one (**chosen by the owner**).

## Content rules
- Hadith and Quran text is copied from the source files, never written by AI. Every item has a reference, and the build stops if one is missing.
- Life stories are short summaries in simple words. Each one carries an exact quote from the Quran or Sahih al-Bukhari with its number.
- The owner, and ideally someone with Islamic knowledge, reviews the content before it is shared.

## Not included
Full azan sound (web alerts cannot play it), Bangla, logins, sync between phones, Qibla.
