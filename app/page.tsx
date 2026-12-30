import Image from 'next/image';
import Link from 'next/link';
import { JoinPanel } from '@/components/JoinPanel';
import { FitRoom, type FitPiece } from '@/components/FitRoom';
import { KanoTime } from '@/components/KanoTime';
import { MoonTeePanel } from '@/components/moon-tee/MoonTeePanel';
import { NavonPanel } from '@/components/NavonPanel';
import { Piece } from '@/components/Piece';
import { isBottom, isTop, lightness } from '@/lib/look';
import { navonOn } from '@/lib/navon';
import { getMembersOnlyCount, getProducts } from '@/lib/shop';
import { kanoSentence, skyAt } from '@/lib/sky';
import { getMember } from '@/lib/supabase-server';
import type { Product } from '@/lib/types';

const fitPiece = (p: Product): FitPiece => ({ slug: p.slug, name: p.name, colour: p.colour, price: p.price, image: p.images[0], short: p.type === 'Shorts' });

/** Opens on the shared fit if there is one, or on the piece that stands out most against the sky. */
function opening(pieces: Product[], asked: string | string[] | undefined, dark: boolean) {
  const found = pieces.findIndex((p) => p.slug === asked);
  if (found >= 0) return found;
  const light = pieces.map((p) => lightness(p.colour_hex));
  return Math.max(0, light.indexOf(dark ? Math.max(...light) : Math.min(...light)));
}

export default async function Home({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [asked, pieces, count, member] = await Promise.all([searchParams, getProducts(), getMembersOnlyCount(), getMember()]);
  const now = new Date();
  const sky = skyAt(now);
  const preview = pieces.filter((p) => p.is_preview);
  const withPhoto = pieces.filter((p) => p.images.length);
  const tops = withPhoto.filter((p) => isTop(p.type)), bottoms = withPhoto.filter((p) => isBottom(p.type));
  const dark = sky.tone === 'dark';
  return (
    <>
      <section className="hero" data-sky={sky.name} data-tone={sky.tone}>
        <div className="hero-words">
          <h1><span>Beyond </span><span>the </span><span>ordinary</span></h1>
          <KanoTime initial={kanoSentence(now)} />
        </div>
        {tops.length > 0 && bottoms.length > 0 ? (
          <FitRoom
            tops={tops.map(fitPiece)} bottoms={bottoms.map(fitPiece)}
            start={{ top: opening(tops, asked.top, dark), bottom: opening(bottoms, asked.bottom, dark) }}
          />
        ) : (
          <div className="fit-bar"><Link className="button gold" href="/collection">See the collection</Link></div>
        )}
      </section>

      <section className="section" aria-labelledby="pieces">
        <div className="section-head">
          <h2 id="pieces" className="big">Out now</h2>
          <Image className="sticker" src="/brand/badge.webp" alt="" width={560} height={544} sizes="180px" />
        </div>
        <ul className="pieces spread">
          {preview.map((p) => <Piece key={p.id} product={p} sizes="(min-width: 800px) 50vw, 100vw" />)}
        </ul>
      </section>

      <MoonTeePanel />

      {member ? (
        <div className="section" style={{ paddingBlock: 32 }}><Link className="button" href="/collection">See the full collection</Link></div>
      ) : (
        <JoinPanel count={count} />
      )}

      {navonOn() && <NavonPanel />}

      <section className="section story" aria-labelledby="story">
        <h2 id="story" className="vh">About the label</h2>
        <p>
          MITE ORIGINALS is an independent unisex streetwear label from Kano. We build carefully considered everyday
          pieces around individuality, refined design and contemporary culture, for people who live life at their own pace.
        </p>
        <Link href="/about">More about the label</Link>
      </section>

      <section className="section" style={{ paddingBottom: 'var(--gap)' }} aria-labelledby="how">
        <h2 id="how" style={{ marginBottom: 32 }}>How ordering works</h2>
        <ol className="steps">
          <li><h3>Choose your pieces</h3><p>Sign in, pick your sizes and add them to your bag.</p></li>
          <li><h3>Tell us where to deliver</h3><p>You see the delivery fee and full total before you order.</p></li>
          <li><h3>Send the order on WhatsApp</h3><p>We save it here and open a chat with everything already typed.</p></li>
          <li><h3>Agree payment with us</h3><p>Once it arrives we send your order, and you follow it in your account.</p></li>
        </ol>
      </section>
    </>
  );
}
