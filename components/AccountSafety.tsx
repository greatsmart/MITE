'use client';
import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { signOut } from '@/app/actions';
import { browserDb } from '@/lib/supabase-browser';
import { isLeaked } from '@/supabase/functions/join/leaked';

type Said = { ok: boolean; text: string } | null;
const FAILED = 'That didn’t work. Try again in a moment.';
const WRONG = (status?: number) => (status === 400 ? 'Your current password isn’t right.' : status === 429 ? 'Too many tries. Wait a few minutes.' : FAILED);

export function AccountSafety({ email, owner, passwords, keptChats }: { email: string; owner: boolean; passwords: boolean; keptChats: boolean }) {
  return (
    <div>
      {passwords && <details className="fold"><summary>Change your password</summary><div>
        <SafetyForm label="Change password" run={async (form) => {
          const old = String(form.get('current')), fresh = String(form.get('fresh'));
          if (fresh === old) return { ok: false, text: 'The new password is the same as the old one.' };
          if (await isLeaked(fresh, email)) return { ok: false, text: 'That password is one that thieves already try. Choose another, such as three words that don’t go together.' };
          // Checked on a side client, so an owner keeps their two-step sign-in.
          const side = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, { auth: { persistSession: false, autoRefreshToken: false, storageKey: 'check' } });
          const check = await side.auth.signInWithPassword({ email, password: old });
          if (check.error) return { ok: false, text: WRONG(check.error.status) };
          const { auth } = browserDb();
          const { error } = await auth.updateUser({ password: fresh, current_password: old });
          if (error) {
            await side.auth.signOut({ scope: 'local' });
            return { ok: false, text: error.code === 'insufficient_aal' ? 'Open the owner area with your six-digit code first, then come back here.' : FAILED };
          }
          const rest = await auth.signOut({ scope: 'others' });
          return rest.error ? { ok: false, text: 'Your password is changed, but other devices may still be signed in. Press “Sign out everywhere” below.' } : { ok: true, text: 'Password changed. Every other device is signed out.' };
        }}>
          <div className="field"><label htmlFor="current">Current password</label><input id="current" name="current" type="password" autoComplete="current-password" required maxLength={72} /></div>
          <div className="field"><label htmlFor="fresh">New password</label><input id="fresh" name="fresh" type="password" autoComplete="new-password" required minLength={8} maxLength={72} /><small>At least 8 characters.</small></div>
        </SafetyForm>
      </div></details>}

      <details className="fold"><summary>Sign out everywhere</summary><div>
        <p style={{ marginBottom: 16 }}>Use this if you lost a phone or used someone else’s. It ends your sign-in on every device, this one too.</p>
        <form action={signOut}><input type="hidden" name="everywhere" value="1" /><button className="button plain">Sign out everywhere</button></form>
      </div></details>

      <details className="fold"><summary>Delete your account</summary><div>
        {owner ? <p>This account manages the store, so it can’t be deleted here.</p> : (
          <>
            <p>This deletes your email, password and saved addresses for good, and cancels any order you haven’t paid for. Past orders stay in our sales records without your name, phone number or street.</p>
            {keptChats && <p>Chats with Navon kept for training are stored under a code. To have them deleted too, message us on WhatsApp before you delete the account.</p>}
            <SafetyForm label="Delete my account" run={async (form) => {
              const db = browserDb();
              if (passwords) {
                const { error } = await db.auth.signInWithPassword({ email, password: String(form.get('password')) });
                if (error) return { ok: false, text: WRONG(error.status) };
              }
              const { error } = await db.rpc('delete_my_account');
              if (error?.message === 'OPEN_ORDER') return { ok: false, text: 'You have an order that’s paid for and still on its way. You can delete the account once it arrives, or message us on WhatsApp.' };
              if (error?.message === 'SIGN_IN_AGAIN') return { ok: false, text: 'To make sure it’s you, sign out, sign in again, and then delete the account.' };
              if (error) return { ok: false, text: FAILED };
              await signOut();
              return { ok: true, text: 'Your account is deleted.' };
            }}>
              {passwords && <div className="field"><label htmlFor="leave-password">Your password</label><input id="leave-password" name="password" type="password" autoComplete="current-password" required maxLength={72} /></div>}
              <label className="check"><input type="checkbox" required /><span>I understand this can’t be undone</span></label>
            </SafetyForm>
          </>
        )}
      </div></details>
    </div>
  );
}

function SafetyForm({ label, run, children }: { label: string; run: (form: FormData) => Promise<Said>; children: React.ReactNode }) {
  const [said, setSaid] = useState<Said>(null);
  const [busy, setBusy] = useState(false);
  return (
    <form className="form" style={{ maxWidth: 440, marginTop: 16 }} onSubmit={async (e) => {
      e.preventDefault();
      const el = e.currentTarget;
      setBusy(true);
      setSaid(null);
      const result = await run(new FormData(el)).catch(() => ({ ok: false, text: FAILED }));
      setBusy(false);
      setSaid(result);
      if (result?.ok) el.reset();
    }}>
      {children}
      <div aria-live="polite">{said && <p className={said.ok ? 'message' : 'message error'}>{said.text}</p>}</div>
      <div><button className="button plain" disabled={busy}>{busy ? 'One moment…' : label}</button></div>
    </form>
  );
}
