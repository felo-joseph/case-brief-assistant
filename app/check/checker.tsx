'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckResults, runCheck } from '@/components/check-results';
import { forSaving, send } from '@/components/remember';
import { findCites, type OtherCite } from '@/lib/cite-parse';
import type { CheckResult } from '@/lib/check';

const EXAMPLE = `The school may not silence students just because it dislikes the message. Tinker v. Des Moines Independent Community School District, 393 U.S. 503 (1969). See also Smith v. Jones, 347 U.S. 483 (1954). Airlines face the same rule. Varghese v. China Southern Airlines Co., Ltd., 925 F.3d 1339 (11th Cir. 2019). The right was recognized in Roe v. Wade, 410 U.S. 113 (1973).`;
const KEEP = 'check-text';
const WHY: Record<OtherCite['why'], string> = { statute: 'statute or regulation', article: 'article', database: 'database number', short: 'no page number' };

export function Checker({ example = false }: { example?: boolean }) {
  const [text, setText] = useState(example ? EXAMPLE : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [total, setTotal] = useState(0);
  const [saved, setSaved] = useState(false);
  const [others, setOthers] = useState<OtherCite[]>([]);

  // Keeps the text in this tab while someone signs up and comes back.
  useEffect(() => { try { const t = sessionStorage.getItem(KEEP); if (t && !example) setText(t); sessionStorage.removeItem(KEEP); } catch { /* storage is off */ } }, [example]);
  async function go(e: React.FormEvent) {
    e.preventDefault();
    setError(''); setResults(null); setSaved(false); setOthers([]);
    const found = findCites(text);
    setOthers(found.others);
    if (!found.cites.length) { setError('We could not see a case citation in that. A citation looks like this: Tinker v. Des Moines, 393 U.S. 503 (1969).'); return; }
    if (found.cites.length > 80) { setError(`That has ${found.cites.length} citations. Check up to 80 at a time.`); return; }
    setBusy(true); setTotal(found.cites.length);
    try { const r = await runCheck(found.cites); setResults(r); void send({ kind: 'check', cites: forSaving(r) }).then((ok) => setSaved(ok === true)); try { if (r.length < found.cites.length) sessionStorage.setItem(KEEP, text); } catch { /* storage is off */ } } catch (err) { setError(err instanceof TypeError ? 'We could not reach the server. Check your connection and try again.' : (err as Error).message); } finally { setBusy(false); }
  }
  return (
    <div className="min-w-0">
      <form onSubmit={go}>
        <label htmlFor="text" className="font-semibold">Paste your paragraph or list of cases</label>
        <textarea id="text" value={text} onChange={(e) => setText(e.target.value)} maxLength={60000} rows={7} className="field mt-2 font-body text-[17px]" />
        <p className="mt-2 text-[15px] text-soft">Your text stays on your device. Only the case names and citations are sent.</p>
        <div className="mt-4 flex flex-wrap gap-3"><button className="btn" disabled={busy || !text.trim()}>{busy ? 'Checking…' : 'Check these cases'}</button><button type="button" className="btn-quiet" onClick={() => { setText(EXAMPLE); setResults(null); setError(''); }}>Use an example</button></div>
      </form>
      <div aria-live="polite" className="mt-8">
        {busy && <p className="text-soft">Looking through the case books. Lower court cases can take up to 20 seconds.</p>}
        {error && <p role="alert" className="rounded-lg border-2 border-other bg-[#ffe9e4] p-4">{error}</p>}
        {results && saved && <p className="mb-3 text-soft">Saved to <Link className="link" prefetch={false} href="/history">your history</Link>.</p>}
        {results && <CheckResults results={results} total={total} next="/check" />}
        {!busy && others.length > 0 && <p className="mt-5 text-[15px] text-soft">Not checked, because this tool only covers cases: {others.slice(0, 12).map((o) => `${o.raw} (${WHY[o.why]})`).join(', ')}{others.length > 12 ? ` and ${others.length - 12} more` : ''}.</p>}
      </div>
    </div>
  );
}
