import { OPINION } from '@/lib/marks-view';
import type { OpinionType } from '@/lib/db';
export function OpinionTag({ type }: { type: OpinionType }) {
  return <span className="inline-block rounded px-2 py-0.5 text-sm font-semibold text-white" style={{ background: OPINION[type].color }}>{OPINION[type].label}</span>;
}
