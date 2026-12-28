'use client';
import Link from 'next/link';
import { useActionState, useState } from 'react';
import { addToBag } from '@/app/actions';
import type { Variant } from '@/lib/types';

export function AddToBag({ variants }: { variants: Variant[] }) {
  const [state, action, pending] = useActionState(addToBag, null);
  const only = variants.length === 1 && variants[0].stock > 0 ? variants[0].id : '';
  const [picked, setPicked] = useState(only);
  const chosen = variants.find((v) => v.id === picked);
  if (!variants.some((v) => v.stock > 0)) return <p className="message">Sold out for now.</p>;
  return (
    <form action={action} className="form">
      <fieldset>
        <legend><h3>Size</h3></legend>
        <div className="sizes">
          {variants.map((v) => (
            <label key={v.id}>
              <input type="radio" name="variant" value={v.id} required disabled={v.stock === 0} checked={picked === v.id} onChange={() => setPicked(v.id)} />
              <span>{v.size}{v.stock === 0 && <span className="vh"> (sold out)</span>}</span>
            </label>
          ))}
        </div>
        <p className="mute" style={{ marginTop: 10, minHeight: '1.55em' }} aria-live="polite">
          {chosen && (chosen.stock <= 3 ? `Only ${chosen.stock} left in ${chosen.size}` : `${chosen.size} is in stock`)}
        </p>
      </fieldset>
      <button className="button wide" aria-disabled={pending}>{pending ? 'Adding…' : 'Add to bag'}</button>
      <div aria-live="polite">
        {state && !pending && <p className={state.ok ? 'message' : 'message error'}>{state.text}{state.ok && <> <Link href="/bag">View your bag</Link></>}</p>}
      </div>
    </form>
  );
}
