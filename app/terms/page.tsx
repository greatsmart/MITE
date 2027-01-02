import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Terms', alternates: { canonical: '/terms' } };

export default async function Terms() {
  const settings = await getSettings();
  return (
    <div className="page prose stack">
      <h1>Terms</h1>
      <h2>Orders</h2>
      <p>Placing an order here tells us what you’d like to buy. It’s confirmed once we agree payment with you on WhatsApp and the payment arrives. A piece isn’t held for you before then, so it can sell out first. You can cancel it yourself until we mark it paid.</p>
      <h2>Prices</h2>
      <p>Prices are in naira. The delivery fee is shown before you order, and the total on your order is what you pay.</p>
      <h2>Payment</h2>
      <p>{settings.payment_note} This site takes no payments and never asks for card or bank details. Only pay after chatting with us on <a href={waLink(settings.whatsapp)}>our WhatsApp number</a>.</p>
      <h2>Delivery, exchanges and returns</h2>
      <p>{settings.returns_note} See <Link href="/help">Help</Link> for delivery areas and fees. Nothing here takes away rights you have under Nigerian law.</p>
      <h2>Your account</h2>
      <p>You need to be 18 or older to have an account. If you’re younger, ask a parent or guardian to join and order for you.</p>
      <p>One account for each person. Keep your sign-in details to yourself. We may close accounts used for fraud or fake orders.</p>
    </div>
  );
}
