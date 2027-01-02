'use client';
import { useActionState, useState } from 'react';
import { placeOrder } from '@/app/actions';
import { naira } from '@/lib/format';
import type { Address, Zone } from '@/lib/types';

interface Props {
  /** Names this form, so sending it twice makes one order. */
  request: string;
  zones: Zone[];
  addresses: Address[];
  paymentNote: string;
  items: Array<{ id: string; name: string; size: string; quantity: number; amount: number }>;
}
const EMPTY = { full_name: '', phone: '', state: '', city: '', street: '', landmark: '' };

export function CheckoutForm({ request, zones, addresses, paymentNote, items }: Props) {
  const [state, action, pending] = useActionState(placeOrder, null);
  const [saved, setSaved] = useState(addresses[0]?.id ?? '');
  const [to, setTo] = useState<Omit<Address, 'id'>>(addresses[0] ?? EMPTY);
  const [note, setNote] = useState('');
  const [keep, setKeep] = useState(true);
  const zone = zones.find((z) => z.states.includes(to.state));
  const subtotal = items.reduce((sum, i) => sum + i.amount, 0);
  const field = (name: keyof typeof EMPTY) => ({
    id: name, name, value: to[name], onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setTo({ ...to, [name]: e.target.value }),
  });

  return (
    <form action={action} className="split">
      <input type="hidden" name="request" value={request} />
      <div className="form">
        {addresses.length > 0 && (
          <fieldset className="choices">
            <legend className="sub" style={{ marginBottom: 12 }}>Saved addresses</legend>
            {[...addresses, null].map((a) => (
              <label key={a?.id ?? 'new'}>
                <input type="radio" name="saved" checked={saved === (a?.id ?? '')} onChange={() => { setSaved(a?.id ?? ''); setTo(a ?? EMPTY); }} />
                <span>{a ? `${a.full_name}, ${a.street}, ${a.city}, ${a.state}` : 'A new address'}</span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="pair">
          <div className="field"><label htmlFor="full_name">Full name</label><input {...field('full_name')} autoComplete="name" required minLength={2} maxLength={100} /></div>
          <div className="field"><label htmlFor="phone">Phone number</label><input {...field('phone')} type="tel" autoComplete="tel" inputMode="tel" required pattern="\+?[0-9\s\-]{10,18}" title="A phone number such as 0803 123 4567" /></div>
        </div>
        <div className="pair">
          <div className="field"><label htmlFor="state">State</label>
            <select {...field('state')} autoComplete="address-level1" required>
              <option value="">Choose a state</option>
              {zones.flatMap((z) => z.states).sort().map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <div className="field"><label htmlFor="city">City or area</label><input {...field('city')} autoComplete="address-level2" required maxLength={80} /></div>
        </div>
        <div className="field"><label htmlFor="street">Street address</label><input {...field('street')} autoComplete="street-address" required minLength={3} maxLength={200} /></div>
        <div className="field"><label htmlFor="landmark">Nearest landmark (optional)</label><input {...field('landmark')} maxLength={200} aria-describedby="landmark-help" /><small id="landmark-help">Helps the rider find you.</small></div>
        <div className="field"><label htmlFor="note">Note for us (optional)</label><textarea id="note" name="note" maxLength={500} value={note} onChange={(e) => setNote(e.target.value)} /></div>
        {!saved && <label className="check"><input type="checkbox" name="save" checked={keep} onChange={(e) => setKeep(e.target.checked)} /><span>Save this address for next time</span></label>}
      </div>

      <aside className="panel">
        <h2>Your order</h2>
        <div className="sums">
          {items.map((i) => <div key={i.id}><span>{i.quantity} × {i.name}, {i.size}</span><span>{naira(i.amount)}</span></div>)}
          <div aria-live="polite"><span>Delivery{zone?.eta && ` (${zone.eta})`}</span><span>{zone ? naira(zone.fee) : 'Choose a state'}</span></div>
          <div className="total"><span>Total</span><span>{naira(subtotal + (zone?.fee ?? 0))}</span></div>
        </div>
        {paymentNote && <p>{paymentNote}</p>}
        {state && !pending && <p className="message error" role="alert">{state.text}</p>}
        <button className="button wide" disabled={pending}>{pending ? 'Placing your order…' : 'Place order on WhatsApp'}</button>
        <p className="mute">We save your order, then open WhatsApp with it typed out. Press send there.</p>
      </aside>
    </form>
  );
}
