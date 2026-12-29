'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const ICONS = {
  Fits: 'M8 3 2 7l2.5 4L7 9.500V21h10V9.500L19.500 11 22 7l-6-4a4 4 0 0 1-8 0Z',
  Shop: 'M4 4h5.500v5.500H4zM14.500 4H20v5.500h-5.500zM4 14.500h5.500V20H4zM14.500 14.500H20V20h-5.500z',
  Navon: 'M4 4h16v12h-8l-5 4.500V16H4z',
  Bag: 'M5 8h14l1 13H4zM8.500 8V6.500a3.500 3.500 0 0 1 7 0V8',
  Account: 'M12 12a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9ZM3.500 21a8.500 7 0 0 1 17 0Z',
};

/** On phones the menu sits at the bottom, where a thumb reaches it. */
export function PhoneTabs({ member, count, navon }: { member: boolean; count: number; navon: boolean }) {
  const path = usePathname();
  const tabs = [
    { name: 'Fits', href: '/', on: path === '/' },
    { name: 'Shop', href: '/collection', on: path.startsWith('/collection') },
    ...(navon ? [{ name: 'Navon', href: '/navon', on: path === '/navon' } as const] : []),
    { name: 'Bag', href: '/bag', on: path === '/bag' || path === '/checkout' },
    { name: 'Account', href: member ? '/account' : '/sign-in', on: /^\/(account|sign-in|orders|owner)/.test(path) },
  ] as const;
  return (
    <nav className="phone-tabs" aria-label="Main">
      <ul>
        {tabs.map(({ name, href, on }) => (
          <li key={name}>
            <Link href={href} aria-current={on ? 'page' : undefined}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[name]} /></svg>
              {name === 'Account' && !member ? 'Sign in' : name}
              {name === 'Bag' && count > 0 && <span className="tab-count">{count}<span className="vh"> {count === 1 ? 'piece' : 'pieces'}</span></span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
