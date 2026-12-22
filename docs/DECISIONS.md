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
