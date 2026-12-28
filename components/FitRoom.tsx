'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { naira } from '@/lib/format';
import { isCutout } from '@/lib/look';
import { ShareButton } from './ShareButton';

export interface FitPiece { slug: string; name: string; colour: string; price: number; image: string; short: boolean }
type Row = 'top' | 'bottom';

/** Mix any top with any bottom. The address keeps the fit, so a shared link opens the same one. */
export function FitRoom({ tops, bottoms, start }: { tops: FitPiece[]; bottoms: FitPiece[]; start: Record<Row, number> }) {
  const [at, setAt] = useState(start);
  const [way, setWay] = useState<1 | -1>();
  const top = tops[at.top], bottom = bottoms[at.bottom];
  const path = `/?top=${top.slug}&bottom=${bottom.slug}`;
  const cards = !isCutout(top.image) || !isCutout(bottom.image);

  function show(next: Record<Row, number>, direction: 1 | -1) {
    setWay(direction);
    setAt(next);
    window.history.replaceState(null, '', `/?top=${tops[next.top].slug}&bottom=${bottoms[next.bottom].slug}`);
  }
  const step = (row: Row, by: 1 | -1) => {
    const { length } = row === 'top' ? tops : bottoms;
    show({ ...at, [row]: (at[row] + by + length) % length }, by);
  };
  const other = (now: number, length: number) => (length < 2 ? now : (now + 1 + Math.floor(Math.random() * (length - 1))) % length);

  return (
    <>
      <div className="fit" data-cards={cards} data-way={way} role="group" aria-label="Fit room">
        <Reel row="top" pieces={tops} at={at.top} step={step} />
        <Reel row="bottom" pieces={bottoms} at={at.bottom} step={step} />
      </div>
      <div className="fit-bar">
        <p className="vh" aria-live="polite">{top.name} with {bottom.name}, {naira(top.price + bottom.price)}</p>
        <ul>
          {[top, bottom].map((p) => <li key={p.slug}><Link href={`/collection/${p.slug}`}>{p.name}</Link> <span>{naira(p.price)}</span></li>)}
        </ul>
        <p className="fit-total"><span className="vh">Together </span>{naira(top.price + bottom.price)}</p>
        <div className="fit-actions">
          <button type="button" className="button gold" onClick={() => show({ top: other(at.top, tops.length), bottom: other(at.bottom, bottoms.length) }, way === 1 ? -1 : 1)}>Shuffle</button>
          <ShareButton path={path} text={`Rate my fit: ${top.name} with ${bottom.name}`} label="Share this fit" />
        </div>
      </div>
    </>
  );
}

function Reel({ row, pieces, at, step }: { row: Row; pieces: FitPiece[]; at: number; step: (row: Row, by: 1 | -1) => void }) {
  const from = useRef<number | null>(null);
  const swiped = useRef(false);
  const many = pieces.length > 1;
  const now = pieces[at];
  // The neighbours load early, so the next piece is there the moment you tap.
  const near = new Set([at, (at + 1) % pieces.length, (at - 1 + pieces.length) % pieces.length]);
  return (
    <div className={`reel reel-${row}`} data-short={now.short}>
      {many && <button type="button" className="reel-step" aria-label={`Previous ${row}`} onClick={() => step(row, -1)}><Chevron back /></button>}
      <button
        type="button" className="reel-piece" disabled={!many} aria-label={`${now.name} in ${now.colour.toLowerCase()}. Change the ${row}`}
        onPointerDown={(e) => { from.current = e.clientX; swiped.current = false; }}
        onPointerUp={(e) => {
          const moved = e.clientX - (from.current ?? e.clientX);
          if (Math.abs(moved) > 36) { swiped.current = true; step(row, moved < 0 ? 1 : -1); }
        }}
        onClick={() => { if (!swiped.current) step(row, 1); swiped.current = false; }}
      >
        {pieces.map((p, i) => near.has(i) && (
          <Image key={p.slug} src={p.image} alt="" className={i === at ? 'on' : undefined} draggable={false}
            width={row === 'top' ? 938 : 580} height={row === 'top' ? 1050 : p.short ? 650 : 1170}
            priority={i === at} loading={i === at ? undefined : 'lazy'} sizes="(min-width: 800px) 440px, 64vw" />
        ))}
      </button>
      {many && <button type="button" className="reel-step" aria-label={`Next ${row}`} onClick={() => step(row, 1)}><Chevron /></button>}
    </div>
  );
}

const Chevron = ({ back = false }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true"><path d={back ? 'M15 4 7 12l8 8' : 'm9 4 8 8-8 8'} fill="none" stroke="currentColor" strokeWidth="3" /></svg>
);
