// Password reset for username accounts (no phone codes, no email sign-in).
//
// POST { "username": "lakshmi" }
// If that account saved a recovery email, a 6-digit reset code is emailed to it. The app then
// calls supabase.auth.verifyOtp({ email: '<username>@users.gharhisab.app', token, type: 'recovery' })
// and updateUser({ password }). Supabase checks the code's expiry and attempts.
//
// The answer is always { ok: true }, so nobody can find out which usernames exist or have an
// email. The service-role key is only used here, never in the app.
//
// Mail: local development sends to Mailpit (http://127.0.0.1:54324). In production set the
// secrets RESET_SMTP_HOST, RESET_SMTP_PORT, RESET_SMTP_USER, RESET_SMTP_PASS and RESET_SMTP_FROM (any SMTP provider).
import { createClient } from 'npm:@supabase/supabase-js@2';
import nodemailer from 'npm:nodemailer@6';

const AUTH_DOMAIN = 'users.gharhisab.app';
const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const SMTP_HOST = Deno.env.get('RESET_SMTP_HOST') ?? 'inbucket'; // local: the Mailpit container
const SMTP_PORT = Number(Deno.env.get('RESET_SMTP_PORT') ?? 1025);

/**
 * The mail library's own DNS lookup does not work in the Supabase Edge Runtime, so the host
 * is resolved with Deno's resolver and the library connects to the IP. TLS still checks the
 * certificate against the real host name (servername).
 */
async function createTransport() {
  let address = SMTP_HOST;
  if (!/^\d{1,3}(\.\d{1,3}){3}$/.test(SMTP_HOST)) {
    try {
      address = (await Deno.resolveDns(SMTP_HOST, 'A'))[0] ?? SMTP_HOST;
    } catch {
      address = SMTP_HOST;
    }
  }
  return nodemailer.createTransport({
    host: address,
    port: SMTP_PORT,
    secure: SMTP_PORT === 465,
    tls: { servername: SMTP_HOST },
    auth: Deno.env.get('RESET_SMTP_USER')
      ? { user: Deno.env.get('RESET_SMTP_USER'), pass: Deno.env.get('RESET_SMTP_PASS') }
      : undefined,
  });
}

const ok = () =>
  new Response(JSON.stringify({ ok: true }), { headers: { ...cors, 'Content-Type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: cors });

  let username = '';
  try {
    username = String((await req.json())?.username ?? '').trim().toLowerCase();
  } catch {
    return ok();
  }
  if (!/^[a-z0-9_.]{3,20}$/.test(username)) return ok();

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  try {
    const { data: email, error } = await admin.rpc('recovery_email_for_reset', { p_username: username });
    if (error) throw error;
    if (!email) return ok();

    const { data: link, error: linkError } = await admin.auth.admin.generateLink({
      type: 'recovery',
      email: `${username}@${AUTH_DOMAIN}`,
    });
    if (linkError) throw linkError;
    const code = link.properties?.email_otp;
    if (!code) throw new Error('no reset code returned');

    const transport = await createTransport();
    await transport.sendMail({
      from: Deno.env.get('RESET_SMTP_FROM') ?? 'GharHisab <no-reply@gharhisab.app>',
      to: email,
      subject: 'Your GharHisab password reset code',
      text:
        `Your code to reset the GharHisab password for "${username}" is ${code}.\n\n` +
        'It works for one hour. If you did not ask for this, you can ignore this email.',
    });
  } catch (e) {
    // Logged for us; the caller still gets the same answer.
    console.error('password-reset failed', e instanceof Error ? e.message : e);
  }
  return ok();
});
