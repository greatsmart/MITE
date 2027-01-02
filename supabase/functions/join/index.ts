// Creates a customer account that can sign in straight away.
// The store has no email sender yet, so a confirmation email can't be required.
// Once codes by email are on (see README), the site stops calling this.
import { isLeaked } from './leaked.ts';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: Record<string, unknown>) =>
  Response.json(body, { status, headers });

const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
const secret = (secretKeys && JSON.parse(secretKeys).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

/** Calls this project's own API with the secret key, which never leaves the server. */
function admin(path: string, body: unknown) {
  const auth: Record<string, string> = { apikey: secret };
  if (!secret.startsWith('sb_')) auth.Authorization = `Bearer ${secret}`;
  return fetch(Deno.env.get('SUPABASE_URL') + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...auth },
    body: JSON.stringify(body),
  });
}

async function hash(text: string) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return reply(405, { error: 'METHOD' });

  const body = await req.json().catch(() => null);
  const email = String(body?.email ?? '').trim().toLowerCase();
  const password = String(body?.password ?? '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return reply(400, { error: 'EMAIL' });
  if (password.length < 8 || password.length > 72) return reply(400, { error: 'PASSWORD' });
  // Nothing is kept about someone who isn't old enough to join.
  if (body?.adult !== true) return reply(400, { error: 'AGE' });
  if (await isLeaked(password, email)) return reply(400, { error: 'LEAKED' });

  // The first x-forwarded-for entry can be made up by the sender; Cloudflare sets its own header.
  const ip = req.headers.get('cf-connecting-ip') ?? req.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'unknown';
  const limit = await admin('/rest/v1/rpc/join_allowed', { p_ip_hash: await hash(ip) });
  if (!limit.ok) {
    console.error('join_allowed', limit.status, await limit.text());
    return reply(500, { error: 'FAILED' });
  }
  if ((await limit.json()) !== true) return reply(429, { error: 'TOO_MANY' });

  const created = await admin('/auth/v1/admin/users', { email, password, email_confirm: true });
  if (!created.ok) {
    const problem = await created.json().catch(() => ({}));
    if (problem.error_code === 'email_exists') return reply(409, { error: 'EXISTS' });
    if (problem.error_code === 'weak_password') return reply(400, { error: 'PASSWORD' });
    const taken = await admin('/rest/v1/rpc/email_taken', { p_email: email });
    if (taken.ok && (await taken.json()) === true) return reply(409, { error: 'EXISTS' });
    console.error('create user', created.status, problem.error_code, problem.msg);
    return reply(500, { error: 'FAILED' });
  }
  return reply(200, { ok: true });
});
