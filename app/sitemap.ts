import type { MetadataRoute } from 'next';
import { getProducts } from '@/lib/shop';
import { SITE_URL } from '@/lib/site';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const pieces = await getProducts(true);
  return ['', '/collection', '/moon-tee', '/designs', '/about', '/help', '/privacy', '/terms', ...pieces.map((p) => `/collection/${p.slug}`)].map((path) => ({ url: `${SITE_URL}${path}` }));
}
