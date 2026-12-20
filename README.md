# GharHisab

Salary, leave and payments for households and their domestic helpers.
Product spec: `claude-docs/ver-1.md` · Build plan and decisions: `claude-docs/plan-v1.md`.

## Stack
Expo (SDK 58) + TypeScript + Expo Router · Supabase (Postgres, password/Google/Apple auth, RLS, one Edge Function) · Jest + pgTAP.

## Run locally
```bash
npm install
supabase start                 # needs OrbStack/Docker running
cp .env.example .env.local     # fill EXPO_PUBLIC_SUPABASE_ANON_KEY from `supabase status`
npx expo start
```

Dev logins (local only, after `npm run db:fresh`): username `asha` (owner) and `lakshmi` (helper), password `test1234`. Lakshmi already works for Asha. To try the invite flow from scratch, create a new account in the app.
Password-reset emails (local): open Mailpit at http://127.0.0.1:54324 (from a phone: `http://<your Mac's Wi-Fi IP>:54324`).
Google and Apple sign-in need a development build and credentials; see "Sign-in" in `claude-docs/plan-v1.md` §11. Without them the app shows username & password only.
On a real phone, the app reaches local Supabase through your Mac's Wi-Fi address automatically. Keep the phone on the same Wi-Fi and don't use `--tunnel`.
Supabase Studio: http://127.0.0.1:54323

## Checks
```bash
npm run typecheck && npx expo lint && npm test   # app
supabase test db                                 # database (pgTAP)
```

## Layout
- `src/domain/`: pure business logic (salary engine, calendar). No React, no Supabase.
- `src/features/`: feature code (API calls, hooks, feature components).
- `src/components/ui/`: design-system components. `src/theme/tokens.ts`: colours, type, spacing.
- `src/app/`: routes (Expo Router). Keep screens thin.
- `supabase/`: config, migrations, pgTAP tests.
