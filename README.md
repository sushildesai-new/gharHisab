# GharHisab

Salary, leave and payments for households and their domestic helpers.
Product spec: `claude-docs/ver-1.md` · Build plan and decisions: `claude-docs/plan-v1.md`.

## Stack
Expo (SDK 58) + TypeScript + Expo Router · Supabase (Postgres, phone auth, RLS) · Jest + pgTAP.

## Run locally
```bash
npm install
supabase start                 # needs OrbStack/Docker running
cp .env.example .env.local     # fill EXPO_PUBLIC_SUPABASE_ANON_KEY from `supabase status`
npx expo start
```

Dev phone logins (local only, code `123456`): `+91 90000 00001` (owner A), `+91 90000 00002` (owner B), `+91 90000 00003` (helper). `+91 90000 00011/12` are reserved for automated end-to-end checks.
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
