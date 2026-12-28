'use client';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase-browser';

const LONGEST = 2000;

/** Finds the garment in a photo with no background. Returns null for an ordinary photo. */
function cutoutEdges(pen: CanvasRenderingContext2D, width: number, height: number) {
  const { data } = pen.getImageData(0, 0, width, height);
  const clear = (x: number, y: number) => data[(y * width + x) * 4 + 3] < 16;
  if (![[0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]].every(([x, y]) => clear(x, y))) return null;
  let left = width, right = -1, top = height, bottom = -1;
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (clear(x, y)) continue;
    left = Math.min(left, x); right = Math.max(right, x); top = Math.min(top, y); bottom = Math.max(bottom, y);
  }
  return right < 0 ? null : { left, top, width: right - left + 1, height: bottom - top + 1 };
}

/** Shrinks a photo before upload, so pages stay fast. A cut-out keeps its clear background. */
async function shrink(file: File): Promise<{ blob: Blob; cutout: boolean }> {
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const pen = canvas.getContext('2d', { willReadFrequently: true })!;
  const save = (from: HTMLCanvasElement, type: string) => new Promise<Blob>((done, fail) => from.toBlob((b) => (b ? done(b) : fail(new Error('No image'))), type, 0.86));
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
  const edges = file.type === 'image/jpeg' ? null : cutoutEdges(pen, canvas.width, canvas.height);
  if (edges) {
    const cut = document.createElement('canvas');
    const fit = Math.min(1, 1500 / Math.max(edges.width, edges.height));
    cut.width = Math.round(edges.width * fit);
    cut.height = Math.round(edges.height * fit);
    cut.getContext('2d')!.drawImage(canvas, edges.left, edges.top, edges.width, edges.height, 0, 0, cut.width, cut.height);
    // Safari can't write WebP and hands back a PNG instead, which is fine too.
    return { blob: await save(cut, 'image/webp'), cutout: true };
  }
  pen.fillStyle = '#dcdcda';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return { blob: await save(canvas, 'image/jpeg'), cutout: false };
}

export function PhotoPicker({ initial }: { initial: string[] }) {
  const [photos, setPhotos] = useState(initial);
  const [status, setStatus] = useState('');

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const bucket = browserDb().storage.from('products');
    const failed: string[] = [];
    for (const [i, file] of [...files].entries()) {
      setStatus(`Uploading ${i + 1} of ${files.length}…`);
      try {
        const { blob, cutout } = await shrink(file);
        const path = `${crypto.randomUUID()}${cutout ? `-cutout.${blob.type === 'image/webp' ? 'webp' : 'png'}` : '.jpg'}`;
        const { error } = await bucket.upload(path, blob, { contentType: blob.type, cacheControl: '31536000' });
        if (error) throw error;
        const url = bucket.getPublicUrl(path).data.publicUrl;
        setPhotos((p) => [...p, url]);
      } catch {
        failed.push(file.name);
      }
    }
    setStatus(failed.length ? `These didn’t upload: ${failed.join(', ')}. Use JPG or PNG photos.` : 'Photos added. Save the piece to keep them.');
  }

  return (
    <fieldset className="form" style={{ gap: 12 }}>
      <legend><strong>Photos</strong></legend>
      <p className="mute">Use upright photos, 4 by 5, in this order: front, back, detail, worn. The first is the main photo.</p>
      <p className="mute">For the fit room, make the first photo a cut-out: the piece laid flat, with its background removed, saved as PNG. Ordinary photos work too, shown as cards.</p>
      {photos.length > 0 && (
        <ul className="owner-photos">
          {photos.map((src, i) => (
            <li key={src}>
              <input type="hidden" name="images" value={src} />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} />
              {i > 0 && <button type="button" className="text-button" onClick={() => setPhotos([src, ...photos.filter((p) => p !== src)])}>Make main</button>}{' '}
              <button type="button" className="text-button" onClick={() => setPhotos(photos.filter((p) => p !== src))}>Remove<span className="vh"> photo {i + 1}</span></button>
            </li>
          ))}
        </ul>
      )}
      <div className="field">
        <label htmlFor="photo-files">Add photos</label>
        <input id="photo-files" type="file" accept="image/*" multiple onChange={(e) => { const el = e.currentTarget; add(el.files).then(() => { el.value = ''; }); }} />
      </div>
      <p role="status">{status}</p>
    </fieldset>
  );
}
