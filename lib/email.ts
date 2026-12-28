import 'server-only';
import nodemailer from 'nodemailer';
import { naira } from './format';
import { SITE_URL } from './site';
import type { Order, OrderStatus } from './types';

const { SMTP_HOST = 'smtp.gmail.com', SMTP_PORT = '465', SMTP_USER, SMTP_PASSWORD, ORDER_ALERT_EMAIL } = process.env;

const SUBJECT: Record<OrderStatus, string> = {
  new: 'We have your order',
  paid: 'Your payment is in',
  sent: 'Your order is on its way',
  delivered: 'Your order was delivered',
  cancelled: 'Your order was cancelled',
};
const BODY: Record<OrderStatus, string> = {
  new: 'Thank you. If you haven’t sent the order on WhatsApp yet, open it from the link below and press send. We agree payment there.',
  paid: 'We’ve received your payment and we’re getting your order ready.',
  sent: 'Your order has left us and is on its way to you.',
  delivered: 'Your order is marked as delivered. Tell us on WhatsApp if anything isn’t right.',
  cancelled: 'This order is cancelled. If you didn’t expect that, or you’ve already paid, message us on WhatsApp.',
};

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Sends nothing until SMTP_USER and SMTP_PASSWORD are set. An email problem never blocks an order. */
export async function emailOrder(order: Order, status: OrderStatus) {
  if (!SMTP_USER || !SMTP_PASSWORD) return;
  const mailer = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
  const from = `"MITE ORIGINALS" <${SMTP_USER}>`;
  const lines = order.order_items.map((i) => `${i.quantity} × ${i.product_name}, ${i.colour}, size ${i.size}: ${naira(i.unit_price * i.quantity)}`);
  const summary = [...lines, `Delivery: ${naira(order.delivery_fee)}`, `Total: ${naira(order.total)}`];
  const link = `${SITE_URL}/orders/${order.number}`;
  const html = (intro: string, url: string, label: string, extra: string[] = []) => `<div style="font:16px/1.5 Arial,sans-serif;color:#0c0c0e;max-width:520px">
<p style="font-weight:bold">MITE ORIGINALS</p><p>${esc(intro)}</p><p>Order ${order.number}</p>
<p>${summary.map(esc).join('<br>')}</p>${extra.length ? `<p>${extra.map(esc).join('<br>')}</p>` : ''}<p><a href="${url}" style="color:#0c0c0e">${label}</a></p></div>`;

  const jobs = [
    mailer.sendMail({
      from, to: order.email, subject: `${SUBJECT[status]} (${order.number})`,
      text: [BODY[status], '', `Order ${order.number}`, ...summary, '', link].join('\n'),
      html: html(BODY[status], link, 'View your order'),
    }),
  ];
  const cancelled = status === 'cancelled' && order.cancelled_by_customer;
  if ((status === 'new' || cancelled) && ORDER_ALERT_EMAIL) {
    const to = [order.full_name, order.phone, order.street, order.landmark && `Near ${order.landmark}`, `${order.city}, ${order.state}`, order.note && `Note: ${order.note}`].filter(Boolean) as string[];
    const owner = `${SITE_URL}/owner/orders/${order.number}`;
    jobs.push(mailer.sendMail({
      from, to: ORDER_ALERT_EMAIL, subject: `${cancelled ? 'Cancelled by the customer: order' : 'New order'} ${order.number}, ${naira(order.total)}`,
      text: [...summary, '', ...to, '', owner].join('\n'),
      html: html(cancelled ? 'The customer cancelled this order on the site.' : 'A new order came in on the site.', owner, 'Open the order', to),
    }));
  }
  for (const result of await Promise.allSettled(jobs)) {
    if (result.status === 'rejected') console.error('Order email failed', order.number, String(result.reason));
  }
}
