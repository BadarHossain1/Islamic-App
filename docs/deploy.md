# Put Noor online

Part 1 puts the app online. Part 2 turns on the alerts. Everything here is free.

## Part 1: the app

1. Open https://vercel.com/new and sign in with GitHub.
2. Next to **Islamic-App**, press **Import**. If you do not see it, press **Adjust GitHub App Permissions** and allow that repository.
3. Change nothing. Press **Deploy** and wait one or two minutes.
4. Press **Continue to Dashboard**, then **Visit**. You should see the sky and the prayer time now. Copy this address: it is called `YOUR-SITE` below.

## Part 2: the alerts

1. **Database.** In your Vercel project, open **Storage**, press **Create Database**, choose **Upstash**, then **Redis**. Pick the free plan and the region closest to Mumbai. Connect it to this project. Vercel adds its two settings by itself.
2. **Keys.** On your computer, in the project folder, run `npm run keys`. It prints three lines. Treat them like passwords: never put them in GitHub or in a chat.
3. **Settings.** In Vercel open **Settings**, then **Environment Variables**, and add these four:

   | Name | Value |
   | --- | --- |
   | `VAPID_PUBLIC_KEY` | from step 2 |
   | `VAPID_PRIVATE_KEY` | from step 2 |
   | `CRON_SECRET` | from step 2 |
   | `VAPID_SUBJECT` | `https://YOUR-SITE` |

4. **Deploy again**, because new settings only work after that: **Deployments**, the three dots on the newest one, **Redeploy**.
5. **Check.** Open `https://YOUR-SITE/api/config`. It should start with `{"ready":true`. If it says `false`, one of the settings is missing or has a typing mistake.
6. **Timer.** Vercel's free plan cannot run something every minute, so a free outside timer does it. Make an account at https://cron-job.org, press **Create cronjob**, and fill in:
   - URL: `https://YOUR-SITE/api/tick`
   - Schedule: **every minute**
   - Under **Advanced**, add a header. Key: `Authorization`. Value: `Bearer ` and then your `CRON_SECRET`, with one space between them.
7. Press **Test run**. You should see **200** and `{"sent":0,"gone":0,"failed":0}`. If you see **401**, the header is wrong. Save it.

Do not change the two VAPID keys later. If you do, everyone has to open the app again before alerts work.

## Later changes

Every push to `main` on GitHub goes online by itself. Phones get the new version the next time the app is opened.
