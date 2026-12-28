'use client';
import { usePathname } from 'next/navigation';

/** On the home page the bar sits on the opening screen and takes its ink colour. */
export function TopBar({ tone, children }: { tone: 'dark' | 'light'; children: React.ReactNode }) {
  const home = usePathname() === '/';
  return <header className={home ? 'top top-over' : 'top'} data-tone={tone}>{children}</header>;
}
