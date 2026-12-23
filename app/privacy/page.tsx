import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/ui';
import { AUTH_ON, CONTACT } from '@/lib/auth-config';
import { BRAND } from '@/lib/brand';
export const metadata: Metadata = { title: 'Privacy' };
export const dynamic = 'force-static';
export default function Page() {
  return (
    <>
      <PageHead title="Privacy">What {BRAND} saves, why, and how to remove it. Last updated December 23, 2026.</PageHead>
      <div className="wrap"><div className="grid max-w-[44rem] gap-8 text-lg [&_h2]:text-2xl [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-2 [&_ul]:mt-2 [&_ul]:list-disc [&_ul]:pl-6">
        {!AUTH_ON && <p className="rounded-xl bg-[#fbf0d5] px-5 py-4">Accounts are not switched on yet, so the parts about accounts do not apply until they are.</p>}
        <section><h2>If you make an account</h2><p>We save:</p><ul><li>Your email address, so you can sign in.</li><li>Your name, if you give one or Google shares it.</li><li>Whether you are an undergraduate, law student, professor or teacher, or other, and your school if you add it. This tells us who we are building for.</li><li>Whether you said we may email you, and when. This is off unless you turn it on.</li><li>The date you joined, and any mistake reports you send.</li><li>Your history: the cases you open, and the case names, citations and results of each citation check. You can pause this.</li><li>Questions you ask and their answers, in the same history. We also count how many you look up, without the question, to stay within budget.</li><li>Results from Find precedent: a short summary of the dispute, the question, and the cases and quotes found. Not the document. We also count how many searches you run.</li><li>Results from a PDF or pasted reading, only when you choose Save to my history: the file name, page and word counts, and the cases it cites. Not the document.</li><li>Notes you write on a case. Do not put confidential client information in them.</li></ul><p>We keep your latest 300 history items. Other readers cannot see your history or notes. The person who runs this site can reach the database they are stored in, and will look only to fix a problem or if the law requires it.</p><p>If you use Google, we receive your name, email address and profile picture link. We do not get your Google password, and we do not ask to see your mail, files or contacts.</p></section>
        <section><h2>What we do not save</h2><ul><li>PDFs or papers. The file is opened in your browser. In Find precedent, its text is sent to run the search and is not saved or logged by us. In the other tools, the text never leaves your device.</li><li>The text you paste into the citation checker. Only case names and citations are sent. We keep those only if you are signed in and your history is on.</li><li>What you search for, in your account.</li></ul></section>
        <section><h2>Emails</h2><p>We email you about new features, or to ask what you think, only if you ticked the box. Turn it off on <Link className="link" href="/account">your account page</Link>. Messages needed to sign in or reset a password are separate.</p></section>
        <section><h2>Who else handles it</h2><p>Supabase stores accounts. Vercel runs the website and keeps short technical logs, which can include internet addresses and page addresses with search words in them. Google is involved if you choose to sign in with it. When you look up a new legal question, the question is sent to Anthropic, which makes the Claude AI model, and it searches the web with it. When you use Find precedent, the text of your document, the side you picked and any note you typed are sent to Anthropic. Do not use it for confidential client information. Your account name and email are not sent. Anthropic can keep what we send for up to 30 days, or longer if it is flagged for misuse. When you check a citation from a lower court, we ask Harvard&apos;s case files for the volume, and nothing about you. We do not sell your information or show ads.</p></section>
        <section><h2>Cookies</h2><p>We use cookies only to keep you signed in. There are no advertising or tracking cookies.</p></section>
        <section><h2>Delete it</h2><p>On <Link className="link" href="/history">My History</Link> you can remove one item, clear your history or pause it. To remove everything, open <Link className="link" href="/account">your account page</Link> and choose Delete my account. Your profile, history, notes and reports are removed right away. Copies in our providers&apos; backups and logs can last a little longer before they expire.</p></section>
        <section><h2>Age</h2><p>You must be 13 or older to make an account.</p></section>
        {CONTACT && <section><h2>Questions</h2><p>Write to <a className="link" href={`mailto:${CONTACT}`}>{CONTACT}</a>.</p></section>}
      </div></div>
    </>
  );
}
