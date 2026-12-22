# Future Jurist

A free study tool for pre-law and law students.

- **Cases:** 510 U.S. Supreme Court cases with search, page numbers and clearly marked dissents.
- **Is this case real?** Checks case names and citations against the Supreme Court's and Harvard's public files.
- **Read with me:** Reads a PDF in the browser. The file is never uploaded.
- **Both sides** and **Flip the facts:** samples for now, drafted with an AI tool. No AI is connected to the site.

The first version, Case Brief Assistant, is in `legacy/`.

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
