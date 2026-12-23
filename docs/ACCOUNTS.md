# Turning on sign-in

The code is finished. It stays off until you add two settings, and until then every tool is open to everyone. Everything here is free. Set aside about 30 minutes.

Never paste a secret key into the code, an email or a chat.

## 1. Make a Supabase project
1. Go to https://supabase.com, sign up, and choose **New project** on the Free plan.
2. Let it create a database password and save it in your password manager.
3. Open **SQL Editor**, paste everything in `supabase/schema.sql`, and choose **Run**. It should say it succeeded.

## 2. Set up Google sign-in
1. In Supabase, open **Authentication > Sign In / Providers > Google**. Copy the **Callback URL** and leave the page open.
2. In https://console.cloud.google.com, make a project called Future Jurist and open **Google Auth Platform**.
3. Fill in the app name and your email. For audience choose **External**. Use only the basic scopes: `openid`, `email` and `profile`.
4. Under **Clients**, create a **Web application**:
   - Authorized redirect URIs: the Callback URL from step 1. Leave JavaScript origins empty; this site does not use them.
5. Copy the client ID and client secret into the Supabase page, turn Google on and save.
6. Under **Audience**, add each tester's Google address to **Test users**. While the app is in testing, only those people can sign in. To open it to everyone, finish the **Branding** page and choose **Publish app**.

## 3. Tell Supabase where the site lives
In **Authentication > URL Configuration**:
- Site URL: your website address
- Redirect URLs: your website address followed by `/**`, and `http://localhost:3000/**`

## 4. Add the two settings
In Supabase, open **Project Settings > API Keys** and find the project URL and the **publishable** key. Do not use the secret key here. Only paid plans need it, and only on the server (see below).

On your computer, copy `.env.example` to `.env.local` and fill in the first two lines. Restart `npm run dev`. In Vercel, add the same two under **Settings > Environment Variables**, for Preview, Production or both. The next upload to GitHub uses them.

## 5. Try it
Sign up with Google, open a full case, then delete the account from the Account page.

## Email and password (later)
Supabase's built-in mail is only for trying things out and allows very few messages an hour. Connect a mail service under **Authentication > Emails > SMTP Settings** first. Then change the links in two email templates:
- Confirm sign up: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

Last, set `NEXT_PUBLIC_EMAIL_SIGN_IN=on` and redeploy.

## Trying out payments for free
Stripe's test mode costs nothing and cannot take real money. It accepts only made-up cards.

1. Make a free account at https://stripe.com. You can skip the business and bank questions for now.
2. In Stripe's test mode or sandbox, open **Developers > API keys** and copy the **Secret key**. It must start with `sk_test_`.
3. In Vercel, open **Settings > Environment Variables** and add two, for **Preview** only. Never paste them in a chat:
   - `STRIPE_SECRET_KEY`: the key from step 2
   - `SUPABASE_SECRET_KEY`: from Supabase, **Project Settings > API Keys**, the secret key
4. In Stripe's test mode, open **Settings > Billing > Customer portal**, allow canceling at the end of the billing period, turn off **Pause**, and save.
5. Redeploy. The pricing page now says "Test mode". Buy Pro with card 4242 4242 4242 4242, any future date and any three digits. Then cancel it from the Account page.

The product and prices are made by the site from `PRICE` in `lib/plans.ts`, so there is nothing to add in Stripe. Test members share the site's free budget. In test mode, a renewal or a cancellation that takes effect later shows up only after opening Stripe's page from the Account page, or with a webhook.

## Selling Pro for real
Before you start:
- Vercel's free plan is for non-commercial use. Move to a paid plan before charging anyone.
- Raise the monthly spend limit in the Anthropic console, or members will hit it.
- Write short terms and a refund policy. Check the Supreme Court Database license for paid use.
- Ask someone who knows whether you need to collect sales tax.

Then:
1. Finish Stripe's business, identity and bank questions.
2. Set up the customer portal again in live mode: canceling on, **Pause** off.
3. Under **Developers > Webhooks**, add an endpoint at your public site address followed by `/api/billing/webhook`. Send it `customer.subscription.created`, `customer.subscription.updated` and `customer.subscription.deleted`. Stripe cannot get past Vercel's preview login, so the site must be public.
4. In Vercel, for **Production**, add `STRIPE_SECRET_KEY` (the live one), `STRIPE_WEBHOOK_SECRET` and `SUPABASE_SECRET_KEY`. Real payments stay off until all three are there.
5. Remove practice purchases in the SQL Editor: `delete from subscriptions where test;`
6. Redeploy, buy it once with your own card, and refund yourself.

People to email when it opens: `select u.email from auth.users u join profiles p on p.id = u.id where p.wants_pro_at is not null;`

To give someone Pro for free, with their user ID from **Authentication > Users**: `insert into subscriptions (user_id, status, gift) values ('USER-ID', 'active', true);`

## Letting testers in
1. In Google Cloud, open **Google Auth Platform > Audience** and add each tester's Google address under **Test users**. Do not choose **Publish app**.
2. In Vercel, open **Settings > Deployment Protection > Deployment Protection Exceptions**, choose **Add Domain** and enter `futurejurist.vercel.app`. Leave **Vercel Authentication** on.
3. Send testers the address. To close it again, remove the domain from that list.

## Seeing who signed up
In the SQL Editor. Email only the people in this list, because they said yes:

```sql
select name, email, role, school, wants_email_at from profiles where wants_email order by wants_email_at desc;
```

Everyone, by type: `select role, count(*) from profiles group by role;`

Mistake reports: `select created_at, case_id, message from reports order by created_at desc;`

Every marketing email needs a way to opt out. Point people to the Account page and honor replies that ask to stop.

## Good to know
- Free Supabase projects are paused after about a week with little activity. Supabase emails first, and you can restore the project from its dashboard. While it is paused, nobody can sign in.
- `npm run test:sign-in` tests all of this against a stand-in on your computer. Google sign-in has also worked on the real project.
- When `supabase/schema.sql` changes, run the whole file again in the SQL Editor. It keeps everyone's data. Supabase warns about "destructive operations" because the file replaces its own rules and triggers.
- History and notes are private to each person in the app, but anyone with access to your Supabase project can open those tables. The privacy page says you will look only to fix a problem or if the law requires it. Please keep to that.
