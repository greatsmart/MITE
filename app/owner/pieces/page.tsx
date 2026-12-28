import Image from 'next/image';
import Link from 'next/link';
import { OwnerTabs } from '@/components/OwnerTabs';
import { naira } from '@/lib/format';
import { requireOwner } from '@/lib/owner';
import { db } from '@/lib/supabase-server';
import type { Product, Variant } from '@/lib/types';

export default async function OwnerPieces() {
  await requireOwner('/owner/pieces');
  const { data, error } = await (await db()).from('products').select('*, variants(*)').order('position').order('name');
  if (error) throw new Error(error.message);
  const pieces = data as Array<Product & { variants: Variant[] }>;
  const preview = pieces.filter((p) => p.is_preview).length;
  return (
    <>
      <OwnerTabs />
      <div className="section-head"><h1>Pieces</h1><Link className="button" href="/owner/pieces/new">Add a piece</Link></div>
      <p style={{ marginBottom: 24 }}>Visitors can see {preview} of 8 preview pieces. Members see everything in the store.</p>
      <ul className="lines">
        {pieces.map((p) => {
          const stock = p.variants.reduce((n, v) => n + v.stock, 0);
          return (
            <li key={p.id}>
              {p.images[0] ? <Image className="thumb" src={p.images[0]} alt="" width={184} height={230} /> : <span className="thumb" />}
              <div>
                <h3><Link href={`/owner/pieces/${p.id}`}>{p.name}</Link></h3>
                <p>{p.colour}, {naira(p.price)}</p>
                <p className="mute">{p.is_published ? (p.is_preview ? 'Open to visitors' : 'Members only') : 'Hidden'}. {stock ? `${stock} in stock` : 'Sold out'}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </>
  );
}
