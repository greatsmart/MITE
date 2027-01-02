# MITE ORIGINALS

The online store for MITE ORIGINALS, an independent unisex streetwear label from Kano, Nigeria.

Visitors see up to 8 preview pieces. Members sign in to see the full collection, sizes and stock, and to order with delivery details. The site saves each order, then opens WhatsApp with the order typed out. Payment is agreed in the chat; the site takes none.

Built with Next.js and Supabase, hosted on Vercel. Every push to `main` goes live.

## Run the store

Sign in with the owner account and open **Owner**. The first time, the site helps you link an authenticator app; after that it asks for the app's six digits at each sign-in. `READINESS.md` lists what the store still needs.


- **Orders**: mark each one paid, sent and delivered. Stock goes down when you mark an order paid, and comes back if you cancel a paid order. Customers can cancel their own order until you mark it paid.
- **Pieces**: add pieces and photos, change prices and stock, and choose the 8 open to visitors.
- **Fit room**: the home page mixes any top with any trousers or shorts. It looks best when the first photo of a piece is a cut-out: laid flat, background removed, saved as PNG. The site trims it and puts it on a block of colour picked in `lib/look.ts`. Ordinary photos show as cards.
- **Delivery and store text**: delivery fees, the WhatsApp number, payment and return wording, and the notice bar.
- **Designs**: `/designs` shows the pieces in the works. Their names, fabrics and sizes are in `lib/designs.ts`; leave a fabric or GSM out and the site hides that line. The photos are in `public/designs/`. Smart asked for no downloads on these pages.
- **The Moon Tee**: `/moon-tee` shows one of them in 3D, with its size guide and tech pack. Its words are in `app/moon-tee/page.tsx`, and the pattern that makes the model is in `garments/moon-tee/`.

### Before launch

1. Replace the sample pieces, prices and delivery fees, then clear the notice bar.
2. Replace the link preview image (`public/og.jpg`).
3. Check the size guide in `lib/sizes.ts`. Its measurements are samples.
4. Have the privacy and terms pages checked.
5. Add your domain in Vercel and set `NEXT_PUBLIC_SITE_URL` to it.
6. Turn on order emails and email codes (below).
7. Move Vercel and Supabase to their paid plans. Vercel's free plan doesn't cover commercial sites, and Supabase's free plan pauses when idle and keeps no backups.

### Order emails

Set `SMTP_USER`, `SMTP_PASSWORD` and `ORDER_ALERT_EMAIL` in Vercel, then redeploy. With Gmail, the password is an [app password](https://support.google.com/accounts/answer/185833), not your normal one. Until then the store sends no email.

### Sign-in codes by email

Members use an email and password for now, because codes need an email sender. To switch:

1. In Supabase, open Authentication, then Emails, and add the same SMTP details.
2. In the "Magic link" and "Confirm signup" templates, show the code with `{{ .Token }}`.
3. Set `NEXT_PUBLIC_EMAIL_CODES` to `on` in Vercel and redeploy.
4. Delete the `join` function in Supabase, so accounts can only be made by someone who can read the email.

Accounts made before the switch never proved they own their email address.

### Google sign-in

Turn on Google under Authentication, then Providers, in Supabase. Add `https://<your domain>/auth/callback` to the redirect URLs, then set `NEXT_PUBLIC_GOOGLE_SIGN_IN` to `on` in Vercel.

### Navon, the shop helper

Navon answers members' questions about pieces, sizes, stock and delivery at `/navon`. It reads the shop through the member's own session, and it can't see orders. To turn it on:

1. Apply `supabase/migrations/20261229010000_navon.sql`. It limits questions to 20 a day for each member and 300 for the shop.
2. Set `ANTHROPIC_API_KEY` in Vercel and redeploy. Set a monthly spending limit on the key as well. `AI_MODEL` picks a different Claude model. The default, Claude Opus 5.6, needs 30-day data retention on the Anthropic account.

With `NAVON_LOG_TEXT` set to `true`, chats go to the owner's private training store, for members who leave the switch on. When you delete a member's account, delete their chats there too.

### An owner lost their phone

Put the setup key they wrote down into an authenticator app on the new phone. Without the key, and once you're sure who is asking, run this in the Supabase SQL editor. The site then asks them to set up a new app.

```sql
delete from auth.mfa_factors where user_id = (select id from auth.users where email = 'OWNER-EMAIL');
```

### Backups

`scripts/backup.sh` saves people, orders and pieces to one private file, and says how to restore it.

### A new owner code

Run this in the Supabase SQL editor with a long random code. The code works once, at `/owner/setup`, and expires after 30 days.

```sql
insert into private.owner_codes (code_hash)
values (encode(extensions.digest('YOUR-CODE', 'sha256'), 'hex'));
```

## Develop

You need Node.js 22, Docker and the [Supabase CLI](https://supabase.com/docs/guides/local-development).

```sh
npm install
supabase start              # database, sign-in and sample pieces
cp .env.example .env.local  # use the URL and publishable key that supabase start prints
npm run dev
```

| Command | What it does |
|---|---|
| `npm test` | Unit tests. Add `SUPABASE_SERVICE_ROLE_KEY` from `supabase start` to also test the database rules and run the attacks |
| `npm run typecheck` | Checks types |
| `node scripts/draw-samples.cjs` | Redraws the sample garments |

## Where the rules live

`supabase/migrations/` decides who can see which pieces, what an order costs, and when stock changes. The site reads everything through the visitor's own session, so a mistake in a page can't show hidden pieces or someone else's order. Never put a Supabase secret key in the site.
