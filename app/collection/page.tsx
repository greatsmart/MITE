import type { Metadata } from 'next';
import Link from 'next/link';
import { JoinPanel } from '@/components/JoinPanel';
import { Piece } from '@/components/Piece';
import { navonOn } from '@/lib/navon';
import { getMembersOnlyCount, getProducts, getVariants } from '@/lib/shop';
import { getMember } from '@/lib/supabase-server';
import { PRODUCT_TYPES } from '@/lib/types';

export const metadata: Metadata = { title: 'Shop', alternates: { canonical: '/collection' } };

type Search = Promise<Record<string, string | string[] | undefined>>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, 60) ?? '';

export default async function Collection({ searchParams }: { searchParams: Search }) {
  const [params, member, products] = await Promise.all([searchParams, getMember(), getProducts()]);
  const type = one(params.type);
  const types = PRODUCT_TYPES.filter((t) => products.some((p) => p.type === t));
  const chip = (t: string) => {
    const kept = member ? Object.entries({ q: one(params.q), size: one(params.size), colour: one(params.colour) }).filter(([, v]) => v) : [];
    const query = new URLSearchParams([...(t ? [['type', t]] : []), ...kept]).toString();
    return <li key={t}><Link href={`/collection${query ? `?${query}` : ''}`} scroll={false} aria-current={type === t ? 'true' : undefined}>{t || 'All'}</Link></li>;
  };
  const chips = <nav aria-label="Type of piece"><ul className="chips">{['', ...types].map(chip)}</ul></nav>;
  const sizes = '(min-width: 800px) 25vw, 50vw';

  if (!member) {
    const open = products.filter((p) => !type || p.type === type);
    return (
      <>
        <div className="page" style={{ paddingBottom: 0 }}>
          <h1 className="big">Shop</h1>
          {chips}
          <h2 className="vh">Pieces</h2>
          <ul className="pieces">{open.map((p) => <Piece key={p.id} product={p} sizes={sizes} />)}</ul>
        </div>
        <JoinPanel count={await getMembersOnlyCount()} />
      </>
    );
  }

  const q = one(params.q).toLowerCase(), colour = one(params.colour), size = one(params.size);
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
        <h1 className="big">Shop</h1>
        <p role="status">{shown.length} {shown.length === 1 ? 'piece' : 'pieces'}</p>
      </div>
      {navonOn() && <p><Link href="/navon">Not sure what to pick? Ask Navon</Link></p>}
      <h2 className="vh">Find a piece</h2>
      {chips}
      <details className="fold filters" open={Boolean(q || colour || size)}><summary>Search, size and colour</summary><div>
        <form role="search">
          {type && <input type="hidden" name="type" value={type} />}
          <div className="field search"><label htmlFor="q">Search</label><input id="q" name="q" type="search" defaultValue={one(params.q)} /></div>
          <Pick name="size" label="Size" value={size} options={allSizes} />
          <Pick name="colour" label="Colour" value={colour} options={colours} />
          <button className="button">Show pieces</button>
          {filtered && <Link className="button plain" href="/collection">Clear</Link>}
        </form>
      </div></details>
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
