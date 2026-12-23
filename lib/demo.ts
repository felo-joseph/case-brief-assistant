import { findQuote, getInfo } from './db';

// The "you be the judge" cases on the home page. Written ahead of time. Every quote is looked up in the library
// when the page is built, and the page number comes from there. tests/demo.test.ts fails if one is missing.
type Words = { say: string; quote: string };
type Plan = { id: string; short: string; place: string; facts: string; question: string; picks: [string, string]; won: 0 | 1; vote: string; court: Words; other: Words; ask: string };
const CASES: Plan[] = [
  { id: 'us-393-503', short: 'The armbands', place: 'U.S. Supreme Court', facts: 'Three Iowa students wore black armbands to school to protest the war in Vietnam. They were quiet about it. The school sent them home until they agreed to take the armbands off.', question: 'Who should win?', picks: ['The students', 'The school'], won: 0, vote: '7 to 2',
    court: { say: 'The students won. A school needs more than a worry that something might go wrong.', quote: 'But, in our system, undifferentiated fear or apprehension of disturbance is not enough to overcome the right to freedom of expression.' },
    other: { say: 'Justice Black thought students go to school to learn, and that schools must be able to keep order.', quote: 'School discipline, like parental discipline, is an integral and important part of training our children to be good citizens' }, ask: 'What if the armbands had started a fight in the hallway?' },
  { id: 'us-384-436', short: 'The confession', place: 'U.S. Supreme Court', facts: 'Police arrested Ernesto Miranda and questioned him for two hours. He signed a confession. The officers admitted they never told him he had a right to have a lawyer there.', question: 'Can the confession be used at trial?', picks: ['Yes, he signed it', 'No, he was not told'], won: 1, vote: '5 to 4',
    court: { say: 'No. Being questioned in custody puts pressure on people, so police must first explain their rights.', quote: 'the prosecution may not use statements, whether exculpatory or inculpatory, stemming from custodial interrogation of the defendant unless it demonstrates the use of procedural safeguards effective to secure the privilege against self-incrimination.' },
    other: { say: 'Justice Harlan thought the new rules were not in the Constitution and would make it harder to solve crimes.', quote: 'I believe the decision of the Court represents poor constitutional law and entails harmful consequences for the country at large.' }, ask: 'What if he had walked into the station by himself and started talking?' },
  { id: 'ny-248-339', short: 'The exploding package', place: 'New York Court of Appeals', facts: 'Railroad guards helped a man onto a moving train and knocked a package from his arms. Nobody knew it held fireworks. It exploded. Far down the platform, some scales fell and hurt Helen Palsgraf.', question: 'Does the railroad owe her money?', picks: ['Yes, it caused this', 'No, nobody could guess'], won: 1, vote: '4 to 3',
    court: { say: 'No. Nobody could have guessed that dropping this package would put her in danger.', quote: 'The risk reasonably to be perceived defines the duty to be obeyed' },
    other: { say: 'Judge Andrews thought that careless people owe a duty to everyone they end up hurting.', quote: 'Every one owes to the world at large the duty of refraining from those acts that may unreasonably threaten the safety of others.' }, ask: 'What if the package had been marked “fireworks”?' },
];
export type Demo = Omit<Plan, 'court' | 'other'> & { name: string; cite: string; year: number; court: Words & { page: string }; other: Words & { page: string } };
export function demos(): Demo[] {
  return CASES.map((c) => {
    const info = getInfo(c.id), a = findQuote(c.id, c.court.quote), b = findQuote(c.id, c.other.quote);
    if (!info || a?.type !== 'majority' || b?.type !== 'dissent') throw new Error(`Home page sample ${c.id} does not match the library`);
    return { ...c, name: info.name, cite: info.cite, year: info.year, court: { ...c.court, page: a.page }, other: { ...c.other, page: b.page } };
  });
}
/** Real words from real students, once you have them and they said yes. The section stays off the page while this is empty. */
export const STUDENT_QUOTES: { quote: string; name: string; school: string }[] = [];
