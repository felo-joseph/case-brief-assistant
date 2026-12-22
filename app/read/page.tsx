import type { Metadata } from 'next';
import { PageHead } from '@/components/ui';
import { Reader } from './reader';
export const metadata: Metadata = { title: 'Read with me' };
export default function Page() {
  return <><PageHead id="read" title="Read with me">Open a reading, see what you are in for, and check the cases it cites. Plain-English explanations come later. Do not open anything with confidential client information.</PageHead><div className="wrap"><Reader /></div></>;
}
