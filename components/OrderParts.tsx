import Image from 'next/image';
import { kanoDate, kanoStamp, naira } from '@/lib/format';
import { STATUS_WORDS, type Order, type OrderStatus } from '@/lib/types';

export const Status = ({ status }: { status: OrderStatus }) => <span className="status" data-status={status}>{STATUS_WORDS[status]}</span>;

export function Track({ order, forOwner = false }: { order: Order; forOwner?: boolean }) {
  if (order.status === 'cancelled') return <p className="message">Cancelled {forOwner && order.cancelled_by_customer && 'by the customer '}{order.cancelled_at && kanoStamp(order.cancelled_at)}.</p>;
  const steps: Array<[string, string | null]> = [['Placed', order.created_at], ['Paid', order.paid_at], ['Sent', order.sent_at], ['Delivered', order.delivered_at]];
  return (
    <ol className="track">
      {steps.map(([name, at]) => (
        <li key={name} data-done={Boolean(at)}>{name}<br /><span style={{ fontWeight: 400 }}>{at ? kanoDate(at) : <span className="vh">not yet</span>}</span></li>
      ))}
    </ol>
  );
}

export function OrderLines({ order }: { order: Order }) {
  return (
    <ul className="lines">
      {order.order_items.map((i) => (
        <li key={i.id}>
          {i.image ? <Image className="thumb" src={i.image} alt="" width={184} height={230} /> : <span />}
          <div><h3>{i.product_name}</h3><p className="mute">{i.colour}, size {i.size}</p><p>{i.quantity} × {naira(i.unit_price)}</p></div>
        </li>
      ))}
    </ul>
  );
}

export function OrderSummary({ order }: { order: Order }) {
  return (
    <>
      <div className="sums">
        <div><span>Pieces</span><span>{naira(order.subtotal)}</span></div>
        <div><span>Delivery, {order.zone_name}</span><span>{naira(order.delivery_fee)}</span></div>
        <div className="total"><span>Total</span><span>{naira(order.total)}</span></div>
      </div>
      <address style={{ fontStyle: 'normal' }}>
        <strong>Deliver to</strong><br />{order.full_name}<br />{order.phone}<br />{order.street}<br />
        {order.landmark && <>Near {order.landmark}<br /></>}{order.city}, {order.state}
      </address>
      {order.note && <p><strong>Note</strong><br />{order.note}</p>}
    </>
  );
}
