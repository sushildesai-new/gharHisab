# GharHisab — Manual test steps (P1–P4)

Use this to check everything built so far on a phone against the local database.
The expected amounts assume the database was reset on **20 December 2026** (see "Dates" below).

## Setup

1. Make sure the local Supabase stack is running.
2. Reset and seed the database: `npm run db:fresh`.
   - This wipes all local data.
   - It creates **Asha** (owner) and **Lakshmi** (helper). Lakshmi has cooked for Asha since the **1st of last month**, at ₹5,000/month, Sunday off, paid by the 5th.
3. Start the app (`npx expo start`) and reload it on the phone (shake → Reload). If an old login is saved, the app signs out by itself and shows the welcome screen.

| | Name | Phone | Code |
|---|---|---|---|
| Owner | Asha | 90000 00001 | 123456 |
| Helper | Lakshmi | 90000 00003 | 123456 |
| New user (invite test) | you choose | 90000 00002 | 123456 |

- Switch users with **Profile → Sign out**.
- **Dates:** the steps say "November" for last month and "December" for this month. On another date, use the matching months. The amounts change with the number of days in each month and with today's date.

---

## 1. Sign-in and invitation (P1)

1. Sign in as **Asha** → **Add helper**.
   - Name Meena, phone 90000 00002, Cleaning, start today.
   - ₹3,000 a month, Sunday off, pay by the 7th.
   - Send the invitation.
   - ✅ Meena's row shows **Invited**.
2. Sign out. Sign in with **90000 00002**, enter the name **Meena**, choose **Helper**, open the invitation → **Accept**.
3. Back as Asha:
   - ✅ Meena is active.
   - ✅ **Activity** shows "Meena accepted your invitation".

## 2. Attendance in November, the month you will settle (P3)

1. As **Asha**: Lakshmi → **Open calendar** → arrow back to **November** → tap **Mon 2 Nov** → **Mark absent**.
   - ✅ The sheet says one day (₹166.67) is taken off.
2. Tap **Sun 1 Nov**.
   - ✅ It is a weekly off, so there is no "Mark absent".
3. Sign in as **Lakshmi** → **Activity** → tap "You were marked absent on 2 Nov".
   - ✅ The November calendar opens on that day.
   - Tap **This is wrong — raise a concern**, write a message, send.
4. As **Asha**:
   - ✅ Lakshmi's row on Home shows **1 to answer**.
   - Activity → tap the concern → **Answer concern** → write a reply → **Keep as absent**.

## 3. Attendance and leave in December (P3)

1. As **Asha**: on Lakshmi's page:
   - Tap **Mark today absent** to see the sheet, then go back without saving.
   - Tap a future workday → **Not needed today (paid)**.
   - ✅ The day turns grey with a plane icon.
2. As **Lakshmi**: on Asha's page → **Ask for leave** → tap **Sat 26 Dec**, then **Mon 28 Dec**.
   - ✅ The screen shows **2 working days** (the Sunday does not count).
   - Choose **Family** and send.
3. As **Asha**: on Lakshmi's page, under **Leave** → **Approve**.
   - ✅ The calendar shows 26 and 28 as leave, and Sunday 27 as a weekly off.

## 4. Salary: November (P4)

1. As **Asha**: Lakshmi → **See the full month** → arrow back to **November**.
   - ✅ Total for the month: **₹4,833.33** (₹5,000 minus one absent day).
   - ✅ "How this was worked out" shows ₹5,000 ÷ 30 days and "Absent on 2 Nov".
2. **Add bonus**: ₹500, for "Diwali".
   - ✅ The total becomes **₹5,333.33**.
3. **Record payment**.
   - ✅ November is picked first (the oldest month still owed).
   - Change the amount to **5000**, choose UPI, save.
   - ✅ Still to pay: **₹333.33**.
   - ✅ There is no **Settle month** yet.
4. Record ₹1,000 by mistake. Tap that payment → **Reverse payment**, giving a reason.
   - ✅ It stays in the list, crossed out, and no longer counts.
5. Record the remaining **₹333.33**.
   - ✅ **Paid in full**, and **Settle month** appears.
   - Settle it.
6. Open the calendar on November and try to mark another day absent.
   - ✅ "That month is settled and can no longer be changed."
7. Sign in as **Lakshmi** and open the November statement.
   - ✅ Same numbers, payments, bonus and **Settled**.
   - ✅ Her Activity lists each step.

## 5. Salary: December (P4)

1. As **Asha**: **Record payment** for December, ₹2,000, tick **This is an advance**.
2. **Asha's Home**:
   - ✅ "Still to pay for December" is **₹3,000** for Lakshmi plus Meena's prorated amount.
3. **Lakshmi's Home**:
   - ✅ Earned so far: **₹3,225.81** (20 of 31 days of ₹5,000).
   - ✅ Paid to you: ₹2,000.
   - ✅ Still to come: ₹3,000.
4. On December's statement:
   - ✅ **Settle month** is not shown; the note says the month can be settled after it ends.

## 6. Changing terms (P2)

1. As **Asha**: on Lakshmi's page → **Change terms** → ₹5,500, starting 1 Jan → send.
2. As **Lakshmi**: tap the banner on Home → **Accept new terms**.
   - ✅ Her row shows "₹5,500 / month from 1 Jan".
   - ✅ December's numbers do not change.

## 7. Ending work (P4, using Meena)

1. As **Asha**: Meena → **End this work arrangement** → choose **Today**.
   - ✅ The preview shows the paid days and the final amount.
   - ✅ The preview changes if you pick **End of month**.
2. Confirm.
   - ✅ Meena shows as ended.
   - ✅ Meena (90000 00002) gets a notification.

---

## Throughout

- **Notifications:** tapping a notification opens the right screen (a day on the calendar, the salary month, the terms to review).
- **Same numbers:** any number that differs between Asha's and Lakshmi's phones is a bug.
- **Updates:** switching tabs or reopening the app shows the other person's changes without pulling to refresh.

## Reporting a problem

Note the step number, what you expected and what you saw. A screenshot helps.

To start again from a clean state: `npm run db:fresh`.
