# Taking real payments

Stripe is in test mode today. The site can tell from the key: while `STRIPE_SECRET_KEY` starts with `sk_test_`, the pricing and billing pages show a test mode notice. With a live key the notice goes away by itself, so there is nothing to delete.

Do these in order. Never paste a key, password or card number in a chat.

## 1. Before you charge anyone
- [ ] Decide who is selling: you as a person (Stripe calls this an individual or sole proprietor) or a company such as an LLC. A lawyer or accountant can say which fits. Put that legal name in the first section of `/terms`, which now says only "the person who runs" the site.
- [ ] If you are under 18, an adult has to be on the Stripe account with you. Stripe says so in section 1.2 of its [services agreement](https://stripe.com/legal/ssa).
- [ ] Check with your school if you are on a visa, a scholarship or a program with rules about running a business.
- [x] Run the newest `supabase/schema.sql` in Supabase's SQL Editor. Done December 23, 2026.
- [x] In Supabase, **Authentication > Rate Limits**, sign-ins raised from 150 to 1,000 every 5 minutes. Done December 23, 2026. The limit is per internet address, and our sign-ins reach Supabase from Vercel's addresses, so many students can share one count.
- [ ] Buy a web domain (often $10 to $15 a year). Billing emails can only be sent from a domain you own.
- [ ] Move Vercel to a paid plan. The free one is for non-commercial use.
- [ ] Raise the monthly spend limit in the Anthropic console, or paying members will hit it.
- [ ] Read `/terms`, above all the part about refunds, and have a lawyer check it.
- [ ] Set `NEXT_PUBLIC_CONTACT_EMAIL` in Vercel to an address buyers can write to. It is shown in public, so do not use a private one.
- [ ] Stripe asks for [more than one way to reach you](https://docs.stripe.com/get-started/checklist/website), such as an email and a phone number, plus clear refund and cancellation rules. The rules are in `/terms`.
- [ ] Settle sales tax. You can ask an accountant, or look at Stripe's [Managed Payments](https://docs.stripe.com/payments/managed-payments), where Stripe is the seller and handles sales tax for [3.5% more a payment](https://support.stripe.com/questions/managed-payments-pricing). Stripe has to approve the product first, and turning it on needs a small code change.
- [ ] Ask the lawyer about automatic renewal laws. About 30 states have one. The pricing page shows the renewal terms beside the button and people can cancel online. A reminder email about 30 days before a yearly plan renews is built, with what [California's section 17602](https://california.public.law/codes/business_and_professions_code_section_17602) asks for. It starts once billing emails are on (step 3) and Stripe sends `invoice.upcoming` (step 4).
- [ ] Ask the lawyer to read Legal Guidance too. It is the part closest to the line between legal information and legal advice, and states draw that line differently.
- [ ] Get written permission from the Supreme Court Database before charging. Its [former site](http://scdb.wustl.edu/about.php) links to a noncommercial license, [CC BY-NC 3.0 US](https://creativecommons.org/licenses/by-nc/3.0/us/), and its new site at Penn State states none. We used it to check and correct dates, authors and labels. If the answer is no, those fixes need another source, such as the Court's own opinions.

## 2. Activate Stripe
- [ ] In Stripe, leave the sandbox and finish the business, identity and bank questions.
- [x] Under **Settings > Business > Branding**, add the logo and color. Done December 23, 2026.
- [ ] Under **Public details**, add a support email.
- [x] Under **Settings > Billing > Customer portal**, in live mode: allow canceling at the end of the billing period, turn **Pause** off, and save. Done December 23, 2026.

## 3. Turn on billing emails
- [ ] Make a free account at https://resend.com (100 emails a day). Add your domain and the DNS records it gives you, and wait for "Verified".
- [ ] In Vercel, add `RESEND_API_KEY` and `BILLING_EMAIL_FROM`, for example `Future Jurist <billing@your-domain.com>`.
- [ ] Leave Stripe's own emails for successful payments and refunds **off** (Settings > Business > Customer emails), or people get two receipts. If you go live before Resend is ready, turn them on instead. Stripe's emails do not cover starting or canceling a plan.

## 4. Add the webhook
Under **Developers > Webhooks**, in live mode, add `https://your-site/api/billing/webhook` and choose exactly these events:

- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.paid`
- `invoice.payment_failed`
- `invoice.upcoming`
- `refund.created`
- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

Without the invoice and refund events there are no receipts, no failed payment emails, no yearly reminders and no refund emails.

Then open **[Settings > Billing > Subscriptions and emails](https://dashboard.stripe.com/settings/billing/automatic)** and set **Upcoming renewal events** to 30 days. California asks for a yearly reminder 15 to 45 days ahead. Leave Stripe's own upcoming renewal email off, or people get two. Both set in the live account on December 23, 2026.

## 5. Switch the keys
- [ ] In Vercel, for **Production** only: `STRIPE_SECRET_KEY` (starts with `sk_live_`), `STRIPE_WEBHOOK_SECRET` and `SUPABASE_SECRET_KEY`. Pro stays off until all three are there.
- [ ] In Supabase's SQL Editor, remove practice purchases: `delete from subscriptions where test; delete from packs where test;`
- [ ] Redeploy.

## 6. Try it with a small real payment
- [ ] Buy one month with your own card.
- [ ] Check that the notice is gone, the account says Pro, the email came, and `/account/billing` has the receipt.
- [ ] Cancel. Check the date on the page and the cancellation email.
- [ ] Refund yourself in Stripe. Check the refund email. Stripe usually keeps its fee.
- [ ] In Stripe, open the webhook and check that every event got a 200.

## Trying the emails for free first
The sandbox works too. Add a webhook in the sandbox with the same events, pointed at the preview address, and put its signing secret in Vercel for **Preview** as `STRIPE_WEBHOOK_SECRET`. Emails from the sandbox say [Practice] in the subject.
