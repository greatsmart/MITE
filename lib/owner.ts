import 'server-only';
import { notFound, redirect } from 'next/navigation';
import { getMember, isOwner } from './supabase-server';

/** Guards pages and actions. The database checks again on every read and write. */
export async function requireOwner(path = '/owner') {
  if (!(await getMember())) redirect(`/sign-in?next=${encodeURIComponent(path)}`);
  if (!(await isOwner())) notFound();
}
