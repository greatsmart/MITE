import { redirect } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { getMember, getOwnerDoor } from '@/lib/supabase-server';
import { claimOwner } from '../actions';

export default async function Setup() {
  const member = await getMember();
  if (!member) redirect('/sign-in?next=/owner/setup');
  if (await getOwnerDoor()) redirect('/owner');
  return (
    <div className="narrow stack">
      <h1>Open the owner area</h1>
      <p>You’re signed in as {member.email}. Enter your one-time owner code to manage the store from this account.</p>
      <ActionForm action={claimOwner} label="Open owner area">
        <div className="field"><label htmlFor="code">Owner code</label><input id="code" name="code" required autoComplete="off" autoCapitalize="none" spellCheck={false} /></div>
      </ActionForm>
    </div>
  );
}
