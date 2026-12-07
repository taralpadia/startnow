# 🌱 Start Now

A calm study companion for college students: understand procrastination patterns, organise academic work, improve focus and build better study habits.

**Stack:** Node.js + Express, PostgreSQL (Render), Google sign-in, Web Push notifications, Brevo email API, optional Google Gemini for Break It Down. No build step. Runs entirely on free tiers.

## What's inside

| Section | Highlights |
|---|---|
| 🏠 My Dashboard | Due today / completed / saved for later, today's tasks, upcoming deadlines with time left, **"Are you sure? 🤨"** before marking done, **Later** asks when to remind you and offers Break It Down, study goals with optional target dates, reminder settings, daily focus goal, small wins |
| 💭 Understand Yourself | 1-minute daily check-in (Notice → Understand → Move forward), weekly pattern report, **Reflect** with 12 types and 3 prompts each, affirmations |
| 🧩 Break It Down | 5 clear steps from your own "Break It Down" prompt (`prompts/break-it-down.txt`), deadlines spread to your final date, add all steps to tasks, Plan for today with meaningful labels only |
| ⏱️ Focus Mode | 25 / 50 / custom timer, interruption log, tab-leave detection, break reminder, sessions saved |
| 💜 Emotional First Aid | Breathing, 5-4-3-2-1 grounding, quick resets, kind self-talk, savour a moment, next step |
| 🤝 Study Together | Shared or divided group goals, **email invites with Google Calendar link + .ics file**, first-to-finish and team-goal celebrations, notifications to members |
| 📈 My Progress | 7-day chart, consistency, strengths, influences, achievements, journal |
| 🔐 Admin (`/admin`) | Password **Taral Padia**. Overview stats, every user's tasks/check-ins/focus/journal/groups, email log, notices to all, backup & restore |

Tasks that pass their deadline are labelled **Carried over · still waiting for you**, never "overdue". No demo data: every student starts empty and adds their own tasks and goals.

---

## Deploy (about 20 minutes, all free)

### 1. Put the code on GitHub
```bash
cd start-now
git init && git add . && git commit -m "Start Now"
git branch -M main
git remote add origin https://github.com/<you>/start-now.git
git push -u origin main
```

### 2. Create the app on Render
1. Go to <https://dashboard.render.com> → **New → Blueprint** → connect GitHub → pick the `start-now` repo.
2. Render reads `render.yaml` and creates a **free web service** and a **free Postgres database**. It asks for the blank variables: you can leave them empty for now and fill them in later under the service's **Environment** tab.
3. When it's live, note your URL, e.g. `https://start-now.onrender.com`.

### 3. Google sign-in (required for students to log in)
1. <https://console.cloud.google.com> → create a project.
2. **APIs & Services → OAuth consent screen**: choose *External*, fill in the app name "Start Now" and your email. While the app is in *Testing*, only emails you add as test users can sign in; click **Publish app** to let anyone with a Google account sign in (basic profile/email scopes don't need Google's review).
3. **Credentials → Create credentials → OAuth client ID → Web application**.
   - Authorized redirect URI: `https://<your-app>.onrender.com/auth/google/callback`
4. Copy the client ID and secret into Render as `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.

### 4. Invite emails (Brevo, free 300/day)
Render's free web services block SMTP ports, so Gmail SMTP won't work there. Start Now sends through Brevo's HTTPS API instead.
1. Sign up at <https://www.brevo.com> (free plan).
2. **Senders, domains & dedicated IPs → Senders → Add a sender**, and verify the email you want invites to come from (a Gmail address works).
3. **SMTP & API → API keys → Generate a new API key**.
4. In Render set `BREVO_API_KEY` = the key and `MAIL_FROM` = the verified sender email.
5. Open `/admin` → **Emails** → send a test email.

Each invite email has an **Add to Google Calendar** button and an `invite.ics` attachment. Free-plan emails carry a small "Sent with Brevo" footer.

### 5. Reminders that arrive when the app is closed
Free Render services sleep after 15 minutes without traffic, so a free GitHub Actions workflow (`.github/workflows/reminders.yml`) calls the app every 10 minutes to wake it and send due reminders.
1. In Render, open the service's **Environment** tab and copy the value of `CRON_SECRET`.
2. In GitHub: **Settings → Secrets and variables → Actions → New repository secret**:
   - `APP_URL` = `https://<your-app>.onrender.com`
   - `CRON_SECRET` = the value you copied
3. **Actions** tab → *Reminder pinger* → **Run workflow** once to check it works. `/admin` → Backup & system shows the last ping.

Notes:
- GitHub Actions minutes are unlimited for **public** repos. A private repo gets 2,000 free minutes a month, and pinging every 10 minutes uses about 4,300, so for a private repo change the schedule to `'*/30 * * * *'` (reminders may then arrive up to 30 minutes late).
- If you make the repo public, set `ADMIN_PASSWORD` on Render so the live admin password isn't the one written in the code.
- Keeping the service awake around the clock uses about 744 of Render's 750 free hours a month, so run only this one free service in the workspace.
- GitHub may pause scheduled workflows in a repo with no commits for 60 days; re-enable it in the Actions tab.

Students turn on notifications from the **Deadline reminders** card on the dashboard. Push works in Chrome, Edge, Firefox and Safari on desktop and Android; on iPhone, the student first adds the site to the Home Screen (Share → Add to Home Screen) and opens it from there.

### 6. Optional: AI for Break It Down (Gemini free tier)
1. <https://aistudio.google.com/apikey> → **Create API key**.
2. Set `GEMINI_API_KEY` on Render. Optionally set `GEMINI_MODEL` (default `gemini-flash-latest`).

Without a key, Break It Down uses a built-in planner that still follows your prompt's rules (exactly 5 specific steps plus a first goal). The prompt the AI follows is in `prompts/break-it-down.txt`; edit it to change behaviour.

### 7. Admin panel
Open `https://<your-app>.onrender.com/admin` and log in with **Taral Padia** (or `ADMIN_PASSWORD` if set).

---

## ⚠️ The free database lasts 30 days
Render's free Postgres expires 30 days after creation, with a 14-day grace period before deletion. To stay on the free tier, about every 4 weeks:
1. `/admin` → **Backup & system** → **Download backup**.
2. Render → **New → Postgres** (Free, same region: Singapore) → copy its **Internal Database URL**.
3. In the web service's **Environment**, replace `DATABASE_URL` with the new URL and save (the app redeploys and creates its tables).
4. Delete the old database, then `/admin` → **Restore backup** with your file. Students stay signed in after they sign in again once.

Restoring also restores the push-notification keys, so devices keep receiving reminders.

## Run it on your own computer
```bash
npm install
cp .env.example .env     # set DATABASE_URL to a local Postgres
# add ALLOW_DEV_LOGIN=true to .env to sign in without Google:
#   http://localhost:3000/auth/dev?email=you@example.com&name=You
npm start
```

## Data & privacy
All data lives in your Render Postgres database. Each student only sees their own tasks, goals, check-ins, journal, sessions, partners and achievements; group data is only visible to that group's members (checked on the server for every request). Admins can see everything. Before real participants join a study, check ethics approval and consent requirements, and tell students what is collected and who can see it.

## Project layout
```
server.js              app entry: sessions, routes, minute-by-minute reminder check
src/db.js              Postgres pool + schema (created automatically)
src/auth.js            Google OAuth sign-in
src/api.js             personal data API
src/groups.js          study groups, invites, group events
src/reminders.js       reminder engine (tasks, goals, "Later")
src/push.js            web push + in-app notifications
src/mail.js            Brevo email, Google Calendar link, .ics
src/breakdown.js       Break It Down (Gemini + built-in planner)
src/admin.js           admin API
prompts/break-it-down.txt  the Break It Down system prompt
public/                the website (index.html, app.js, admin.html, admin.js, sw.js)
render.yaml            Render blueprint
.github/workflows/     free reminder pinger
```
