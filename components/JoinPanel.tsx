import Link from 'next/link';

export function JoinPanel({ count, next = '/collection' }: { count: number; next?: string }) {
  return (
    <section className="join" aria-labelledby="join">
      <h2 id="join">See the full collection</h2>
      <p>
        {count > 0 ? `${count} more ${count === 1 ? 'piece is' : 'pieces are'} open to members, along with sizes and ordering.` : 'Members see sizes and can order.'}{' '}
        Joining is free.
      </p>
      <Link className="button" href={`/sign-in?next=${encodeURIComponent(next)}`}>Sign in or join</Link>
    </section>
  );
}
