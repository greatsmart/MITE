import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="page stack">
      <h1>We can’t find that page</h1>
      <p>The link may be old, or the piece may have sold through.</p>
      <Link className="button" href="/collection">See the collection</Link>
    </div>
  );
}
