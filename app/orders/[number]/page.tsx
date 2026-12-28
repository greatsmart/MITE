import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { cancelOrder } from '@/app/actions';
import { ActionForm } from '@/components/ActionForm';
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
        <div className="stack">
          <OrderLines order={order} />
          {order.status === 'new' && (
            <details className="fold"><summary>Cancel this order</summary><div>
              <p style={{ marginBottom: 16 }}>Already paid? <a href={waLink(settings.whatsapp, `Hello, I’ve paid for order ${order.number} and I’d like to cancel it.`)}>Message us on WhatsApp</a> instead, so we can sort out your money. Cancelling can’t be undone, but you can order again any time.</p>
              <ActionForm action={cancelOrder} label="Cancel order" button="button plain">
                <input type="hidden" name="number" value={order.number} />
              </ActionForm>
            </div></details>
          )}
        </div>
        <aside className="panel"><OrderSummary order={order} /></aside>
      </div>
      <p style={{ marginTop: 40 }}><Link href="/account">All your orders</Link></p>
    </div>
  );
}
