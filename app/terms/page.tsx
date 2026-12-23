import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { CONTACT } from '@/lib/auth-config';
import { BRAND } from '@/lib/brand';
export const metadata: Metadata = { title: 'Terms of Service' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead title="Terms of Service">The rules for using {BRAND}, in plain words. Last updated December 23, 2026.</PageHead>
      <div className="wrap"><div className="grid max-w-[44rem] gap-8 text-lg [&_h2]:text-2xl [&_h2]:font-semibold [&_p]:mt-2">
        <section><h2>1. Agreeing to this</h2><p>By making an account or using the tools, you agree to these terms and to our <Link className="link" href="/privacy">privacy page</Link>. You must be 13 or older. If you are under 18, a parent or guardian must agree too.</p></section>
        <section><h2>2. A study tool, not a lawyer</h2><p>{BRAND} helps you learn. It does not give legal advice, and using it does not make anyone your lawyer.</p><p><Link className="link" href="/guidance">Legal Guidance</Link> gives general legal information about a kind of situation. It does not weigh your own facts, tell you what to do in your case or prepare papers for you. It can miss a deadline or a rule, so confirm every date with the court. Before you act on a real legal problem, talk to a licensed attorney.</p></section>
        <section><h2>3. What you put in</h2><p>In Legal Guidance, you may add papers about your own situation. Everywhere on the site, do not add confidential client information, or anything protected by attorney-client privilege, a court order or a promise to keep it secret. Do not add other people&apos;s sensitive personal information. Only add documents you have the right to use.</p><p>Your documents, notes and answers stay yours. You let us process them so the tools can work. That includes sending the text you add to Find Precedent, what you add to Legal Guidance, your questions and your practice answers to Anthropic, the company behind the AI model we use. We do not save the documents you add to Find Precedent or Legal Guidance.</p></section>
        <section><h2>4. AI can be wrong</h2><p>Answers, briefs, searches, practice notes and Legal Guidance are written by AI. We match quotes to our copy of each case, but explanations can still be mistaken or incomplete. Our library does not have every case, and a missing warning does not mean a case is still good law. Check everything against the original before you use it.</p></section>
        <section><h2>5. Your school&apos;s rules</h2><p>You are responsible for following your school&apos;s rules on AI and academic integrity, and for what you hand in.</p></section>
        <section><h2>6. Fair use of the site</h2><p>Do not share your account, get around the limits, copy the site in bulk, try to break it, or use it to harm someone. We can limit or close an account that does. If we close a paid account for no fault of yours, we refund the part you have not used.</p></section>
        <section><h2>7. Paying for Pro</h2><p>Pro is billed ahead by the month or the year, at the price shown when you buy it. It renews on its own until you cancel. Stripe handles the payment.</p><p>Cancel anytime from <Link className="link" href="/account/billing">your billing page</Link>. You keep Pro until the end of the time you paid for, and we show you the date. Canceling does not refund time already paid for, unless the law where you live says otherwise. If you were charged by mistake or could not use Pro because of a problem on our side, tell us and we will make it right.</p><p>If the price changes, we will tell you by email before it applies to you, so you can cancel first.</p></section>
        <section><h2>8. No promises about uptime or results</h2><p>The site is provided as it is. We work to keep it accurate and running, but we cannot promise that it will always be available, free of mistakes, or right for a particular purpose. We do not promise any grade or result.</p></section>
        <section><h2>9. Limits on what we owe</h2><p>As far as the law allows, we are not responsible for indirect losses, such as a lost grade, lost data or lost income. If we do owe you something, it is at most what you paid us in the 12 months before the problem. Some places do not allow limits like these, so they may not apply to you.</p></section>
        <section><h2>10. Ending and changing this</h2><p>You can <Link className="link" href="/account">delete your account</Link> at any time. If we change these terms in a way that matters, we will change the date above and tell people who have accounts.</p></section>
        {CONTACT && <section><h2>11. Questions</h2><p>Write to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></section>}
      </div></div>
    </>
  );
}
