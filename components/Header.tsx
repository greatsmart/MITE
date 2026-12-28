import Link from 'next/link';
import { getMember, isOwner } from '@/lib/supabase-server';
import { getSettings } from '@/lib/shop';
import { skyAt } from '@/lib/sky';
import { readBag } from '@/lib/bag';
import { Mark } from './Mark';
import { TopBar } from './TopBar';

export async function Header() {
  const [member, owner, settings, bag] = await Promise.all([getMember(), isOwner(), getSettings(), readBag()]);
  const count = member ? Object.values(bag).reduce((sum, n) => sum + n, 0) : 0;
  return (
    <>
      {settings.notice && <p className="notice">{settings.notice}</p>}
      <TopBar tone={skyAt(new Date()).tone}>
        <Link className="wordmark" href="/"><Mark /><span className="wordmark-name"><span>MITE </span><span>ORIGINALS</span></span></Link>
        <nav aria-label="Main">
          <ul>
            <li><Link href="/collection">Collection</Link></li>
            <li className="roomy"><Link href="/about">About</Link></li>
            {owner && <li className="roomy"><Link href="/owner">Owner</Link></li>}
            <li>{member ? <Link href="/account">Account</Link> : <Link href="/sign-in">Sign in</Link>}</li>
            <li><Link href="/bag">Bag{count > 0 && <> ({count})<span className="vh"> {count === 1 ? 'piece' : 'pieces'}</span></>}</Link></li>
          </ul>
        </nav>
      </TopBar>
    </>
  );
}
