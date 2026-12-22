# How we check the cases

Run `npm run library:check` after every `npm run library:build`. It fails if anything is unexplained, and the site shows its totals from `data/check.json`.

It compares every case with the [Supreme Court Database](https://scdb.la.psu.edu) (Harold J. Spaeth and others, Penn State, 2026 Release 01 and Legacy 07). Download the two "Justice centered, by citation" CSV files into `.cache/scdb/modern/` and `.cache/scdb/legacy/`. We do not publish the files. Check their license before using them in anything paid.

## Result on December 22, 2026
510 cases and 1,609 opinions. 0 open problems. 20 differences read against the printed text and kept, each with its reason in `scripts/check-library.mjs`.

## What the first check found, and what we did
- **Opinions hidden inside others.** Some dissents and concurrences sat inside the Court's opinion, including Harlan's dissent in Miranda. They are now separate and labeled.
- **The reverse.** Part of the Court's opinion in Gertz was labeled a dissent. Fixed.
- **Missing main opinions.** Griffin v. Illinois was recovered from another part of the file. Cases from 2013 and 2014 now come from the Court, because Harvard's copies had gaps and another book's page numbers.
- **Bivens is left out.** Harvard's copy is missing its first nine pages.
- **Two lost pages** in New York Times v. United States are marked on the page.
- **Dates.** Harvard often gives the year a term began. We corrected 3,500 decision years, which the citation checker also uses.
- **Charts and maps** that we cannot show are marked where they belong.

## What it does not check
- Every word. Scanned text still has small errors.
- Whether a case is still good law.
- The sample arguments. A professor or lawyer should read them.
