import 'server-only';
import { cache } from 'react';
import { db } from './supabase-server';
import type { Address, Order, Product, Settings, Variant, Zone } from './types';

// Every read goes through the visitor's own session, so the database decides
// what they may see. Never add a secret key here.

function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data as T;
}

export const getProducts = cache(async (previewOnly = false): Promise<Product[]> => {
  let query = (await db()).from('products').select('*').eq('is_published', true).order('position').order('released_at', { ascending: false });
  if (previewOnly) query = query.eq('is_preview', true);
  return must(await query);
});

export const getProduct = cache(async (slug: string): Promise<Product | null> =>
  must(await (await db()).from('products').select('*').eq('slug', slug).eq('is_published', true).maybeSingle()));

export const getVariants = async (productIds: string[]): Promise<Variant[]> =>
  must(await (await db()).from('variants').select('*').in('product_id', productIds).order('position'));

export const getMembersOnlyCount = async (): Promise<number> => must(await (await db()).rpc('members_only_count'));

export const getSettings = cache(async (): Promise<Settings> =>
  must(await (await db()).from('settings').select('*').single()));

export const getZones = async (): Promise<Zone[]> =>
  must(await (await db()).from('delivery_zones').select('*').order('position'));

export const getAddresses = async (): Promise<Address[]> =>
  must(await (await db()).from('addresses').select('*').order('created_at', { ascending: false }));

export const getOrder = async (number: string): Promise<Order | null> =>
  must(await (await db()).from('orders').select('*, order_items(*)').eq('number', number).maybeSingle());

export const getMyOrders = async (userId: string): Promise<Order[]> =>
  must(await (await db()).from('orders').select('*, order_items(*)').eq('user_id', userId).order('created_at', { ascending: false }).limit(50));
