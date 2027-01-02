import { notFound, redirect } from 'next/navigation';
import { TwoStep } from '@/components/TwoStep';
import { safeNext } from '@/lib/format';
import { getMember, getOwnerDoor } from '@/lib/supabase-server';

export default async function TwoStepPage({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  const next = safeNext((await searchParams).next, '/owner');
  if (!(await getMember())) redirect(`/sign-in?next=${encodeURIComponent(next)}`);
  const door = await getOwnerDoor();
  if (!door) notFound();
  if (door === 'OPEN') redirect(next);
  return (
    <div className="narrow stack">
      <h1>{door === 'CODE' ? 'Enter your code' : 'Protect the owner area'}</h1>
      <TwoStep setup={door === 'SETUP'} next={next} />
    </div>
  );
}
