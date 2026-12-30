'use client';
import { usePathname } from 'next/navigation';

/** On the home page and the moon tee page the bar sits on the opening screen and takes its ink colour. */
export function TopBar({ tone, children }: { tone: 'dark' | 'light'; children: React.ReactNode }) {
  const path = usePathname(), moon = path === '/moon-tee';
  return <header className={path === '/' || moon ? 'top top-over' : 'top'} data-tone={moon ? 'dark' : tone}>{children}</header>;
}
