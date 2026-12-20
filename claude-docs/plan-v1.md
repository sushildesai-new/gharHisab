# GharHisab — Build Plan v1

> Companion to `ver-1.md`. Where this plan and `ver-1.md` differ, **this plan wins**: the differences are product decisions the owner made on 2026-12-19 (§1).
> Status: **draft, waiting for approval** before P0 starts.

---

## 1. Product decisions (answers to the open questions)

| # | Topic | Decision | Effect on `ver-1.md` |
|---|---|---|---|
| D1 | Leave | **All approved leave is paid.** Only owner-recorded absences can reduce salary. | `unpaid_leave` removed from MVP. No leave-policy field in the agreement. |
| D2 | Daily rate | **Daily rate = monthly salary ÷ days in that month.** The daily amounts always add up to exactly the agreed salary (₹5,000 is ₹5,000 in Feb, Apr and Jul). The same rate is used for accrual *and* absence deductions. | Replaces the "÷ 30" deduction rule. Fixes negative pay in 31-day months. |
| D3 | Joining/leaving mid-month | Pay only for the days in the employment: `salary × active_days ÷ days_in_month`. Show a **preview of the final amount** before an end date is confirmed. | Fills open decision §19. |
| D4 | Leave over a weekly off | Leave counts only **scheduled workdays**. A Sunday off inside a leave range is still "Weekly off", not a leave day. | — |
| D5 | Absence edit window | An owner can mark or change absences in the **current month**, and in the **previous month only while it is not settled**. | Fills open decision §19. |
| D6 | Agreement changes | A change is a **new agreement version**. It takes effect (from its effective date) only once the helper accepts it. Until then the current version stays in force. | Defines the "acknowledgement flow". |
| D7 | Platforms | **Android and iOS together.** | — |
| D8 | Sign-in (revised 2026-12-20) | **No phone codes.** Username & password (Supabase email auth with an internal `<username>@users.gharhisab.app` address), Google, and Sign in with Apple on iPhone. Optional recovery email for password reset. Mobile number is typed into the profile and never verified. A helper is linked by a 6-character **invite code** the owner passes on themselves. No SMS/WhatsApp provider, so no per-login cost. See §11. | — |

Rules unchanged from `ver-1.md`: weekly offs paid, owner-away/owner day off paid, public holidays paid, a disputed absence is never deducted until it is resolved, nothing financial is overwritten.

---

## 2. Tech stack

| Concern | Choice |
|---|---|
| App | Expo (latest SDK), TypeScript strict, **Expo Router**, EAS development builds |
| Server state | TanStack Query + `@supabase/supabase-js` |
| Local UI state | React state; a small Zustand store only for session and active role |
| Forms | react-hook-form + zod |
| i18n | i18next + react-i18next + expo-localization. English first, with `kn` and `hi` files added in P5 |
| Dates | date-fns (all money/attendance logic works on plain `YYYY-MM-DD` dates in IST, with no time zone math) |
| Money | **Integer paise** in the DB (`bigint`) and in TS (`number`, which is safe below 2^53) |
| Styling | Theme tokens + `StyleSheet`; our own small component set |
| Fonts | Noto Sans + Noto Sans Kannada + Noto Sans Devanagari (one family that covers all 3 scripts) |
| Backend | Supabase: Postgres, Auth (password, Google, Apple), RLS, RPC functions, Edge Functions (push only), Cron (month-end reminders) |
| Tests | Jest (salary engine, hooks), pgTAP via `supabase test db` (RLS and RPC), Maestro for E2E smoke flows (P5) |
| CI | GitHub Actions: lint, typecheck, jest, `supabase db reset` + pgTAP |

**Rule for writes:** the app never writes to the financial or employment tables directly. Every state change goes through a `SECURITY DEFINER` Postgres function that checks `auth.uid()`, validates input, writes the audit event and queues notifications **in one transaction**. Direct table access is **read-only** through RLS.

---

## 3. Project structure

> Expo SDK 58 puts routes under `src/app/` (the template's convention). The rest is as below.

```text
src/app/                     # Expo Router routes (thin: compose features)
  _layout.tsx
  (auth)/  welcome, sign-in, sign-up, forgot-password
  (owner)/ (tabs)/ home, helpers, activity, profile
           helper/[employmentId]/ index, calendar, absence/[id], leave, salary, pay, payments, agreement
           add-helper/ index, agreement, review
  (helper)/(tabs)/ home, houses, activity, profile
           house/[employmentId]/ index, calendar, absence/[id], request-leave, leave, payments, agreement
           invitation/[id]
src/
  components/ui/             # Button, Text, Card, StatusPill, Sheet, Input, MoneyText...
  components/shared/         # MoneySummary, HouseCard, HelperCard, AttendanceCalendar...
  features/<feature>/        # api.ts (RPC + queries), hooks.ts, schemas.ts, components/
    auth, invitations, employment, agreements, attendance, leave, salary, payments, notifications
  domain/
    salary/                  # PURE TS, no imports from RN/Supabase. Fully unit-tested.
    calendar/                # schedule → day status derivation
  lib/ supabase/ dates/ currency/ i18n/
  theme/                     # tokens.ts
  types/database.ts          # generated by `supabase gen types`
supabase/
  migrations/
  tests/                     # pgTAP
  functions/send-push/
  seed.sql                   # 2 owners, 1 shared helper, sample month (dev only)
```

---

## 4. Navigation map

**Auth:** Welcome → Google / Apple / Sign in / Create account (username + password) → (new user) Profile setup (name, optional mobile number) → Role choice → Notification permission explainer → Home.
Role choice only sets the **starting view**. Someone who is both an owner and a helper can switch from Profile.

**Owner tabs:** Home · Helpers · Activity · Profile
- Home: month, household total payable, things that need action (pending leave, open concerns, unaccepted agreements), "Add helper"
- Helpers → Helper detail → Calendar / Absence detail / Leave requests / Salary summary / Record payment / Payment history / Agreement (+ propose change, end employment)
- Add helper: Name + optional phone + work type → Agreement terms → Review → invite code to share

**Helper tabs:** Home · My Houses · Activity · Profile
- Home: combined expected / earned so far / paid / pending, list of houses, pending invitations, updates
- My Houses → House detail → Calendar (raise concern) / Request leave / Leave history / Payments / Agreement (accept change)
- Invitation detail: review terms → Accept / Decline

**Activity tab** = the in-app notification centre, which is the source of truth.

---

## 5. Data model

All tables: `id uuid pk default gen_random_uuid()`, `created_at timestamptz default now()`, `updated_at` where the row can change. Money columns are `bigint` paise. Day columns are `date`.

```text
profiles 1─┐
           ├─< households (owner_id)
           ├─< employments (owner_id, helper_id?) >── households
           │         ├─< agreements (versions)
           │         ├─< invitations
           │         ├─< attendance_exceptions ─< attendance_concerns
           │         ├─< leave_requests
           │         ├─< salary_periods (one per month) ─< ledger_entries
           │         ├─< payments
           │         └─< audit_events
           ├─< notifications (recipient)
           └─< push_tokens
```

| Table | Key columns / constraints |
|---|---|
| `profiles` | `id = auth.users.id`, `full_name`, `username?` (unique, for password accounts), `phone?` (E.164, typed by the user, **not verified**, not unique), `preferred_language`, `default_view` (`owner`/`helper`) |
| `households` | `owner_id`, `name`, `address_label?`. MVP: one default household, created automatically |
| `employments` | `household_id`, `owner_id`, `helper_id?`, `helper_phone?` (contact info the owner typed), `helper_display_name` (the name the owner typed), `work_type` enum + `work_type_other?`, `start_date`, `end_date?`, `status` (`invited`,`active`,`ended`,`declined`,`cancelled`). Partial unique index: one non-ended employment per (household, helper_phone, work_type) when a phone is given |
| `agreements` | `employment_id`, `version int`, `monthly_salary_paise`, `weekly_off_days smallint[]` (0=Sun..6=Sat), `payment_due_day smallint`, `effective_from date`, `status` (`proposed`,`active`,`superseded`,`declined`,`withdrawn`), `proposed_by`, `owner_ack_at`, `helper_ack_at`. Exclusion constraint: active versions of one employment never overlap in date range |
| `invitations` | `employment_id`, `code` (6 characters, no look-alikes, unique while pending), `phone?`, `status` (`pending`,`accepted`,`declined`,`expired`,`cancelled`), `expires_at` (30 days), `responded_by?`, `responded_at?`. **Whoever enters the code can join**; wrong codes are throttled (10 per hour per user) |
| `attendance_exceptions` | `employment_id`, `work_date`, `kind` (`absent`,`owner_day_off`,`leave`), `state` (`recorded`,`disputed`,`resolved_absent`,`resolved_present`,`voided`), `leave_request_id?`, `marked_by`, `note?`. Partial unique (employment_id, work_date) where state ≠ `voided` |
| `attendance_concerns` | `exception_id`, `raised_by`, `message?`, `status` (`open`,`resolved`), `resolution` (`kept_absent`,`changed_to_present`), `resolution_note`, `resolved_by`, `resolved_at` |
| `leave_requests` | `employment_id`, `requested_by`, `start_date`, `end_date`, `reason` (`personal`,`family`,`illness`,`other`), `note?`, `status` (`pending`,`approved`,`rejected`,`cancelled`), `decided_by`, `decided_at`, `decision_note?` |
| `salary_periods` | `employment_id`, `month date` (1st of month), unique(employment_id, month), `status` (`open`,`settled`), `settled_at?`, `snapshot jsonb` (the engine output frozen at settlement) |
| `ledger_entries` | append-only: `salary_period_id`, `entry_type` (`earning`,`absence_deduction`,`payment`,`reversal`,`adjustment`,`rounding`), `amount_paise` (signed), `source_type`, `source_id`, `description`, `created_by`. Written at settlement and on each payment. No UPDATE/DELETE grants |
| `payments` | `employment_id`, `salary_period_id`, `amount_paise > 0`, `paid_on`, `method` (`cash`,`upi`,`bank_transfer`,`other`), `reference?`, `status` (`recorded`,`reversed`), `recorded_by` |
| `notifications` | `recipient_id`, `type`, `params jsonb` (the text is rendered in the app from i18n keys, so it follows the reader's language), `employment_id?`, `entity_type`, `entity_id`, `read_at?` |
| `push_tokens` | `user_id`, `expo_token` unique, `platform`, `last_seen_at` |
| `audit_events` | `employment_id`, `actor_id`, `entity_type`, `entity_id`, `action`, `before jsonb`, `after jsonb`. Insert only, done by RPC functions |

**Derived, not stored:** "assumed present" and "weekly off" days come from the agreement schedule.

**Settled month (D5):** a `salary_period` becomes `settled` when the owner taps "Settle month". That is only allowed when the month has ended, there are no open concerns or pending leave in it, and pending = 0. Settling freezes the snapshot, writes ledger entries, and closes the month for edits.

### Migration order
1. `0001_extensions_enums` — `pgcrypto`, `btree_gist`, all enums
2. `0002_profiles_households` + auth trigger (create a profile when a user signs up, copy the verified phone)
3. `0003_employments_invitations_agreements`
4. `0004_attendance_leave`
5. `0005_salary_periods_ledger_payments`
6. `0006_notifications_push_audit`
7. `0007_rls_helpers_and_policies` — `is_owner(emp)`, `is_party(emp)` (`STABLE SECURITY DEFINER`, fixed `search_path`)
8. `0008_rpc_*` — one migration per feature area (see §6)
9. `0009_cron` — month-end reminder job

---

## 6. RPC functions (all trusted writes)

| Function | Caller | Main checks |
|---|---|---|
| `create_employment_with_invite(name, phone?, work_type, start_date, agreement)` | owner | phone optional (valid E.164 if given), no duplicate active employment; returns the invite `code` |
| `find_invitation(code)` | helper | pending, not expired, not the caller's own; a miss counts as a wrong try. `invitation_code(employment)` / `renew_invitation_code(employment)` for the owner |
| `respond_invitation(code, accept bool)` | helper | code valid (null result if not); on accept: set `helper_id`, set `active`, `helper_ack_at` on v1 |
| `cancel_invitation(id)` | owner | still pending |
| `propose_agreement(employment_id, terms, effective_from)` | owner | `effective_from` ≥ 1st day of the earliest unsettled month; withdraws any older pending proposal |
| `respond_agreement(id, accept bool)` | helper | on accept: earlier version gets `superseded` from `effective_from` |
| `mark_absent(employment_id, date, note)` / `void_absence(id)` | owner | scheduled workday, inside the employment's dates, not in the future, month editable (D5), not on approved leave |
| `mark_owner_day_off(employment_id, date, note)` | owner | informational only, no deduction |
| `raise_concern(exception_id, message)` | helper | an absence in their employment, no open concern |
| `resolve_concern(concern_id, resolution, note)` | owner | note required |
| `request_leave(employment_id, start, end, reason, note)` / `cancel_leave(id)` | helper | range inside the employment, not overlapping another leave |
| `decide_leave(id, approve bool, note)` | owner | on approve: create `leave` exceptions for **scheduled workdays only** (D4) |
| `record_payment(employment_id, month, amount, paid_on, method, ref)` / `reverse_payment(id, reason)` | owner | period not settled; a reversal adds a ledger entry, never an edit |
| `get_salary_summary(employment_id, month)` | both | returns the engine **inputs** (agreements, exceptions, payments) for that period |
| `settle_month(employment_id, month)` | owner | rules in §5; idempotent |
| `end_employment(employment_id, end_date)` | either | returns the final-settlement preview (D3); confirm step sets `ended` |

Every function: checks permission → validates → writes → `audit_events` → `notifications` rows. A DB trigger on `notifications` calls the `send-push` Edge Function through `pg_net`.

---

## 7. Row Level Security and threat checklist

**Policies (SELECT only for `authenticated`; INSERT/UPDATE/DELETE revoked, so writes only happen through RPC):**
- `profiles`: you can read your own row. You can also read `id, full_name, preferred_language` of someone you **share an employment with** (through a narrow view). You never see the other party's other employments.
- `employments`, `invitations`(owner side): `owner_id = auth.uid() or helper_id = auth.uid()`
- Child tables (`agreements`, `attendance_*`, `leave_requests`, `salary_periods`, `ledger_entries`, `payments`, `audit_events`): `is_party(employment_id)`
- `notifications`, `push_tokens`: `recipient_id/user_id = auth.uid()`; the user may update `read_at` only

**pgTAP tests (must pass in CI):** Owner A, Owner B, Helper H works for both.
- A cannot read anything of B's employment with H (every table)
- A cannot see that H works for B, and cannot see H's combined totals
- H can read both employments; H cannot mark absences, decide leave or record payments
- A cannot raise a concern; H cannot resolve one
- An unregistered user with a non-matching phone can't see or accept an invitation
- Direct `insert/update/delete` from `authenticated` fails on every table
- `mark_absent` is rejected in a settled month, on a weekly off, on a future date, or outside the employment's dates

**Threat checklist**
- [ ] Account linking needs the invite code **and** an explicit accept; codes are single-use, expire in 30 days, can be replaced by the owner, and wrong tries are throttled
- [ ] Typed phone numbers never grant access to anything
- [ ] Password reset never reveals whether a username exists or has a recovery email (always "ok"; 3 emails per username per hour)
- [ ] Rate-limit invites per owner per day (stops phone-number probing and spam)
- [ ] Service-role key exists only in Edge Function secrets, never in the app bundle
- [ ] `SECURITY DEFINER` functions use `set search_path = ''` and fully qualified names
- [ ] Lock-screen push text has no amounts by default ("A payment was recorded")
- [ ] No OTPs or tokens in tables or logs; audit JSON leaves out phone numbers
- [ ] Session stored in `expo-secure-store`
- [ ] Ledger and audit tables have no UPDATE/DELETE path at all

---

## 8. Salary engine specification (`src/domain/salary`)

Pure functions with no I/O. The server only supplies the inputs, and every screen uses this same engine.

### Inputs
`month`, `today` (IST date), `employment {start_date, end_date}`, `agreements[]` (accepted versions), `exceptions[]`, `payments[]`.

### Definitions (per month M, `N` = number of days in M)
- **Active day:** inside [start_date, end_date] ∩ M.
- **Day rate** for day *d* = `salary(d) / N`, where `salary(d)` is the salary of the agreement version in force on *d* (D2).
- **Deductible day:** an active, scheduled workday with an exception that is `absent` + (`recorded` or `resolved_absent`).
- **Provisional day:** an absence whose state is `disputed`. It is shown but **not** deducted.
- Weekly off, leave, owner day off, public holiday, `resolved_present`, voided → **paid**.

### Formulas (exact integer math, rounded once at the end)
```text
units(d)          = salary_paise(d)                 # for every active day d
expected          = round( Σ_active units(d) / N )
deductions        = round( Σ_deductible units(d) / N )
payable           = expected − deductions           # always ≥ 0
earned_to_date    = round( Σ_{active, d ≤ today} units(d) / N ) − deductions_to_date
provisional       = round( Σ_provisional units(d) / N )  # shown as "under review"
paid              = Σ payments (status = recorded) for M
pending           = payable − paid                 # < 0 shown as "Overpaid ₹X"
```
Rounding is half-up to whole paise. Because each sum is divided by N only once, a full month with no absences equals the salary **exactly**. Overpaid amounts carry forward as a credit into the next month's pending (shown as its own line).

Each result has `explanation[]` lines (i18n keys + params), e.g. *"₹5,000 ÷ 31 days = ₹161.29 per day"*, *"1 absence on 12 Jul − ₹161.29"*.

### Test cases (Jest, ₹5,000/month, Sunday off unless stated)
| # | Case | Expected payable |
|---|---|---|
| T1 | Jul (31 days), no absence | ₹5,000.00 |
| T2 | Jun (30 days), no absence | ₹5,000.00 |
| T3 | Feb 2027 (28 days), no absence | ₹5,000.00 |
| T4 | Feb 2028 (29 days), no absence | ₹5,000.00 |
| T5 | Jul, 1 absence | ₹4,838.71 |
| T6 | Jun, 1 absence | ₹4,833.33 |
| T7 | Feb 2027, 1 absence | ₹4,821.43 |
| T8 | Jul, 3 absences | ₹4,516.13 |
| T9 | Jul 2027, absent every scheduled workday (27) | ₹645.16 (the 4 Sundays stay paid) |
| T10 | Absence marked on a Sunday | rejected (not a workday) |
| T11 | Owner away 10 days | ₹5,000.00 |
| T12 | 3 days approved leave | ₹5,000.00 |
| T13 | Leave Sat–Mon | 2 leave days counted, Sunday shown as weekly off |
| T14 | 1 disputed absence | payable ₹5,000.00, provisional ₹161.29 |
| T15 | Disputed → resolved present | ₹5,000.00 |
| T16 | Disputed → resolved absent | ₹4,838.71 |
| T17 | Start 16 Jul (16 active days) | ₹2,580.65 |
| T18 | End 10 Jun (10 active days) | ₹1,666.67 |
| T19 | Salary ₹5,000 → ₹6,000 from 16 Jul | (15×5000 + 16×6000)/31 = ₹5,516.13 |
| T20 | Absence on 20 Jul after the T19 change | deducted at ₹6,000/31 = ₹193.55 |
| T21 | Paid ₹3,000 | pending ₹2,000.00 |
| T22 | Paid ₹5,200 | Overpaid ₹200 → next month pending ₹4,800 |
| T23 | earned_to_date on 10 Jul, no absence | ₹1,612.90 |
| T24 | earned_to_date on 31 Jul | equals payable exactly |
| T25 | Rounding: ₹4,999 salary, Jul | ₹4,999.00, with no paise lost |
| T26 | Settling twice | same snapshot, no duplicate ledger rows (pgTAP) |

---

## 9. Design system

**Colour tokens (light theme)**
| Token | Value | Use |
|---|---|---|
| `bg` | `#FAF8F5` | screen background (warm off-white) |
| `surface` | `#FFFFFF` | cards and sheets |
| `text` | `#1F2328` | primary text |
| `textMuted` | `#5F6670` | labels, secondary text (AA contrast on bg) |
| `border` | `#E7E3DC` | dividers |
| `primary` | `#0F6E66` | deep teal: primary buttons, links, active tab |
| `primarySoft` | `#E3F1EF` | selected states |
| `success` / `successSoft` | `#1E7B45` / `#E5F3EA` | present, paid |
| `warning` / `warningSoft` | `#A35A00` / `#FBF0DE` | pending, under review |
| `danger` / `dangerSoft` | `#B42318` / `#FBE9E7` | absent, rejected |
| `neutral` / `neutralSoft` | `#6B7280` / `#EFEDE9` | weekly off, inactive |

**Type (Noto Sans):** 12 caption · 14 label · 16 body · 18 subtitle · 22 title · 28 heading · 36 money-large. Weights 400/500/600. Respect system font scaling (tested up to 1.5×).
**Spacing:** 4 · 8 · 12 · 16 · 24 · 32 · 48. Screen padding 16. **Radius:** 8 (pills, inputs) · 14 (cards, buttons) · 20 (sheets).
**Buttons:** height 52. Primary (filled teal), Secondary (outline), Tertiary (text). One primary button per screen.
**StatusPill:** soft background + strong text + icon, never colour alone (✓ Paid, ⏳ Under review, ✕ Absent, – Weekly off).
**Icons:** `lucide-react-native`, 1.75 stroke.
**Components (P0):** Text, Button, Input, PhoneInput, OtpInput, Card, ListRow, StatusPill, MoneyText, MoneySummary, EmptyState, Screen, AppHeader, ConfirmSheet. **Later:** HouseCard, HelperCard, AgreementSummary, AttendanceCalendar, AttendanceRow, LeaveRequestCard, NotificationItem.

---

## 10. Phased checklist

**P0 — Foundation**
- [ ] Install toolchain (Node LTS, Docker/OrbStack, Supabase CLI, EAS CLI, Android Studio, Xcode)
- [ ] `create-expo-app` (TS) + Expo Router, ESLint/Prettier, path aliases, strict TS
- [ ] Theme tokens, fonts, P0 components, a component preview screen
- [ ] i18n setup + English strings file
- [ ] `supabase init`, local stack, typed client, env handling
- [ ] Salary engine + all tests T1–T25 (pure TS, can be built first)
- [ ] CI pipeline

**P1 — Auth & relationships** ✅ (2026-12-19)
- [x] Phone OTP screens (test numbers), session persistence, profile setup, role choice. *Replaced 2026-12-20 by username/password, Google, Apple and invite codes (D8, §11).*
- [x] Migrations (foundation, employments, RLS, invitation RPCs) + notifications/audit tables
- [x] Add helper flow → invitation; helper sees and accepts/declines; employment active
- [x] Owner Helpers list / Helper Houses list (basic), Activity tab, Profile (switch view, sign out)
- [x] pgTAP isolation suite (49 tests)
- Added rule (not in ver-1): an employment's start date must be between the 1st of last month and 90 days ahead, to match the D5 edit window. Confirm with the product owner.

**P2 — Agreements** ✅ (2026-12-20)
- [x] Agreement form (salary, weekly off, start, payment day) with a plain-language review screen
- [x] Versioned change → helper accepts → takes effect (D6); agreement history
- Rules as built: a change can start from the 1st of the current month up to a year ahead (earlier months may already be paid). Only one open proposal at a time; a new one replaces it. If the helper accepts after the start month has passed, the proposal has expired and must be sent again. Accepting a change replaces any accepted change that starts on or after its date.

**P3 — Attendance & leave** ✅ (2026-12-20, needs device testing)
- [x] Calendar (derived statuses), mark absent / owner day off / remove
- [x] Day detail, raise concern, resolve concern (reply required); audit rows written (viewer screen moves to P5)
- [x] Leave request / decide / cancel; leave on calendar; pgTAP 33 more tests (114 total)
- Rules as built: absences only for today or earlier; owner days off up to 60 days ahead; one leave request covers at most 61 days and cannot overlap another; approved leave replaces an absence or day off on the same day (in the helper's favour); approved leave can be cancelled by the helper only before it starts. The edit window is the current month and the previous month; P4 adds "only while the previous month is not settled" (D5).

**P4 — Salary & payments** ✅ (2026-12-20, needs device testing)
- [x] Salary summary screens (owner per helper + household total; helper per house + combined)
- [x] Record / reverse payment, payment history; advances and bonuses
- [x] Settle month, monthly statement screen, end employment + final settlement preview
- Decisions (2026-12-20): payments are per month (default: oldest month still owed); advances and bonuses included; no helper confirmation of payments; the owner taps "Settle month".
- Rules as built: the server calculates every amount (`private.salary_core`, same formula as `src/domain/salary.ts`; T-cases run in both Jest and pgTAP). Payable = expected − absences + bonuses; overpayment carries into the next month. An advance is only for the running month. A month can be settled when it has ended, earlier months are settled, nothing is under review or waiting for a leave answer, and nothing is owed. A settled month refuses any change to attendance, payments or bonuses (database triggers). Either side can end the work: the last day is from the 1st of last month up to 60 days ahead, with a preview of the final amount first.
- Deviation: no separate `ledger_entries` table. Payments and bonuses are never edited (reversed/removed instead), settled months keep a frozen snapshot, and `audit_events` records who did what.

**P5 — Notifications & polish**
- [ ] Activity centre, push (EAS + `send-push`), month-end reminder cron
- [ ] Kannada + Hindi strings, large-text option, accessibility pass
- [ ] Empty/loading/error states, Maestro smoke flows, small-Android-device testing

**P6 — Pilot:** a few real owner–helper pairs, compare amounts against hand calculations, collect feedback.

---

## 11. Sign-in (D8)

**Built (2026-12-20):** username & password, Google, Apple, invite codes, optional recovery email. Migration `20261223000001_identity_invite_codes.sql`, Edge Function `supabase/functions/password-reset`.

**To switch on before the pilot:**
- **Google:** Google Cloud OAuth client IDs (Web, Android with the app's SHA-1, iOS). Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` / `EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID` in the app, and enable the Google provider in Supabase with the Web client ID first, then the iOS and Android ones. Needs a development build (not Expo Go).
- **Apple:** Apple Developer account ($99/year). Enable Sign in with Apple for the bundle ID, enable the Apple provider in Supabase (client ID = bundle ID), set `EXPO_PUBLIC_APPLE_SIGN_IN=true`. Required by the App Store once Google sign-in is offered.
- **Reset emails:** set the function secrets `RESET_SMTP_HOST`, `RESET_SMTP_PORT`, `RESET_SMTP_USER`, `RESET_SMTP_PASS`, `RESET_SMTP_FROM` (any SMTP provider's free tier).

### Earlier phone-code options (superseded, kept for reference)

| Option | How it works | India SMS registration (DLT) | Notes |
|---|---|---|---|
| **Twilio Verify** (supported by Supabase out of the box) | Twilio sends the OTP over SMS **or WhatsApp** | Verify uses Twilio's own pre-registered templates, so no DLT paperwork of our own (confirm with Twilio) | Simplest to wire up. Price per verification, check current rates |
| **WhatsApp OTP** (Meta, through Twilio or the Supabase SMS hook) | OTP arrives on WhatsApp | Not SMS, so DLT doesn't apply | Needs Meta Business verification + an approved "authentication" template. Most helpers use WhatsApp |
| **Firebase Phone Auth** + Supabase third-party auth | Google sends the SMS; Supabase trusts Firebase tokens | Handled by Google | Cheap. But IDs aren't UUIDs (RLS uses `auth.jwt()->>'sub'`), it's a second vendor, and it needs a native module |
| **Own SMS provider** (MSG91 etc.) through the Supabase "Send SMS" hook | Our own sender ID | Needs our own DLT entity + template registration | Cheapest per SMS at scale; the most paperwork |

**Recommendation:** start with **Twilio Verify, WhatsApp first with SMS fallback**. It needs no custom code in Supabase. Revisit costs after the pilot.
