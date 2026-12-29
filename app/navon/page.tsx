import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Navon } from '@/components/Navon';
import { navonOn } from '@/lib/navon';
import { STARTERS } from '@/lib/navon-starters';
import { trainingOn } from '@/lib/navon-training';
import { getProduct, getSettings } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Ask Navon', robots: { index: false } };
export const maxDuration = 60;

export default async function NavonPage({ searchParams }: { searchParams: Promise<{ piece?: string | string[]; ask?: string | string[] }> }) {
  if (!navonOn()) redirect('/help');
  const { piece, ask } = await searchParams;
  const starter = typeof ask === 'string' && /^\d$/.test(ask) ? STARTERS[Number(ask)] : undefined;
  const slug = typeof piece === 'string' && /^[a-z0-9-]{1,80}$/.test(piece) ? piece : '';
  if (!(await getMember())) redirect(`/sign-in?next=${encodeURIComponent(slug ? `/navon?piece=${slug}` : starter ? `/navon?ask=${ask}` : '/navon')}`);
  const [product, settings] = await Promise.all([slug ? getProduct(slug) : null, getSettings()]);
  return (
    <div className="page navon">
      <h1>Ask Navon</h1>
      <p>Navon is our AI shop helper. It knows the pieces, sizes, stock and delivery fees, and it can make mistakes. For an order you’ve placed, <a href={waLink(settings.whatsapp)}>message us on WhatsApp</a>.</p>
      <Navon draft={product ? `Tell me about the ${product.name}. ` : starter ?? ''} whatsapp={settings.whatsapp} training={trainingOn()} />
    </div>
  );
}
