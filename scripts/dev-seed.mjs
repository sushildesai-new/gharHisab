// Local development only: creates two test users already connected, using the app's own
// sign-in and database functions (no shortcuts around the access rules).
//
//   npm run db:fresh     # wipe the local database, then run this
//
// Owner  : username asha     password test1234
// Helper : username lakshmi  password test1234
// Lakshmi cooks for Asha at ₹5,000/month, Sunday off, pay by the 5th, from the 1st of LAST month,
// so there is a finished month to pay and settle. Lakshmi joined with Asha's invite code.
// Create any other account in the app to try the invite flow from scratch.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('../.env.local', import.meta.url), 'utf8')
    .split('\n')
    .filter((l) => l.includes('='))
    .map((l) => [l.slice(0, l.indexOf('=')).trim(), l.slice(l.indexOf('=') + 1).trim()]),
);
const url = env.EXPO_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(url)) throw new Error(`Refusing to seed a non-local database: ${url}`);

const PASSWORD = 'test1234';

async function signUp(username, fullName, phone, view) {
  const sb = createClient(url, env.EXPO_PUBLIC_SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const r = await sb.auth.signUp({
    email: `${username}@users.gharhisab.app`,
    password: PASSWORD,
    options: { data: { username } },
  });
  if (r.error) throw r.error;
  const p = await sb
    .from('profiles')
    .update({ full_name: fullName, phone, default_view: view })
    .eq('id', r.data.user.id);
  if (p.error) throw p.error;
  return sb;
}

const today = new Date(Date.now() + 330 * 60_000).toISOString().slice(0, 10); // India date
const lastMonth = new Date(`${today.slice(0, 8)}01T00:00:00Z`);
lastMonth.setUTCMonth(lastMonth.getUTCMonth() - 1);
const startDate = lastMonth.toISOString().slice(0, 10);
const owner = await signUp('asha', 'Asha', '+919000000001', 'owner');
const helper = await signUp('lakshmi', 'Lakshmi', '+919000000003', 'helper');

const created = await owner.rpc('create_employment_with_invite', {
  p_helper_name: 'Lakshmi',
  p_helper_phone: '+919000000003',
  p_work_type: 'cooking',
  p_work_type_other: '',
  p_start_date: startDate,
  p_monthly_salary_paise: 500000,
  p_weekly_off_days: [0],
  p_payment_due_day: 5,
});
if (created.error) throw created.error;

const accepted = await helper.rpc('respond_invitation', { p_code: created.data.code, p_accept: true });
if (accepted.error) throw accepted.error;
if (!accepted.data) throw new Error('invite code was not accepted');

console.log(`Seeded: asha (owner) employs lakshmi (helper) from ${startDate}. Password for both: ${PASSWORD}`);
