import Image from 'next/image';
import Link from 'next/link';
import { JoinPanel } from '@/components/JoinPanel';
import { KanoTime } from '@/components/KanoTime';
import { Piece } from '@/components/Piece';
import { kanoStamp } from '@/lib/format';
import { getMembersOnlyCount, getProducts } from '@/lib/shop';
import { kanoSentence, skyAt } from '@/lib/sky';
import { getMember } from '@/lib/supabase-server';

export default async function Home() {
  const [preview, count, member] = await Promise.all([getProducts(true), getMembersOnlyCount(), getMember()]);
  const now = new Date();
  const sky = skyAt(now);
  const latest = preview.map((p) => p.released_at).sort().at(-1);
  return (
    <>
      <section className="hero" data-sky={sky.name} data-tone={sky.tone}>
        <h1><span>Beyond </span><span>the </span><span>ordinary</span></h1>
        <div className="hero-piece">
          <Image
            src={sky.tone === 'dark' ? '/samples/hero-chalk.webp' : '/samples/hero-indigo.webp'}
            alt="A heavy hoodie with a deep hood and front pocket"
            width={980} height={1170} priority sizes="(min-width: 800px) 43vw, 88vw"
          />
        </div>
        <div className="hero-foot">
          <KanoTime initial={kanoSentence(now)} />
          <Link className="button" href="/collection">See the collection</Link>
        </div>
      </section>

      <section className="section" aria-labelledby="pieces">
        <div className="section-head">
          <h2 id="pieces">Out now</h2>
          {latest && <p>Released {kanoStamp(latest)}, Kano time</p>}
        </div>
        <ul className="pieces spread">
          {preview.map((p) => <Piece key={p.id} product={p} sizes="(min-width: 800px) 50vw, 100vw" />)}
        </ul>
      </section>

      {member ? (
        <div className="section"><Link className="button" href="/collection">See the full collection</Link></div>
      ) : (
        <JoinPanel count={count} />
      )}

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
