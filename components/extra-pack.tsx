import Link from 'next/link';
import { PACK, PACK_PRICE } from '@/lib/plans';
/** Shown on the account page only when a Pro member has run out of something. */
export function ExtraPack({ test }: { test: boolean }) {
  return (
    <aside id="more" aria-label="Extra pack" className="aura mt-6 scroll-mt-28 rounded-3xl p-6">
      <h3 className="text-2xl font-extrabold">Need more before the 1st?</h3>
      <p className="mt-2">One extra pack is ${PACK_PRICE}. It adds {PACK.precedent} precedent searches, {PACK.ask} questions, {PACK.brief} case briefs, {PACK.practice} rounds with a judge and {PACK.guidance} Legal Guidance lookups.</p>
      <p className="mt-2">You pay once and it does not renew. Extras stay until you use them, as long as you have Pro. <Link prefetch={false} className="underline underline-offset-4" href="/terms#paying">Terms</Link></p>
      {test && <p role="note" className="mt-3 text-[15px]"><strong>Test mode. No real money moves.</strong> Use card 4242 4242 4242 4242, any future date and any three digits.</p>}
      <form action="/api/billing/pack" method="post" className="mt-4"><button className="btn bg-ink!">Add a pack for ${PACK_PRICE}</button></form>
    </aside>
  );
}
