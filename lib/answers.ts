import type { Answer, Source } from './answer-shape';

// Prepared answers. They cost nothing to show, and `npm run answers:check`
// confirms that every quote is still on the page it links to.
const US = 'https://www.uscourts.gov';
const gloss = (quote: string): Source => ({ title: 'Glossary of legal terms, U.S. Courts', url: `${US}/glossary`, quote });
const juries = (quote: string): Source => ({ title: 'Types of juries, U.S. Courts', url: `${US}/court-programs/jury-service/types-juries`, quote });
const criminal = (quote: string): Source => ({ title: 'Criminal cases, U.S. Courts', url: `${US}/about-federal-courts/types-cases/criminal-cases`, quote });
const civil = (quote: string): Source => ({ title: 'Civil cases, U.S. Courts', url: `${US}/about-federal-courts/types-cases/civil-cases`, quote });
const appeals = (quote: string): Source => ({ title: 'Appeals, U.S. Courts', url: `${US}/about-federal-courts/types-cases/appeals`, quote });
const structure = (quote: string): Source => ({ title: 'Court role and structure, U.S. Courts', url: `${US}/about-federal-courts/court-role-and-structure`, quote });
const compare = (quote: string): Source => ({ title: 'Comparing federal and state courts, U.S. Courts', url: `${US}/about-federal-courts/court-role-and-structure/comparing-federal-state-courts`, quote });
const bill = (quote: string): Source => ({ title: 'Bill of Rights, National Archives', url: 'https://www.archives.gov/founding-docs/bill-of-rights-transcript', quote });

export type Ready = { id: string; q: string; words: string; paras: Answer['paras']; sources: Source[] };
const make = (id: string, q: string, words: string, paras: [string, ...number[]][], sources: Source[]): Ready => ({ id, q, words, paras: paras.map(([text, ...refs]) => ({ text, refs })), sources });

export const READY: Ready[] = [
  make('jury', 'What is a jury?', 'jury juries juror petit trial', [
    ['A jury is a group of local people the court picks to hear the evidence in a trial and decide what the facts are. The judge explains the law, and the jury decides whether the facts meet it.', 0],
    ['A trial jury, also called a petit jury, has 6 to 12 people in federal court. In a criminal case it decides guilty or not guilty. In a civil case it decides for one side or the other. State rules can differ.', 1],
  ], [gloss('The group of local citizens selected by the court to hear the evidence in a trial and render a verdict on matters of fact.'), juries('Petit juries are comprised of 6-12 people.')]),
  make('grand-jury', 'How is a grand jury different from a trial jury?', 'grand jury indictment indict difference', [
    ['A grand jury decides whether there is enough evidence to charge someone. It does not decide guilt. In federal court it has 16 to 23 people, meets in private, and hears evidence from the prosecutor.', 0, 1],
    ['A trial jury comes later. It hears both sides in open court and gives the verdict.', 1],
  ], [gloss('A body of 16-23 citizens who listen to evidence of criminal allegations presented by the prosecutors and determine whether there is probable cause to believe an individual committed an offense.'), juries('Petit juries render a verdict')]),
  make('bill', 'How does a bill become a law?', 'bill become becomes law congress made make pass laws legislation veto', [
    ['The House and the Senate both have to pass the same version of the bill. Then it goes to the president, who can sign it or veto it.', 0, 1],
    ['A member of the House or Senate introduces a bill. It goes to a committee, which studies it and can change it. If the committee sends it on, that chamber debates and votes.', 0],
    ['If it passes, the other chamber goes through a similar process. The two chambers then have to agree on one identical version and both pass it.', 0],
    ['The bill goes to the president, who can sign it into law or veto it. Congress can override most vetoes with a two-thirds vote in each chamber. If the president takes no action and Congress is no longer in session, the bill dies. That is called a pocket veto.', 0, 1],
  ], [{ title: 'How laws are made, USA.gov', url: 'https://www.usa.gov/how-laws-are-made', quote: 'Then both chambers vote on the same version of the bill. If it passes, they present it to the president.' }, { title: 'The Constitution, Article I, section 7, National Archives', url: 'https://www.archives.gov/founding-docs/constitution-transcript', quote: 'If after such Reconsideration two thirds of that House shall agree to pass the Bill, it shall be sent, together with the Objections, to the other House' }]),
  make('civil-criminal', 'What is the difference between a civil case and a criminal case?', 'civil criminal vs versus difference case lawsuit sue', [
    ['In a criminal case, the government accuses someone of a crime. A guilty verdict can mean prison, a fine or both.', 0],
    ['In a civil case, one person or group says another harmed them. The person suing, called the plaintiff, usually asks for money or for an order to stop doing something.', 1],
    ['The proof needed is different too. A criminal case must be proved beyond a reasonable doubt. Most civil cases only need to be more likely than not.', 0, 2],
  ], [criminal('Only the government initiates a criminal case'), civil('A plaintiff may seek money to compensate for the damages, or may ask the court to order the defendant to stop the conduct that is causing the harm.'), juries('This is a much lower standard of proof than in a criminal trial')]),
  make('burden', 'What does beyond a reasonable doubt mean?', 'beyond reasonable doubt burden proof standard preponderance evidence', [
    ['It is the level of proof the government must reach to convict someone. The evidence has to be strong enough that no reasonable doubt is left. The defendant does not have to prove anything.', 0],
    ['Most civil cases use a lower bar called preponderance of the evidence, which means more than a 50% chance the claim is true.', 1],
  ], [criminal('the evidence must be so strong that there is no reasonable doubt that the defendant committed the crime'), { title: 'Preponderance of the evidence, Cornell Law School', url: 'https://www.law.cornell.edu/wex/preponderance_of_the_evidence', quote: 'there is a greater than 50% chance that the claim is true' }]),
  make('courts', 'How are the federal courts set up?', 'federal courts structure levels set up system district circuit organized', [
    ['There are three main levels. The 94 district courts hold trials. The 13 courts of appeals check whether the law was applied correctly. The Supreme Court is at the top.', 0],
    ['Congress has also created special courts, such as the bankruptcy courts.', 0],
  ], [structure('There are 13 appellate courts that sit below the U.S. Supreme Court, and they are called U.S. courts of appeals.')]),
  make('state-federal', 'What is the difference between state and federal courts?', 'state federal courts vs versus difference', [
    ['Each state has its own courts, separate from the federal ones. State courts hear most cases people run into: most crimes, contracts, injuries, wills and family law.', 0],
    ['Federal courts hear cases about the Constitution, federal laws and treaties, disputes between states, and bankruptcy, among others. State courts have the last word on state law.', 0],
  ], [compare('Both the federal government and each of the state governments have their own court systems.')]),
  make('appeal', 'What happens in an appeal?', 'appeal appeals appellate appellant court happens', [
    ['The side that lost asks a higher court to review the decision. An appeal is not a new trial. In the federal courts of appeals, three judges usually read written arguments called briefs, and sometimes hear the lawyers speak for about 15 minutes a side.', 0],
    ['If a defendant is found not guilty in a criminal case, the government cannot appeal that verdict.', 0],
  ], [appeals('Appeals are decided by panels of three judges working together.')]),
  make('cert', 'How does the Supreme Court choose its cases?', 'supreme court choose cases certiorari cert petition pick decide hear writ', [
    ['Someone who lost in a lower court files a petition for a writ of certiorari, often called cert. The Court can say no, and it usually does. Four of the nine Justices must vote to take a case.', 1],
    ['The Court is more likely to take a case with an unusually important question, or one that lower courts have answered in different ways.', 0],
  ], [appeals('The Court typically will agree to hear a case only when it involves an unusually important legal principle, or when two or more federal appellate courts have interpreted a law differently.'), { title: 'Supreme Court procedures, U.S. Courts', url: `${US}/about-federal-courts/educational-resources/about-educational-outreach/activity-resources/supreme-court-procedures`, quote: 'four of the nine Justices must vote to accept a case' }]),
  make('precedent', 'What is precedent, or stare decisis?', 'precedent stare decisis follow earlier overrule overruled', [
    ['Precedent is an earlier court decision on a similar question. Stare decisis is the idea that courts should follow it. A lower court has to follow the courts above it. Decisions from other courts can persuade but do not bind.', 0, 1],
    ['It is not absolute. The Supreme Court can overrule its own cases, as Brown v. Board of Education did to Plessy v. Ferguson.', 1],
  ], [gloss('A court decision in an earlier case with facts and legal issues similar to a dispute currently before a court.'), { title: 'Stare decisis, Cornell Law School', url: 'https://www.law.cornell.edu/wex/stare_decisis', quote: 'Stare decisis is the doctrine that courts will adhere to precedent in making their decisions' }]),
  make('judicial-review', 'What is judicial review?', 'judicial review marbury madison unconstitutional strike down', [
    ['It is the power of courts to strike down laws or government actions that conflict with the Constitution. The Constitution does not spell this power out.', 0],
    ['The Supreme Court claimed it in Marbury v. Madison in 1803, in an opinion by Chief Justice John Marshall.', 1],
  ], [{ title: 'The Court and constitutional interpretation, Supreme Court', url: 'https://www.supremecourt.gov/about/constitutional.aspx', quote: 'its authority to invalidate legislation or executive actions which, in the Court’s considered judgment, conflict with the Constitution' }, { title: 'Marbury v. Madison, National Archives', url: 'https://www.archives.gov/milestone-documents/marbury-v-madison', quote: 'establishing the principle of judicial review' }]),
  make('branches', 'What are the three branches of government?', 'three branches government checks balances legislative executive judicial separation powers', [
    ['Congress writes the laws. The president and the executive branch carry them out. The courts say what the laws mean and whether they fit the Constitution.', 0],
    ['Each branch can limit the others, which is called checks and balances. For example, the president can veto a bill, the Senate confirms judges, and courts can overturn a law that breaks the Constitution.', 0],
  ], [{ title: 'Branches of the U.S. government, USA.gov', url: 'https://www.usa.gov/branches-of-government', quote: 'The ability of each branch to respond to the actions of the other branches is the system of checks and balances.' }]),
  make('due-process', 'What is due process?', 'due process fourteenth fifth amendment fair', [
    ['It means the government must follow fair steps before it takes away your life, liberty or property. The Fifth Amendment applies this to the federal government, and the Fourteenth applies it to the states.', 1, 2],
    ['In a criminal case, it includes the promise of a fair and impartial trial.', 0],
  ], [gloss('In criminal law, the constitutional guarantee that a defendant will receive a fair and impartial trial.'), bill('nor be deprived of life, liberty, or property, without due process of law'), { title: '14th Amendment, National Archives', url: 'https://www.archives.gov/milestone-documents/14th-amendment', quote: 'nor shall any State deprive any person of life, liberty, or property, without due process of law' }]),
  make('double-jeopardy', 'What is double jeopardy?', 'double jeopardy tried twice same crime', [
    ['The Fifth Amendment says a person cannot be tried twice for the same offense. If a jury finds someone not guilty, the government cannot appeal and try again.', 0, 1],
    ['A mistrial is different. If a trial ends without a verdict, there can sometimes be a new one.', 2],
  ], [criminal('The Constitution prohibits “double jeopardy,” or being tried twice for the same offense.'), bill('nor shall any person be subject for the same offence to be twice put in jeopardy of life or limb'), gloss('When a mistrial is declared, the trial must start again.')]),
  make('felony', 'What is the difference between a felony and a misdemeanor?', 'felony misdemeanor vs versus difference crime serious', [
    ['A felony is a serious crime that can bring more than one year in prison. A misdemeanor can bring one year or less. That is the federal rule, and each state draws its own lines.', 0, 1],
  ], [gloss('A serious crime carrying a penalty of more than one year in prison.'), gloss('An offense punishable by one year of imprisonment or less.')]),
  make('plea', 'What is a plea bargain?', 'plea bargain deal guilty plead', [
    ['It is an agreement where a defendant pleads guilty, and in return the government drops some charges or recommends a lighter sentence. In federal court, more than 90 percent of defendants plead guilty instead of going to trial.', 0],
  ], [criminal('More than 90 percent of defendants plead guilty rather than go to trial.')]),
  make('habeas', 'What is habeas corpus?', 'habeas corpus writ detained prison', [
    ['It is a court order that makes the government bring a prisoner to court and explain why it is holding them. The Latin means “you have the body.” People in prison use it to argue that they are being held illegally.', 0],
  ], [gloss('A writ of habeas corpus generally is a judicial order forcing law enforcement authorities to produce a prisoner they are holding, and to justify the prisoner\'s continued confinement.')]),
  make('hearsay', 'What is hearsay?', 'hearsay secondhand testimony evidence admissible', [
    ['Hearsay is when a witness repeats what someone else said outside court to prove that it is true. Courts usually keep it out, because the person who said it is not there to be questioned. There are many exceptions.', 0],
  ], [gloss('Hearsay is usually not admissible as direct evidence in court')]),
  make('tort', 'What is a tort?', 'tort torts negligence injury civil wrong', [
    ['A tort is a wrong that harms someone and lets them sue, such as careless driving that hurts a person. It is a civil matter, though the same act can also be a crime. Most tort cases are in state court.', 0],
  ], [gloss('A civil wrong or breach of a duty to another person.')]),
  make('discovery', 'What is discovery in a lawsuit?', 'discovery deposition lawsuit evidence exchange', [
    ['It is the stage before trial when each side has to share information with the other, such as documents and the names of witnesses. It can include a deposition, where a witness answers questions under oath.', 0],
  ], [civil('The purpose of discovery is to prepare for trial by requiring the litigants to assemble their evidence and prepare to call witnesses.')]),
  make('limitations', 'What is a statute of limitations?', 'statute limitations deadline time limit file', [
    ['It is the deadline for filing a lawsuit or starting a prosecution. It depends on the kind of case and the state, so there is no single number.', 0],
  ], [gloss('The time within which a lawsuit must be filed or a criminal prosecution must begin.')]),
  make('lawyer', 'Do I get a free lawyer if I cannot afford one?', 'free lawyer afford public defender counsel gideon right attorney appointed', [
    ['If you are charged with a serious crime, yes. In Gideon v. Wainwright in 1963, the Supreme Court said the Sixth Amendment requires it.', 0],
    ['There is usually no such right in a civil case, such as an eviction or a divorce. Free legal aid groups may help.', 1],
  ], [{ title: 'Supreme Court landmarks, U.S. Courts', url: `${US}/about-federal-courts/educational-resources/supreme-court-landmarks`, quote: 'the Sixth Amendment requires indigent criminal defendants to be provided an attorney free of charge' }, { title: 'Find free or low-cost legal help, USA.gov', url: 'https://www.usa.gov/legal-aid', quote: 'Find legal aid in your community for people with low incomes.' }]),
  make('voir-dire', 'How are jurors picked?', 'jurors picked voir dire selection jury chosen select duty', [
    ['Federal courts choose names at random, starting with voter lists. When a trial needs a jury, the judge and lawyers ask people questions to see whether they can be fair. That step is called voir dire.', 0],
    ['Some people are excused because of their answers. Each side can also remove a certain number without giving a reason.', 0],
  ], [{ title: 'Juror selection process, U.S. Courts', url: `${US}/court-programs/jury-service/juror-selection-process`, quote: 'The attorneys also may exclude a certain number of jurors without giving a reason.' }]),
  make('filibuster', 'What is a filibuster?', 'filibuster cloture senate sixty votes debate', [
    ['It is a way for senators to delay or block a vote by keeping debate going. Ending it takes a step called cloture, which usually needs 60 of the 100 senators.', 0],
  ], [{ title: 'About filibusters and cloture, U.S. Senate', url: 'https://www.senate.gov/about/powers-procedures/filibusters-cloture.htm', quote: 'action designed to prolong debate and delay or prevent a vote' }]),
];
/** The ones listed on the Ask page. The rest still answer for free when someone types the question. */
const LISTED = ['jury', 'bill', 'civil-criminal', 'burden', 'state-federal', 'appeal', 'cert', 'precedent', 'judicial-review', 'due-process', 'hearsay', 'tort'];
export const COMMON = READY.filter((r) => LISTED.includes(r.id));
export const ready = (id: string) => READY.find((r) => r.id === id);
// These need both paragraphs to answer the question. The rest are complete after the first.
const TWO = new Set(['grand-jury', 'civil-criminal', 'lawyer']);
export const asAnswer = (r: Ready): Answer => { const n = TWO.has(r.id) ? 2 : 1, more = r.paras.slice(n); return { paras: r.paras.slice(0, n), ...(more.length ? { more } : {}), sources: r.sources, live: false }; };

const SKIP = new Set('a an the is are was were be do does did what whats how why who when where which can could would should in of to for and or on at by with from it its this that i me my you your if about explain tell mean means meaning define definition work works between there get someone law legal'.split(' '));
const words = (t: string) => t.toLowerCase().replace(/[’']/g, '').match(/[a-z]+/g)?.filter((w) => !SKIP.has(w)) ?? [];
/** A prepared answer, only when it covers every important word. Anything else should be looked up. */
export function findReady(q: string): Ready | null {
  const plain = q.trim().toLowerCase().replace(/[?.!\s]+$/, '');
  const same = READY.find((r) => r.q.toLowerCase().replace(/\?$/, '') === plain);
  if (same) return same;
  const asked = [...new Set(words(q))];
  if (!asked.length) return null;
  let best: Ready | null = null, top = 0;
  for (const r of READY) {
    const has = new Set([...words(r.q), ...r.words.split(' ')]);
    if (!asked.every((w) => has.has(w))) continue;
    // The first words listed are what the answer is really about.
    const list = r.words.split(' ');
    const score = asked.reduce((n, w) => n + (list.includes(w) ? 10 - Math.min(list.indexOf(w), 8) : 1), 0);
    if (score > top) { top = score; best = r; }
  }
  return top >= 6 ? best : null;
}
