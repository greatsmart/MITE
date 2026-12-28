import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { OpenWhatsApp } from '@/components/OpenWhatsApp';
import { OrderLines, OrderSummary, Track } from '@/components/OrderParts';
import { getOrder, getSettings } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';
import { orderMessage, waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Your order', robots: { index: false } };

export default async function OrderPage({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  const member = await getMember();
  if (!member) redirect(`/sign-in?next=${encodeURIComponent(`/orders/${number}`)}`);
  const [order, settings] = await Promise.all([getOrder(number), getSettings()]);
  if (!order || order.user_id !== member.id) notFound();
  return (
    <div className="page">
      <h1>Order {order.number}</h1>
      <div className="stack" style={{ margin: '24px 0 40px' }}>
        {order.status === 'new' ? (
          <>
            <p className="narrow">Your order is saved. Send it to us on WhatsApp so we can agree payment.</p>
            <OpenWhatsApp href={waLink(settings.whatsapp, orderMessage(order))} />
          </>
        ) : (
          <p><a href={waLink(settings.whatsapp, `Hello, I have a question about order ${order.number}.`)}>Ask about this order on WhatsApp</a></p>
        )}
      </div>
      <Track order={order} />
      <div className="split">
        <OrderLines order={order} />
        <aside className="panel"><OrderSummary order={order} /></aside>
      </div>
      <p style={{ marginTop: 40 }}><Link href="/account">All your orders</Link></p>
    </div>
  );
}
