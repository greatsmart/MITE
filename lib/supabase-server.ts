import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { createServerClient } from '@supabase/ssr';

export const db = cache(async () => {
  const store = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // Pages can't set cookies. proxy.ts refreshes the session instead.
        }
      },
    },
  });
});

export const getMember = cache(async () => {
  const store = await cookies();
  if (!store.getAll().some((c) => c.name.startsWith('sb-'))) return null;
  const client = await db();
  const { data } = await client.auth.getClaims();
  if (!data) return null;
  // The token alone can outlive a sign-out by an hour, so ask whether the sign-in still exists.
  const { data: live, error } = await client.rpc('signed_in');
  if (error) throw new Error(error.message);
  return live === true ? { id: data.claims.sub, email: String(data.claims.email ?? '') } : null;
});

export type Door = 'OPEN' | 'CODE' | 'SETUP';

/** For owners: whether the owner area is open, needs the code, or needs an app linked first. Null for everyone else. */
export const getOwnerDoor = cache(async (): Promise<Door | null> => {
  if (!(await getMember())) return null;
  const { data, error } = await (await db()).rpc('owner_door');
  if (error) throw new Error(error.message);
  return data;
});
