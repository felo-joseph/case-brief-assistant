import { LIMITS, USE_NAME } from '@/lib/plans';
import { extraLeft, type Usage } from '@/lib/usage';
/** How much of each monthly limit is used. */
export function Meters({ u }: { u: Usage }) {
  const most = LIMITS[u.pro ? 'pro' : 'free'];
  return <dl className="mt-5 grid gap-4">{(['precedent', 'ask', 'brief', 'practice', 'guidance'] as const).filter((k) => most[k] > 0).map((k) => { const n = Math.min(u.used[k] ?? 0, most[k]); return <div key={k}><div className="flex justify-between gap-4"><dt className="font-semibold">{USE_NAME[k]}</dt><dd>{n} of {most[k]} used{extraLeft(u, k) > 0 && <strong>, plus {extraLeft(u, k)} extra</strong>}</dd></div><div aria-hidden="true" className="mt-1.5 h-3 overflow-hidden rounded-full bg-tint"><div className="h-full rounded-full bg-sun" style={{ width: `${(n / most[k]) * 100}%` }} /></div></div>; })}</dl>;
}
