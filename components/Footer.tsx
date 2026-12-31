import Image from 'next/image';
import Link from 'next/link';
import { navonOn } from '@/lib/navon';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

export async function Footer() {
  const { whatsapp } = await getSettings();
  return (
    <footer className="foot">
      <p className="display">Beyond the ordinary</p>
      <div className="foot-cols">
        <Image src="/brand/badge.webp" alt="MITE ORIGINALS" width={560} height={544} sizes="140px" />
        <div>
          <p>MITE ORIGINALS is an independent unisex streetwear label based in Kano, Nigeria.</p>
          <a href={waLink(whatsapp)} style={{ textDecoration: 'underline', marginTop: 8 }}>Message us on WhatsApp</a>
        </div>
        <ul>
          <li><Link href="/collection">Shop</Link></li>
          <li><Link href="/designs">Designs in the works</Link></li>
          <li><Link href="/about">About</Link></li>
          <li><Link href="/account">Your account</Link></li>
        </ul>
        <ul>
          {navonOn() && <li><Link href="/navon">Ask Navon</Link></li>}
          <li><Link href="/help#delivery">Delivery</Link></li>
          <li><Link href="/help#returns">Exchanges and returns</Link></li>
          <li><Link href="/help#sizes">Size guide</Link></li>
        </ul>
        <ul>
          <li><Link href="/privacy">Privacy</Link></li>
          <li><Link href="/terms">Terms</Link></li>
        </ul>
      </div>
    </footer>
  );
}
