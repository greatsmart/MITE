import Link from 'next/link';
import { STARTERS } from '@/lib/navon-starters';

/** Introduces Navon on the home page. Each question opens with it already typed. */
export function NavonPanel() {
  return (
    <section className="navon-panel" aria-labelledby="navon">
      <h2 id="navon">Ask Navon</h2>
      <p>Our AI shop helper knows every piece, size and delivery fee. Tell it the plan and it picks the fit.</p>
      <ul>{STARTERS.map((s, i) => <li key={s}><Link href={`/navon?ask=${i}`}>{s}</Link></li>)}</ul>
      <Link className="button gold" href="/navon">Ask your own question</Link>
    </section>
  );
}
