import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { removeAddress, signOut } from '@/app/actions';
import { AccountSafety } from '@/components/AccountSafety';
import { Status } from '@/components/OrderParts';
import { kanoDate, naira } from '@/lib/format';
import { getAddresses, getMyOrders } from '@/lib/shop';
import { trainingOn } from '@/lib/navon-training';
import { getMember, getOwnerDoor } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Your account', robots: { index: false } };

export default async function Account() {
  const member = await getMember();
  if (!member) redirect('/sign-in?next=/account');
  const [orders, addresses, owner] = await Promise.all([getMyOrders(member.id), getAddresses(), getOwnerDoor()]);
  return (
    <div className="page">
      <h1>Your account</h1>
      <div className="line-foot" style={{ marginTop: 16 }}>
        <span>{member.email}</span>
        <form action={signOut}><button className="text-button">Sign out</button></form>
        {owner && <Link href="/owner">Owner area</Link>}
      </div>
      <div className="split">
        <section className="stack">
          <h2 className="sub">Orders</h2>
          {orders.length ? (
            <ul className="rows">
              {orders.map((o) => (
                <li key={o.id}><Link className="row" href={`/orders/${o.number}`}>
                  <span><strong>{o.number}</strong><br />{kanoDate(o.created_at)}, {o.order_items.reduce((n, i) => n + i.quantity, 0)} {o.order_items.length === 1 && o.order_items[0].quantity === 1 ? 'piece' : 'pieces'}</span>
                  <span>{naira(o.total)}</span><Status status={o.status} />
                </Link></li>
              ))}
            </ul>
          ) : (
            <p>You haven’t ordered yet. <Link href="/collection">See the collection</Link></p>
          )}
        </section>
        <section className="stack">
          <h2 className="sub">Saved addresses</h2>
          {addresses.length ? (
            <ul className="rows">
              {addresses.map((a) => (
                <li key={a.id} className="row">
                  <span>{a.full_name}<br />{a.street}<br />{a.city}, {a.state}<br />{a.phone}</span>
                  <form action={removeAddress}><input type="hidden" name="id" value={a.id} /><button className="text-button">Remove<span className="vh"> address at {a.street}</span></button></form>
                </li>
              ))}
            </ul>
          ) : (
            <p>Save an address when you check out and it will be here next time.</p>
          )}
        </section>
      </div>
      <section className="stack" style={{ marginTop: 56 }}>
        <h2 className="sub">Sign-in and safety</h2>
        <AccountSafety email={member.email} owner={Boolean(owner)} passwords={process.env.NEXT_PUBLIC_EMAIL_CODES !== 'on'} keptChats={trainingOn()} />
      </section>
    </div>
  );
}
