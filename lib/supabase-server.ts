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
  const { data } = await (await db()).auth.getClaims();
  return data ? { id: data.claims.sub, email: String(data.claims.email ?? '') } : null;
});

export const isOwner = cache(async () => {
  if (!(await getMember())) return false;
  const { data } = await (await db()).rpc('is_owner');
  return data === true;
});
