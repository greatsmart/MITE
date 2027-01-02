import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { CheckoutForm } from '@/components/CheckoutForm';
import { getBagLines } from '@/lib/bag';
import { getAddresses, getSettings, getZones } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Delivery details', robots: { index: false } };

export default async function Checkout() {
  if (!(await getMember())) redirect('/sign-in?next=/checkout');
  const [lines, zones, addresses, settings] = await Promise.all([getBagLines(), getZones(), getAddresses(), getSettings()]);
  if (!lines.length || lines.some((l) => l.quantity > l.available)) redirect('/bag');
  return (
    <div className="page">
      <h1>Where should we deliver?</h1>
      <CheckoutForm
        request={crypto.randomUUID()}
        zones={zones}
        addresses={addresses}
        paymentNote={settings.payment_note}
        items={lines.map((l) => ({ id: l.variant.id, name: l.product.name, size: l.variant.size, quantity: l.quantity, amount: l.product.price * l.quantity }))}
      />
    </div>
  );
}
