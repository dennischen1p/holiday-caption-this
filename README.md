# 🎄 Holiday Caption This

A team game: everyone writes a caption for a funny holiday photo, the team votes, and **the winner gets 15 Bonusly**. Includes a running **leaderboard** and past winners.

Built with Next.js 14 (App Router) + Upstash Redis. Deploys to Vercel in a few minutes.

## How a round works

1. **Host** opens `/admin`, picks a photo (or 🎲 random, or pastes a URL) and clicks **Start round**.
2. **Players** open the site, enter their name + Bonusly @handle, and submit **one caption** (editable until voting opens).
3. Host clicks **Open voting**. Captions show up **anonymously** in shuffled order. Each player gets 1 vote (changeable) and can't vote for themselves.
4. Host clicks **Close round & pick winner**. Most votes wins (a tie goes to whoever submitted first).
5. The winner gets **+15 Bonusly**: sent automatically if `BONUSLY_API_TOKEN` is set, otherwise the host panel shows a ready-to-copy Bonusly message and a "Mark as sent" button.
6. The leaderboard updates: wins, Bonusly earned, total votes received, entries.

The page refreshes every 4 seconds, so everyone sees phase changes live.

## Deploy

### 1. Push to GitHub
```bash
cd holiday-caption-this
git init && git add . && git commit -m "Holiday Caption This"
git branch -M main
git remote add origin https://github.com/<org>/holiday-caption-this.git
git push -u origin main
```

### 2. Import into Vercel
1. vercel.com → **Add New… → Project** → import the GitHub repo (framework auto-detects as Next.js).
2. **Environment Variables** → add `ADMIN_PASSWORD` (the host panel password).
3. Deploy.

### 3. Add storage (required for real use)
1. In the Vercel project → **Storage** → **Create Database** → **Upstash for Redis** (free tier is plenty) → connect it to the project.
   This sets `KV_REST_API_URL` and `KV_REST_API_TOKEN` automatically.
2. **Redeploy** so the new variables are picked up.

Without Redis the app falls back to in-memory storage (shows a yellow warning). That's fine locally but **will lose data on Vercel**.

### 4. (Optional) Auto-send Bonusly
Add `BONUSLY_API_TOKEN` (create one in Bonusly → Settings → Integrations → API) and optionally `BONUSLY_HASHTAG` (default `#holidayfun`).
The bonus is given **from the account that owns the token**, so that person needs 15+ points in their giving balance. Winners must have entered their Bonusly handle.

## Run locally
```bash
npm install
cp .env.example .env.local   # set ADMIN_PASSWORD (Redis optional locally)
npm run dev
```
Open http://localhost:3000 (game) and http://localhost:3000/admin (host).

## Customize
- **Photos**: edit `lib/images.ts`. Current photos are from Unsplash (free under the Unsplash License, credited in the UI).
- **Prize**: `PRIZE` in `lib/game.ts`.
- **Caption length**: `MAX_CAPTION` in `lib/game.ts`.
- **Colors**: CSS variables at the top of `app/globals.css`.

## Notes
- Identity is lightweight (a random ID stored in the browser + typed name). It's meant for a friendly internal game, not tamper-proof voting. For stricter control, put the Vercel deployment behind SSO (Vercel → Settings → Deployment Protection).
- Leaderboard rows are keyed by display name (case-insensitive), so ask players to use the same name each round.
