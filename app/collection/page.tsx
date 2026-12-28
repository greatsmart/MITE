import type { Metadata } from 'next';
import Link from 'next/link';
import { JoinPanel } from '@/components/JoinPanel';
import { Piece } from '@/components/Piece';
import { getMembersOnlyCount, getProducts, getVariants } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';
import { PRODUCT_TYPES } from '@/lib/types';

export const metadata: Metadata = { title: 'Collection', alternates: { canonical: '/collection' } };

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 60) ?? '';

export default async function Collection({ searchParams }: { searchParams: Search }) {
  const [params, member, products] = await Promise.all([searchParams, getMember(), getProducts()]);
  const sizes = '(min-width: 800px) 25vw, 50vw';

  if (!member) {
    return (
      <>
        <div className="page" style={{ paddingBottom: 0 }}>
          <div className="section-head"><h1>Collection</h1><p>{products.length} pieces open to everyone</p></div>
          <h2 className="vh">Pieces</h2>
          <ul className="pieces">{products.map((p) => <Piece key={p.id} product={p} sizes={sizes} />)}</ul>
        </div>
        <JoinPanel count={await getMembersOnlyCount()} />
      </>
    );
  }

  const q = one(params.q).toLowerCase(), type = one(params.type), colour = one(params.colour), size = one(params.size);
  const variants = products.length ? await getVariants(products.map((p) => p.id)) : [];
  const shown = products.filter((p) =>
    (!type || p.type === type) && (!colour || p.colour === colour) &&
    (!q || `${p.name} ${p.type} ${p.colour} ${p.description}`.toLowerCase().includes(q)) &&
    (!size || variants.some((v) => v.product_id === p.id && v.size === size && v.stock > 0)));
  const colours = [...new Set(products.map((p) => p.colour))].sort();
  const allSizes = [...new Set(variants.map((v) => v.size))];
  const filtered = Boolean(q || type || colour || size);

  return (
    <div className="page">
      <div className="section-head">
        <h1>Collection</h1>
        <p role="status">{shown.length} {shown.length === 1 ? 'piece' : 'pieces'}</p>
      </div>
      <h2 className="vh">Find a piece</h2>
      <div className="filters">
        <form role="search">
          <div className="field search"><label htmlFor="q">Search</label><input id="q" name="q" type="search" defaultValue={one(params.q)} /></div>
          <Pick name="type" label="Type" value={type} options={PRODUCT_TYPES.filter((t) => products.some((p) => p.type === t))} />
          <Pick name="size" label="Size" value={size} options={allSizes} />
          <Pick name="colour" label="Colour" value={colour} options={colours} />
          <button className="button">Show pieces</button>
          {filtered && <Link className="button plain" href="/collection">Clear</Link>}
        </form>
      </div>
      {shown.length ? (
        <ul className="pieces">{shown.map((p) => <Piece key={p.id} product={p} sizes={sizes} />)}</ul>
      ) : (
        <p className="message">No pieces match. <Link href="/collection">Clear the filters</Link> to see everything.</p>
      )}
    </div>
  );
}

function Pick({ name, label, value, options }: { name: string; label: string; value: string; options: readonly string[] }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <select id={name} name={name} defaultValue={value} key={value}>
        <option value="">Any</option>
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
    </div>
  );
}
