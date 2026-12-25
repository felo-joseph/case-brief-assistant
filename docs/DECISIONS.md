# Decisions

## 2026-12-22: Rebuild instead of extending the current site
**Status:** Proposed in Phase 0.
**Why:** The site has no accounts, database, limits or tests. Keep the visual style, section definitions and grounding rule.

## 2026-12-22: Lead with "argue both sides" practice for pre-law undergraduates
**Status:** Proposed in Phase 1. Needs Felo's approval.
**Why:** General AI law study tools are crowded, and law students usually get research platforms through school. See research.md, sections 3 and 4.

## 2026-12-22: Do not use a CourtListener membership in the paid product
**Status:** Proposed. A commercial agreement or open data is needed.
**Why:** Free Law Project bars membership API access from powering revenue-positive products. See research.md, section 5.

## 2026-12-22: Launch free, with no payments for now
**Status:** Decided by Felo.
**Why:** Learn whether students use it before charging. Leave Stripe out of the first version.
**Consequences:** AI usage still costs money, so accounts, daily limits and a monthly spending cap are required from day one. CourtListener's membership API may be allowed while the project is pre-revenue, but this must be confirmed with Free Law Project in writing. It must be revisited before charging.

## 2026-12-22: No LSAT or bar prep
**Status:** Decided by Felo.
**Why:** Competition is too strong.

## 2026-12-22: Audience is undergraduates and law students
**Status:** Felo wants both. Proposed: one product for both, with early testing focused on undergraduates.

## 2026-12-22: First version has four features
**Status:** Decided by Felo.
**What:** Both Sides, Is This Case Real?, Read With Me, Flip the Facts.

## 2026-12-22: Search our own copy of Supreme Court cases first
**Status:** Proposed in spec.md, section 2.
**Why:** Free data, no outside rate limit, and a good fit for undergraduate courses. Harvard's data ends June 2014, so later opinions must be added.

## 2026-12-22: Extract PDF text in the browser
**Status:** Proposed in spec.md, section 4.
**Why:** The original file stays on the student's device, and cost falls from roughly $0.23-0.32 to $0.08 for 30 pages.

## 2026-12-22: Do not split long documents by default
**Status:** Proposed. Replaces the map-reduce idea in the original brief.
**Why:** The model can read 150 pages at once, and splitting can lose context.

## 2026-12-22: Spend at most $10 a month
**Status:** Decided by Felo.
**What:** The cap covers student use and our own testing. Use free hosting and database plans, about 500 cases to start, and a first test with 10 students.
**Why:** This is a free student project. Any increase needs Felo's approval.

## 2026-12-22: Ship the case library as a file, not in Supabase
**Status:** Built. Changes spec.md, sections 2 and 6.
**Why:** `data/library.db` (SQLite with full-text search, about 48 MB) needs no account, costs nothing and never pauses. Supabase is now only for sign-in and usage limits, which are not built yet.
**Consequences:** Updating cases means running `npm run library:build` and committing a new 48 MB file, so do it a few times a year, not weekly. GitHub refuses files over 100 MB. Search matches words, not meaning.

## 2026-12-22: Check other courts against Harvard's public files
**Status:** Built.
**Why:** The checker can cover federal and state court books without CourtListener. Only a reporter and volume number are sent to Harvard.
**Consequences:** Works only while Harvard's site is up. If it is down the answer is "Could not check", never "Not found".

## 2026-12-22: Later-history warnings must have a source
**Status:** Built.
**What:** Warnings come from Congress's table (to 2016) or from a hand-checked list where the builder must find the exact words in the later case. Every other case says it has not been fully checked.

## 2026-12-22: Label sample screens and keep AI out for now
**Status:** Built. Both Sides and Flip the Facts show hand-written samples. There is no AI code or key in the new app.

## Known gaps
- Buckley v. Valeo, 424 U.S. 1, is missing from Harvard's files.
- Harvard's text is scanned, so it has some letter errors. Text from Supreme Court PDFs can have small line-break errors.
- Volume 573 and later: a wrong page is reported as "Could not check" unless a case starts there.
- The request limit is per server, held in memory. Real limits need sign-in.
- Not yet tested on Vercel.

## 2026-12-22: Colorful redesign

- Felo found the navy and cream look bland and pointed to questlearning.co. We borrowed its ideas (bold color, big plain headlines, a demo beside each feature, numbered steps, questions, full footer), not its colors, words or pictures.
- Teal means the Court and coral means the other side. Each tool has its own color, set once in `lib/tools.ts` along with its name, description and steps.
- Left out on purpose: testimonials, fake live activity and pricing. We have no real users to quote yet and the site is free.

## 2026-12-22: The name is Future Jurist

Chosen by Felo, with an FJ logo. The name lives in `lib/brand.ts`. One web search found no law product with this name. That is not a trademark check.

## 2026-12-22: Free accounts, with a preview for visitors

- Asked for by Felo, to learn who uses the site and follow up with people who agree to it.
- Visitors can search, read the opening of any case, see both samples, use the PDF reader and check 5 citations at a time. An account opens the rest. Cases quoted in our samples stay fully open so anyone can check the quotes, and every case links to its free original.
- The limits are enforced on the server.
- Email is opt-in and the box starts empty. The database records when someone agreed.
- Sign-in uses Supabase. With no settings, accounts are off and everything is open. No secret key is used.
- Google first. Email and password is built but off until a mail service is connected.

## 2026-12-22: Check every case against an outside record

See `ACCURACY.md`. We do not claim to be 100% accurate, because scanned text has errors and we have not compared every word.

## 2026-12-22: Say that the samples were drafted with AI

The site used to say they were written by hand. That was wrong, so it was changed.

## 2026-12-22: Ask a legal question, with sources

- Asked for by Felo: any legal question, simple or complex, with sources students can open.
- Common questions have prepared answers in `lib/answers.ts`. They are free to show and open to everyone. `npm run answers:check` opens each source and confirms the exact quote is still there. Run it now and then.
- Other questions are looked up live by Claude Haiku 5.5 with web search, limited to the official and reference sites in `lib/answer-shape.ts`. Links and quotes come from the search result. With no trusted link, the reader gets no answer. In testing, one answer called a lawyer's filing "one court", so papers filed on supremecourt.gov are now left out and the AI is told to check who wrote each source. Another answer cited a public petition kept by the National Archives, so archives.gov, house.gov, senate.gov and loc.gov are limited to their main sites.
- A lookup costs about 2 to 3 cents, almost all of it for searching. Limits: 8 a day per person and 160 a month for the whole site, which is about $5, half of the $10 cap. A failed lookup still counts. The database counts before anything is spent, and never stores the question there.
- Lookups are off unless accounts and `ANTHROPIC_API_KEY` are both set.

## 2026-12-22: Navy, burgundy and brass, with real courtrooms

- Felo wanted the site to feel like entering the law. Navy now means the Court and burgundy the other side. The teal and coral are gone.
- The logo is a white F with a brass J, in `components/icons.tsx` and `app/icon.svg`.
- Photos are by Carol M. Highsmith, Library of Congress, public domain, from Wikimedia Commons. They are credited on the About page.
- The top bar has two rows on wide screens so nothing is crowded. Only the tools stay in view while scrolling.

## 2026-12-22: Accounts keep a history and notes

- Felo asked for a reason to have an account: saved history or saved responses.
- Cases opened and citation checks are saved automatically, and people can pause that. Results from a PDF are saved only when someone presses the button.
- We save the results of a reading, never the PDF or its text. The site promises documents stay on the reader's device.
- We added private notes on each case, because there are no question-and-answer tools yet. Answers can go in the same history once Both Sides and Flip the Facts are live.
- Each person keeps their newest 300 items and notes on up to 500 cases. Everything goes when the account is deleted.

## 2026-12-23: Find precedent, for and against

- Asked for by Felo: add a case as a PDF and get precedent for your argument, plus the cases the other side could use.
- It can only show the Supreme Court cases in our library. Claude Haiku 5.5 reads the document, picks from the list of cases and suggests search words. We pull the matching passages, and a second round picks the best ones for each side. A case with several legal issues gets a separate search for each, up to three. In the first live test it covered only one issue of three and missed that the student had won the closest case, so the prompt now deals with both.
- The site checks the result before showing it. A case must be in the library, the quote must be in our copy word for word, and any sentence that names a case we did not supply is dropped. Pages, opinion labels and warnings come from our records, not from the AI. Overruled cases are not offered as support, and we warn when the document itself cites one.
- This is the first tool that sends a person's document to an AI. The PDF is opened in the browser, only its text is sent, and it is not saved or logged. People tick a box first that says it is not a real client's file. The privacy page, About page and FAQs say so.
- A search costs about 1 cent. Limits: 5 a day per person and 200 a month for the site, about $3 at most. With live questions that is about $8, inside the $10 cap.
- It does not search state or lower federal courts. That would need another source, such as CourtListener.

## 2026-12-23: A cursive logo

- Felo wanted something more professional, in cursive. It is now a white F and a brass J woven together on a navy seal. The letters are drawn from Petit Formal Script, which is free to use under the SIL Open Font License.

## 2026-12-23: Fewer tools, with Find Precedent first

- Felo asked which tools were not worth keeping. Flip the facts was the least likely to be used, because it only had one sample. Both sides was next: Find Precedent does the same job with the student's own case. Both are gone.
- Read with me was mostly a PDF opener. Opening a PDF is now part of Is it real?.
- The order is Find Precedent, Cases, Is it real?, Ask a question. Old addresses lead to the nearest tool.

## 2026-12-23: 1,223 cases, with other courts

- 1,076 Supreme Court cases, chosen by how often later cases cite them and by what courses assign, plus 147 well-known cases from other federal and state courts, mostly in contracts, torts, property and criminal law.
- A state or lower court case always shows its court and says who has to follow it. The AI is told the same.
- Harvard's free files are the source, because they need no account or fee. Naruto v. Slater was left out because we could not tell who wrote its main opinion.
- The library file is 75 MB. GitHub refuses files over 100 MB, so growing much further needs a different way to store it.

## 2026-12-23: An account for everything

- Felo wants an account to be needed even for free tools. Visitors can see what each tool does, one sample, and the name and citation of each case. Reading, searching, checking and asking need a free account.

## 2026-12-23: Free and Pro

- Free each month: 8 questions, 5 precedent searches, 3 briefs, 1 round with a judge. Pro: 100, 60, 60 and 30, and documents about twice as long.
- Pro is $12 a month or $120 a year. If someone used every bit of Pro it would cost about $5.40 in AI, plus about $0.65 in Stripe fees, so at least about $5.90 of each monthly payment is left. These are estimates from our own tests.
- Free use, and gift Pro, share one site-wide budget each month: 160 questions, 200 searches, 120 briefs, 60 rounds. At worst that is about $9.70, inside the $10 cap. Paying members are outside that budget because they cover their own cost. Raise the Anthropic spend limit before selling Pro, or their requests will fail.
- Limits used to be per day. They are now per month and return on the 1st.
- Pro stays off until all five billing settings are present. Until then the page says it is not on sale yet and collects only a yes to one email. We never see card details: Stripe handles payment, and Pro starts only when Stripe tells our server.

## 2026-12-23: Case briefs and practice with a judge

- A brief is made from the opinions in the case. Each reason needs a quote that is in our copy word for word, or it is dropped, and a dissent cannot be used as the Court's reason. A finished brief is kept and shared, so the same case costs money only once.
- After a precedent search, an AI judge asks up to five questions and comments on the answers. It may only name cases from that search.

## 2026-12-23: A free way to try payments

- Stripe test keys turn on a clearly labeled test mode with only two settings. Real keys still need the webhook secret too.
- The price is sent from `lib/plans.ts` with each checkout, so there are no price IDs to copy.
- When someone returns from Stripe, the account page asks Stripe for the plan right away. The webhook still handles renewals.
- Test members count against the site's free budget, because nobody paid. This stops a free test card from running up the AI bill.
- Tried on the preview with Stripe's sandbox on 2026-12-23: buying a month, then canceling. The account page and the database were right both times. Not tried with real Stripe yet: yearly, a failed card, a renewal, the webhook.
- Pausing is off in Stripe's customer portal. Stripe turns it on by default, and the site has nothing to say about a paused plan.

## 2026-12-23: Letting 10 testers in

- Plan: a Deployment Protection Exception in Vercel for futurejurist.vercel.app only. It is free, needs no Vercel account, and keeps every other preview address locked. Password protection costs extra, and the free plan allows only one shareable link.
- Anyone with the address can then see the pages. Only people on Google's test user list can sign in, and every tool that costs money needs a sign-in.
- The preview tells search engines not to list it.

## 2026-12-23: Ten pretend students, and a gap they led to

- `tests/e2e/ten.mjs` signs up ten students at once on this computer, against the real `supabase/schema.sql` and a stand-in AI. It checks accounts, limits, privacy, a test purchase, the monthly budget and deletion. It cannot judge how good AI answers are.
- A real search on the preview had two issues and returned one. The other AI call had failed and nothing said so. Each issue now gets a second try, and an issue with no cases is listed under "Not covered above".
- The failures were time limits: hard issues ran past 32 seconds, and a second, quicker try took about 10. The first try now stops at 25 seconds to leave room.

## 2026-12-23: Billing emails, a billing page and canceling

- Our own emails, sent with Resend, cover every money event: start, renewal, plan change, failed payment, cancellation, undoing one, end, and refund. Stripe's built-in ones do not cover starting or canceling, and Stripe does not send them in test mode.
- Resend is free up to 100 emails a day but sends to other people only from a domain we own. Until `RESEND_API_KEY` and `BILLING_EMAIL_FROM` are set, nothing is sent and no page says it is.
- Stripe tells us about each event through the webhook. If the email fails we answer with an error, so Stripe tries again. `billing_emails` records what went out, so nothing is sent twice.
- The first payment gets one email that is both the welcome and the receipt. A card refused on Stripe's payment page gets no email, because the buyer sees it right there.
- Canceling is on our own page, with the exact end date. If the last payment failed, there is no paid time left, so it ends right away and Stripe stops trying the card.
- There is no button to switch between monthly and yearly yet. If someone is switched in Stripe, the email still goes out.
- The test mode notice follows the Stripe key. It cannot be left on with a live key, or taken off with a test key. Steps to go live are in `docs/GO-LIVE.md`.

## 2026-12-23: A friendlier Find Precedent

- The checkbox about real clients is gone, because it scared people off. A short note asks people to leave out sensitive personal information and says AI reads the text. The rules about confidential files moved to the new Terms of Service.
- The terms are our own draft. A lawyer has not read them. Felo confirmed the refund rule: no refund for time already paid, but we fix mistakes.

## 2026-12-23: Highlights, comments and courses

- On a brief, people can highlight in four colors, underline, and comment on any words. The browser paints the marks, so the brief itself is never changed. Marks are stored as the words plus their position, so they are found again if the text around them moves.
- Courses work like tags, not folders: one case can be in Constitutional Law and Moot Court at once. A course exists while a case is in it, so there are no empty ones to clean up.
- My History now starts with My cases, one row per case with its brief, notes, highlights and courses. Search looks inside all of them.
- Briefs no longer count toward the 300 item limit, and clearing recent activity keeps them. Removing a case asks first and says what goes.
- Highlighting works on briefs only for now, not on the full opinions.

## 2026-12-23: Legal Guidance, Pro only

- Anthropic's usage policy treats advice on one person's legal matter as high risk. A qualified professional has to review each answer before the person sees it. General legal information does not need that. So this tool gives general information, and the code is built to keep it that way.
- Two steps. The first reads the story and papers and names the kind of situation, with names, amounts and dates taken out. The second searches official sites and explains the general rules, and it only gets that short name and the state.
- A deadline or law with no source beside it is dropped, not shown with a warning. We never work out a calendar date, because that depends on how and when papers were delivered. The page says the date on the papers comes first.
- Nothing the person writes or uploads is saved or logged. PDFs are read in the browser and only their text is sent. My History keeps the general result.
- Free is 0 in the database too, so the limit holds even if the site code is wrong. Pro gets 15 a month. To stay under $10, the whole site gets 15 lookups, and precedent searches went from 200 to 155. Raise these before selling Pro widely.
- The personal version, which would weigh someone's own facts and strongest position, needs a licensed lawyer to review each answer. It is not built. That is Felo's decision.

## 2026-12-23: Shorter answers

- Answers start with the short version: one or two sentences for a simple question, up to 100 words when the rule has real exceptions. "Show more detail" opens the rest. Both parts come from one AI call, so the button costs nothing and is instant.

## 2026-12-23: Security pass

- Added a page policy, a hidden session cookie, a per-minute brake on every form and tool, checks for leaked keys, and automatic checks on GitHub. SECURITY.md lists all of it, what is still open, and what Felo does by hand.
- Scripts written into the page are still allowed, because the strict alternative makes every page slower. It is on the roadmap.

## 2026-12-23: New landing page

- The first screen is now something to do, not only something to read. A visitor gets the facts of a real case, votes, and sees how the court ruled and what the dissent said. No account, and no AI cost, because the three cases are prepared.
- Quotes and page numbers in those cases come from our library. The page will not build if one does not match.
- Six long sections became one picker with an example of each tool. Nothing moves by itself, because people skip things that do.
- There are no reviews, user counts or logos. A section for student quotes is ready in lib/demo.ts and stays hidden until there are real ones.
- landing-research.md has the evidence.

## 2026-12-23: Ten students try to break the site

- A second test runs 5 free and 5 Pro students who send nonsense, huge files, odd characters, other people's numbers and many clicks at once (tests/e2e/break.mjs). It runs on this computer with stand-ins, so it costs nothing and touches no real account.
- Fixed: copied text or a PDF with a hidden character could fail to save. Some broken web addresses crashed a page. A broken cancel form crashed. The citation checker accepted requests from other sites. Every tool now stops reading a message once it is too long.
- Clicking twice for the same brief used two briefs, and a class opening one new case at once paid for it once per student. Both now happen once. This holds within one server, so two servers can still each make a copy.
- My History sent every saved result to the browser: 3 MB for 200 searches. It now sends the newest 10 of each kind, and the rest are on pages of 25.
- Still open: when the AI fails, the try counts against the person's monthly limit. Giving it back safely needs a database change.

## 2026-12-23: Drop a paper in Is it real?

- There is a drop box on the home page and on the tool. The home page one finds the citations on the visitor's own device, then hands them to the checker, so someone sees "We found 12 case citations" before they sign up.
- Free checks one PDF at a time and Pro checks five. Neither has a monthly limit, because a check costs us nothing and it is the best reason to try the site. The number of files is counted in the browser, so it is a convenience for Pro and not a hard wall.
- Took the notices off the Legal Guidance form and the sample note off the home page at Felo's request. The finished guidance still says that AI wrote it and that it is general information, and Privacy says what is sent to AI.
- The landing page shows five cases for each subject. The Cases page shows them all.
- The Anthropic account now stops at $10 a month, on top of our own limits.

## 2026-12-23: Not launched yet
- Felo wants to keep improving the site before an official launch. futurejurist.vercel.app still shows the `rebuild` preview, and `main` is unchanged.
- Ready for launch day: `robots.txt`, `sitemap.xml` and a picture for shared links. Until then the preview still asks search engines not to list it. The address is `SITE` in `lib/brand.ts`.
- Do not put a Stripe test key on the official site. Anyone could get Pro with a made-up card. Without a key, Pro says it is not on sale yet and takes names for a waiting list. `docs/GO-LIVE.md` has the steps to start selling.
- Still needed to launch: the two public Supabase settings turned on for Production in Vercel, "Publish app" in Google, `main` moved to this version, and the address pointed at `main`.

## 2026-12-23: Pro is $15 a month
- Felo raised the monthly price from $12 to $15, and the yearly price from $120 to $125. A year works out to $10.42 a month and saves $55. This replaces the prices above.
- If a member used every bit of Pro, about $8 of each $15 would be left after AI and card fees. This is an estimate from our own tests.
- Nobody has paid yet, so no paying member is affected. Checkout reads `PRICE` in `lib/plans.ts`. A practice plan bought earlier keeps its $12 price in Stripe.

## 2026-12-23: A 50-student test, and what it changed

- `tests/e2e/fifty.mjs` runs 25 free and 25 Pro students against a full copy of the site with stand-ins for the database, Stripe and the AI. `class` is a normal class period. `attack` tries to break things.
- Fixed: a page of digits froze the server for over 20 seconds. A silent database hung every page, and now requests give up after 5 seconds, then after 1.2 for a while. More than about 60 people could not sign in together from one campus network, so signing in has its own count of 400 a minute. An AI answer had no length limit.
- A use is given back when the AI fails, up to 10 times a month a person. It still counts toward the site's own budget, so the $10 cap holds. This needs the newest `schema.sql` in Supabase. Until then the site works as before.
- What this does not prove: the test runs on one computer. Vercel, Supabase and Anthropic have their own limits, and Supabase limits sign-ins too. Check **Authentication > Rate Limits** there before a big launch.

## 2026-12-23: A bolder logo

- The thin script and ring disappeared at the size of a browser tab. The marks of Quimbee, LegalZoom, Harvey, Rocket Lawyer, Clio and Oyez are bold, use one or two colors and have no rings.
- The logo is still a cursive white F and brass J on navy, now drawn from Lobster (SIL Open Font License) on a rounded tile. The header, the tab and the iPhone icon use the same drawing.

## 2026-12-23: Legal Guidance and terms

- A deadline whose number is not in the words we can quote says "Confirm this number with the court." It is shown, not hidden, because a person is safer knowing that a limit exists.
- Added: a housing help note, the state's official court site, the date it was looked up, and common situations to start from.
- `/terms` now says what each tool gives and does not give, with limits read from `lib/plans.ts`. It leaves out who the seller is, which state's law applies and how disputes are settled. A lawyer should decide those.
- The pricing page shows the renewal terms beside the Pro button.

## 2026-12-23: Legal Guidance, tested with the real AI

- Five made-up situations on the preview (Texas debt suit, California eviction, New York deposit, Georgia wages, a federal right-to-sue notice). All five finished in about 30 seconds. Georgia and the federal one had the right limits.
- Texas gave the right 14 days, then called an undated court document "newer" and muddied it. California put an outdated 5 days ahead of the current 10 court days, because we told it to give the shorter one first. New York lost the sentence with the 14-day rule, because it had no source, and kept the one that depended on it.
- Now: statewide court pages and current law come before county pages, handouts, orders and drafts. Each deadline has to stand alone with its own source. New York bills that never became law are not used. A section number that is not in the quoted source is flagged. Copied lines that speak to "you", and talk about the search, are cut without losing a time limit.
- Someone who already moved out no longer gets the warning about losing a home.

## 2026-12-23: Yearly reminder email

- Sent once per renewal when Stripe sends `invoice.upcoming`. Yearly plans only, and not if the plan is set to end.
- Stripe decides how many days ahead. It must be set to 30 in the dashboard. The server logs a warning if a reminder goes out fewer than 15 or more than 45 days ahead.

## 2026-12-23: A modern logo and one palette

- Felo asked for a modern "aura" mark. The cursive FJ is gone. F and J are now one white line that shares a top bar, like a doorway, on a tile that glows from blue through pink to gold. It was drawn by us, so there is no font license to follow.
- Twelve versions were compared at 170, 48, 32 and 16 pixels on white and on navy. This one stayed readable at all of them.
- One drawing, two files that must match: `public/logo.svg` (header, footer, sign-up) and `app/icon.svg` (browser tab). `app/apple-icon.png` is the same drawing for phones, and `public/photos/share.jpg` is the picture shown when a link is shared.
- The site colors come from the logo: indigo buttons, deep navy bars and a warmer gold. The flat gold panels became a soft version of the glow (`.aura` for dark text, `.aura-deep` for white text). Blue still means the Court and burgundy still means the other side.
- The name in the header is set in Figtree, to match the mark. Headings stay in the serif.
- The first Stripe logo had dark letters on a clear background, so it vanished on the navy checkout page. The new one is white on its own navy panel, and the Stripe brand color is the same navy (#14174f).

## Silver logo, sign up first, and extra packs
- **Logo.** Black and silver, at the owner's request. F and J hang from one bar and lean, and the J passes in front of the F. The browser tab uses a heavier drawing so it reads at 16 pixels. Site colors did not change.
- **Pro box.** Close to the height of Free (698 against 628 pixels on a computer). Details that repeated the numbers were cut. The price, renewal and test notes stay beside the button.
- **Sign up first.** A PDF dropped or a question typed on the home page now leads to a free account, and what they gave waits in that browser tab. The two guessing games on the home page stay open, because their answers are fixed text and cost nothing.
- **Extra packs.** $8 once for about half a month of Pro. At most it costs about $3.70 to serve. Offered only to paying Pro members who have run out of something. Used after the monthly numbers, kept until used, and works only with Pro. A full refund takes it back. Needs the new part of `supabase/schema.sql`; until that runs, no pack is offered and everything else works as before.

## Highlights and notes live on the opinion (December 24, 2026)

- Highlights, underlines, comments and case notes moved from the case brief to the court's opinion. The brief is a plain summary again.
- No brief is needed before marking up a case, so marks no longer use up a brief.
- On a computer the tools and notes sit beside the opinion. On a phone they are a bar at the bottom that opens into a panel.
- Each mark in the list shows its page (or footnote) and whose opinion it is in, so nobody quotes a dissent as the Court.
- Marks made on briefs before this change are kept and labeled "You made this on the case brief." They still go when that brief is removed.
- Limits: 500 marks on one case and 5,000 per person.
- The database section for this (`marks` and `save_mark` in `supabase/schema.sql`) must be run before the new pages go up. The older pages keep working after it is run.

## Optional brief, notes on both, and a softer look (December 24, 2026)

- The opinion is the main thing on a case page. The brief sits closed above it, behind a "View brief" button, and never opens by itself unless someone follows a link to it.
- Highlights and comments work on the opinion and the brief, in one list. Each text keeps its own positions, so opening the brief never moves a mark on the opinion.
- Marks on a brief are saved by a new database function, `save_brief_mark`. They go when the brief goes. Run that part of `supabase/schema.sql` before the new pages go up. The older pages keep working after it is run.
- "Save to a course" moved into the side panel, so the opinion starts higher.
- Felo asked for ideas from questlearning.co, without copying it. We took the general approach: pill buttons, white cards on a soft shadow, a color tile behind each icon, a light dot texture, and color that fades down the page. We kept our own indigo and gold, serif headlines, courthouse photos, words and layout.

## A color for each feature, and My Courses (December 24, 2026)

- Each feature has its own hue: Find Precedent orange, Cases blue, Is it real? green, Ask a question pink, Legal Guidance purple, Practice with a judge gold. Green and teal were nearly the same behind the page titles. The colors live in `lib/tools.ts` and `app/globals.css`. All text keeps strong contrast.
- Saved courses are now buttons on every case. Before, they were only suggestions inside the text box, which most people never saw.
- My Courses (`/courses`) shows each course, what is in it, and saved cases that are not in a course. The course buttons on My History were replaced by a link to it, and old links still work.
- Inside a course, a case can only be taken out. Erasing its notes and highlights is done from My History, so nobody loses them by accident.
- No database change was needed. A course still exists only while a case is in it.

## My Courses moves into Cases and becomes part of Pro (December 24, 2026)

- Felo asked for both. My Courses is now a tab beside "Find a case" at `/cases/courses`, because it only holds cases. The old address still works.
- Free members do not see the tab, the course box on a case, or course names on My History. The address itself explains that it is part of Pro.
- The database checks this too: `save_course` and `rename_course` refuse anyone without Pro. That part of `supabase/schema.sql` has to be run in the real database.
- When Pro ends, courses are hidden, not deleted, and come back with Pro. Highlights, notes and briefs stay open to everyone.

## Courses can start on the tab, and a shorter Ask page (December 24, 2026)

- Felo asked for four things: a bigger list beside "Pick what you need help with", courses made on My Courses itself, half as many common questions, and My Courses beside the Pro numbers.
- A course made on the tab has no cases yet. It is one row in `case_courses` with an empty `case_id`, so no database update was needed. Every list of cases has to leave that row out.
- Inside a course there is now a search with an Add button on each result.
- The Ask page lists 12 of the 24 prepared answers. The other 12 still answer for free when someone types the question, which saves lookups.

## Landing sections fit one screen (December 24, 2026)

- Felo wants each landing section visible without scrolling. Sizes were set against a laptop window of 1470 by 687, which leaves 541px for the first screen and 629px for later ones.
- The first screen fills the window exactly (`.hero-fit`). The three facts below it join it only when the window is at least 56rem tall.
- The case list, pricing and FAQs are longer than one screen on purpose.

## Google sign-in shows our own address (December 24, 2026)

- Google showed "iaofmbyiuzfehtxuomwp.supabase.co" because sign-in went through Supabase. Supabase's own fix, a custom domain, is a paid add-on on a paid plan, which is over the $10 cap.
- On futurejurist.vercel.app, Google now returns to `/auth/google` with a signed pass and Supabase checks it. It is free, needs no new secret, and accounts stay the same.
- Any other address still goes through Supabase, because Google only returns to addresses on its list.
- Google shows the words "Future Jurist" and the logo only after it checks the brand, which should wait for a domain we own.

## A finished result is never lost (December 24, 2026)

- Felo's first precedent search vanished and still counted. The server had finished it. A new version of the site went live during the search, and the page's own `router.refresh()` then did a full reload, which wiped the result.
- The slow tools no longer refresh the page. Each reply carries the new "left this month" line instead.
- Every try gets a number, and the server saves the finished result under it. If the connection drops or the page reloads, the page asks `/api/run` for that number until the result is there. It never runs the search a second time.
- A reply that takes over 8 seconds starts early and sends a space every 5 seconds, because some networks hang up on a quiet connection.
- Anything that ends with no result is given back, whatever the reason. The database still allows at most 10 of these a month per person, and the site's own budget still counts them.
- AI calls are tried up to three times. Later tries think less, so they finish sooner.

## Ask answers everything about law and government (December 24, 2026)

- It used to refuse when no trusted page answered the question. Now it tries a longer list of trusted sites first. If that finds nothing, it answers from general knowledge and says plainly that there is no source and nothing was checked.
- In an answer with no source, any sentence with a statute, a web address or a case we do not have is taken out. This keeps the rule that we never show a made-up citation.
- Questions can be 3 to 1,000 characters. Only things with no link to law or government are turned away, and those do not count.

## The wide library (December 24, 2026)

- Find Precedent searched 1,223 cases, almost all famous. Felo wants small, old and state cases too, because they count as precedent.
- `data/wide.db` adds 136,934 cases from Harvard's Caselaw Access Project: U.S. Supreme Court, federal appeals and trial courts, all 50 states and D.C. Cases were picked by court, by decade and by how often others cite them.
- The file holds who, where, when and which words matter in each case, not the opinions, because GitHub refuses files over 100 MB. The opinion is read from Harvard when it is needed and kept in memory for a while. A quote still has to match that text word for word.
- Cases that Congress's table lists as overruled, or that another case we read calls overruled, reversed or vacated, were left out. That is not a full check, so every wide case says to check that it still stands.
- If Harvard does not answer, the search goes on with the cases that did arrive, and a case page says the text did not load.
- To rebuild: `node scripts/wide-scan.mjs`, then `node --max-old-space-size=9000 scripts/build-wide.mjs` with `choose`, `read` and `pack`. It takes about an hour. Up to half the cases offered for each issue are held for the state the dispute is in.

## Codes for free Pro (December 24, 2026)

- A code gives Pro for a set number of days to a set number of people. The code itself is added in the database by hand and is never written in this repository, because the repository is public.
- Ten tries a day per person stops guessing. A code never turns into a paid plan. Buying Pro later takes over from it, and an old plan ending does not cut it short.
- Use by people with a code still counts against the site's own $10 budget.

## Practice with a judge has its own page (December 24, 2026)

- Felo could not find it, because it only showed up under a finished precedent search. It is now a tool in the menu at `/practice`.
- People can start at once with one of three made-up disputes and pick either side, or use a case they already searched for. The box under precedent results stays.
- Changed the same day: see the next section.

## The judge moved into Find Precedent, for Pro only (December 24, 2026)

- Felo thought its own menu tab was not useful unless the judge asks about the student's own case. It is now a tab at `/precedent/judge`, the way My Courses is a tab of Cases. `/practice` still leads there.
- The search now also writes up to 10 short facts from the document. They are saved with the result, so the judge knows the case later, from My History or the tab. The page shows them to the student.
- Right after a search, the text the student added is sent once more so the judge can read it (up to 120,000 characters, under half a cent). It lives only in the open page. We still never save it, and the privacy page says this.
- At least three of the five questions have to rest on a fact from the student's case.
- Free has no rounds. The page, the server and the database each refuse. `plan_limit` in `supabase/schema.sql` has to be run in the real database. Rounds people already finished stay in My History.
- A judge reply that names a case we did not hand over, or is missing a part, is tried again by itself. Before, the student saw "The judge did not answer".
- Everyone sees the tab, with a Pro label and a sample, unlike My Courses. People should know it exists.

## One hundred students, and smaller uploads (December 24, 2026)

- Two tests now. `tests/e2e/crowd.mjs` (was `fifty.mjs`) puts 50 Free and 50 Pro students on the site at the same moment. `tests/e2e/hundred.mjs` gives each of 100 students their own real Chrome window (laptop, phone, small phone, tablet) and has them select words, click, type, drop PDFs, go offline, use two tabs and then click at random. Older tests only spoke to the server, so they could not see any of the bugs below. The AI, the database, Google and Stripe are stand-ins, so it costs nothing and touches no real account.
- Undo after taking off a highlight never worked. The old number of the highlight went along with the request, so the server looked for something that was gone. The number now goes last.
- Highlighting quickly lost some highlights without a word. Saves now wait in line, so each one is kept.
- "Saved." stayed on screen while new words were selected, so the next step never showed.
- One dropped connection while saving notes, a course, a profile or a history item replaced the whole page with an error, and lost what was typed. Forms now say so and keep the words (`components/calm.ts`, `components/one-button.tsx`). They still work before the page wakes up.
- Fifteen quick highlights used up the minute's allowance for searching and asking too. Saving has its own count now, 240 a minute. It costs us nothing. Tools that cost money stay at 60 a minute.
- A double click on "View brief" could open a brief and close it at once.
- Vercel keeps a copy of the server code for every upload, and warned at 7.5 of 10 GB. Our setting put both case files (165 MB) into every page, including Terms. Next.js already finds which pages open them, so the setting is gone. Routes that need them now also share the same time limit (the host's 300 seconds), because Vercel packs a separate copy for each different limit.
- Leaving Pro: only people who paid could see Cancel Pro. Someone with Pro from a code had no way out except deleting the account. Now everyone with Pro sees it on the account page, the billing page, the pricing page ("Go back to Free") and next to Delete your account. Paid plans run to the end of what was paid for. Pro from a code ends at once, and the page warns that the code will not work twice.
- Both send an email that says they are on Free (or when they will be) and how to buy Pro again. No email goes out until Resend is set up, and no page claims one was sent before then.
- Correction after the upload: single pages did not get smaller, because Vercel packs many pages into one bundle and at least one of them needs the case files. What helped is the shared time limit. The upload went from at least 6 bundles of about 110 MB to what looks like 2.

## A new headline, and fewer notes about AI (December 24, 2026)

- The headline is now "Know the case. Own the argument." The old one was about class only, and the site has grown past that. The share picture says the same.
- Practice with a judge sits next to Legal Guidance in the landing page list, so the two Pro tools are together.
- Felo asked for the "written by AI" and "help from AI" notes to go, since the terms cover it. They are gone from briefs, searches, answers, samples, pricing, About and the landing page. What each note said about nobody reviewing it, and which quotes were checked, stays.
- One short line stays in the three tools that write back to a person: Ask a question, the judge and Legal Guidance. Anthropic's usage policy says people must be told in the product when they are talking with AI. Privacy and Terms still name it in full.
- The judge tab now opens on the search someone just did, with the text they added, so nothing has to be added twice. That text lives only in the open page. After a reload the tab lists saved searches, which carry the facts and the cases.
