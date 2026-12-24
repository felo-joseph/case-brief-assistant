# Future Jurist

Study tools for pre-law and law students. Try it at [futurejurist.vercel.app](https://futurejurist.vercel.app).

- **Find Precedent:** Add a case as a PDF or text. Get decisions for and against your side, with exact quotes, then practice with an AI judge.
- **Cases:** 1,223 well known cases, 1,076 of them from the U.S. Supreme Court, with page numbers, clearly marked dissents and AI case briefs. Search also covers about 137,000 more from every state and the federal courts.
- **Is it real?** Checks case names and citations in text or a PDF against the Supreme Court's and Harvard's public files.
- **Ask a question:** Short answers with links to the sources.
- **Legal Guidance (Pro):** How a legal situation usually works, with deadlines and sources. General information, not advice from a lawyer.

AI writes the briefs, answers and guidance. Cases and citations are checked against public court records.

## Run it

Needs Node.js 22.13 or later. No keys are needed. To turn on sign-in, follow `docs/ACCOUNTS.md`.

```bash
npm install
npm run dev
```

Then open http://localhost:3000.

## Other commands

- `npm test` runs the tests. One test file reads Harvard's live site.
- `npm run typecheck` checks types.
- `npm run build` makes the production version.
- `npm run library:build` rebuilds `data/library.db`. The first run downloads a few hundred megabytes into `.cache/`.

- `npm run library:check` compares every case with the Supreme Court Database. See `docs/ACCURACY.md`.

Decisions are in `docs/DECISIONS.md` and the plan is in `docs/spec.md`.
