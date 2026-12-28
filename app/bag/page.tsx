import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { setQuantity } from '@/app/actions';
import { QuantitySelect } from '@/components/AutoSelect';
import { getBagLines } from '@/lib/bag';
import { naira } from '@/lib/format';
import { getMember } from '@/lib/supabase-server';

export const metadata: Metadata = { title: 'Your bag', robots: { index: false } };

export default async function Bag() {
  if (!(await getMember())) redirect('/sign-in?next=/bag');
  const lines = await getBagLines();
  if (!lines.length) {
    return (
      <div className="page stack">
        <h1>Your bag is empty</h1>
        <p>Pieces you add will wait here for 30 days.</p>
        <Link className="button" href="/collection">See the collection</Link>
      </div>
    );
  }
  const subtotal = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const short = lines.some((l) => l.quantity > l.available);
  return (
    <div className="page">
      <h1>Your bag</h1>
      <div className="split">
        <ul className="lines">
          {lines.map(({ variant, product, quantity, available }) => (
            <li key={variant.id}>
              {product.images[0] ? <Image className="thumb" src={product.images[0]} alt="" width={184} height={230} /> : <span />}
              <div>
                <h3><Link href={`/collection/${product.slug}`}>{product.name}</Link></h3>
                <p className="mute">{product.colour}, size {variant.size}</p>
                <p>{naira(product.price * quantity)}</p>
                {quantity > available && <p style={{ color: 'var(--alert)' }}>{available ? `Only ${available} left. Lower the quantity to order.` : 'Sold out. Remove it to order the rest.'}</p>}
                <div className="line-foot">
                  {available > 0 && <QuantitySelect action={setQuantity} variant={variant.id} name={`${product.name}, ${variant.size}`} value={quantity} max={available} />}
                  <form action={setQuantity}>
                    <input type="hidden" name="variant" value={variant.id} /><input type="hidden" name="quantity" value="0" />
                    <button className="text-button">Remove<span className="vh"> {product.name}, {variant.size}</span></button>
                  </form>
                </div>
              </div>
            </li>
          ))}
        </ul>
        <aside className="panel">
          <div className="sums"><div className="total" style={{ border: 0, padding: 0 }}><span>Pieces</span><span>{naira(subtotal)}</span></div></div>
          <p>Delivery is added next, once you choose your state.</p>
          {short ? <p className="message error">Fix the pieces marked in red to continue.</p> : <Link className="button wide" href="/checkout">Add delivery details</Link>}
        </aside>
      </div>
    </div>
  );
}
