import type { Metadata } from 'next';
import Link from 'next/link';
import { FlatTee } from '@/components/moon-tee/FlatTee';
import { MoonTeeStage } from '@/components/moon-tee/MoonTeeStage';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

const description = 'Turn the moon tee around in 3D: a boxy black tee in 260 GSM cotton with a beige front panel and a knitted collar.';
export const metadata: Metadata = {
  title: 'Moon tee', description, alternates: { canonical: '/moon-tee' },
  openGraph: { title: 'Moon tee', description, url: '/moon-tee', images: [{ url: '/moon-tee/og-2.jpg', width: 1200, height: 630 }] },
};

const MADE = [
  ['Fabric', '100% cotton, 260 GSM. Heavy enough to hold its shape.'],
  ['Fit', 'Wide, boxy body with dropped shoulders and short, wide sleeves.'],
  ['Front', 'One beige panel from chest to hem, set into black.'],
  ['Collar', 'Knitted rib, with Mite Originals printed inside the neck.'],
  ['Stitching', 'Black thread, two rows on the panel, sleeves and hems.'],
  ['Back', 'All black, with the twisted monogram low on the right.'],
];

export default async function MoonTee() {
  const { whatsapp } = await getSettings();
  return (
    <>
      <section className="tee-hero">
        <div className="tee-words">
          <h1>Moon <span>tee</span></h1>
          <p>In the works. Drag to turn it.</p>
        </div>
        <MoonTeeStage />
      </section>

      <section className="section tee-made" aria-labelledby="made">
        <div>
          <h2 id="made">How it’s made</h2>
          <dl>{MADE.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}</dl>
        </div>
        <FlatTee />
      </section>

      <section className="section tee-ask" aria-labelledby="ask">
        <h2 id="ask">Want one when it’s ready?</h2>
        <p>The moon tee isn’t on sale yet. Tell us your size on WhatsApp and we’ll reply there.</p>
        <div className="line-foot" style={{ gap: 16 }}>
          <a className="button" href={waLink(whatsapp, 'Hello MITE ORIGINALS, I’d like the moon tee when it’s ready. My size is ')}>Ask for the moon tee</a>
          <Link className="button plain" href="/collection">See the collection</Link>
        </div>
      </section>
    </>
  );
}
