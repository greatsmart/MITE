import type { Metadata } from 'next';
import Link from 'next/link';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'About', alternates: { canonical: '/about' } };

export default async function About() {
  const { whatsapp } = await getSettings();
  return (
    <div className="page story" style={{ gap: 40 }}>
      <h1>Made in our own time</h1>
      <p>MITE ORIGINALS is an independent unisex streetwear label based in Kano, Nigeria.</p>
      <p>It’s built around individuality, refined design and contemporary culture. We make carefully considered everyday pieces for people who prefer to live life at their own pace.</p>
      <p>That’s why this site keeps Kano time. The home page takes the colour of our sky, and every release carries the date and hour it came out here.</p>
      <div className="line-foot" style={{ gap: 16 }}>
        <Link className="button" href="/collection">See the collection</Link>
        <a className="button plain" href={waLink(whatsapp)}>Message us on WhatsApp</a>
      </div>
    </div>
  );
}
