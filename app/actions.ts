'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import { getBagLines, MAX_EACH, readBag, writeBag } from '@/lib/bag';
import { emailOrder } from '@/lib/email';
import { getOrder } from '@/lib/shop';
import { db, getMember } from '@/lib/supabase-server';

export type Result = { ok: boolean; text: string } | null;

export async function addToBag(_: Result, form: FormData): Promise<Result> {
  if (!(await getMember())) redirect('/sign-in');
  const id = String(form.get('variant') ?? '');
  const { data: variant } = await (await db()).from('variants').select('id, size, stock').eq('id', id).maybeSingle();
  if (!variant) return { ok: false, text: 'Choose a size first.' };
  const bag = await readBag();
  const next = (bag[id] ?? 0) + 1;
  if (next > Math.min(variant.stock, MAX_EACH)) return { ok: false, text: `Your bag already has all we can add in ${variant.size}.` };
  await writeBag({ ...bag, [id]: next });
  revalidatePath('/', 'layout');
  return { ok: true, text: `Added to your bag, size ${variant.size}.` };
}

export async function setQuantity(form: FormData) {
  const id = String(form.get('variant') ?? '');
  const quantity = Number(form.get('quantity'));
  const bag = await readBag();
  if (!(id in bag) || !Number.isInteger(quantity)) return;
  if (quantity <= 0) delete bag[id];
  else bag[id] = Math.min(quantity, MAX_EACH);
  await writeBag(bag);
  revalidatePath('/', 'layout');
}

const PROBLEMS: Record<string, string> = {
  SIGN_IN: 'Your sign-in ran out. Sign in again to place the order.',
  TOO_MANY_ORDERS: 'You’ve placed 10 orders today, which is the most we take in a day. Message us on WhatsApp for more.',
  BAD_ADDRESS: 'Check the name, phone number, city and street address, then try again.',
  NO_DELIVERY: 'We don’t deliver to that state yet. Message us on WhatsApp and we’ll see what we can do.',
  EMPTY_BAG: 'Your bag is empty.',
  BAD_QUANTITY: 'You can order up to 10 of each size.',
  OUT_OF_STOCK: 'A piece in your bag has just sold out in that quantity. Go back to your bag to change it.',
};

export async function placeOrder(_: Result, form: FormData): Promise<Result> {
  const text = (name: string) => String(form.get(name) ?? '').trim();
  const lines = await getBagLines();
  if (!lines.length) return { ok: false, text: PROBLEMS.EMPTY_BAG };
  const { data: number, error } = await (await db()).rpc('place_order', {
    p_items: lines.map((l) => ({ variant_id: l.variant.id, quantity: l.quantity })),
    p_address: { full_name: text('full_name'), phone: text('phone'), state: text('state'), city: text('city'), street: text('street'), landmark: text('landmark') },
    p_note: text('note'),
    p_save: form.get('save') === 'on',
    p_request: text('request') || null,
  });
  if (error) {
    if (!PROBLEMS[error.message]) console.error('place_order', error.message);
    return { ok: false, text: PROBLEMS[error.message] ?? 'The order didn’t go through. Try again in a moment.' };
  }
  const order = await getOrder(number);
  if (order) after(() => emailOrder(order, 'new'));
  await writeBag({});
  redirect(`/orders/${number}?send=1`);
}

export async function cancelOrder(_: Result, form: FormData): Promise<Result> {
  const number = String(form.get('number') ?? '');
  const { error } = await (await db()).rpc('cancel_my_order', { p_number: number });
  if (error) {
    if (error.message === 'BAD_STEP') return { ok: false, text: 'This order has already moved on, so it can’t be cancelled here. Reload the page to see where it is, or message us on WhatsApp.' };
    console.error('cancel_my_order', error.message);
    return { ok: false, text: 'The order wasn’t cancelled. Try again in a moment.' };
  }
  const order = await getOrder(number);
  if (order) after(() => emailOrder(order, 'cancelled'));
  revalidatePath('/', 'layout');
  return { ok: true, text: 'Order cancelled.' };
}

export async function removeAddress(form: FormData) {
  await (await db()).from('addresses').delete().eq('id', String(form.get('id') ?? ''));
  revalidatePath('/account');
}

export async function signOut(form?: FormData) {
  await (await db()).auth.signOut({ scope: form?.get('everywhere') ? 'global' : 'local' });
  await writeBag({});
  redirect('/');
}
