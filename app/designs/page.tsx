import type { Metadata } from 'next';
import Link from 'next/link';
import { DesignSheet } from '@/components/DesignSheet';
import { DESIGNS } from '@/lib/designs';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

const description = 'New MITE ORIGINALS pieces in the works: The Moon Tee, baggy joggers and wide-leg trousers, with their sizes.';
export const metadata: Metadata = {
  title: 'Designs in the works', description, alternates: { canonical: '/designs' },
  openGraph: { title: 'Designs in the works', description, url: '/designs', images: [{ url: '/moon-tee/og-3.jpg', width: 1200, height: 630 }] },
};

export default async function Designs() {
  const { whatsapp } = await getSettings();
  return (
    <div className="page designs">
      <header>
        <h1 className="big">In the works</h1>
        <p>These pieces aren’t on sale yet. Look at the fit and sizes, then tell us which one you want first.</p>
      </header>
      {DESIGNS.map((d, i) => (
        <DesignSheet key={d.slug} design={d} first={i === 0}>
          {i === 0
            ? <Link className="button" href="/moon-tee">Turn it around in 3D</Link>
            : <a className="button" href={waLink(whatsapp, `Hello MITE ORIGINALS, I’d like the ${d.name.toLowerCase()} when they’re ready. My size is `)}>Ask for a pair</a>}
        </DesignSheet>
      ))}
    </div>
  );
}
