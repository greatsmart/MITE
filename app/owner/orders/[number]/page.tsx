import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { OrderLines, OrderSummary, Status, Track } from '@/components/OrderParts';
import { OwnerTabs } from '@/components/OwnerTabs';
import { naira, waPhone } from '@/lib/format';
import { requireOwner } from '@/lib/owner';
import { getOrder } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';
import { setStatus } from '../../actions';

const NEXT = {
  new: ['paid', 'Mark as paid', 'Check the money is in your account first. Stock goes down when you press this.'],
  paid: ['sent', 'Mark as sent', 'Press this when the rider has the parcel.'],
  sent: ['delivered', 'Mark as delivered', 'Press this once the customer has it.'],
} as const;

export default async function OwnerOrder({ params }: { params: Promise<{ number: string }> }) {
  const { number } = await params;
  await requireOwner(`/owner/orders/${number}`);
  const order = await getOrder(number);
  if (!order) notFound();
  const step = order.status in NEXT ? NEXT[order.status as keyof typeof NEXT] : null;
  return (
    <>
      <OwnerTabs />
      <div className="section-head"><h1>Order {order.number}</h1><Status status={order.status} /></div>
      <Track order={order} forOwner />
      <div className="split">
        <div className="stack">
          {step && (
            <div className="panel">
              <p>{step[2]}</p>
              <ActionForm action={setStatus} label={step[1]} key={step[0]}>
                <input type="hidden" name="number" value={order.number} /><input type="hidden" name="status" value={step[0]} />
              </ActionForm>
            </div>
          )}
          <OrderLines order={order} />
          {(order.status === 'new' || order.status === 'paid') && (
            <details className="fold"><summary>Cancel this order</summary><div>
              <p style={{ marginBottom: 16 }}>{order.status === 'paid' ? `The pieces go back into stock. Refund the customer ${naira(order.total)} yourself.` : 'The customer sees the order as cancelled.'} This can’t be undone.</p>
              <ActionForm action={setStatus} label="Cancel order" button="button plain">
                <input type="hidden" name="number" value={order.number} /><input type="hidden" name="status" value="cancelled" />
              </ActionForm>
            </div></details>
          )}
        </div>
        <aside className="panel">
          <OrderSummary order={order} />
          <a className="button wide" href={waLink(waPhone(order.phone), `Hello ${order.full_name.split(' ')[0]}, this is MITE ORIGINALS about your order ${order.number}.`)}>Message customer on WhatsApp</a>
          <p className="mute">{order.email}</p>
        </aside>
      </div>
      <p style={{ marginTop: 32 }}><Link href="/owner">All orders</Link></p>
    </>
  );
}
