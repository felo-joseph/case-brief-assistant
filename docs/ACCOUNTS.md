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
In Supabase, open **Project Settings > API Keys** and find the project URL and the **publishable** key. Do not use the secret key. This site never needs it.

On your computer, copy `.env.example` to `.env.local` and fill in the first two lines. Restart `npm run dev`. In Vercel, add the same two under **Settings > Environment Variables**, for Preview, Production or both. The next upload to GitHub uses them.

## 5. Try it
Sign up with Google, open a full case, then delete the account from the Account page.

## Email and password (later)
Supabase's built-in mail is only for trying things out and allows very few messages an hour. Connect a mail service under **Authentication > Emails > SMTP Settings** first. Then change the links in two email templates:
- Confirm sign up: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

Last, set `NEXT_PUBLIC_EMAIL_SIGN_IN=on` and redeploy.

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
