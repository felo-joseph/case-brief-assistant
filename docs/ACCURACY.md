# How we check the cases

Run `npm run library:check` after every `npm run library:build`. It fails if anything is unexplained, and the site shows its totals from `data/check.json`.

It compares every case with the [Supreme Court Database](https://scdb.la.psu.edu) (Harold J. Spaeth and others, Penn State, 2026 Release 01 and Legacy 07). Download the two "Justice centered, by citation" CSV files into `.cache/scdb/modern/` and `.cache/scdb/legacy/`. We do not publish the files. The database's former site links to a noncommercial license (CC BY-NC 3.0 US), so ask its team for permission before using it in anything paid.

## Result on December 23, 2026
1,076 Supreme Court cases, and 3,102 opinions in the whole library. 0 open problems. 37 differences read against the printed text and kept, each with its reason in `scripts/check-library.mjs`.

## What the first check found, and what we did
- **Opinions hidden inside others.** Some dissents and concurrences sat inside the Court's opinion, including Harlan's dissent in Miranda. They are now separate and labeled.
- **The reverse.** Part of the Court's opinion in Gertz was labeled a dissent. Fixed.
- **Missing main opinions.** Griffin v. Illinois was recovered from another part of the file. Cases from 2013 and 2014 now come from the Court, because Harvard's copies had gaps and another book's page numbers.
- **Bivens is left out.** Harvard's copy is missing its first nine pages.
- **Two lost pages** in New York Times v. United States are marked on the page.
- **Dates.** Harvard often gives the year a term began. We corrected 3,500 decision years, which the citation checker also uses.
- **Charts and maps** that we cannot show are marked where they belong.

## Cases from other courts
147 cases come from other federal and state courts. The Supreme Court Database does not cover them. For these we matched our own list of names, years and citations to Harvard's record, checked that each opens with the court's opinion, and left out any where the writer was unclear. That is a weaker check, and the About page says so.

Buckley v. Valeo, 424 U.S. 1, is not in the library.

## What it does not check
- Every word. Scanned text still has small errors.
- Whether a case is still good law. The warnings for cases outside the Supreme Court are only ones we added by hand.
- The sample arguments. A professor or lawyer should read them.
