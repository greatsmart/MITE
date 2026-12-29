import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { AddToBag } from '@/components/AddToBag';
import { ShareButton } from '@/components/ShareButton';
import { SizeTable } from '@/components/SizeTable';
import { naira } from '@/lib/format';
import { groundStyle, isBottom, isTop } from '@/lib/look';
import { navonOn } from '@/lib/navon';
import { getProduct, getSettings, getVariants, getZones } from '@/lib/shop';
import { SITE_URL } from '@/lib/site';
import { getMember } from '@/lib/supabase-server';
import { waLink } from '@/lib/whatsapp';

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  const title = `${product.name}, ${naira(product.price)}`;
  return {
    title,
    description: product.description,
    alternates: { canonical: `/collection/${product.slug}` },
    openGraph: { title, description: product.description, images: product.images.slice(0, 1).map((url) => ({ url, alt: product.name })) },
  };
}

const lines = (text: string) => text.split('\n').map((l) => l.trim()).filter(Boolean);

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [product, member] = await Promise.all([getProduct(slug), getMember()]);
  // The database hides members' pieces from visitors, so this could be one of them.
  if (!product) {
    if (member) notFound();
    redirect(`/sign-in?next=${encodeURIComponent(`/collection/${slug}`)}`);
  }
  const [variants, zones, settings] = await Promise.all([member ? getVariants([product.id]) : [], getZones(), getSettings()]);
  const bottoms = isBottom(product.type);
  const views = ['front', 'back', 'detail', 'worn'];

  return (
    <article className="detail" style={groundStyle(product)}>
      <div className="gallery" tabIndex={0} role="group" aria-label={`Photos of the ${product.name}`}>
        {product.images.map((src, i) => (
          <Image key={src} src={src} alt={`${product.name} in ${product.colour.toLowerCase()}, ${views[i] ?? `photo ${i + 1}`}`}
            width={1200} height={1500} priority={i === 0} sizes="(min-width: 900px) 60vw, 94vw" />
        ))}
      </div>
      <div className="detail-text">
        <div className="stack">
          <h1>{product.name}</h1>
          <p className="detail-price">{naira(product.price)}</p>
          <p><span className="swatch" style={{ background: product.colour_hex }} />{product.colour}</p>
          <p>{product.description}</p>
        </div>
        <div className="line-foot" style={{ gap: 10, margin: 0 }}>
          {(bottoms || isTop(product.type)) && product.images.length > 0 && <Link className="button plain small" href={`/?${bottoms ? 'bottom' : 'top'}=${product.slug}`}>Style it in the fit room</Link>}
          {navonOn() && <Link className="button plain small" href={`/navon?piece=${product.slug}`}>Ask Navon</Link>}
          <ShareButton className="button plain small" path={`/collection/${product.slug}`} text={`${product.name} by MITE ORIGINALS`} label="Share" />
        </div>

        {member ? (
          <AddToBag variants={variants} />
        ) : (
          <div className="panel">
            <p>Sign in to see sizes and what’s in stock, and to order. It’s free.</p>
            <Link className="button" href={`/sign-in?next=${encodeURIComponent(`/collection/${slug}`)}`}>Sign in to order</Link>
          </div>
        )}

        <div>
          {product.details && <details className="fold" open><summary>Details</summary><div><ul className="bullets">{lines(product.details).map((l) => <li key={l}>{l}</li>)}</ul></div></details>}
          {member && product.type !== 'Accessories' && (
            <details className="fold"><summary>Size guide</summary><div><SizeTable kind={bottoms ? 'bottoms' : 'tops'} /></div></details>
          )}
          {product.care && <details className="fold"><summary>Care</summary><div><ul className="bullets">{lines(product.care).map((l) => <li key={l}>{l}</li>)}</ul></div></details>}
          <details className="fold"><summary>Delivery</summary><div>
            <ul>{zones.map((z) => <li key={z.id}>{z.name}: {naira(z.fee)}{z.eta && `, ${z.eta}`}</li>)}</ul>
          </div></details>
        </div>
        <p><a href={waLink(settings.whatsapp, `Hello, I have a question about the ${product.name}: ${SITE_URL}/collection/${product.slug}`)}>Ask about this piece on WhatsApp</a></p>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        '@context': 'https://schema.org', '@type': 'Product', name: product.name, description: product.description, color: product.colour,
        image: product.images.map((i) => new URL(i, SITE_URL).href), brand: { '@type': 'Brand', name: 'MITE ORIGINALS' },
        offers: { '@type': 'Offer', price: product.price, priceCurrency: 'NGN', url: `${SITE_URL}/collection/${product.slug}` },
      }).replace(/</g, '\\u003c') }} />
    </article>
  );
}
