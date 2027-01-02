# USAAIO Pocket

A phone app for practicing USAAIO Round 1 math, AI and Python in short bursts. Every question can be solved in your head. It installs on the home screen and works offline after the first login.

All questions are original. This project is not connected to USAAIO.

## 1. Set up Supabase (accounts and saved progress)

The free plan is enough. None of these steps cost money. If Supabase asks for a payment card, stop: you do not need one.

1. **Create the project.** Sign in at [supabase.com/dashboard](https://supabase.com/dashboard), press **New project**, and pick the **Free** plan. Supabase asks for a database password. Keep it in your password manager. The app never needs it.
2. **Create the tables and rules.** Open **SQL Editor**, paste everything from `supabase/migrations/20261229201851_usaaio_pocket.sql`, and press **Run**.
3. **Turn off email confirmation.** Open **Authentication**, then **Sign In / Providers**, then **Email**. Keep the Email provider on, turn **Confirm email** off, set the minimum password length to **8**, and save.
4. **Put the server function online.** Open **Edge Functions**, choose **Deploy a new function**, then **Via Editor**. Name it exactly `account`. Replace the sample code with everything from `supabase/functions/account/index.ts` and deploy. Then open the function's settings and turn **Verify JWT** off, because people who forgot their password are not logged in. The function does its own checks.
5. **Find the two public values.** Open **Settings**, then **API Keys**. You need the project URL (`https://….supabase.co`) and the **publishable** key (`sb_publishable_…`). Never use the secret key (`sb_secret_…`) or `service_role` key anywhere in this project. The server function gets its key from Supabase by itself.

If you prefer the command line, `npx supabase login`, `npx supabase link`, `npx supabase db push` and `npx supabase functions deploy account` replace steps 2 and 4.

**Paused projects.** Supabase may pause a free project after about a week with very little use. It sends the owner an email first. Practice still works on phones that are logged in, but syncing and new logins wait. To wake it up, open the project in the dashboard and press **Restore project**. See [Supabase's page on pausing](https://supabase.com/kb/faqs/platform/free-project-pausing) and [current limits](https://supabase.com/pricing).

## 2. Publish on GitHub Pages

**The website is public**: anyone with the link can open it and create an account. With a free GitHub account the repository must be public too. That is safe, because it holds no secret keys and no one's data.

1. In the repository, open **Settings**, then **General**. At the bottom, choose **Change visibility** and make it public. (Skip this if you pay for GitHub Pro.)
2. Put your project URL and publishable key in `src/config/app.ts`. Both are public values.
3. Open **Settings**, then **Pages**. Under **Source**, choose **GitHub Actions**.
4. Put the code on the `main` branch, or open **Actions**, then **Publish**, then **Run workflow**. A few minutes later the app is at `https://<your GitHub name>.github.io/<repository name>/`.

The link uses the repository's name. If you rename the repository, run **Publish** again. Phones that already added the app then need to add it again from the new link.

## 3. Add it to your home screen

**iPhone:** open the link in **Safari**, tap **Share**, then **Add to Home Screen**, then **Add**. Open the app from the new icon and log in there. The home screen app keeps its own login, separate from Safari.

**Android:** open the link in **Chrome**, tap the three dots, then **Add to Home screen**, then **Install**.

**Computer:** the link works in any browser. In Chrome or Edge, press the install icon in the address bar to get it as an app. In Safari on a Mac, choose **File**, then **Add to Dock**. Questions can be answered with the keyboard.

Open it once with internet and log in. After that it works offline.

## 4. Edit the topic schedule

- **Only for you:** in the app, open **You**, then **Settings**, then **Move topics**. Unlock a topic now, or move it by a day.
- **For everyone:** edit the day numbers in `src/config/schedule.ts`, then run `npm run freeze` and publish. The freeze step works out future Daily Sets again and leaves the sets up to tomorrow alone.

The exam date and the first Daily Set date are in `src/config/app.ts`.

## 5. Change questions

Questions are in `src/content/`. After adding or changing any, run `npm run freeze` and `npm test`. To retire a question, add `off: true` to it. Do not delete it, because old Daily Sets still use it. Each finished set also keeps its own full copy, so saved history never changes.

## 6. Formula Groups

Recall a formula from memory first, then grade yourself, then use it on a problem with new numbers. Groups take turns as sessions are finished, missed concepts come back the next day, and a concept is mastered after 3 correct days in a row.

- **Add or change a group:** edit `src/content/groups.ts`. Screens, rotation and links read everything from that file. Each concept names a generator from `src/content/group-problems.ts`. A new kind of problem needs a new generator there and a second method to check it in `tests/unit/groups-problems.test.ts`.
- **Assignment links:** add `?group=3` to the app's address for a whole group, or `?group=2&concepts=1,3` for some of its concepts. Logged out people log in first. An assignment replaces the suggested group for that day. Values that do not exist are ignored.
- **Copy for Claude:** the results screen copies a short text summary without any account details.
- **iPhone:** links open in Safari, which has its own login. An assignment opened there also shows up in the home screen app after it syncs.

Sessions are saved as events of the existing kind `session`, so the database did not change. They stay out of levels, streak, stats and history.

## For developers

Needs Node 22 or newer. To use another Supabase project while developing, copy `.env.example` to `.env.local` and fill in its two public values.

| Command | What it does |
|---|---|
| `npm run dev` | Runs the app on this computer |
| `npm run build` | Makes the finished site in `dist/` and refuses secret keys |
| `npm test` | Questions, generators (500 runs each), dates, levels, reviews, Daily Sets |
| `npm run test:supabase` | Accounts, privacy between accounts, syncing, recovery, deletion |
| `npm run test:e2e` | Whole app in a phone sized browser, including offline and midnight |
| `npm run layout` | Checks that every question fits on a 390 and 360 pixel wide phone |
| `npm run desktop` | Computer layout at three window sizes, and a session by keyboard |
| `npm run shots` | Screenshots of every screen in light and dark, saved in `screenshots/phone/` |

`test:supabase`, `test:e2e`, `desktop` and `shots` need a Supabase to test against. By default that is a local one: `npx supabase start` with Docker. To test your own project instead, set `SUPABASE_TEST_URL` and `SUPABASE_TEST_KEY` (the publishable key), and `E2E_SITE` to run the browser checks on the published app. The tests make accounts and delete them again. The browser commands also need Playwright (`npm install --no-save playwright && npx playwright install chromium`).

**When a change is finished:** always make the pull request and merge it, once the checks pass. Merging into `main` publishes the app. `CLAUDE.md` holds the same rule for Claude.

How it fits together: every answer is an event with its own id, saved on the phone first and sent to Supabase later. Merging two phones is just the union of their events, so nothing is lost or counted twice. Levels, streaks and reviews are always worked out from the events (`src/core/derive.ts`). `src/core/rng.ts` must never change, because it decides the numbers in every Daily Set.
