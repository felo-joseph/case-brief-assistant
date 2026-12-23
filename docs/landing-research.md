# What makes a landing page work for students

Researched December 23, 2026.

- **[P]** The page itself was read.
- **[S]** Only a search summary was seen. Treat it as unconfirmed.

**Limits.** We found no study of pre-law or law students on landing pages. The student evidence is about college-age people in general, and one key study is from 2010. Quimbee, Quizlet and Quest Learning block automated reading, so they are missing here. The best evidence will be watching five of our own ten testers use the page.

## What the evidence says

| Finding | Source | What we did |
|---|---|---|
| People decide fast. The first 10 seconds matter most, and the risk of leaving stays high for about 30. The average visit is under a minute. | [NN/g, 2011](https://www.nngroup.com/articles/how-long-do-users-stay-on-web-pages/), 205,873 pages [P] | One headline, two sentences and one main button. |
| About 57% of viewing time is spent on the first screen and 74% on the first two. | [NN/g, 2018](https://www.nngroup.com/articles/scrolling-and-attention/), 120 people [P] | The demo sits on the first screen. The tools come right after. |
| College students want clean, familiar layouts. They scan, use sites as tools, leave slow ones, and dislike sound or motion that starts by itself. | [NN/g, 2010, reviewed 2024](https://www.nngroup.com/articles/college-students-on-the-web/), 43 students [P] | Nothing plays by itself. Motion only follows a click, and it turns off for people who ask their device for less motion. |
| Asking people to log in before they see anything useful drives them away. Previews and tours are often too vague. | [NN/g, 2014](https://www.nngroup.com/articles/login-walls/) [P] | A visitor can finish a real exercise with no account. |
| Simple words convert better: 11.1% for pages at a 5th to 7th grade level, 5.3% for professional-level writing. | [Unbounce, 2024](https://unbounce.com/conversion-benchmark-report/), 41,000 pages [P] | Short sentences and everyday words. |
| 83% of visits were on phones, but computers converted 8% better. | [Unbounce, 2024](https://unbounce.com/conversion-benchmark-report/) [P] | Checked at phone width, with big buttons and no sideways scrolling. |
| Faster pages did better in several companies' own reports. | [web.dev](https://web.dev/case-studies/vitals-business-impact) [P] | The page is built ahead of time. The demo needs no server or AI call. |
| People often miss what is inside rotating banners. | [Baymard](https://baymard.com/blog/homepage-carousel) and [NN/g](https://www.nngroup.com/videos/carousels-websites-mobile-apps/) [S] | The tool examples change only when someone picks one. |
| Interactive demos are said to raise sign-ups. | [HockeyStack](https://hockeystack.com/lab-blog-posts/do-interactive-demos-work), [Navattic](https://navattic.com/report/state-of-the-interactive-product-demo-2026) [S] | Weak evidence, since sellers of demo tools report it. We built one because of the login wall finding, not these numbers. |

These are links between things, not proof that one causes the other. Unbounce's numbers cover all industries, not students.

## What others show first

| Site | First screen | Try without an account? | Price on the home page | Proof |
|---|---|---|---|---|
| [Case Cub](https://www.casecub.com/) [P] | Ready for cold calls and finals | Can browse the case library | Yes, $15 a month | Named student quotes, number of briefs |
| [Cubby](https://cubby.law/) [P] | Do better on exams, with a money-back promise | Not stated | Yes | Survey, user count, videos |
| [Studicata](https://studicata.com/) [P] | LSAT, law school and bar prep in one | Free part needs an account | Yes, $15 to $99 a month | Big user counts, press names |
| [Lexplug](https://www.lexplug.com/) [P] | The future of legal education | Unclear | No figures | Student quotes, press names |
| [Midpage](https://www.midpage.ai/) [P] | Law library for AI tools | Not stated | Yes, $25 for law students | Customer counts, a test they ran |
| [Grammarly](https://www.grammarly.com/) [P] | You write, we help | No demo seen | Yes, with a free plan | User counts, logos |

**The gap.** Most lean on testimonials and user counts, which we do not have and will not invent. On the pages we read, we saw none that gives a visitor a short exercise on the first screen. Ours can, because the cases are public and our library holds the exact words. That shows what the site is for: seeing both sides.

## The page, top to bottom

1. **You be the judge.** Read the facts, vote, see the ruling, then flip to the dissent.
2. **Three real numbers** from our own library.
3. **Pick what you need help with.** One example per tool.
4. **Which case is fake?** A guessing game that shows why checking citations matters.
5. **Cases you will probably be assigned**, with search.
6. **Ask a question.**
7. **Prices**, side by side.
8. **FAQs**, then one last button.

## What to test with the ten students

- Show the first screen for five seconds, hide it, and ask what the site does.
- Watch whether they vote without being told to.
- Ask what they expected after "Sign up free".
- Ask what would stop them from signing up.
- If they like it, ask for a sentence you may quote, with their name and school. Add it to `STUDENT_QUOTES` in `lib/demo.ts` and the section appears.
