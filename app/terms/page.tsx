import { MAIL_ON } from '@/lib/mail';
import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { CONTACT } from '@/lib/auth-config';
import { BRAND } from '@/lib/brand';
import { LIMITS, MOST_CITES, PACK_PRICE, PAPERS, PRICE, USE_NAME, type Use } from '@/lib/plans';
export const metadata: Metadata = { title: 'Terms of Service' };
export const dynamic = 'force-static';

const L = ({ href, children }: { href: string; children: React.ReactNode }) => <Link className="link" prefetch={false} href={href}>{children}</Link>;
const Out = ({ href, children }: { href: string; children: React.ReactNode }) => <a className="link" href={href} target="_blank" rel="noreferrer">{children}</a>;
const TOOLS: [string, string, string][] = [
  ['Cases and briefs', 'Court opinions to read in full, warnings we know of about later cases, and AI briefs whose quotes are matched to our copy.', 'Every case, every later change in the law, or an official copy to cite from.'],
  ['Find Precedent', 'Cases from our library that may help or hurt a position, with quotes matched word for word.', 'A complete search of the law, or a promise that a case fits, is still good law or applies in your state.'],
  ['Practice with a judge', 'Practice questions and notes on your answers, written by AI.', 'A grade, or a prediction of what a real judge or professor will say.'],
  ['Is it real?', 'A check that a case with that name starts at that page.', 'A check that the case supports your point, that your quote is exact or that the case is still good law.'],
  ['Ask a question', 'Short answers about how the law works, with links to where they came from. An answer with no source says so.', 'An answer about your own case.'],
  ['Legal Guidance', 'General rules for a kind of situation in a state: usual steps, time limits, laws and questions to ask, with sources.', 'Legal advice, a view of your chances, a worked-out due date, legal papers or anyone to speak for you.'],
];
const ROWS = ['precedent', 'ask', 'brief', 'practice', 'feedback', 'guidance'] as const satisfies readonly Use[];
const CELL = 'border-b border-line py-3 pr-4 text-left align-top';

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return <section id={id} className="scroll-mt-28"><h2>{title}</h2>{children}</section>;
}
export default function Page() {
  const parts: [string, string, React.ReactNode][] = [
    ['agree', 'Agreeing to this', <><p>These terms are an agreement between you and the person who runs {BRAND} (&ldquo;we&rdquo; and &ldquo;us&rdquo;). By making an account or using the tools, you agree to them and to our <L href="/privacy">privacy page</L>. If you do not agree, please do not use the site.</p><p>You must be 13 or older. If you are under 18, a parent or guardian must agree too, and must be the one to buy Pro. The site is made for people studying the law of the United States.</p></>],
    ['provide', 'What each tool gives you, and what it does not', <><p>{BRAND} is a study tool. This is what you can expect from each part of it.</p>
      <div className="mt-5 grid gap-4">{TOOLS.map(([name, yes, no]) => <div key={name} className="rounded-2xl bg-tint p-5"><h3 className="text-xl font-bold">{name}</h3><p><strong>You get:</strong> {yes}</p><p><strong>You do not get:</strong> {no}</p></div>)}</div></>],
    ['lawyer', 'We are not a law firm', <><p>We are not lawyers or a law firm, and we do not give legal advice. Using {BRAND} does not make anyone your lawyer. What you type here is not protected by attorney-client privilege, so the other side in a case might be able to ask for it.</p><p>Do not put off getting legal help because of something you read here. A licensed lawyer in your state can tell you how the law applies to you. <Out href="https://www.usa.gov/legal-aid">USA.gov lists free and low-cost legal help</Out>.</p></>],
    ['guidance', 'Legal Guidance', <><p><L href="/guidance">Legal Guidance</L> is for general legal information, like the help pages a court puts online. Please read this part before you use it.</p><ul>
      <li><strong>How it works.</strong> AI reads what you write only to name the kind of situation, such as being sued over a debt. A separate step then looks up the general rules for that kind of situation, and it never sees your story. So the result is about people in that situation, not about you.</li>
      <li><strong>Deadlines.</strong> It can miss a time limit, get one wrong or show an older rule. We do not count the days for you. The date on your papers comes first, and only the court can confirm it. Missing a deadline can lose a case.</li>
      <li><strong>Sources.</strong> We search court, government and a few well-known legal reference sites. We leave out a deadline or a law when we have no source for it, so a gap does not mean that no rule exists.</li>
      <li><strong>When not to use it.</strong> Do not rely on it if you were arrested or charged, if you could lose your home, children, freedom or immigration status, or if a court date is close. Talk to a lawyer or legal aid. In an emergency, call 911.</li>
      <li><strong>Honest use only.</strong> Do not use it to hide evidence, mislead a court, get around a court order or threaten someone.</li></ul></>],
    ['ai', 'AI can be wrong', <><p>Answers, briefs, searches, practice notes and Legal Guidance are written by AI, and no lawyer reviews them. We match case quotes to our copy of each case and show sources, but an explanation can still be wrong, out of date or incomplete. The same question can get a different answer on another day.</p><p>Check everything against the original before you use it in class, in a paper or in court. A missing warning does not mean a case is still good law. If you find a mistake in a case, use Report a mistake on that page.</p></>],
    ['yours', 'What you put in', <><p>Your documents, notes and answers stay yours. You let us process them only so the tools can work and to keep the site safe. That includes sending some of them to Anthropic, the company behind the AI we use. The <L href="/privacy">privacy page</L> says exactly what is sent, what is saved and how to delete it. We do not save the documents you add to Find Precedent or Legal Guidance.</p><p>Do not add:</p><ul><li>confidential client information, or anything covered by privilege, a court order or a promise to keep it secret</li><li>other people&apos;s sensitive personal information</li><li>Social Security, bank or card numbers</li><li>documents you have no right to use</li></ul></>],
    ['school', 'Your school’s rules', <><p>You are responsible for following your school&apos;s rules on AI and academic integrity, and for the work you hand in. Ask your professor if you are not sure what is allowed. Do not hand in our text as your own.</p></>],
    ['plans', 'What Free and Pro include', <><p>These are the limits for each calendar month. They start over on the 1st, and unused ones do not carry over.</p>
      <table className="mt-4 w-full border-t-2 border-ink"><thead><tr><th scope="col" className={CELL}>Each month</th><th scope="col" className={CELL}>Free</th><th scope="col" className={CELL}>Pro</th></tr></thead><tbody>{ROWS.map((k) => <tr key={k}><th scope="row" className={`${CELL} font-normal`}>{USE_NAME[k]}</th><td className={CELL}>{LIMITS.free[k] || 'Not included'}</td><td className={CELL}>{LIMITS.pro[k]}</td></tr>)}<tr><th scope="row" className={`${CELL} font-normal`}>PDFs in one citation check</th><td className={CELL}>{PAPERS.free}</td><td className={CELL}>{PAPERS.pro}</td></tr><tr><th scope="row" className={`${CELL} font-normal`}>Citations in one check</th><td className={CELL}>{MOST_CITES.free}</td><td className={CELL}>{MOST_CITES.pro}</td></tr></tbody></table>
      <p>Reading cases has no monthly limit. All free accounts also share a monthly budget, so some free tools can pause until the 1st if the site is very busy. That budget does not apply to people who pay for Pro. We also slow down very fast clicking.</p><p>If a tool fails because of a problem on our side, we try to give that use back, up to 10 times a month.</p></>],
    ['paying', 'Paying for Pro', <><p>Pro costs ${PRICE.month} a month or ${PRICE.year} a year, plus any tax we must collect. You see the total before you pay. Stripe handles the payment, and we never see your full card number.</p><ul>
      <li><strong>It renews on its own.</strong> We charge the same card at the start of each month or year until you cancel.{MAIL_ON && ' About a month before a yearly plan renews, we email you a reminder.'}</li>
      <li><strong>Canceling.</strong> Cancel anytime on <L href="/account/billing">your billing page</L>. You do not need to write or call. You keep Pro until the end of the time you paid for, and we show you that date.</li>
      <li><strong>Extra packs.</strong> A Pro member who runs out can buy a pack for ${PACK_PRICE}. It is one payment and does not renew. It works after your monthly numbers are used, stays until you use it, and only works while you have Pro. If we refund a pack, its extras go away.</li>
      <li><strong>Refunds.</strong> Canceling does not refund time already paid for, unless the law where you live says otherwise. If you were charged by mistake, or could not use Pro because of a problem on our side, tell us and we will make it right.</li>
      <li><strong>Failed payments.</strong> If a card fails, Stripe tries again and we ask you to update it. Pro stops if the payment does not go through.</li>
      <li><strong>Price changes.</strong> We will email you before a new price applies to you, so you can cancel first.</li></ul><p>If the pricing page says test mode, nothing is for sale yet and no real money moves.</p></>],
    ['fair', 'Using the site fairly', <><p>Please do not:</p><ul><li>share your account, or make extra accounts to get around the limits</li><li>copy the site in bulk, or use a bot on it</li><li>try to break in, overload it or reach other people&apos;s information</li><li>use it to harass, cheat, mislead a court or break the law</li><li>sell what the tools produce, or present it as advice from a lawyer</li></ul><p>We can limit or close an account that does. If we close a paid account for no fault of yours, we refund the part you have not used.</p></>],
    ['own', 'Who owns what', <><p>Opinions written by U.S. courts are public, and anyone may use them. The design, the collections, the text we wrote and the {BRAND} name belong to us. You may use the briefs, answers and results you get for your own studies, and quote them with credit. Links go to sites we do not run, and we are not responsible for them.</p></>],
    ['promises', 'What we cannot promise', <><p>The site is provided as it is and as available. We work to keep it accurate and running, but as far as the law allows, we do not promise that it will always be available, free of mistakes, or right for a particular purpose. We do not promise any grade, admission or result in a case. Keep your own copy of anything important, because we may change or stop a feature.</p></>],
    ['limits', 'Limits on what we owe', <><p>As far as the law allows, we are not responsible for indirect losses, such as a lost grade, a missed deadline, lost data or lost income. If we do owe you something, it is at most what you paid us in the 12 months before the problem. Some places do not allow limits like these, so they may not apply to you. Nothing here takes away rights that the law says you cannot give up.</p></>],
    ['end', 'Ending and changing this', <><p>You can <L href="/account">delete your account</L> at any time. That stops any Pro payments and removes your saved work. My History keeps up to 300 recent items, plus your briefs, while your account is open.</p><p>If we change these terms in a way that matters, we will change the date above and tell people who have accounts before it applies. If one part of these terms turns out not to be valid, the rest still counts.</p></>],
    ...(CONTACT ? [['questions', 'Questions', <p key="q">Write to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p>] as [string, string, React.ReactNode]] : []),
  ];
  return (
    <>
      <PageHead title="Terms of Service">The rules for using {BRAND}, in plain words. Last updated December 23, 2026.</PageHead>
      <div className="wrap"><div className="max-w-[44rem] text-lg">
        <section aria-label="The short version" className="aura rounded-3xl p-6 sm:p-8"><h2 className="text-2xl font-semibold">The short version</h2><ul className="mt-3 grid list-disc gap-2 pl-6"><li>{BRAND} helps you learn the law. It is not a lawyer and does not give legal advice.</li><li>AI writes much of it and can be wrong. Check the original before you rely on it.</li><li>For a real problem, confirm every deadline with the court and talk to a lawyer.</li><li>Keep client secrets and other people&apos;s private details out.</li><li>Pro renews until you cancel, and you can cancel online anytime.</li></ul><p className="mt-3">This is a summary. The full terms below are what count.</p></section>
        <nav aria-label="Sections" className="mt-8"><ol className="grid gap-x-8 sm:grid-cols-2">{parts.map(([id, title], i) => <li key={id}><a className="link inline-flex min-h-10 items-center" href={`#${id}`}>{i + 1}. {title}</a></li>)}</ol></nav>
        <div className="mt-10 grid gap-10 [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">{parts.map(([id, title, body], i) => <Part key={id} id={id} title={`${i + 1}. ${title}`}>{body}</Part>)}</div>
      </div></div>
    </>
  );
}
