import { naira } from './format.ts';
import type { Order } from './types.ts';

export const waLink = (number: string, text?: string) =>
  `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export function orderMessage(order: Order) {
  return [
    `Hello MITE ORIGINALS, I’d like to place order ${order.number}.`,
    '',
    ...order.order_items.map(
      (i) => `${i.quantity} × ${i.product_name}, ${i.colour}, size ${i.size}: ${naira(i.unit_price * i.quantity)}`,
    ),
    '',
    `Delivery to ${order.state}: ${naira(order.delivery_fee)}`,
    `*Total: ${naira(order.total)}*`,
    '',
    'Deliver to:',
    order.full_name,
    order.phone,
    order.street,
    ...(order.landmark ? [`Near ${order.landmark}`] : []),
    `${order.city}, ${order.state}`,
    ...(order.note ? ['', `Note: ${order.note}`] : []),
  ].join('\n');
}
