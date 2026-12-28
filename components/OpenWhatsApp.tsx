'use client';
import { useEffect } from 'react';

/** Right after checkout, opens the chat once. Coming back or refreshing doesn't open it again. */
export function OpenWhatsApp({ href }: { href: string }) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (!url.searchParams.has('send')) return;
    const id = setTimeout(() => {
      url.searchParams.delete('send');
      window.history.replaceState(window.history.state, '', url);
      window.location.assign(href);
    }, 1200);
    return () => clearTimeout(id);
  }, [href]);
  return <a className="button" href={href}>Send order on WhatsApp</a>;
}
