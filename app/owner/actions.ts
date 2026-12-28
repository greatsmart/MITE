'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { after } from 'next/server';
import type { Result } from '@/app/actions';
import { emailOrder } from '@/lib/email';
import { requireOwner } from '@/lib/owner';
import { getOrder } from '@/lib/shop';
import { db, getMember } from '@/lib/supabase-server';
import { PRODUCT_TYPES, type OrderStatus } from '@/lib/types';

const refresh = () => revalidatePath('/', 'layout');
const text = (form: FormData, name: string) => String(form.get(name) ?? '').trim().replace(/\r\n/g, '\n');
const whole = (form: FormData, name: string) => {
  const value = text(form, name).replace(/[₦,\s]/g, '');
  return /^\d{1,9}$/.test(value) ? Number(value) : NaN;
};

export async function claimOwner(_: Result, form: FormData): Promise<Result> {
  if (!(await getMember())) redirect('/sign-in?next=/owner/setup');
  const { data } = await (await db()).rpc('claim_owner', { p_code: text(form, 'code') });
  if (data !== true) return { ok: false, text: 'That code isn’t valid, or it was already used.' };
  refresh();
  redirect('/owner');
}

export async function setStatus(_: Result, form: FormData): Promise<Result> {
  await requireOwner();
  const number = text(form, 'number');
  const status = text(form, 'status') as OrderStatus;
  const { error } = await (await db()).rpc('set_order_status', { p_number: number, p_status: status });
  if (error) {
    if (error.message === 'OUT_OF_STOCK') return { ok: false, text: 'There isn’t enough stock for this order. Add stock under Pieces, or cancel the order.' };
    if (error.message === 'BAD_STEP') return { ok: false, text: 'This order has already moved on. Reload the page to see where it is.' };
    console.error('set_order_status', error.message);
    return { ok: false, text: 'That didn’t save. Try again.' };
  }
  const order = await getOrder(number);
  if (order) after(() => emailOrder(order, status));
  refresh();
  return { ok: true, text: 'Saved.' };
}

export async function savePiece(_: Result, form: FormData): Promise<Result> {
  await requireOwner();
  const client = await db();
  const id = text(form, 'id');
  const name = text(form, 'name');
  const price = whole(form, 'price');
  const type = text(form, 'type');
  const slug = name.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const released = new Date(`${text(form, 'released_at')}:00+01:00`);
  if (!slug) return { ok: false, text: 'Give the piece a name.' };
  if (!(price > 0)) return { ok: false, text: 'Enter the price in whole naira, such as 38000.' };
  if (!(PRODUCT_TYPES as readonly string[]).includes(type)) return { ok: false, text: 'Choose a type.' };
  if (Number.isNaN(released.getTime())) return { ok: false, text: 'Enter the release date and time.' };

  const images = form.getAll('images').map(String).filter((u) => u.startsWith('/samples/') || u.startsWith(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/`));
  const published = form.get('is_published') === 'on';
  if (published && !images.length) return { ok: false, text: 'Add at least one photo before showing the piece in the store.' };

  const sizes = form.getAll('size').map((s) => String(s).trim());
  const stocks = form.getAll('stock').map((s) => Number(s));
  const rows = sizes.map((size, i) => ({ size, stock: stocks[i], position: i + 1 })).filter((r) => r.size);
  if (rows.some((r) => !Number.isInteger(r.stock) || r.stock < 0)) return { ok: false, text: 'Stock must be a whole number, 0 or more.' };
  if (new Set(rows.map((r) => r.size.toLowerCase())).size !== rows.length) return { ok: false, text: 'Two sizes have the same name.' };
  if (published && !rows.length) return { ok: false, text: 'Add at least one size before showing the piece in the store.' };

  const piece = {
    name, price, type, images,
    colour: text(form, 'colour'), colour_hex: text(form, 'colour_hex'),
    description: text(form, 'description'), details: text(form, 'details'), care: text(form, 'care'),
    is_preview: form.get('is_preview') === 'on', is_published: published,
    position: whole(form, 'position') || 0, released_at: released.toISOString(),
  };
  // A piece keeps its web address when renamed, so shared links still work.
  const saved = id
    ? await client.from('products').update(piece).eq('id', id).select('id').single()
    : await client.from('products').insert({ ...piece, slug }).select('id').single();
  if (saved.error) {
    if (saved.error.message === 'PREVIEW_FULL') return { ok: false, text: 'Eight pieces are already open to visitors. Take one out of the preview first.' };
    if (saved.error.code === '23505') return { ok: false, text: 'Another piece already has this name.' };
    console.error('savePiece', saved.error.message);
    return { ok: false, text: 'That didn’t save. Check each field and try again.' };
  }
  const product_id = saved.data.id as string;
  const { data: old } = await client.from('variants').select('id, size').eq('product_id', product_id);
  const gone = (old ?? []).filter((v) => !rows.some((r) => r.size === v.size)).map((v) => v.id);
  const steps = [
    gone.length ? await client.from('variants').delete().in('id', gone) : null,
    rows.length ? await client.from('variants').upsert(rows.map((r) => ({ ...r, product_id })), { onConflict: 'product_id,size' }) : null,
  ];
  const failed = steps.find((s) => s?.error)?.error;
  refresh();
  if (failed) {
    console.error('savePiece sizes', failed.message);
    return { ok: false, text: 'The piece saved, but its sizes didn’t. Save again.' };
  }
  if (!id) redirect(`/owner/pieces/${product_id}?saved=1`);
  return { ok: true, text: published ? 'Saved. The store shows it now.' : 'Saved. It stays hidden until you show it in the store.' };
}

export async function deletePiece(_: Result, form: FormData): Promise<Result> {
  await requireOwner();
  const { error } = await (await db()).from('products').delete().eq('id', text(form, 'id'));
  if (error) return { ok: false, text: 'That didn’t delete. Try again.' };
  refresh();
  redirect('/owner/pieces');
}

export async function saveZones(_: Result, form: FormData): Promise<Result> {
  await requireOwner();
  const ids = form.getAll('id').map(String);
  const zones = ids.map((id) => ({ id, name: text(form, `name-${id}`), fee: whole(form, `fee-${id}`), eta: text(form, `eta-${id}`) }));
  if (zones.some((z) => !z.name || Number.isNaN(z.fee))) return { ok: false, text: 'Each area needs a name and a fee in whole naira. Use 0 for free delivery.' };
  const client = await db();
  for (const { id, ...zone } of zones) {
    const { error } = await client.from('delivery_zones').update(zone).eq('id', id);
    if (error) return { ok: false, text: 'Some fees didn’t save. Try again.' };
  }
  refresh();
  return { ok: true, text: 'Saved. New orders use these fees.' };
}

export async function saveSettings(_: Result, form: FormData): Promise<Result> {
  await requireOwner();
  const whatsapp = text(form, 'whatsapp').replace(/\D/g, '');
  if (!/^[1-9]\d{9,14}$/.test(whatsapp)) return { ok: false, text: 'Enter the WhatsApp number with its country code, such as 2349126900632.' };
  const { error } = await (await db()).from('settings')
    .update({ whatsapp, notice: text(form, 'notice'), payment_note: text(form, 'payment_note'), returns_note: text(form, 'returns_note') }).eq('id', true);
  if (error) return { ok: false, text: 'That didn’t save. Try again.' };
  refresh();
  return { ok: true, text: 'Saved.' };
}
