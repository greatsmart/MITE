import Link from 'next/link';
import { OwnerTabs } from '@/components/OwnerTabs';
import { Status } from '@/components/OrderParts';
import { kanoStamp, naira } from '@/lib/format';
import { requireOwner } from '@/lib/owner';
import { db } from '@/lib/supabase-server';
import { STATUS_WORDS, type Order, type OrderStatus } from '@/lib/types';

const pieces = (n: number) => `${n} ${n === 1 ? 'piece' : 'pieces'}`;

export default async function OwnerOrders({ searchParams }: { searchParams: Promise<{ status?: string; before?: string }> }) {
  await requireOwner();
  const { status, before } = await searchParams;
  const picked = status && Object.hasOwn(STATUS_WORDS, status) ? (status as OrderStatus) : null;
  let query = (await db()).from('orders').select('*, order_items(quantity)').order('created_at', { ascending: false }).limit(51);
  if (picked) query = query.eq('status', picked);
  if (before && !Number.isNaN(Date.parse(before))) query = query.lt('created_at', before);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  const orders = (data as Order[]).slice(0, 50);
  return (
    <>
      <OwnerTabs />
      <h1>Orders</h1>
      <nav className="line-foot" style={{ margin: '16px 0 24px' }} aria-label="Filter orders">
        <Link href="/owner" aria-current={picked ? undefined : 'page'} style={{ fontWeight: picked ? 400 : 700 }}>All</Link>
        {(Object.keys(STATUS_WORDS) as OrderStatus[]).map((s) => (
          <Link key={s} href={`/owner?status=${s}`} aria-current={picked === s ? 'page' : undefined} style={{ fontWeight: picked === s ? 700 : 400 }}>{STATUS_WORDS[s]}</Link>
        ))}
      </nav>
      {orders.length ? (
        <ul className="rows">
          {orders.map((o) => (
            <li key={o.id}><Link className="row" href={`/owner/orders/${o.number}`}>
              <span><strong>{o.number}</strong>, {o.full_name}<br /><span className="mute">{kanoStamp(o.created_at)}. {o.city}, {o.state}</span></span>
              <span>{pieces(o.order_items.reduce((n, i) => n + i.quantity, 0))}, {naira(o.total)}</span><Status status={o.status} />
            </Link></li>
          ))}
        </ul>
      ) : (
        <p className="message">{picked ? 'No orders here.' : 'No orders yet. They show up here as soon as a customer places one, even if they never press send on WhatsApp.'}</p>
      )}
      {data.length > 50 && <p style={{ marginTop: 24 }}><Link href={`/owner?${new URLSearchParams({ ...(picked && { status: picked }), before: orders[49].created_at })}`}>Older orders</Link></p>}
    </>
  );
}
