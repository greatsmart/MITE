import Link from 'next/link';
import { Mark } from './Mark';

export function JoinPanel({ count, next = '/collection' }: { count: number; next?: string }) {
  return (
    <section className="join" aria-labelledby="join">
      <Mark />
      <h2 id="join">{count > 0 ? `${count} more ${count === 1 ? 'piece' : 'pieces'} inside` : 'Come inside'}</h2>
      <p>Members see the whole collection, mix it all in the fit room, pick sizes and order. Joining is free.</p>
      <Link className="button" href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in or join</Link>
    </section>
  );
}
