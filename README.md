# YOUNES Portfolio — Next.js + Supabase + Cloudflare + Admin CMS

Production Next.js (App Router + TypeScript) rebuild of the YOUNES Motion Graphics & Video Editing portfolio, preserving the original visual design 1:1 while adding a private, database-driven Admin CMS (`/admin`).

## Architecture Highlights
- **Public Frontend**: Faithful migration of the original `balasagar-portfolio` HTML/CSS/Three.js/Lenis design (`/` and `/work`, plus `/about`, `/process`, `/privacy`, `/terms`).
- **Database (Supabase PostgreSQL, No-RLS)**: 11 tables in `supabase/migrations/001_initial_schema.sql` with `anon` and `authenticated` privileges revoked; all queries go through Next.js server routes/components using `SUPABASE_SECRET_KEY`.
- **Authentication**: Supabase Auth SSR (`@supabase/ssr`) with server-side `profiles.role === 'admin'` and `profiles.status === 'active'` verification.
- **Video Delivery**: Cloudflare Stream Direct Creator Uploads, processing status sync, HLS adaptive playback (`hls.js`), and optional signed RS256 playback tokens.
- **Object Storage**: Cloudflare R2 S3-compatible presigned uploads/downloads for portraits, thumbnails, CV, and private documents.
- **Security**: Cloudflare Turnstile on `/admin/login` and `/api/contact`, Upstash Redis rate limiting, Zod validation, and strict CSP/security headers.

## Local Development

1. Copy `.env.example` to `.env.local` and fill in your credentials:
   ```bash
   cp .env.example .env.local
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Run typecheck, tests, and production build:
   ```bash
   npm run typecheck
   npm test
   npm run build
   ```

## Setup Guides
- Database & Admin Account: see [SUPABASE_SETUP.md](./SUPABASE_SETUP.md)
- R2, Stream & Turnstile: see [CLOUDFLARE_SETUP.md](./CLOUDFLARE_SETUP.md)

## Deploying to Vercel
1. Push this repository to GitHub.
2. Import the project in **Vercel** (Framework Preset: **Next.js**).
3. Add all environment variables from `.env.example` in Vercel Project Settings.
4. Deploy. The original static files in `balasagar-portfolio/` remain untouched for reference.
