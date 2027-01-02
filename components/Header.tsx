import Link from 'next/link';
import { getMember, getOwnerDoor } from '@/lib/supabase-server';
import { navonOn } from '@/lib/navon';
import { getSettings } from '@/lib/shop';
import { skyAt } from '@/lib/sky';
import { readBag } from '@/lib/bag';
import { waLink } from '@/lib/whatsapp';
import { Mark } from './Mark';
import { PhoneTabs } from './PhoneTabs';
import { TopBar } from './TopBar';

export async function Header() {
  const [member, owner, settings, bag] = await Promise.all([getMember(), getOwnerDoor(), getSettings(), readBag()]);
  const count = member ? Object.values(bag).reduce((sum, n) => sum + n, 0) : 0;
  return (
    <>
      {settings.notice && <p className="notice">{settings.notice}</p>}
      <TopBar tone={skyAt(new Date()).tone}>
        <Link className="wordmark" href="/"><Mark /><span className="wordmark-name"><span>MITE </span><span>ORIGINALS</span></span></Link>
        <a className="top-chat" href={waLink(settings.whatsapp)}>Chat with us</a>
        <nav aria-label="Main">
          <ul>
            <li><Link href="/collection">Shop</Link></li>
            <li><Link href="/designs">Designs</Link></li>
            <li><Link href="/about">About</Link></li>
            {navonOn() && <li><Link href="/navon">Ask Navon</Link></li>}
            {owner && <li><Link href="/owner">Owner</Link></li>}
            <li>{member ? <Link href="/account">Account</Link> : <Link href="/sign-in">Sign in</Link>}</li>
            <li><Link href="/bag">Bag{count > 0 && <> ({count})<span className="vh"> {count === 1 ? 'piece' : 'pieces'}</span></>}</Link></li>
          </ul>
        </nav>
      </TopBar>
      <PhoneTabs member={Boolean(member)} count={count} navon={navonOn()} />
    </>
  );
}
