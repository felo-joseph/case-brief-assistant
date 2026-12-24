import { findQuote, getInfo } from './db';
import type { Point, Precedent } from './precedent-shape';
import { samplePrecedent } from './samples';

// Disputes anyone can practice on without searching first. The facts are made up. Drafted with an AI tool, and every quote is checked against
// the library when the page loads and again in the tests.
type Say = [id: string, quote: string, why: string];
type Made = { id: string; title: string; story: string; question: string; sides: [string, string]; leads: [string, string]; points: [Say[], Say[]]; turns: string };
const MADE: Made[] = [
  {
    id: 'phone', title: 'The phone that told on its owner',
    story: 'Police thought Dana had robbed a store. Without a warrant, they asked a phone app company for ten days of saved locations from Dana’s phone, and got them. Dana wants that evidence kept out of the trial.',
    question: 'Do police need a warrant to get ten days of a phone’s location history from an app company?',
    sides: ['Dana', 'The government'],
    leads: ['Ten days of location history shows a person’s private life, so police needed a warrant.', 'Dana gave the locations to a company, so there was no search and no warrant was needed.'],
    points: [
      [['us-585-296', 'Much like GPS tracking of a vehicle, cell phone location information is detailed, encyclopedic, and effortlessly compiled.', 'Phone location records show far more than one trip, so the older cases do not settle this.'],
        ['us-585-296', 'But when confronted with more pervasive tracking, five Justices agreed that longer term GPS monitoring of even a vehicle traveling on public streets constitutes a search.', 'Tracking over many days is treated differently from watching someone once.']],
      [['us-442-735', 'This Court consistently has held that a person has no legitimate expectation of privacy in information he voluntarily turns over to third parties.', 'Dana shared these locations with a company by using the app.'],
        ['us-460-276', 'A person traveling in an automobile on public thoroughfares has no reasonable expectation of privacy in his movements from one place to another.', 'Much of what the records show happened in public, where anyone could have seen it.']],
    ],
    turns: 'How many days of records police took, how exact they were, and whether Dana really chose to share them with the app.',
  },
  {
    id: 'laptop', title: 'The one dollar laptop',
    story: 'A store posted: “Saturday, 9 a.m. sharp. Three new laptops, worth $900 each. First come, first served. $1 each.” Riley was first in line with a dollar. The manager said the ad was only meant to get people in the door, and refused to sell. Riley sued.',
    question: 'Was the store’s ad an offer that Riley could accept by showing up first?',
    sides: ['Riley, the customer', 'The store'],
    leads: ['The ad was clear and left nothing to talk about, so showing up first made a contract.', 'An ad is an invitation to come and shop, not an offer.'],
    points: [
      [['minn-251-188', 'We are of the view on the facts before us that the offer by the defendant of the sale of the Lapin fur was clear, definite, and explicit, and left nothing open for negotiation.', 'A store advertised a fur for $1, first come, first served, and the court said the ad was an offer.'],
        ['va-196-493', 'So a person cannot set up that he was merely jesting when his conduct and words would warrant a reasonable person in believing that he intended a real agreement', 'What counts is how the store’s words looked to a reasonable person, not what the manager secretly meant.']],
      [['f-supp-2d-88-116', 'An advertisement is not transformed into an enforceable offer merely by a potential offeree’s expression of willingness to accept the offer through, among other means, completion of an order form.', 'Wanting to accept an ad does not turn it into an offer.'],
        ['f-supp-2d-88-116', 'On the other hand, if there is no indication that the offer is “evidently in jest,” and that an objective, reasonable person would find that the offer was serious, then there may be a valid offer.', 'A deal that is too good to be true may not look serious to a reasonable person.']],
    ],
    turns: 'How exact the ad was, whether the price looked like a joke, and whether anything was left to decide.',
  },
];
const points = (list: Say[]): Point[] => list.flatMap(([id, quote, why]) => {
  const c = getInfo(id), at = c && findQuote(id, quote);
  return c && at ? [{ id, name: c.name, cite: c.cite, year: c.year, page: at.page, type: at.type, author: at.author, quote, why, tip: '', cited: false, later: c.later, court: c.court, place: c.place }] : [];
});
/** The same dispute from the other side of the room. */
const flip = (p: Precedent): Precedent => ({ ...p, you: p.them, them: p.you, issues: p.issues.map((i) => ({ ...i, for: i.against, against: i.for })) });
export type Dispute = { id: string; title: string; story: string; sides: [string, string]; p: [Precedent, Precedent] };
export function disputes(): Dispute[] {
  const school = samplePrecedent();
  return [
    { id: 'school', title: 'The post from home', story: 'A public high school suspended a student for an angry post about the school, made at home on a weekend. The student says the punishment broke the First Amendment.', sides: ['The student', 'The school'], p: [school, flip(school)] },
    ...MADE.map((m): Dispute => {
      const p: Precedent = { state: m.id === 'laptop', about: m.story, question: m.question, you: m.leads[0], them: m.leads[1], issues: [{ question: m.question, for: points(m.points[0]), against: points(m.points[1]), turns: m.turns }], warn: [] };
      return { id: m.id, title: m.title, story: m.story, sides: m.sides, p: [p, flip(p)] };
    }),
  ];
}
