# Crew — Code-First Developer Hiring Portal

A modern developer hiring platform where GitHub signals surface before resumes. Built with Next.js 16, Prisma 7, NextAuth v5, and Tailwind CSS.

## Stack

| Layer | Tech |
|---|---|
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Auth | NextAuth v5 beta — GitHub OAuth + PrismaAdapter |
| Database | PostgreSQL via [Neon](https://neon.tech) |
| ORM | Prisma 7 + `@prisma/adapter-pg` |
| Storage | Cloudinary (resume uploads) |
| Rate Limiting | Upstash Redis + `@upstash/ratelimit` |
| Styling | Tailwind CSS 4 + Radix UI primitives |
| Validation | Zod |
| Runtime | [Bun](https://bun.sh) |

## Features

- **Home**: what needs you today, GitHub Signal with the part that has most room to grow, roles ranked by fit
- **Job board**: search and filters, a match with each role, similar roles, sharing, and a page per company
- **Applications**: a stage track and timeline for each, task submission, offer accept or decline, withdraw
- **Messages**: one conversation per application between the candidate and the hiring team (the team writes first)
- **Interviews**: the team suggests a time, the candidate confirms or declines, with a calendar download
- **Insights and job alerts**: skills that would open more roles, milestones, and a notification when a matching role opens
- **Hiring**: applicants as a list or a board, side-by-side comparison, private notes and ratings, assessments with rubrics, job managers
- **Analytics**: funnel, applications over time, time to first review and offer, results per role
- **Admin**: platform totals, job publishing, hiring access requests, user roles
- **Search**: Ctrl K or ⌘K finds roles, people and pages
- **Mobile**: floating glass bottom bar, dialogs open as bottom sheets, a "How it works" dialog on the main screens
- **Role-based access** — `candidate`, `hr`, `admin` roles enforced via proxy
- **Rate limiting** — Login (5/15m), API (30/1m), Upload (5/1h)

## Getting Started

### 1. Prerequisites

Install [Bun](https://bun.sh):
```bash
npm install -g bun
```

### 2. Clone and install dependencies

```bash
git clone https://github.com/brittytino/developer-hiring-portal-github-signals.git
cd developer-hiring-portal-github-signals
bun install
```

### 3. Environment variables

Copy the example env file and fill in your values:

```bash
cp .env.example .env
```

| Variable | Description |
|---|---|
| `DATABASE_URL` | Neon PostgreSQL connection string |
| `AUTH_SECRET` | Random secret for NextAuth (run `openssl rand -base64 32`) |
| `AUTH_URL` | Your app URL (e.g. `http://localhost:3000`) |
| `AUTH_GITHUB_ID` | GitHub OAuth App Client ID |
| `AUTH_GITHUB_SECRET` | GitHub OAuth App Client Secret |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name |
| `CLOUDINARY_API_KEY` | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Cloudinary API secret |
| `ADMIN_GITHUB_USERNAMES` | GitHub usernames that become admins, separated by commas |
| `TOKEN_ENCRYPTION_KEY` | Encrypts saved GitHub tokens. Create it with `openssl rand -base64 32`; without it no token is saved |
| `GITHUB_TOKEN` | Optional. Adds pinned repositories; other public stats use the GitHub OAuth app above |
| `CRON_SECRET` | Optional. Protects the scheduled GitHub sync; use the same value as the repository secret |
| `RESEND_API_KEY`, `EMAIL_FROM` | Optional. Email through [Resend](https://resend.com) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Optional. Shared rate limits; without them limits are kept in memory |

Without `DATABASE_URL` and `AUTH_SECRET` only the public pages work.

### 4. Set up the database

```bash
bunx prisma db push      # new, empty database
bunx prisma generate
```

The migrations folder starts after the first tables were created, so it can't build an empty database on its own. An existing Crew database is updated with `bunx prisma migrate deploy`.

### 5. Run locally

```bash
bun run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Available Scripts

```bash
bun run dev            # Start dev server
bun run build          # Production build
bun run start          # Start production server
bun run lint           # ESLint
bun run test           # Unit tests
bunx prisma studio     # Open Prisma Studio (DB GUI)
bunx prisma migrate dev # Run DB migrations
bunx prisma generate   # Regenerate Prisma Client
```

## Project Structure

```
src/
├── actions/          # Server Actions
│   ├── apply-job.ts
│   ├── hr-actions.ts
│   ├── update-profile.ts
│   └── upload-resume.ts
├── app/
│   ├── (dashboard)/  # Authenticated route group
│   │   ├── dev/      # Developer dashboard + profile view
│   │   ├── hr/       # HR dashboard, jobs, candidates
│   │   ├── jobs/     # Jobs feed + detail
│   │   ├── applications/
│   │   └── profile/
│   ├── api/
│   │   ├── auth/[...nextauth]/
│   │   └── upload-resume/
│   ├── login/
│   └── page.tsx      # Landing page
├── components/
│   ├── art/              # Pip the penguin and the illustrated scenes (SVG)
│   ├── how-it-works.tsx  # The guide shown on each screen
│   ├── signal-bar.tsx    # Five-part Signal bar
│   ├── job/          # Job list, filters
│   ├── layout/       # Sidebar, bottom bar, account sheet, footer
│   ├── profile/, hr/, landing/
│   └── ui/           # Dialog, button, avatar, empty state
├── lib/
│   ├── auth.ts       # NextAuth config
│   ├── conversations.ts # Who may read and write in an application's conversation
│   ├── cloudinary.ts # Resume upload
│   ├── db.ts         # Prisma singleton with pg adapter
│   ├── github.ts     # GitHub API, contribution calendar
│   ├── rate-limit.ts # Upstash ratelimiters
│   ├── scoring.ts    # Signal and job match
│   └── utils.ts      # Shared utilities
├── proxy.ts          # Route protection (Next.js 16)
└── types/
    └── next-auth.d.ts
```

## Scoring

All of it lives in `src/lib/scoring.ts`; `bun run test` covers it.

**GitHub Signal (0–100).** Each part is log-scaled, so it flattens out as it grows.

| Part | Points | From |
|---|---|---|
| Impact | 30 | Stars on original repos |
| Contributions | 25 | Merged pull requests |
| Activity | 20 | Commits, repos pushed to in 90 days, how recent the last push is |
| Craft | 15 | Original repos and range of languages |
| Community | 10 | Followers |

**Job match (0–100).** 55% skills, 30% Signal, 15% experience level. A closely related skill counts as half. A part that can't be judged is left out and its weight is shared between the others.

Screens compute the Signal from the stored GitHub numbers (`signalFromProfile`). Those refresh every six hours through `.github/workflows/github-sync.yml`, or from the GitHub sync page.

## Deployment

Deploy to Vercel:

1. Push to GitHub
2. Connect the repo on [vercel.com](https://vercel.com)
3. Set all env vars in Vercel project settings
4. Deploy

### Production Checklist

Run these for stable production deployments:

1. Ensure Prisma migrations are applied (`bunx prisma migrate deploy`)
2. Ensure Prisma client is generated (`bunx prisma generate`)
3. Build and deploy (`bun run build`)

This project's Vercel build command already runs migration + generate + build in order.

### Resume Preview Reliability

- New uploads are persisted in both Cloudinary and database-backed blob storage.
- If Cloudinary delivery blocks inline PDF (e.g. 401), preview still works from blob storage after migration is applied.
- If preview shows unavailable for an old file, re-upload the resume once.

## GitHub OAuth Setup

1. Go to GitHub Settings > Developer Settings > OAuth Apps > New OAuth App
2. Set **Homepage URL** to your app URL
3. Set **Authorization callback URL** to `{YOUR_URL}/api/auth/callback/github`
4. Copy Client ID and Secret to `.env`
