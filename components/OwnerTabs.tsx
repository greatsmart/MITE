'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export function OwnerTabs() {
  const path = usePathname();
  const tab = path.startsWith('/owner/pieces') ? 'pieces' : path.startsWith('/owner/delivery') ? 'delivery' : 'orders';
  return (
    <nav className="tabs" aria-label="Owner area">
      <Link href="/owner" aria-current={tab === 'orders' ? 'page' : undefined}>Orders</Link>
      <Link href="/owner/pieces" aria-current={tab === 'pieces' ? 'page' : undefined}>Pieces</Link>
      <Link href="/owner/delivery" aria-current={tab === 'delivery' ? 'page' : undefined}>Delivery and store text</Link>
    </nav>
  );
}
