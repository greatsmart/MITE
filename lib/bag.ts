import 'server-only';
import { cookies } from 'next/headers';
import { db } from './supabase-server';
import type { Product, Variant } from './types';

const NAME = 'bag';
const UUID = /^[0-9a-f-]{36}$/;
export const MAX_EACH = 10;

/** The bag is a list of size ids and quantities. Prices always come from the database. */
export async function readBag(): Promise<Record<string, number>> {
  try {
    const raw = JSON.parse((await cookies()).get(NAME)?.value ?? '{}') as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(raw)
        .filter((e): e is [string, number] => UUID.test(e[0]) && Number.isInteger(e[1]) && (e[1] as number) > 0)
        .map(([id, n]): [string, number] => [id, Math.min(n, MAX_EACH)])
        .slice(0, 30),
    );
  } catch {
    return {};
  }
}

export async function writeBag(bag: Record<string, number>) {
  (await cookies()).set(NAME, JSON.stringify(bag), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 60 * 60 * 24 * 30,
    path: '/',
  });
}

export interface BagLine {
  variant: Variant;
  product: Product;
  quantity: number;
  available: number;
}

export async function getBagLines(): Promise<BagLine[]> {
  const bag = await readBag();
  const ids = Object.keys(bag);
  if (!ids.length) return [];
  const { data, error } = await (await db()).from('variants').select('*, product:products(*)').in('id', ids);
  if (error) throw new Error(error.message);
  return (data as Array<Variant & { product: Product | null }>)
    .filter((v) => v.product?.is_published)
    .map(({ product, ...variant }) => ({ variant, product: product!, quantity: bag[variant.id], available: Math.min(variant.stock, MAX_EACH) }))
    .sort((a, b) => ids.indexOf(a.variant.id) - ids.indexOf(b.variant.id));
}
