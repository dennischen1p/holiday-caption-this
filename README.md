# Holiday Caption This

Internal holiday game: everyone captions a set of funny holiday photos, the organizer opens voting, everyone votes, and the top caption wins **15 Bonusly**.

Built with Next.js 14 + Neon Postgres. Deploys to Vercel.

## How it plays

1. **Morning**: share the link. The 8 photos are already there and submissions are open as soon as the site is deployed. No setup needed.
2. **Sign in screen**: players enter their name and an `@agilebits.com` email.
3. **All day**: photos are shown **one at a time** (Previous / Next, or the numbered buttons). Players write **one caption per photo**. Captions are **final** and can't be edited. Nobody sees other people's captions.
4. **End of day**: the organizer (bottom of the page, "Organizer login", uses `ADMIN_KEY`) clicks **Close submissions and open voting**. Every screen updates within a few seconds.
5. **Voting**: each photo shows with all its captions below (anonymous, shuffled). One vote per photo, changeable until voting closes, no voting for yourself. The **leaderboard appears on the right** (players ranked by total votes received).
6. Organizer clicks **Close voting**. The single caption with the most votes across all photos wins **15 Bonusly** (ties go to the earliest submission). Names and vote counts are revealed.
7. Organizer copies the ready-made Bonusly message, sends it, and clicks **Mark as sent**.

To run it again later, use **Reset game** in the organizer's Danger zone (deletes all captions and votes and reopens submissions).

## Deploy

### 1. Push to GitHub
```bash
cd holiday-caption-this
git init
git add .
git commit -m "Holiday Caption This"
git branch -M main
git remote add origin https://github.com/<org>/holiday-caption-this.git
git push -u origin main
```

### 2. Import into Vercel
1. vercel.com -> **Add New... -> Project** -> import the repo (framework: Next.js, auto-detected).
2. Under **Environment Variables**, add `ADMIN_KEY` = a long secret only you know.
3. Click **Deploy**. (The first deploy works, but the game needs the database from step 3.)

### 3. Create the Neon database
**Option A: through Vercel (easiest)**
1. In your Vercel project, open the **Storage** tab -> **Create Database** -> choose **Neon** (Serverless Postgres) -> **Continue**.
2. Accept the Neon terms, pick the **Free** plan and a region close to your Vercel functions (default Vercel region is Washington, D.C. `iad1`, so pick **US East**).
3. Name it (e.g. `holiday-caption-this`) -> **Create**.
4. On the connect screen, connect it to this project for **Production, Preview and Development**. This adds `DATABASE_URL` (and a few other `PG*` / `POSTGRES_*` variables) automatically.
5. Go to **Deployments** -> latest deployment -> **...** -> **Redeploy** so the app picks up `DATABASE_URL`.

**Option B: a Neon account you create yourself**
1. Sign up at neon.tech -> **New Project** -> pick a US East region.
2. On the project dashboard, click **Connect**, turn on **Connection pooling**, and copy the connection string (`postgresql://...-pooler...neon.tech/neondb?sslmode=require`).
3. In Vercel -> project **Settings -> Environment Variables**, add `DATABASE_URL` with that value -> Redeploy.

**Tables**: the app creates its 3 tables (`rounds`, `captions`, `votes`) automatically on the first page load. If you prefer, paste `schema.sql` into the Neon **SQL Editor** and run it first.

### 4. Run the game
1. Open the site once to check the photos show up (this also creates the database tables).
2. Share the link in the morning.
3. At the end of the day: scroll to the bottom -> **Organizer login** -> enter your `ADMIN_KEY` -> **Close submissions and open voting**.
4. When voting is done: **Close voting**, then send the Bonusly.

Recommended: in Vercel -> **Settings -> Deployment Protection**, require Vercel Authentication or SSO so only employees can open the site.

## Run locally
```bash
npm install
cp .env.example .env.local     # or: npx vercel env pull .env.local
# fill in ADMIN_KEY and DATABASE_URL
npm run dev
```

## Change the photos
1. Put image files in `public/images/`.
2. Edit `lib/images.ts`: one line per photo with an `id`, the `src` path (`/images/your-file.jpg`) and an optional `alt` description.
3. Commit and push. Change photos **before** the game starts (or after a Reset game), since captions are tied to each photo's `id`.

## Data model
- `rounds`: a single row (id 1) holding the game status (`submitting` -> `voting` -> `closed`) and the winner. Created automatically.
- `captions`: one per person per photo (database-enforced, so no edits or duplicates).
- `votes`: one per person per photo.
- Leaderboard = total votes received per player.

## Notes
- The email check confirms the address ends in `@agilebits.com`; it doesn't verify ownership. Use Deployment Protection for real sign-in.
- Some photos are movie stills / memes. Keep the site internal.
