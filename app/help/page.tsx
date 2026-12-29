import type { Metadata } from 'next';
import Link from 'next/link';
import { SizeTable } from '@/components/SizeTable';
import { naira } from '@/lib/format';
import { navonOn } from '@/lib/navon';
import { getSettings, getZones } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Help', description: 'Delivery fees, exchanges and returns, size guide and contact.', alternates: { canonical: '/help' } };

export default async function Help() {
  const [zones, settings] = await Promise.all([getZones(), getSettings()]);
  return (
    <div className="page prose stack">
      <h1>Help</h1>
      {navonOn() && <p><Link href="/navon">Ask Navon</Link>, our AI shop helper, about pieces, sizes and delivery.</p>}
      <h2 id="delivery">Delivery</h2>
      <p>We deliver across Nigeria for a flat fee by area.</p>
      <div className="table-wrap"><table>
        <thead><tr><th scope="col">Area</th><th scope="col">Fee</th><th scope="col">Usual time</th></tr></thead>
        <tbody>{zones.map((z) => <tr key={z.id}><th scope="row">{z.name}</th><td>{naira(z.fee)}</td><td>{z.eta || 'Ask us'}</td></tr>)}</tbody>
      </table></div>
      <p>Outside Nigeria? <a href={waLink(settings.whatsapp, 'Hello, can you deliver outside Nigeria?')}>Ask us on WhatsApp</a>.</p>
      <h2 id="payment">Payment</h2>
      <p>{settings.payment_note}</p>
      <p>This site never asks for your card or bank details.</p>
      <h2 id="cancel">Cancelling an order</h2>
      <p>You can cancel an order from its page in your account until we mark it paid. After that, <a href={waLink(settings.whatsapp, 'Hello, I’d like to cancel an order.')}>message us on WhatsApp</a>.</p>
      <h2 id="returns">Exchanges and returns</h2>
      <p>{settings.returns_note}</p>
      <h2 id="sizes">Size guide</h2>
      <p>Our pieces are unisex and cut loose. Take your usual size for a relaxed fit, or one down for a closer one.</p>
      <h3>Tops, measured flat</h3>
      <SizeTable kind="tops" />
      <h3>Trousers and shorts, by waist</h3>
      <SizeTable kind="bottoms" />
      <h2 id="contact">Contact</h2>
      <p><a href={waLink(settings.whatsapp)}>Message us on WhatsApp</a> for anything else.</p>
    </div>
  );
}
