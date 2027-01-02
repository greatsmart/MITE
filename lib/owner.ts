import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { getMember, getOwnerDoor } from './supabase-server';

/** Guards pages and actions. The database checks again on every read and write. */
export async function requireOwner(path = '/owner') {
  if (!(await getMember())) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  const door = await getOwnerDoor();
  if (!door) notFound();
  if (door !== 'OPEN') redirect(`/owner/two-step?next=${encodeURIComponent(path)}`);
}
