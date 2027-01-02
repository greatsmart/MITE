# Is the store ready for real customers?

Last security check: 2 January 2027. Most urgent first.

## Before inviting real customers

| Need | State |
|---|---|
| Owner area needs a second step | Done. Each owner links an authenticator app on their next visit to `/owner` |
| Leaked and easy passwords refused | Done, when joining and when changing a password |
| Members can change their password, sign out everywhere and delete their account | Done, on `/account` |
| Age | Joining asks people to confirm they are 18 or older. It is a tick, not proof |
| Privacy and terms pages | Written. A lawyer in Nigeria should check them |
| Email confirmation and "forgot password" | Built, switched off. Needs an email sender (README, "Sign-in codes by email"). Until then anyone can join with an email that isn't theirs, and lost passwords go through WhatsApp |
| Backups | `scripts/backup.sh`, practised on a test copy on 2 January 2027. Nothing runs by itself. Supabase's paid plan makes daily backups |
| Paid plans for Vercel and Supabase | Not yet |
| Real pieces, prices, photos, sizes and stock | Not yet |

## What was attacked on a test copy

| Trick | Before | Now |
|---|---|---|
| Open the owner area with a stolen owner password | Worked | Stopped: needs the code from the owner's phone |
| Keep using a copied sign-in after its owner signs out | Worked for up to an hour | Stopped at once |
| Send the same order twice | Made two orders | Makes one |
| Open many accounts from one Gmail inbox (dots, `+1`) | Worked | Stopped |
| Join with `password123` | Worked | Stopped |
| Read another member's orders or addresses, or change the number in the address bar | Stopped | Stopped |
| Change a price, stock, order total or someone's role | Stopped | Stopped |
| Two owners mark one order paid together | Stock goes down once | Same |
| Upload a photo that carries a location | Removed | Same |

## What can still go wrong

- Without email confirmation, a stranger can join with someone else's email address.
- The join form says when an email already has an account. It can only stop doing that once codes by email are on.
- Password guesses are limited by internet address, not by account. Owners are covered by the second step; members are not.
- A patient person can still make fake orders with several accounts. Stock doesn't move until an owner marks an order paid, so check the money first.
- Sign-in cookies can be read by scripts on the page. Scripts from other sites are blocked.
- The code is public on GitHub. It holds no keys.

## Repeat the check

1. `supabase start`, then `SUPABASE_SERVICE_ROLE_KEY=… npm test`. `tests/security.test.ts` plays the attacker.
2. `npm audit`, and Supabase, Advisors, Security.
3. Practise the restore in `scripts/backup.sh` on a local copy, and compare.

Never run attacks on the live store.
