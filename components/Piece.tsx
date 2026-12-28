import Image from 'next/image';
import Link from 'next/link';
import { naira } from '@/lib/format';
import { groundStyle } from '@/lib/look';
import type { Product } from '@/lib/types';

export function Piece({ product, sizes }: { product: Product; sizes: string }) {
  const [front, second] = product.images;
  return (
    <li className="piece" style={groundStyle(product)}>
      <div className="piece-photo">
        {front && <Image src={front} alt={`${product.name} in ${product.colour.toLowerCase()}`} width={1200} height={1500} sizes={sizes} />}
        {second && <Image src={second} alt="" width={1200} height={1500} sizes={sizes} />}
      </div>
      <div className="piece-text">
        <h3><Link href={`/collection/${product.slug}`}>{product.name}</Link></h3>
        <p>{naira(product.price)}</p>
      </div>
    </li>
  );
}
