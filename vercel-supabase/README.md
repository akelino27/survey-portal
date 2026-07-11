# Survey Portal on Vercel + Supabase

This is the Next.js/Supabase version of the internal Survey Portal. It keeps Google Workspace login through Supabase Auth with the Google provider, while moving data, approvals, audit logs, and analytics to Postgres.

## Local Setup

1. Create a Supabase project.
2. Run `supabase/migrations/001_initial_schema.sql` in the Supabase SQL editor.
3. Enable **Authentication -> Providers -> Google** in Supabase.
4. In Google Cloud, create a Web OAuth client and use the Supabase callback URL shown in the Google provider settings.
5. Copy `.env.example` to `.env.local` and fill in:

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN=getfliff.com
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

6. Install and run:

```bash
npm install
npm run dev
```

## Vercel Setup

Add the same environment variables in Vercel. Set Supabase redirect URLs to include:

```text
http://localhost:3000/auth/callback
https://your-vercel-domain.vercel.app/auth/callback
https://your-production-domain.com/auth/callback
```

## Security Model

- Supabase Auth handles Google OAuth.
- Middleware blocks users outside `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN`.
- Postgres RLS policies restrict records by role and ownership.
- Server actions use the authenticated Supabase SSR client.
- The first signed-in user can be promoted by updating `profiles.role = 'Administrator'` in Supabase SQL.
