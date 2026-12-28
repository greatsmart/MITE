'use client';
import { useState } from 'react';

/** Opens the phone's own share sheet. Computers without one get the link copied. */
export function ShareButton({ path, text, label, className = 'button plain' }: { path: string; text: string; label: string; className?: string }) {
  const [said, setSaid] = useState('');
  async function share() {
    const url = new URL(path, window.location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title: 'MITE ORIGINALS', text, url });
      await navigator.clipboard.writeText(url);
      setSaid('Link copied');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setSaid('Couldn’t copy');
    }
    setTimeout(() => setSaid(''), 2500);
  }
  return <button type="button" className={className} onClick={share}><span aria-live="polite">{said || label}</span></button>;
}
