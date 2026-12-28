'use client';
import { useState } from 'react';
import { browserDb } from '@/lib/supabase-browser';

const LONGEST = 2000;

/** Shrinks a phone photo before upload, so pages stay fast and link previews work. */
async function shrink(file: File): Promise<Blob> {
  const photo = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const scale = Math.min(1, LONGEST / Math.max(photo.width, photo.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(photo.width * scale);
  canvas.height = Math.round(photo.height * scale);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = '#dcdcda';
  pen.fillRect(0, 0, canvas.width, canvas.height);
  pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No image'))), 'image/jpeg', 0.86));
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
        const path = `${crypto.randomUUID()}.jpg`;
        const { error } = await bucket.upload(path, await shrink(file), { contentType: 'image/jpeg', cacheControl: '31536000' });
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
