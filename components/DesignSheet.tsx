import Image from 'next/image';
import type { Design } from '@/lib/designs';
import { Table } from './SizeTable';

/** A flat photo of a design with its measurements marked, next to its details and size table. */
export function DesignSheet({ design, title, first, children }: { design: Design; title?: string; first?: boolean; children?: React.ReactNode }) {
  const { slug, name, fabric, gsm, heads, rows, note } = design;
  const facts = [['Fabric', fabric], ['GSM', gsm], ['Fit', 'Relaxed, boxy'], ['Sizes', rows.map(([s]) => s).join(', ')]].filter(([, v]) => v);
  return (
    <article className="design" id={title ? undefined : slug}>
      <Image src={`/designs/${slug}.webp`} alt={`${name} laid flat, with arrows for ${heads.slice(1).join(', ').toLowerCase()}`} width={1728} height={1600} sizes="(min-width: 1000px) 55vw, 100vw" priority={first} />
      <div>
        <h2>{title ?? name}</h2>
        <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <Table caption={`${name} sizes in centimetres`} heads={heads} rows={rows} />
        <p className="mute">{note} Sizes may change after the first sample.</p>
        <div className="line-foot" style={{ gap: 12 }}>
          {children}
          <a className="button plain" href={`/designs/${slug}-sheet.jpg`} download>Download the sheet</a>
        </div>
      </div>
    </article>
  );
}
