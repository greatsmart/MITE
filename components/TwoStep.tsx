'use client';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase-browser';

const FAILED = 'Something went wrong on our side. Try again in a moment.';

/** The second step for owners: a six-digit code from an authenticator app. */
export function TwoStep({ setup, next }: { setup: boolean; next: string }) {
  const [app, setApp] = useState<{ id: string; qr: string; secret: string } | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function start() {
    setBusy(true);
    setError('');
    const { mfa } = browserDb().auth;
    // A setup that was left half done would block a new one.
    const { data: old } = await mfa.listFactors();
    for (const f of old?.all ?? []) if (f.status === 'unverified') await mfa.unenroll({ factorId: f.id });
    const { data, error } = await mfa.enroll({ factorType: 'totp', friendlyName: 'Owner area', issuer: 'MITE ORIGINALS' });
    setBusy(false);
    if (error) setError(FAILED);
    else setApp({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  async function check(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code')).replace(/\s/g, '');
    setBusy(true);
    setError('');
    const { mfa } = browserDb().auth;
    const id = app?.id ?? (await mfa.listFactors()).data?.totp[0]?.id;
    const problem = id ? (await mfa.challengeAndVerify({ factorId: id, code })).error : { status: 500 };
    if (!problem) return window.location.assign(next);
    setBusy(false);
    setError(problem.status === 429 ? 'Too many tries. Wait a few minutes.' : problem.status === 500 ? FAILED : 'That code is wrong or has run out. Use the one showing in the app now.');
  }

  const message = error && <p className="message error" role="alert">{error}</p>;
  if (setup && !app) return (
    <>
      <p>The owner area shows customers’ names, phone numbers and addresses. From now on it needs your password and a six-digit code from your phone, so a stolen password opens nothing.</p>
      <p>You need a free authenticator app, such as Google Authenticator. Set this up once; it takes about two minutes.</p>
      {message}
      <div><button className="button" onClick={start} disabled={busy}>{busy ? 'One moment…' : 'Set up the code'}</button></div>
    </>
  );
  return (
    <>
      {app ? (
        <ol className="steps-plain">
          <li>Open your authenticator app and choose to add an account.</li>
          <li>Scan this picture. On this same phone, choose “Enter a setup key” in the app and type the key instead.
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={app.qr} alt="QR code for your authenticator app" width={200} height={200} style={{ background: '#fff', padding: 8, margin: '16px 0', display: 'block' }} />
            <code style={{ overflowWrap: 'anywhere', userSelect: 'all' }}>{app.secret}</code>
          </li>
          <li>Write the key on paper and keep it somewhere safe. If you lose your phone, it’s how you get back in. Don’t send it to anyone.</li>
          <li>Enter the six digits the app shows.</li>
        </ol>
      ) : <p>Open your authenticator app and enter the six digits it shows for MITE ORIGINALS.</p>}
      <form className="form" onSubmit={check} style={{ maxWidth: 320 }}>
        <div className="field"><label htmlFor="code">Six-digit code</label><input id="code" name="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9\s]{6,7}" maxLength={7} autoFocus={!app} /></div>
        {message}
        <div><button className="button" disabled={busy}>{busy ? 'One moment…' : 'Open the owner area'}</button></div>
      </form>
    </>
  );
}
