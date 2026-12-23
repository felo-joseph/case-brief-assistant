import { findQuote, getInfo } from './db';
import type { Point, Precedent } from './precedent-shape';

// Sample answers drafted with an AI tool while building the site. Every quote is checked against the library
// when the page loads and again in the tests.
export type Quote = { id: string; text: string };
export const BOTH_SIDES = {
  question: 'Can a public school punish a student for something posted online, off campus?',
  sides: [
    { title: 'For the student', lead: 'Schools have less power once speech leaves campus, and a court should be skeptical when they reach for it.', points: [
      { say: 'Students keep their speech rights at school, so they certainly keep them at home.', quote: { id: 'us-393-503', text: 'It can hardly be argued that either students or teachers shed their constitutional rights to freedom of speech or expression at the schoolhouse gate.' } },
      { say: 'Policing posts made at any hour could leave a student with nowhere to say the thing at all.', quote: { id: 'us-594-180', text: "That means courts must be more skeptical of a school's efforts to regulate off-campus speech, for doing so may mean the student cannot engage in that kind of speech at all." } },
      { say: 'Unpopular opinions are exactly what the rule is there to protect.', quote: { id: 'us-594-180', text: "Third, the school itself has an interest in protecting a student's unpopular expression, especially when the expression takes place off campus." } },
    ] },
    { title: 'For the school', lead: 'The school does not lose all authority at the property line, especially when a post causes real trouble inside.', points: [
      { say: 'The Court refused to say that off-campus speech is always out of reach.', quote: { id: 'us-594-180', text: 'we do not believe the special characteristics that give schools additional license to regulate student speech always disappear when a school regulates speech that takes place off campus.' } },
      { say: 'Student rights are not identical to adult rights.', quote: { id: 'us-478-675', text: 'the constitutional rights of students in public school are not automatically coextensive with the rights of adults in other settings.' } },
      { say: 'History supports discipline for off-campus speech that harms the school. This comes from a dissent, so it can persuade but it is not the rule.', quote: { id: 'us-594-180', text: 'it was well settled that they still could discipline students for off-campus speech or conduct that had a proximate tendency to harm the school environment.' } },
    ] },
  ] satisfies { title: string; lead: string; points: { say: string; quote: Quote }[] }[],
  turns: 'Look for proof of real disruption, threats or bullying aimed at particular people, and any link to a school activity. In Mahanoy the school lost. The post was about the cheerleading team, but the student made it off campus and outside school hours, did not name the school or target anyone, and there was no evidence of a substantial disruption.',
};
/** The same checked quotes, laid out the way a precedent search shows them. */
export function samplePrecedent(): Precedent {
  const tips = [
    ['Start here. It is the rule both sides have to deal with.', 'Point to where and when the post was made.', 'Use it if the school says the post was rude or unpopular.'],
    ['Agree, then show that none of the exceptions the Court listed fit your facts.', 'That case was about a speech at a school assembly. Yours happened off campus.', 'Eight Justices ruled the other way in this case. Say that the ruling is on your side.'],
  ];
  const side = (n: number): Point[] => BOTH_SIDES.sides[n].points.flatMap((p, i) => {
    const c = getInfo(p.quote.id), at = c && findQuote(c.id, p.quote.text);
    return c && at ? [{ id: c.id, name: c.name, cite: c.cite, year: c.year, page: at.page, type: at.type, author: at.author, quote: p.quote.text, why: p.say, tip: tips[n][i], cited: false, later: c.later, court: c.court, place: c.place }] : [];
  });
  return { state: false, about: 'A public high school suspended a student for a post made at home on a weekend. The student says the punishment broke the First Amendment.', question: BOTH_SIDES.question, you: BOTH_SIDES.sides[0].lead, them: BOTH_SIDES.sides[1].lead, issues: [{ question: BOTH_SIDES.question, for: side(0), against: side(1), turns: 'Look for proof of real disruption, threats or bullying aimed at particular people, and any link to a school activity.' }], warn: [] };
}
