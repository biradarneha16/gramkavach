# FinPulse

FinPulse is a responsive financial tracker for user-entered income and expenses, monthly category budgets, and simple spending insights. It is built with React 19, TypeScript, Vite 8, and Supabase Auth + Postgres.

The default experience is a session-only preview with sample data. Preview changes stay in memory and disappear when the tab is closed or refreshed. Connect a Supabase project to enable private accounts and persistent records. FinPulse does not connect to banks and never asks for bank passwords, card numbers, or account credentials.

## Run locally

Use Node.js 22.12 or newer.

```sh
npm install
npm run dev
```

Without backend environment variables, the session-only preview opens automatically. To enable accounts:

1. Create a Supabase project.
2. Run [`supabase/migrations/202612030001_finpulse.sql`](supabase/migrations/202612030001_finpulse.sql) in the Supabase SQL editor.
3. Copy `.env.example` to `.env` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the project API settings. Only use the publishable key in this browser app. Never add a secret or `service_role` key to a `VITE_` variable.
4. In Supabase Auth, set the local site URL and redirect URL, require email confirmation, and use a strong password policy (12 or more characters). Turn on leaked-password checks and bot protection where available.
5. Restart the Vite server. Users can create an account and enroll an authenticator app from the sign-in flow.

## Deploy to Vercel

Set the project’s **Root Directory** to `finpulse`, use `npm run build` as the build command, and `dist` as the output directory. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the Vercel environment, then deploy. The included `vercel.json` supplies a restrictive Content Security Policy and browser security headers. When using another host, configure equivalent headers there.

## Security choices

- Supabase Auth manages passwords; the app never handles password hashes.
- Auth sessions are kept in tab-scoped `sessionStorage`, not long-lived browser storage.
- TOTP setup and challenge screens are built in. The migration requires `aal2` (a verified second factor) in every policy that can read or change financial records.
- Row Level Security and forced RLS are enabled on every exposed data table. Policies bind each row to `auth.uid()` and require `aal2`; anonymous access is revoked.
- The browser uses only the Supabase publishable key. There is no service-role key, server-side admin route, or bank token in the app.
- Database checks constrain categories, amounts, dates, and text lengths. The UI validates the same fields before submitting.
- CSV export escapes spreadsheet formula prefixes.
- No third-party analytics, advertising scripts, or remote fonts are loaded.

Before launch, also review Supabase Auth rate limits, MFA settings, password controls, email templates, and production redirect URLs in the Supabase project. Supabase’s deployment settings are separate from this source tree.

## Product notes

- Currency is Indian rupees (INR).
- Dashboard charts and insights use records from the last six months.
- Budgets are monthly and category based.
- The preview mode is not a backup; use an authenticated Supabase project for persistent records.
