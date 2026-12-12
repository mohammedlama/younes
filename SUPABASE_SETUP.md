# Supabase Setup Guide (No-RLS Architecture)

This project uses Supabase for **PostgreSQL** and **Supabase Auth** without Row Level Security (RLS) policies, per the explicit architecture requirement.

## 1. Security Model (No RLS)
- RLS is **not** enabled on any table, and **zero** RLS policies are created.
- Instead, `supabase/migrations/001_initial_schema.sql` revokes all privileges from `anon` and `authenticated` on all `public` schema tables and sequences.
- All database reads and writes are executed exclusively on the server in Next.js Server Components and Route Handlers using `SUPABASE_SECRET_KEY` (`service_role`).
- Never expose `SUPABASE_SECRET_KEY` in client components or browser bundles.

## 2. Apply the Initial Migration
1. Open your Supabase project dashboard → **SQL Editor**.
2. Paste and run the contents of `supabase/migrations/001_initial_schema.sql`.
3. Verify all 11 tables (`profiles`, `portfolio_settings`, `statistics`, `video_categories`, `videos`, `featured_projects`, `skills`, `documents`, `social_links`, `testimonials`, `site_settings`) and seed rows exist.

## 3. Create the First Administrator Account (YOUNES)
Public admin registration is disabled. Create YOUNES's account manually:

1. In Supabase Dashboard → **Authentication → Users → Add user** (`Create new user`):
   - Enter YOUNES's email and a strong password.
   - Copy the generated User **UUID**.
2. In **SQL Editor**, insert or update the `profiles` row for that UUID:
   ```sql
   INSERT INTO public.profiles (id, full_name, email, role, status, professional_title)
   VALUES (
     'PASTE-USER-UUID-HERE',
     'Younes Mammeri',
     'younes@example.com',
     'admin',
     'active',
     'Motion Graphics Designer & Video Editor'
   )
   ON CONFLICT (id) DO UPDATE
   SET role = 'admin', status = 'active';
   ```
3. Sign in at `/admin/login`.

## 4. Environment Variables
Add these to `.env.local` (and Vercel Project Settings):
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`
