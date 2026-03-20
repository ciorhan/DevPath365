# DevPath 365

Gamified full-stack roadmap tracker with a vanilla JS frontend and a Fastify + Prisma backend.

## Structure

- `frontend/`: hash-routed SPA, rendered with template-string views
- `backend/`: Fastify API, JWT auth, Prisma/Postgres persistence

## Local Setup

1. Install backend dependencies:
   `cd backend && npm install`
2. Provide backend environment variables:
   - `DATABASE_URL`
   - `JWT_SECRET`
3. Run Prisma migration and generate the client:
   `npm run db:migrate`
   `npm run db:generate`
4. Start the API:
   `npm run dev`
5. Serve `frontend/` from a static server such as Live Server on `http://localhost:5500`.

## Frontend Configuration

The frontend defaults to `http://<current-host>:3001`.

To override that, define:

```html
<script>
  window.__API_BASE__ = "http://localhost:3001";
</script>
```

before loading `js/app.js`.

## Current Data Model

- Progress totals and streaks live in `Progress`
- Per-roadmap-day task/note state lives in `DailyLog`
- Weeks, projects, checkpoints, badges, and notes are persisted separately

`DailyLog` is keyed by `(userId, roadmapDay)` so the UI can persist arbitrary roadmap days instead of conflating them with the current calendar date.

## Deploy To Vercel

Recommended setup: use two Vercel projects from the same repo.

- Project 1: `frontend/`
- Project 2: `backend/`
- Database: managed Postgres, ideally Prisma Postgres or Neon

### 1. Database

Best-practice recommendation for this codebase:

- Use a serverless Postgres provider with connection pooling.
- Prisma Postgres is the closest fit because this app already uses Prisma ORM.

Required backend environment variables:

- `DATABASE_URL`
- `JWT_SECRET`
- `ANTHROPIC_API_KEY` (optional, challenge generation falls back locally if missing)

### 2. Backend Project On Vercel

Create a Vercel project with:

- Root Directory: `backend`
- Framework Preset: Other

Then set these environment variables in the Vercel project:

- `DATABASE_URL`
- `JWT_SECRET`
- `ANTHROPIC_API_KEY`

After the first deploy, run your Prisma migrations against production:

```bash
cd backend
npx prisma migrate deploy
```

Notes:

- `backend/src/lib/prisma.js` is configured for Vercel Functions connection pooling.
- `backend/package.json` runs `prisma generate` automatically on install.

### 3. Frontend Project On Vercel

Create a second Vercel project with:

- Root Directory: `frontend`
- Framework Preset: Other
- Build Command: `npm run build`
- Output Directory: `.`

Set this environment variable in the frontend project:

- `API_BASE_URL`

Example:

```text
API_BASE_URL=https://your-backend-project.vercel.app
```

The frontend build writes this value into `frontend/js/runtime-config.js`, which is loaded by `frontend/index.html`.

### 4. Production Flow

1. Deploy the backend project
2. Copy the backend production URL
3. Set `API_BASE_URL` in the frontend Vercel project
4. Deploy the frontend project
5. Run `npx prisma migrate deploy` against production

### 5. What To Expect

- Frontend and backend will have separate Vercel URLs unless you later add a custom domain.
- With a custom domain, a clean setup is:
  - `app.yourdomain.com` for the frontend
  - `api.yourdomain.com` for the backend

### 6. Local vs Production

- Local development still works with `http://localhost:3001`
- Production frontend uses `API_BASE_URL`
