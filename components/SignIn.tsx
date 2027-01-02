'use client';
import Link from 'next/link';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase-browser';

type Mode = 'join' | 'password' | 'code' | 'enter-code';
const FAILED = 'Something went wrong on our side. Try again in a moment.';

export function SignIn({ next, codes, google, helpHref }: { next: string; codes: boolean; google: boolean; helpHref: string }) {
  const [mode, setMode] = useState<Mode>(codes ? 'code' : 'join');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  // A full page load, so every part of the page picks up the new session.
  const done = () => window.location.assign(next);
  const change = (to: Mode) => { setMode(to); setError(''); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const password = String(form.get('password') ?? '');
    const address = email.trim().toLowerCase();
    setBusy(true);
    setError('');
    const problem = await run(mode, address, password, String(form.get('code') ?? '').trim(), form.get('adult') === 'on').catch(() => FAILED);
    if (problem === null) return done();
    setBusy(false);
    if (problem === 'SENT') change('enter-code');
    else setError(problem);
  }

  /** Returns null when signed in, 'SENT' when a code is on its way, or what went wrong. */
  async function run(how: Mode, address: string, password: string, code: string, adult: boolean): Promise<string | null> {
    const { auth } = browserDb();
    if (how === 'code') {
      const { error } = await auth.signInWithOtp({ email: address });
      return !error ? 'SENT' : error.status === 429 ? 'Wait a minute before asking for another code.' : FAILED;
    }
    if (how === 'enter-code') {
      const { error } = await auth.verifyOtp({ email: address, token: code, type: 'email' });
      return error ? 'That code is wrong or has run out. Check it, or ask for a new one.' : null;
    }
    if (how === 'join') {
      const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY! },
        body: JSON.stringify({ email: address, password, adult }),
      });
      if (!res.ok) {
        const { error } = await res.json().catch(() => ({ error: '' }));
        if (error === 'EXISTS') return 'There’s already an account with that email. Choose “Sign in” instead.';
        if (error === 'EMAIL') return 'Check the email address.';
        if (error === 'PASSWORD') return 'Use a password of 8 to 72 characters that isn’t easy to guess.';
        if (error === 'LEAKED') return 'That password is one that thieves already try. Choose another, such as three words that don’t go together.';
        if (error === 'AGE') return 'You need to be 18 or older to join. Ask a parent or guardian to join and order for you.';
        if (error === 'TOO_MANY') return 'Too many new accounts from this connection. Try again in an hour.';
        return FAILED;
      }
    }
    const { error } = await auth.signInWithPassword({ email: address, password });
    if (!error) return null;
    return error.status === 400 ? 'That email and password don’t match.' : error.status === 429 ? 'Too many tries. Wait a few minutes.' : FAILED;
  }

  async function withGoogle() {
    const { error } = await browserDb().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error) setError(FAILED);
  }

  const passwordMode = mode === 'join' || mode === 'password';
  const label = { join: 'Create account', password: 'Sign in', code: 'Email me a code', 'enter-code': 'Sign in' }[mode];

  return (
    <div className="form" style={{ maxWidth: 440, marginTop: 32 }}>
      {google && <button type="button" className="button plain wide" onClick={withGoogle}>Continue with Google</button>}
      {!codes && (
        <fieldset className="sizes" style={{ marginTop: 0 }}>
          <legend className="vh">New or returning</legend>
          <label><input type="radio" name="mode" checked={mode === 'join'} onChange={() => change('join')} /><span>I’m new</span></label>
          <label><input type="radio" name="mode" checked={mode === 'password'} onChange={() => change('password')} /><span>I have an account</span></label>
        </fieldset>
      )}
      <form className="form" onSubmit={submit}>
        {mode === 'enter-code' ? (
          <>
            <p>We sent a code to {email}. It can take a minute, and may land in spam.</p>
            <div className="field"><label htmlFor="code">Code</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required maxLength={10} autoFocus /></div>
          </>
        ) : (
          <div className="field"><label htmlFor="email">Email</label><input id="email" name="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        )}
        {passwordMode && (
          <div className="field"><label htmlFor="password">Password</label>
            <input id="password" name="password" type="password" autoComplete={mode === 'join' ? 'new-password' : 'current-password'} required minLength={mode === 'join' ? 8 : undefined} maxLength={72} />
            {mode === 'join' && <small>At least 8 characters.</small>}
          </div>
        )}
        {mode === 'join' && <label className="check"><input type="checkbox" name="adult" required /><span>I’m 18 or older</span></label>}
        {error && <p className="message error" role="alert">{error}</p>}
        <button className="button wide" disabled={busy}>{busy ? 'One moment…' : label}</button>
        {mode === 'join' && <p className="mute">By joining you agree to our <Link href="/terms">terms</Link> and <Link href="/privacy">privacy notice</Link>.</p>}
      </form>
      {mode === 'enter-code' && <button className="text-button" onClick={() => change('code')}>Use another email or get a new code</button>}
      {codes && mode === 'code' && <button className="text-button" onClick={() => change('password')}>Sign in with a password instead</button>}
      {codes && mode === 'password' && <button className="text-button" onClick={() => change('code')}>Get a code by email instead</button>}
      <p><a href={helpHref}>{mode === 'password' ? 'Forgot your password? Message us on WhatsApp' : 'Get help on WhatsApp'}</a></p>
    </div>
  );
}
