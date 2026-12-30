import type { Metadata, Viewport } from 'next';
import { Mona_Sans } from 'next/font/google';
import { Header } from '@/components/Header';
import { Opening } from '@/components/Opening';
import { Footer } from '@/components/Footer';
import { SITE_URL } from '@/lib/site';
import './globals.css';

const mona = Mona_Sans({ subsets: ['latin', 'latin-ext'], axes: ['wdth'], variable: '--font-mona', display: 'swap' });

const description = 'Independent unisex streetwear from Kano, Nigeria. Considered everyday pieces for people who live at their own pace.';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'MITE ORIGINALS: beyond the ordinary', template: '%s | MITE ORIGINALS' },
  description,
  openGraph: { siteName: 'MITE ORIGINALS', type: 'website', locale: 'en_NG', description, images: [{ url: '/og.jpg', width: 1200, height: 630, alt: 'MITE ORIGINALS, beyond the ordinary' }] },
  twitter: { card: 'summary_large_image' },
};
export const viewport: Viewport = { themeColor: '#0c0c0e', viewportFit: 'cover' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-NG" className={mona.variable}>
      <body>
        <Opening />
        <a className="skip" href="#main">Skip to content</a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
