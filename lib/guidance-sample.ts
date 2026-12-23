import type { Source } from './answer-shape';
import type { Guide } from './guidance-shape';
const rule = (n: number, title: string, quote: string): Source => ({ title: `Rule ${n}. ${title}, Cornell Law School`, url: `https://www.law.cornell.edu/rules/frcp/rule_${n}`, quote });
/** Written ahead of time. `npm run answers:check` confirms every quote is still on its page. */
export const SAMPLE_GUIDE: Guide = {
  topic: 'Being sued in federal court, after receiving a summons and complaint', place: 'Federal or not sure', help: [],
  overview: [{ text: 'A summons says a lawsuit has started. The complaint says what the other side claims. The person being sued, called the defendant, answers in writing, and then both sides share evidence before any trial.', refs: [0, 3] }],
  deadlines: [
    { text: 'In federal court, an answer is due within 21 days of being served with the summons and complaint. State courts set their own time limits.', refs: [0] },
    { text: 'A defendant who does not respond can lose without a hearing on who was right. The clerk records a default, and the other side can ask for a judgment.', refs: [1] },
  ],
  steps: [
    { text: 'Read the summons for the court, the case number and the time to respond.', refs: [] },
    { text: 'The defendant files a written answer that responds to each claim and lists any defenses.', refs: [2] },
    { text: 'Both sides share documents and names of witnesses. This stage is called discovery.', refs: [3] },
    { text: 'Many cases settle. If not, a judge or jury decides.', refs: [] },
  ],
  matters: [
    { text: 'Defenses usually have to be raised in the answer. Examples are that the claim was already paid, or that it was filed too late.', refs: [2] },
    { text: 'Records made at the time, such as contracts, messages and receipts, usually matter more than memory.', refs: [] },
  ],
  laws: [
    { text: 'Rule 12 of the Federal Rules of Civil Procedure sets the time to answer.', refs: [0] },
    { text: 'Rule 8 says what an answer must contain and which defenses to list.', refs: [2] },
    { text: 'Rule 55 covers what happens when someone does not respond.', refs: [1] },
  ],
  ask: [{ text: 'What date does the time to respond start from, and what day does it end?', refs: [] }, { text: 'Can the time to answer be extended?', refs: [] }, { text: 'Which defenses would be lost if they are left out?', refs: [] }],
  sources: [
    rule(12, 'Defenses and objections', 'within 21 days after being served with the summons and complaint'),
    rule(55, 'Default judgment', "has failed to plead or otherwise defend, and that failure is shown by affidavit or otherwise, the clerk must enter the party's default."),
    rule(8, 'General rules of pleading', 'In responding to a pleading, a party must affirmatively state any avoidance or affirmative defense'),
    { title: 'Civil cases, U.S. Courts', url: 'https://www.uscourts.gov/about-federal-courts/types-cases/civil-cases', quote: 'The purpose of discovery is to prepare for trial by requiring the litigants to assemble their evidence and prepare to call witnesses.' },
  ],
};
