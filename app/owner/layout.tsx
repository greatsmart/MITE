import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Owner area', robots: { index: false, follow: false } };

export default function OwnerLayout({ children }: { children: React.ReactNode }) {
  return <div className="page">{children}</div>;
}
