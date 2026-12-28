import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { SignIn } from '@/components/SignIn';
import { safeNext } from '@/lib/format';
import { getSettings } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Sign in', robots: { index: false } };

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ next?: string | string[]; problem?: string }> }) {
  const { next: raw, problem } = await searchParams;
  const next = safeNext(raw);
  if (await getMember()) redirect(next);
  const { whatsapp } = await getSettings();
  return (
    <div className="page narrow stack">
      <h1>Sign in or join</h1>
      <p>Members see every piece, choose sizes and place orders. It’s free.</p>
      <p>Under 18? Ask a parent or guardian to join and order for you.</p>
      {problem && <p className="message error">Google sign-in didn’t finish. Try again.</p>}
      <SignIn
        next={next}
        codes={process.env.NEXT_PUBLIC_EMAIL_CODES === 'on'}
        google={process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === 'on'}
        helpHref={waLink(whatsapp, 'Hello, I need help signing in to the MITE ORIGINALS site.')}
      />
    </div>
  );
}
