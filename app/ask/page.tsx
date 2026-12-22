import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { ASK_ON } from '@/lib/ask';
import { viewer } from '@/lib/auth';
import { AskBox } from './ask-box';
export const metadata: Metadata = { title: 'Ask a legal question' };
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const { q } = await searchParams;
  return (
    <>
      <PageHead id="ask" title="Ask a legal question">Big or small, from what a jury is to how a bill becomes a law. Every answer shows the sources behind it, so you can check it yourself.</PageHead>
      <div className="wrap"><div className="max-w-4xl"><AskBox start={typeof q === 'string' ? q.slice(0, 300) : ''} member={Boolean((await viewer()).user)} live={ASK_ON} /></div></div>
    </>
  );
}
