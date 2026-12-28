import type { Metadata } from 'next';
import { getSettings } from '@/lib/shop';
import { waLink } from '@/lib/whatsapp';

export const metadata: Metadata = { title: 'Privacy', alternates: { canonical: '/privacy' } };

export default async function Privacy() {
  const { whatsapp } = await getSettings();
  return (
    <div className="page prose stack">
      <h1>Privacy</h1>
      <p>MITE ORIGINALS, in Kano, Nigeria, decides how the information you give this site is used. This page says what we keep, why, and what you can ask us to do.</p>
      <h2>What we keep</h2>
      <ul className="bullets">
        <li>Your email address, so you can sign in. Any password is stored scrambled, and we can’t read it.</li>
        <li>Your orders: the pieces, the prices, your name, phone number, delivery address and any note you add.</li>
        <li>Addresses you choose to save.</li>
        <li>A scrambled form of your internet address for up to a day when you create an account, to stop mass sign-ups.</li>
      </ul>
      <h2>Why we use it</h2>
      <p>To run your account, take and deliver your orders, answer you, and keep records of sales. We don’t sell your information or use it for advertising.</p>
      <h2>Who else handles it</h2>
      <ul className="bullets">
        <li>Supabase stores the site’s data, in Ireland.</li>
        <li>Vercel runs the website.</li>
        <li>WhatsApp carries your order message and our chat, under its own privacy policy.</li>
        <li>Whoever delivers your order gets your name, phone number and address.</li>
      </ul>
      <h2>Cookies</h2>
      <p>We use only the cookies the site needs: one keeps you signed in and one remembers your bag. There are no advertising or tracking cookies.</p>
      <h2>Under 18s</h2>
      <p>Accounts are for people aged 18 or older. If you’re a parent or guardian and think a child has joined, message us and we’ll delete the account.</p>
      <h2>Your choices</h2>
      <p>You can remove saved addresses in your account. You can also ask us for a copy of your information, to correct it, or to delete your account. We may need to keep records of past sales where the law requires it. <a href={waLink(whatsapp, 'Hello, I have a request about my information on the MITE ORIGINALS site.')}>Message us on WhatsApp</a> to ask.</p>
      <p>If you’re not happy with how we handle your information, you can complain to the Nigeria Data Protection Commission.</p>
    </div>
  );
}
