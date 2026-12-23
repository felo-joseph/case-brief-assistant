# Phase 2 spec: first version

> Update, 22 December 2026: the case library is now a file inside the app, not a Supabase table. See "Ship the case library as a file" in DECISIONS.md.
>
> Update, 23 December 2026: Both sides, Flip the facts and Read with me are gone, and accounts, plans and other courts were added. DECISIONS.md has the current plan.

Written 22 December 2026. Status: waiting for Felo's approval. Background is in [research.md](research.md).

## 1. What we are building

A free website where undergraduates and law students practice arguing both sides of a legal question using real cases they can check.

**Budget: $10 a month at most**, on free hosting and database plans.

**Test goal:** 10 students try it, and at least 3 return in their second week without a reminder. Then Felo decides whether to grow to 50.

**Not in this version:** payments, LSAT or bar prep, state case search, mobile app, saved uploads, outlines, flashcards.

## 2. The biggest scoping choice: Supreme Court first

Both Sides will search **US Supreme Court opinions only** at launch, using our own copy. We start with about 500 major cases, chosen from common undergraduate and 1L constitutional law topics, and add more while the database stays under 400 MB. The free plan allows 500 MB.

| Why | Detail |
|---|---|
| It fits the audience | Undergraduate constitutional law relies heavily on Supreme Court cases |
| It is free to use | Harvard's [Caselaw Access Project](https://static.case.law/us/) data is CC0 and downloads directly |
| No outside limit | CourtListener's free account allows 5 requests a minute, which one session could use up |
| We can warn about overruled cases | A government-published [table of overruled decisions](https://govinfo.gov/content/pkg/GPO-CONAN-REV-2016/pdf/GPO-CONAN-REV-2016-13.pdf) covers cases up to 2016. We must add later ones, such as Dobbs (2022), and check them by hand |

**Measured from the files:** Harvard's set ends on 3 June 2014 (volume 572). Later opinions must come from the [Supreme Court's own PDFs](https://www.supremecourt.gov/opinions/USReports.aspx). Without them we would miss major recent rulings, so **major cases since then must be added before launch**.

**Trade-off:** contract, tort and most criminal law questions rely on state cases. The site must say this clearly and not force a weak Supreme Court match. State and lower federal courts come later, once a data agreement is settled.

## 3. Features

### 3.1 Both Sides (lead feature)
1. The student types a position or pastes an assignment, up to 1,500 words.
2. The site restates it as a neutral legal question. The student confirms or edits it.
3. It shows up to three real cases on each side. Each has the citation, a link, an exact quote, the opinion type and why it matters.
4. **Default mode, "Let me try first":** the student explains how each case helps or can be distinguished before seeing the analysis.
5. Feedback covers the strongest point, the weakest point, and one fact to address.

Done when:
- Every displayed case exists in our database, and every quote matches its text.
- A quote from a dissent or concurrence is labeled as one and never presented as the holding.
- If one side has no good case, it says so.

### 3.2 Is This Case Real?
1. The student pastes text, up to 5,000 words.
2. Code, not AI, finds the case citations and looks them up.
3. Each citation gets one result:

| Result | Meaning |
|---|---|
| Found | Citation and case name match |
| Name mismatch | The citation belongs to a different case |
| Not found | Not in our sources. **This does not prove it is fake** |
| Could not check | The lookup service failed or hit its limit |
| Not covered | Statutes, articles and short forms like "id." |

It confirms that a case exists, not that the paper describes it correctly. The page must say so. Three checks a day are allowed without an account.

### 3.3 Read With Me
1. The student opens a Supreme Court case, uploads a PDF or pastes text.
2. The result has facts, issue, rule, analysis and conclusion, plus disposition, key quotes with page numbers, and a plain English summary.
3. The student picks short, standard or detailed. A word count appears on each section and in total.
4. Selecting a passage shows plain English beside the original.
5. An "Ask about this case" box answers only from that text. This replaces a separate General tab for now.

Launch limits: 150 pages or 50 MB per file. Longer files ask the student to choose a page range.

### 3.4 Flip the Facts
1. From any case, the site suggests three facts to change, or the student writes one.
2. The student predicts the outcome and explains why.
3. The site gives the best argument each way and how settled the answer is.

It must never present a hypothetical outcome as certain.

### 3.5 On every page
- "For learning, not legal advice."
- "Check your course's AI policy."
- A warning before upload not to include confidential client information.
- Personal legal problems get a polite redirect to legal aid resources.

## 4. How it works

| Part | Choice | Reason |
|---|---|---|
| Site | Next.js, TypeScript and Tailwind on Vercel | Your suggested stack. Keeps deployment familiar |
| Accounts and database | Supabase with Postgres and pgvector | One service covers sign-in, cases and usage limits |
| Sign-in | Email link or Google | No passwords to manage |
| AI | Official Claude SDK | Handles retries and typed errors |
| Main model | Claude Sonnet 5.6 | Proposed for analysis and feedback |
| Small tasks | Claude Haiku 5.5 | Search terms, ranking, plain English, scanned pages |

Model choice is a starting point. Milestone 2 tests whether Haiku is good enough to replace Sonnet in some steps, since it costs about one-twentieth as much per token.

### Uploads stay on the student's device
The browser extracts text from normal PDFs, so **the original file never reaches our server**. Only the extracted text is sent for processing. This removes the need for file storage and avoids Vercel's 4.5 MB upload limit.

- Scanned pages are turned into images in the browser and sent in small batches to be read. A progress bar shows pages completed, and results warn that scanned text may contain errors.
- We do not save document text or log it.
- Anthropic normally keeps API inputs and outputs for [up to 30 days](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data), longer if flagged for misuse. The privacy page must say this.

### Long documents
Sonnet can read a 150-page document in one request, so we will not split documents by default. Splitting can lose links between the facts and the reasoning. It remains the fallback for larger files later.

### How fake citations are prevented
1. The model can only choose from case IDs our search returned. It cannot add one.
2. Code rebuilds the citation and link from the database, not from the model's words.
3. Code checks each quote against the opinion text, allowing only spacing and punctuation differences.
4. Anything that fails is removed before display.
5. Overruled cases show a warning. Others say "Not checked for all later treatment."

These steps stop invented cases and quotes. They **cannot guarantee that the explanation of a case is right**, so the original passage is always beside it.

### CourtListener's role
Only for Is This Case Real?, when a citation is not in our own database. We send the citations alone, never the student's paper. Because many visitors would share one key, **this stays off until Free Law Project confirms in writing that our use is allowed**. Until then, other citations show "Could not check" with a manual search link.

## 5. Data model

| Table | Holds |
|---|---|
| `profiles` | User ID, undergraduate or law student, school (optional) |
| `cases` | Name, citation, date, source link, overruled status and source |
| `opinions` | Case ID, type (majority, concurrence, dissent), author, text |
| `passages` | Opinion ID, page, text, search index, embedding |
| `practice_sessions` | User ID, feature, question, case IDs, the student's answer, feedback |
| `usage_events` | User ID, feature, model, tokens, cost, time. **Never content** |
| `monthly_budget` | Month, amount reserved, amount spent |
| `feedback` | User ID, rating, comment, session ID |

- Users can read and delete only their own rows, enforced by the database.
- Uploaded documents have no table because they are not stored. Sessions based on an upload save the student's own answer only if they choose to.
- Users can delete their account and all of its data.

## 6. Cost

Uses [Claude prices](https://platform.claude.com/docs/en/about-claude/pricing) checked today. Token counts are estimates to replace with real measurements in Milestone 2.

| Action | Estimated AI cost |
|---|---|
| Both Sides, with feedback | $0.15 |
| Read With Me, 30 pages | $0.08 |
| Read With Me, 100 pages | $0.16 |
| Reading 30 scanned pages | $0.02 extra |
| Flip the Facts | $0.08 |
| One question about a case | $0.04 |
| Is This Case Real? | $0 |

Sending a 30-page PDF directly to Claude would cost about $0.23 to $0.32, because every page is also billed as an image. Extracting text first cuts that to about $0.08.

| Student | Monthly use | Cost |
|---|---|---|
| Light | 1 Both Sides, 2 reads, 1 flip, 3 questions | $0.52 |
| Typical | 4, 6, 5, 10 | $1.90 |
| Heavy | 15, 20, 20, 40 | $7.10 |

**A $10 budget covers about 19 light students or 5 typical students a month.** Fifty typical students would cost about $95, so growing that far needs a new decision from Felo. The free database pauses after a week without activity, so it may need restarting between tests.

### Limits
| Limit | Proposed |
|---|---|
| Both Sides | 1 a day |
| Read With Me | 1 document a day |
| Flip the Facts | 1 a day |
| Questions | 5 a day |
| Per student | $1 of AI use a month |
| **Everything, including our own testing** | **$10 a month, then AI features pause until next month** |

The estimated cost is reserved before each request, so simultaneous requests cannot slip past the cap. As a backstop, use prepaid Claude credits with auto-reload off. The current live site has no limits and may draw on the same credits, so it must be protected or paused before the student test.

## 7. Pricing later

Stay free through the test. If students return, try $12 a month or $96 a year, which covers even the heavy usage estimate. Is This Case Real? should stay free because it brings people in. Charging requires a new data agreement if CourtListener is used, plus checking Vercel's rules for commercial sites.

## 8. Name ideas

Checked against the .com and .app registries today. Availability can change, and **trademarks have not been checked**.

| Name | .com | .app | Notes |
|---|---|---|---|
| **Flipside Law** (recommended) | Available | Available | Fits both Both Sides and Flip the Facts |
| Mootmate | Available | Available | Friendly, but suggests moot court only |
| Both Briefs | Available | Available | Clear, but less memorable |

## 9. Look and feel

Keep the parchment, navy and oxblood style, the fonts and the "Briefed" stamp, but lighten the page so it feels calmer. On phones, original and plain English text stack vertically. Text contrast, keyboard use and screen reader labels are part of "done." No em-dashes in user-facing copy.

## 10. Build plan

| Milestone | What gets built | Finished when |
|---|---|---|
| 0. Setup | Git, Node.js, GitHub repo, Next.js shell, tests | A preview deploys and the current site still works |
| 1. Case library | Load about 500 major Supreme Court cases, including ones after June 2014, add overruled warnings including those after 2016 | 30 known cases, including recent ones, are found correctly, and Roe v. Wade shows as overruled |
| 2. Both Sides | Search, checks, feedback, quality test | Search passes 40 test questions, and no unverified case or quote appears in 15 full AI runs (about $2.25 per round) |
| 3. Accounts and limits | Sign-in, caps, deletion | Simultaneous requests cannot exceed a cap |
| 4. Read With Me | Browser PDF reading, scanned pages, word count | Normal, scanned, 150-page and broken PDFs all behave correctly |
| 5. Other two features | Is This Case Real? and Flip the Facts | The fake Mata v. Avianca citations are not marked Found |
| 6. Private test | Policies, feedback button, 10 students | Problems are fixed before opening further |

The current site stays online throughout. The new version uses a separate branch and preview address until you approve the switch.

Until Milestone 3 is done, previews stay private so nobody can spend your credits.

### Required tests
- Invented, mistyped and mismatched citations
- Quotes altered by one word, and quotes taken from dissents
- Overruled cases
- Instructions hidden inside an uploaded document
- Model refusals, cut-off answers and invalid output
- Scanned, password-protected, empty and oversized PDFs
- Logs contain no document text

A pre-law or law professor should review the 15 Both Sides test results before students use it. Reviewing results saved from testing avoids extra cost. Automated checks cannot judge whether an explanation is legally sound.

## 11. Main risks

| Risk | Response |
|---|---|
| Real case, wrong explanation | Original passage shown alongside, plus the professor review |
| About 500 Supreme Court cases feels too narrow | Clear labeling, and track what students search for |
| Costs jump | Hard $10 cap, plus prepaid credits |
| Students do not return | Learn from the 10-student test before adding features |
| CourtListener says no | Only non-Supreme Court citation checks are affected |

## 12. What Felo needs to decide or provide

| Item | Default if you have no preference |
|---|---|
| Supreme Court only at launch | Yes |
| Monthly maximum | **Decided: $10** |
| Name | Flipside Law as a working title. Buy nothing until trademarks are checked |
| GitHub repo link | **Needed for Milestone 0** |
| Install Git and Node.js on this Mac | **Needed for Milestone 0** |
| Email Free Law Project | Needed before Milestone 5 |
