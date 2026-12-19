# Domestic Help Management App — Product & Build Reference

> Working product name: **GharHisab** (placeholder; naming can change)  
> Purpose: A simple, trustworthy mobile app that helps households and domestic helpers manage work agreements, attendance exceptions, leave, monthly earnings and payments.

---

## 1. Product vision

Build one mobile app with two role-based experiences:

- **Owner:** manages the household's helper relationship(s), agreements, attendance exceptions, leave, salary and payments.
- **Helper:** sees every house they work at, each individual agreement and earnings, plus a combined overview across all active houses.

The app should replace informal month-end calculations and confusion with a clear shared record.

### Product principles

1. **Simple before powerful.** A first-time user should understand the main screen within seconds.
2. **No daily admin for normal attendance.** Assume the helper worked on scheduled days. Record exceptions only.
3. **One helper, one account.** A helper can connect to several owners/houses using one verified phone number.
4. **Independent relationships.** Every owner-helper engagement has its own agreement, attendance, leave, salary ledger and payment history.
5. **Shared facts, role-specific views.** Owner and helper see the same agreed records, presented in ways relevant to each role.
6. **Transparent calculations.** Explain how each amount was calculated. Never silently change a past record.
7. **Respectful and non-surveillant.** No continuous GPS tracking or intrusive check-ins.
8. **Mobile-first and accessible.** Large tap targets, readable text, clear language, low cognitive load and support for local languages.

---

## 2. User roles and relationship model

### Owner

- Has one account.
- Can create/manage one or more household profiles if needed later.
- Can employ multiple helpers.
- Can create an agreement with each helper.
- Can record an absence, respond to leave requests, resolve concerns and record payments.
- Can only access their own employment relationships.

### Helper

- Has one account, identified by a verified phone number.
- Can work for multiple owners/households.
- Sees each active house separately.
- Sees combined expected/earned/received amounts across houses.
- Can request leave and raise a concern about an attendance record.
- Can leave/end one employment relationship without affecting other houses.

### Core relationship

Do **not** model a helper as belonging to one owner.

Create an `employment` (or `engagement`) record joining one owner and one helper. Every employment has its own agreement and records.

Example:

| Employment | Owner | Helper | Monthly agreed salary |
|---|---|---|---:|
| EMP-001 | Rahul | Lakshmi | ₹5,000 |
| EMP-002 | Priya | Lakshmi | ₹3,000 |
| EMP-003 | Amit | Lakshmi | ₹4,000 |
| EMP-004 | Sneha | Lakshmi | ₹2,500 |

Lakshmi signs in once and sees all four. Rahul sees only EMP-001.

---

## 3. MVP scope

### Must-have for first usable release

**Account and onboarding**
- Phone-number OTP authentication.
- Role selection: Owner or Helper.
- Owner can invite a helper using their phone number.
- Helper can accept an invitation after verifying their phone number.
- Support a helper who has not installed/registered yet: create a pending invitation and let them join later.
- Prevent duplicate helper accounts for the same verified phone number.

**Employment agreement**
- Monthly salary.
- Work type (cleaning, cooking, childcare, elder care, other; allow custom text).
- Start date.
- Weekly off day(s), e.g. Sunday.
- Salary payment date / expected payment window.
- Absence deduction rule.
- Paid/unpaid leave policy.
- Agreement acknowledgement by both parties.
- Agreement changes must be versioned with an effective date.

**Attendance**
- Scheduled attendance is assumed by default; no daily check-in required.
- Owner can mark a scheduled day as absent.
- Helper is notified and can view it in history.
- Helper does not have to accept/reject every absence.
- Helper can raise a concern from the attendance history.
- A concern makes the absence disputed until resolved.
- Owner can resolve the concern and record a reason/adjustment.
- Preserve an audit trail of who created/changed/resolved each record.
- Weekly offs are not absences.
- Owner being away / not needing work does not reduce the agreed monthly salary by default.

**Leave**
- Helper can request leave for one or more dates.
- Owner can approve or reject.
- Paid/unpaid treatment follows the agreement.
- Approved leave appears in both calendars.
- Leave request and decision trigger notifications.

**Salary and payment**
- Helper sees each house's monthly agreed salary and running earnings.
- Helper sees a combined overview across active houses.
- Owner sees monthly payable amount per helper and household total.
- Separate earned, adjustments, paid and pending amounts.
- Owner can record an offline/cash/UPI payment manually.
- Payment history visible to both parties.
- Generate a monthly statement/summary.

**Notifications**
- Invitation sent/accepted.
- Absence recorded.
- Concern raised/resolved.
- Leave requested/approved/rejected.
- Agreement created/changed.
- Payment recorded.
- Month-end reminder / salary summary available.

### Later releases (not MVP blockers)

- In-app UPI payments / payment gateway.
- Automated payment reconciliation.
- Festival bonus and gifts.
- Advances and advance recovery.
- Extra work / extra visits / overtime.
- Multiple tasks at the same household with separate rates.
- Family members / co-owner access.
- Replacement or temporary helper management.
- PDF export and richer reports.
- WhatsApp sharing / reminders.
- More languages and voice assistance.
- Web dashboard for owners.

---

## 4. Salary and earnings rules

This area must be explicit in the UI and tested carefully.

### Fixed monthly salary is the default model

Example agreement:
- Monthly salary: ₹5,000.
- Weekly off: Sunday.
- Salary is guaranteed for the month if there are no unpaid absences.
- If the owner is away for 10 days, the agreed salary is still payable.
- Only agreed unpaid absences / unpaid leave reduce salary.

### Two different daily values

Avoid confusing **running monthly earnings** with the **absence deduction rate**.

1. **Absence deduction rate:** monthly salary ÷ 30.  
   For ₹5,000, this is ₹166.666… (display ₹166.67). An unpaid absence deducts this agreed amount.
2. **Monthly accrual display:** the helper's running earned amount should reach exactly the agreed monthly salary at the end of every calendar month when there are no unpaid absences. Calculate the monthly accrual proportionally across that month's calendar days, then apply any unpaid absence deductions. This avoids February/31-day-month discrepancies.

Suggested calculation:

```text
base_daily_accrual = monthly_salary / number_of_calendar_days_in_month
gross_accrued_to_date = base_daily_accrual * elapsed_calendar_days
absence_deduction_rate = monthly_salary / 30
unpaid_absence_deduction = confirmed_unpaid_absence_days * absence_deduction_rate
earned_to_date = gross_accrued_to_date - applicable_confirmed_deductions
month_end_payable = monthly_salary - total_confirmed_unpaid_absence_deductions
```

Use decimal-safe currency arithmetic (integer paise or numeric decimal), not floating-point arithmetic. Round for display; perform a month-end rounding adjustment so a no-absence month equals the agreed salary exactly.

### Example

Monthly salary ₹5,000:
- Approximate absence deduction rate: ₹166.67/day.
- No unpaid absence: month-end payable = ₹5,000.
- One confirmed unpaid absence: month-end payable = ₹4,833.33 (subject to paise rounding).
- Owner is away for 10 days: no deduction; month-end payable remains ₹5,000.
- Sunday weekly off: no deduction.
- Approved paid leave: no deduction.
- Approved unpaid leave: deduction according to the agreed rule.

### Important policy controls

At agreement setup, make clear:
- Whether leave is paid or unpaid.
- Whether public holidays are paid (default: paid unless agreement says otherwise).
- Whether an owner-requested day off / owner travelling is paid (default: yes).
- What happens when helper and owner disagree about an absence.
- How a mid-month start/end is prorated. For MVP, use a clear configurable rule and show it before agreement acceptance.

### Salary status vocabulary

Keep these separate:
- **Expected:** agreed monthly amount before adjustments.
- **Accrued / earned so far:** amount earned to date under the monthly accrual calculation, less applicable confirmed deductions.
- **Adjustments:** unpaid absence deductions, bonuses or other explicit adjustments.
- **Paid:** payments recorded.
- **Pending:** final amount owed after adjustments minus payments.

Do not call the full expected salary “earned” if the month has not ended.

---

## 5. Attendance workflow

### Default state

- For every calendar date, the system knows whether it is a scheduled workday or a weekly off.
- Normal scheduled days are assumed present.
- Weekly off days are shown as “Weekly off”, not “Absent”.
- No action or notification is needed for a normal day.

### Owner marks absence

1. Owner opens a helper's employment page or attendance calendar.
2. Owner selects a scheduled date and taps **Mark absent**.
3. Owner may optionally add a note.
4. Attendance becomes `absent_recorded` (or equivalent).
5. Helper receives a notification that an absence was recorded.
6. The absence appears in both parties' history.

The helper is not required to tap agree/disagree.

### Helper raises concern

1. Helper opens the absence entry in history.
2. Taps **Raise a concern**.
3. Adds an optional message.
4. Record status becomes `disputed`.
5. Owner is notified.
6. Both parties can settle it offline.
7. Owner records the resolution and any final adjustment, with a reason.
8. Preserve original record, concern and resolution in the audit trail.

**Financial safety rule:** a disputed absence must not become a final salary deduction until resolved. Show it as “under review” and show a provisional estimate separately if useful.

### Attendance statuses

Suggested values:
- `assumed_present`
- `weekly_off`
- `paid_leave`
- `unpaid_leave`
- `absent_recorded`
- `disputed`
- `resolved_absent`
- `resolved_present`
- `owner_day_off` (paid by default)

Do not create a row for every assumed-present day if that is unnecessarily expensive. The app can derive assumed presence from the employment schedule and create explicit records only for exceptions. If daily ledger entries are needed, generate them idempotently.

---

## 6. Leave workflow

1. Helper selects a date or date range.
2. Helper selects a reason (personal, family function, illness, other) and optional note.
3. Owner receives a notification.
4. Owner approves or rejects.
5. Helper receives the decision.
6. Approved leave appears in both calendars.
7. Salary impact follows the agreed paid/unpaid leave policy.

Avoid asking the helper to provide sensitive medical details. A broad reason category is enough.

---

## 7. Invitation and onboarding workflow

### Owner adds a helper

1. Owner taps **Add helper**.
2. Enters helper name and phone number.
3. Selects work type and creates the proposed agreement.
4. App checks whether a verified account already exists for that phone number.
5. If an account exists, send an in-app invitation.
6. If not, create a pending invitation and share an SMS/deep link (or simple invite message).
7. Helper verifies the phone number and opens the invitation.
8. Helper reviews the owner, household, work type, salary, weekly off and leave/deduction rules.
9. Helper accepts or declines.
10. On acceptance, activate the employment and show it in both dashboards.

### Security and privacy

- Do not link an account only because a phone number was typed.
- Require OTP verification and explicit helper acceptance.
- Invitation tokens must be random, single-use or safely reusable only within a limited expiry, and stored securely (prefer token hashes).
- Do not reveal whether a phone number is registered to an unauthorised user.
- A helper's other employers and their details must never be visible to a new owner.

### Ending an employment

- Owner or helper can initiate ending the relationship.
- Capture an end date and final settlement.
- Keep historical records accessible to the two parties according to the product's retention policy.
- Ending one employment must not affect the helper's other active employments.

---

## 8. Screen map

### Shared screens

- Splash / welcome.
- Phone number entry.
- OTP verification.
- Role selection (only when account role is not already established).
- Notification permissions explanation.
- Profile and language settings.

### Owner screens

1. **Owner Home**
   - Current month.
   - Total expected / payable amount.
   - Helpers list.
   - Today's exceptions / pending leave / concerns.
   - Quick action: Add helper.
2. **Add Helper**
   - Name, phone, work type.
3. **Create Agreement**
   - Salary, weekly off, start date, leave and deduction rules, payment date.
4. **Helper Details**
   - Agreement summary, month-to-date salary, attendance and payment status.
5. **Attendance Calendar**
   - Clear status colours/labels.
   - Select date → mark absent.
6. **Absence Detail**
   - Recorded by, timestamp, helper concern, resolution.
7. **Leave Requests**
   - Pending, approved and rejected.
8. **Salary Summary**
   - Expected, accrued, deductions, paid, pending.
9. **Record Payment**
   - Amount, date, method (cash / UPI / bank / other), optional reference.
10. **Payment History**
11. **Agreement History / Edit Agreement**
12. **Settings / Profile**

### Helper screens

1. **Helper Home**
   - Combined expected monthly income.
   - Earned so far.
   - Paid and pending overview.
   - List of active houses.
   - Pending concerns / leave updates.
2. **House Details**
   - Owner, work type, agreed salary, weekly off.
   - This house's earnings and attendance.
3. **Attendance History**
   - Per-house calendar and records.
   - Raise concern action on absence.
4. **Request Leave**
5. **Leave History**
6. **Payment History**
7. **Agreement Details**
8. **Settings / Profile**

### Navigation suggestion

- Owner bottom navigation: **Home · Helpers · Activity · Profile**
- Helper bottom navigation: **Home · My Houses · Activity · Profile**

Keep the number of top-level tabs low. Put detailed screens under the relevant house/helper.

---

## 9. UI / UX design direction

The app must feel clean, calm, minimal and consistent—not like enterprise HR/payroll software.

### Visual direction

- Modern, friendly, trustworthy.
- Light theme first.
- Warm off-white / very light neutral background.
- Dark charcoal text.
- One restrained primary accent (e.g. deep green or teal).
- Use semantic colours sparingly:
  - Green: present, paid, success.
  - Amber: pending, under review.
  - Red: absent, rejected, overdue.
  - Neutral grey: weekly off, inactive, secondary information.
- Avoid gradients, excessive shadows, decorative illustrations and too many coloured cards.
- Use simple line icons consistently.
- Use cards only where they group meaningful information.
- Prefer whitespace and clear hierarchy over borders everywhere.

### Typography and spacing

- Use one type family with a clear scale.
- Large numbers for money; labels should explain what each number means.
- Body text must be comfortably readable.
- Use a consistent spacing scale (e.g. 4 / 8 / 12 / 16 / 24 / 32).
- Minimum touch target around 44–48 dp.
- Use consistent corner radius and button heights.
- Do not cram multiple metrics into one screen.

### Interaction

- One obvious primary action per screen.
- Plain language: “Mark absent”, “Request leave”, “Raise a concern”, “Record payment”.
- Avoid accounting jargon.
- Confirm consequential actions and show undo/correction where appropriate.
- Always show the house/owner context when an action affects a particular employment.
- Use clear empty states that tell users what to do next.
- Support smaller Android devices and variable font sizes.
- Avoid relying on colour alone; pair colour with text/icon.

### Language

Initial launch recommendation:
- English.
- Kannada.
- Hindi.

Design all text for localisation from the beginning. Avoid hard-coded strings in components. Use short, simple sentences. Consider a helper-friendly language switch and optional larger text.

### Component patterns

Build a small reusable design system:
- `AppHeader`
- `BottomNavigation`
- `PrimaryButton`
- `SecondaryButton`
- `MoneySummary`
- `StatusPill`
- `HouseCard`
- `HelperCard`
- `AgreementSummary`
- `AttendanceCalendar`
- `AttendanceRow`
- `LeaveRequestCard`
- `NotificationItem`
- `EmptyState`
- `ConfirmActionSheet`

Reuse components and spacing rules across owner/helper screens.

---

## 10. Technical architecture

### Suggested stack

- **Mobile:** React Native + Expo + TypeScript.
- **Backend/database:** Supabase (PostgreSQL).
- **Authentication:** Supabase phone OTP (confirm provider and SMS cost/availability before production).
- **Database security:** PostgreSQL Row Level Security (RLS).
- **Notifications:** Expo Push Notifications with a server-side notification function/worker.
- **File storage:** Supabase Storage only if/when profile images or statement exports are needed.
- **Payments:** Manual payment recording in MVP; UPI/payment provider integration later.

No separate always-on custom backend server is required for the first MVP. Use Supabase Edge Functions for trusted operations such as invitation processing, notification dispatch and salary calculations where appropriate.

### Architecture principles

- TypeScript strict mode.
- Feature-based folder structure.
- Keep UI components separate from business logic.
- Centralise salary calculation logic and test it independently.
- Use database transactions for operations that change employment, attendance, ledger or payment state.
- Use server-side validation; never trust client-only salary calculations.
- Use RLS policies for every table containing private data.
- Store timestamps in UTC and render in the user's local timezone.
- Use a stable currency representation (integer paise or PostgreSQL `numeric`).
- Make scheduled jobs and ledger generation idempotent.
- Never store OTPs or raw invitation secrets in application tables/logs.

### Suggested project structure

```text
src/
  app/
    (auth)/
    (owner)/
    (helper)/
  components/
    ui/
    shared/
  features/
    auth/
    onboarding/
    invitations/
    employment/
    agreements/
    attendance/
    leave/
    salary/
    payments/
    notifications/
  lib/
    supabase/
    validation/
    dates/
    currency/
  hooks/
  i18n/
  theme/
  types/
  utils/

supabase/
  migrations/
  functions/
    create-invitation/
    accept-invitation/
    send-notification/
    resolve-attendance/
    close-month/
```

---

## 11. Suggested database model

Use UUID primary keys, foreign keys, created/updated timestamps and appropriate indexes.

### `profiles`
- `id` UUID, PK, references auth user.
- `full_name`
- `phone`
- `preferred_language`
- `created_at`
- `updated_at`

A profile can participate as an owner in one employment and as a helper in another if the product allows it. Do not make a single global role field the only source of access. Access is determined by the employment relationship.

### `households`
- `id`
- `owner_id`
- `name` (e.g. Home)
- `address_label` (optional; avoid requiring a precise address)
- `created_at`

For MVP, an owner can have one default household, but keep the model extensible.

### `employments`
- `id`
- `household_id`
- `owner_id`
- `helper_id` (nullable until invitation accepted, if needed)
- `helper_phone`
- `work_type`
- `start_date`
- `end_date` (nullable)
- `status`: `invited`, `active`, `ended`, `declined`
- `created_at`
- `updated_at`

### `agreements`
Versioned agreement records:
- `id`
- `employment_id`
- `monthly_salary` (numeric / paise-safe)
- `weekly_off_days` (array or normalised child table)
- `leave_policy`: paid/unpaid configuration
- `absence_deduction_rate` (can be derived as salary / 30; store agreed rule/version if needed)
- `owner_day_off_paid` (default true)
- `public_holiday_policy`
- `payment_due_day` / payment description
- `effective_from`
- `effective_to`
- `owner_acknowledged_at`
- `helper_acknowledged_at`
- `created_at`

Never overwrite an old agreement when salary changes. Create a new version with a new effective date.

### `invitations`
- `id`
- `employment_id`
- `owner_id`
- `phone`
- `token_hash`
- `status`: `pending`, `accepted`, `declined`, `expired`, `cancelled`
- `expires_at`
- `accepted_by`
- `created_at`

### `attendance_exceptions`
Only store explicit exceptions; assumed presence can be derived from the schedule.
- `id`
- `employment_id`
- `work_date`
- `status`: `absent_recorded`, `paid_leave`, `unpaid_leave`, `owner_day_off`, `resolved_present`, `resolved_absent`
- `marked_by`
- `note`
- `resolved_by`
- `resolved_at`
- `resolution_note`
- `created_at`
- `updated_at`

Unique constraint: one effective attendance exception per employment/date, with an audit history for changes.

### `attendance_concerns`
- `id`
- `attendance_exception_id`
- `raised_by`
- `message`
- `status`: `open`, `resolved`
- `resolution_note`
- `resolved_by`
- `resolved_at`
- `created_at`

### `leave_requests`
- `id`
- `employment_id`
- `requested_by`
- `start_date`
- `end_date`
- `reason_category`
- `note` (optional)
- `status`: `pending`, `approved`, `rejected`, `cancelled`
- `decision_by`
- `decision_at`
- `decision_note`
- `created_at`

### `salary_ledger_entries`
Append-only financial ledger:
- `id`
- `employment_id`
- `period` (month)
- `entry_date`
- `entry_type`: `accrual`, `absence_deduction`, `bonus`, `advance`, `payment`, `adjustment`, `rounding`
- `amount`
- `description`
- `source_type`
- `source_id`
- `created_by`
- `created_at`

Prefer immutable entries with reversal/correction entries instead of editing historical financial entries.

### `payments`
- `id`
- `employment_id`
- `amount`
- `paid_on`
- `method`: `cash`, `upi`, `bank_transfer`, `other`
- `reference` (optional)
- `status`: `recorded`, `cancelled`, `reversed`
- `recorded_by`
- `created_at`

### `notifications`
- `id`
- `recipient_user_id`
- `type`
- `title`
- `body`
- `related_entity_type`
- `related_entity_id`
- `read_at`
- `created_at`

### `audit_events`
- `id`
- `employment_id`
- `actor_user_id`
- `entity_type`
- `entity_id`
- `action`
- `before_data` / `after_data` (JSONB, minimise sensitive data)
- `created_at`

---

## 12. Permissions and RLS rules

These are non-negotiable.

- Owner can read/write only employments where `owner_id = auth.uid()`.
- Helper can read their own employments where `helper_id = auth.uid()`.
- Owner can read helper profile fields necessary for their employment, not the helper's other employers or earnings.
- Helper can see all of their own employments and combined totals.
- Attendance, agreements, leave, ledger and payments are accessible only to the owner/helper participants in that employment.
- Only the owner can create an absence record (unless a later feature explicitly permits otherwise).
- Helper can create a concern for an absence in their employment.
- Helper can create leave requests; owner can decide.
- Both parties can view the final agreement; changes require the agreed acknowledgement flow.
- Trusted server functions must validate actor permissions before changing financial or employment data.
- Test RLS with at least two owners and one helper to ensure cross-house data never leaks.

---

## 13. Salary calculation service

Implement one shared, tested domain service. Do not duplicate calculations in owner and helper UI.

Inputs:
- Agreement version.
- Month.
- Employment start/end date.
- Attendance exceptions and resolved concerns.
- Approved leave records.
- Explicit adjustments.

Outputs:
- Agreed monthly salary.
- Gross accrued to date.
- Confirmed unpaid absence deductions.
- Disputed/provisional deductions (display separately; do not finalise).
- Other adjustments.
- Paid amount.
- Pending amount.
- Explanation of each calculation.

### Calculation requirements

- Full month with no unpaid absence always equals agreed salary.
- Owner travel / owner-requested day off is paid by default.
- Weekly off does not create an absence deduction.
- Paid leave does not create a deduction.
- Unpaid absence deduction uses agreed monthly salary ÷ 30.
- Disputed absence is not deducted from final payable until resolved.
- Payments reduce pending balance but do not change earned salary.
- Mid-month join/end and salary changes use explicit effective-date proration.
- Month close is idempotent; running it twice must not duplicate entries.
- All calculations use paise-safe arithmetic and documented rounding.

Create unit tests for:
- 28/29-day February.
- 30-day month.
- 31-day month.
- No absences.
- One or multiple unpaid absences.
- Sunday weekly off.
- Paid/unpaid leave.
- Owner away.
- Disputed absence then resolved present.
- Disputed absence then resolved absent.
- Mid-month start/end.
- Salary change mid-month.
- Partial payment and overpayment handling.

---

## 14. Notifications

Notifications should be useful, not noisy.

| Event | Owner receives | Helper receives |
|---|---|---|
| Invitation created | Confirmation | Invitation |
| Invitation accepted | Confirmation | Confirmation |
| Absence recorded | Confirmation | Alert |
| Concern raised | Alert | Confirmation |
| Concern resolved | Confirmation | Resolution |
| Leave requested | Alert | Confirmation |
| Leave approved/rejected | Confirmation | Decision |
| Agreement changed | Alert | Alert |
| Payment recorded | Confirmation | Payment confirmation |
| Month-end summary | Summary available | Summary available |

- In-app notification centre is the source of truth.
- Push notifications are a convenience; app state must remain correct if push is disabled.
- Avoid sending notifications for every assumed-present day.
- Do not include sensitive financial details on a locked-screen push unless user settings permit it.

---

## 15. Payments

### MVP
- Owner records that payment was made offline.
- Select amount, date and method (cash, UPI, bank transfer, other).
- Optional transaction/reference note.
- Helper receives notification and can see the record.
- Both can see payment history.
- Do not imply that the app has transferred money when it has only recorded an offline payment.

### Later UPI integration
- Research a compliant payment provider and India-specific requirements before implementation.
- Use a provider-supported payment flow and verified webhooks.
- Never store UPI PINs or payment credentials.
- Reconcile provider transaction status server-side.
- Show clear pending/success/failed states.

---

## 16. Delivery plan

Build in small, testable phases.

### Phase 0 — Product foundation
- Confirm product rules.
- Finalise screen flows and wireframes.
- Set up Expo + TypeScript project.
- Establish design tokens and reusable components.
- Create Supabase project and migration workflow.

### Phase 1 — Authentication and relationships
- OTP login.
- Profiles.
- Owner/helper onboarding.
- Create invitation.
- Accept/decline invitation.
- Employment relationship.
- RLS and security tests.

### Phase 2 — Agreements
- Agreement creation and review.
- Acknowledgement by both users.
- Versioned salary changes.
- Weekly-off and leave policy configuration.

### Phase 3 — Attendance and leave
- Calendar.
- Derived assumed attendance.
- Owner marks absence.
- Helper sees notification/history.
- Helper raises concern.
- Owner resolves concern.
- Leave request and decision.

### Phase 4 — Salary and payments
- Salary calculation service.
- Running earnings.
- Per-house and combined helper summaries.
- Owner payable summaries.
- Manual payment recording.
- Payment history and monthly statement.

### Phase 5 — Notifications and polish
- In-app notifications.
- Push notifications.
- Localisation.
- Accessibility review.
- Empty/loading/error states.
- Device testing.

### Phase 6 — Pilot
- Test with a small number of real owner-helper pairs.
- Validate onboarding with helpers who have and do not have smartphones.
- Observe whether the attendance/concern flow is understandable.
- Check calculation accuracy against manually agreed examples.
- Fix friction before adding UPI or premium plans.

---

## 17. Definition of done for MVP

The MVP is ready for a pilot when:

- An owner can invite a helper by phone number.
- A helper can accept the invitation and use one account across multiple houses.
- Each owner sees only their own employment relationship.
- A helper can see individual house details and combined totals.
- Both parties can review an agreed salary and schedule.
- Normal attendance is assumed without daily check-in.
- Owner can mark an absence and helper is notified.
- Helper can raise a concern without being forced to respond to every absence.
- Disputed absence does not become a final deduction until resolved.
- Helper can request leave and owner can approve/reject it.
- Full monthly salary is payable when there are no unpaid absences, including when the owner is away.
- Confirmed unpaid absences use the agreed deduction rule.
- Payments can be recorded and both parties can see payment history.
- Financial calculations pass the required unit tests.
- RLS tests prove that one owner cannot access another owner's employment data.
- UI is consistent, minimal, readable and usable on common Android devices.

---

## 18. Instructions for the AI coding agent

Treat this document as the product source of truth.

### Working method

1. Do not build the entire app in one pass.
2. Start by proposing the architecture, screen map, database schema and implementation milestones.
3. Identify ambiguities before coding. Do not silently invent business rules.
4. Build one vertical slice at a time: UI + validation + database + permissions + tests.
5. Keep the UI minimal and consistent with the design direction in this document.
6. Use realistic sample data for previews, but clearly separate mock data from production data.
7. Do not hardcode salary calculations in components.
8. Do not use client-side checks as a substitute for RLS or server-side validation.
9. Write database migrations; do not make undocumented manual schema changes.
10. Add tests for salary, permissions, invitations and attendance state transitions.
11. Never expose service-role keys or secrets in the mobile app.
12. Ask before changing a product rule in this document.

### First task for the agent

Before implementing features, produce:
- A proposed Expo project structure.
- A screen-by-screen navigation map for owner and helper.
- A Supabase ERD and SQL migration plan.
- RLS policy plan and threat checklist.
- Salary calculation specification with test cases.
- A small design system proposal (colours, typography, spacing, buttons, cards, status labels).
- A phased implementation checklist.

Then wait for approval before generating the full implementation.

---

## 19. Open decisions to confirm before production

These are deliberately not silently assumed:

- Exact mid-month joining and leaving proration.
- Whether public holidays are paid (suggested default: yes).
- Whether an owner can have multiple household addresses.
- Whether a helper can work for the same owner at multiple locations.
- How an owner/helper relationship is ended and how final settlement is confirmed.
- Whether an absence can be marked after a cutoff date and who can edit it.
- Whether helpers without smartphones need an SMS/assisted workflow.
- Data retention and deletion policy.
- Final product name, logo and brand palette.
- Production OTP/SMS provider and notification costs.

**Keep the first release focused:** one owner-helper employment agreement, simple attendance exceptions, leave, transparent monthly earnings and manually recorded payments. Add complexity only when real pilot users need it.
