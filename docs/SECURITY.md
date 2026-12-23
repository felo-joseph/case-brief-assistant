# Security

Last checked: December 23, 2026. Written for the person running the site, not only for developers.

## What protects the site today

| Risk | What is in place |
|---|---|
| Someone listening on the network | HTTPS only. Browsers are told to refuse plain HTTP for two years (HSTS). |
| A script sneaking onto a page | A Content-Security-Policy lets pages load code, images and fonts only from this site. Text from AI and other websites is shown as plain text, never as HTML. |
| Our pages hidden inside another site | Framing is blocked (`frame-ancestors 'none'` and `X-Frame-Options: DENY`). |
| A stolen login cookie | The session cookie is hidden from scripts (httpOnly), HTTPS only, and not sent from other sites (SameSite). A separate cookie says only "someone is signed in" so the menu is right. It opens nothing. |
| Forms sent from another website | Every tool and form checks that the request came from this site. |
| Floods and scripts | At most 60 actions a minute per person and 120 per address, on every form, tool and sign-in link. The citation checker allows 20 a minute. |
| One person seeing another's data | Row-level security in the database. The tests try to read other people's rows directly and must fail. |
| Runaway AI cost | Monthly limits per person and for the whole site, counted inside the database. Together they stay under $10 a month. |
| Someone skipping Pro | Pro is checked on the server and again in the database. The browser is never trusted. |
| Fake payment messages | The Stripe signature is checked on every webhook call. We never see card numbers. |
| Harmful uploads | PDFs never reach our server. The browser checks the type, size (50 MB), pages (150) and count, reads the text and sends only that. The server limits the length again. |
| Private text in logs | Logs hold only the kind of error. Never questions, documents or answers. |
| Leaked keys | Keys live only in environment variables. A test fails if anything that looks like a key is in the code. |
| Old packages with known holes | `npm audit` runs on every upload. Dependabot opens update requests once this is on `main`. |

`npm audit` found no known problems, and no keys were found in the project's history.

## Known gaps

- **Scripts written into the page are allowed** (`'unsafe-inline'`). Next.js needs this for pages built ahead of time, which is what keeps them fast. The stricter version uses a one-time code per visit and makes every page slower.
- **The per-minute brake is kept in each server's memory**, so a large attack spread over many servers gets more than the stated number. The monthly limits still hold, because they live in the database.
- **No bot check on sign-up.** Only Google sign-in is open, and Google does its own checks. Add one before opening email sign-up.
- **Nobody outside has tested the site.**

## Your accounts: what to do yourself

1. Turn on two-step sign-in (2FA) on Google first. It guards the sign-in to several of the others. Then GitHub, Vercel, Supabase, Stripe, the Anthropic Console, and your domain registrar when you buy a domain. Use an authenticator app or passkey, not text messages.
2. Save each set of backup codes somewhere that is not your email.
3. In the Anthropic Console, set the monthly spend limit to $10. This is the last stop if everything else fails.
4. In GitHub, open the repository's Settings, then the security page, and turn on secret scanning with push protection if it is offered. GitHub offers it free on public repositories. Private ones may need a paid plan.
5. In Supabase, look over who has access to the project. Do the same in Vercel and Stripe.
6. If a key is ever pasted into a chat, email or screenshot, replace it that day.

## Later, in this order

**Before real payments**
- Have a lawyer read the Terms, the Privacy page and Legal Guidance.
- Put Stripe live keys in Vercel's Production settings only, never in Preview.
- Use Restricted keys in Stripe, with only the permissions the site needs.
- Turn on Supabase backups. Check what the free plan includes first.

**Before email sign-up**
- Add Cloudflare Turnstile (free) to sign-up, log-in and password reset. Supabase has a setting for it.
- Turn on Supabase's check for leaked passwords if the plan includes it.

**With a few hundred users**
- Move the per-minute brake to a shared store, or use Vercel's firewall rules.
- Add error alerts that leave out private text.
- Write a one-page plan for a data leak: who to tell, how fast, and how to shut things off.
- Delete accounts that have not been used for a long time, after a warning email.

**Before selling to schools**
- Pay for an outside security test.
- Look at one-time script codes in the Content-Security-Policy again.
- Expect questions about FERPA, SOC 2 and accessibility.
