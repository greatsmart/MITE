import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ActionForm } from '@/components/ActionForm';
import { OwnerTabs } from '@/components/OwnerTabs';
import { PhotoPicker } from '@/components/PhotoPicker';
import { SizeRows } from '@/components/SizeRows';
import { requireOwner } from '@/lib/owner';
import { db } from '@/lib/supabase-server';
import { PRODUCT_TYPES, type Product, type Variant } from '@/lib/types';
import { deletePiece, savePiece } from '../../actions';

const kanoInput = (iso?: string) => new Date((iso ? Date.parse(iso) : Date.now()) + 3_600_000).toISOString().slice(0, 16);

export default async function OwnerPiece({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> }) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  await requireOwner(`/owner/pieces/${id}`);
  let piece: (Product & { variants: Variant[] }) | null = null;
  if (id !== 'new') {
    if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
    const { data } = await (await db()).from('products').select('*, variants(*)').eq('id', id).maybeSingle();
    if (!data) notFound();
    piece = data;
  }
  const sizes = piece?.variants.sort((a, b) => a.position - b.position).map(({ size, stock }) => ({ size, stock }));
  return (
    <>
      <OwnerTabs />
      <h1>{piece ? piece.name : 'Add a piece'}</h1>
      <div className="narrow" style={{ marginTop: 24 }}>
        {saved && <p className="message" style={{ marginBottom: 24 }}>Saved.</p>}
        <ActionForm action={savePiece} label="Save piece">
          <input type="hidden" name="id" value={piece?.id ?? ''} />
          <PhotoPicker initial={piece?.images ?? []} />
          <div className="field"><label htmlFor="name">Name</label><input id="name" name="name" required maxLength={80} defaultValue={piece?.name} /></div>
          <div className="pair">
            <div className="field"><label htmlFor="price">Price in naira</label><input id="price" name="price" inputMode="numeric" required defaultValue={piece?.price} /></div>
            <div className="field"><label htmlFor="type">Type</label><select id="type" name="type" required defaultValue={piece?.type ?? ''}><option value="">Choose a type</option>{PRODUCT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
          </div>
          <div className="pair">
            <div className="field"><label htmlFor="colour">Colour name</label><input id="colour" name="colour" required maxLength={40} defaultValue={piece?.colour} /></div>
            <div className="field"><label htmlFor="colour_hex">Colour dot</label><input id="colour_hex" name="colour_hex" type="color" defaultValue={piece?.colour_hex ?? '#888888'} /></div>
          </div>
          <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" required defaultValue={piece?.description} /></div>
          <div className="field"><label htmlFor="details">Details, one per line</label><textarea id="details" name="details" defaultValue={piece?.details} /></div>
          <div className="field"><label htmlFor="care">Care, one per line</label><textarea id="care" name="care" defaultValue={piece?.care} /></div>
          <SizeRows initial={sizes ?? ['S', 'M', 'L', 'XL', 'XXL'].map((size) => ({ size, stock: 0 }))} />
          <div className="pair">
            <div className="field"><label htmlFor="released_at">Released, Kano time</label><input id="released_at" name="released_at" type="datetime-local" required defaultValue={kanoInput(piece?.released_at)} /></div>
            <div className="field"><label htmlFor="position">Place in the list</label><input id="position" name="position" inputMode="numeric" defaultValue={piece?.position ?? 100} aria-describedby="position-help" /><small id="position-help">Lower numbers come first.</small></div>
          </div>
          <div>
            <label className="check"><input type="checkbox" name="is_published" defaultChecked={piece?.is_published} /><span>Show in the store</span></label>
            <label className="check"><input type="checkbox" name="is_preview" defaultChecked={piece?.is_preview} /><span>Open to visitors who haven’t signed in (up to 8 pieces)</span></label>
          </div>
        </ActionForm>
        {piece && (
          <details className="fold" style={{ marginTop: 48 }}><summary>Delete this piece</summary><div>
            <p style={{ marginBottom: 16 }}>Past orders keep their record of it. To take it out of the store for a while, untick “Show in the store” instead. Deleting can’t be undone.</p>
            <ActionForm action={deletePiece} label="Delete piece" button="button plain"><input type="hidden" name="id" value={piece.id} /></ActionForm>
          </div></details>
        )}
        <p style={{ marginTop: 32 }}><Link href="/owner/pieces">All pieces</Link></p>
      </div>
    </>
  );
}
