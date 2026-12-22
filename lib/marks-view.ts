import type { OpinionType } from './db';
// Plain-English labels. A dissent is never shown as if it were the law.
export const OPINION: Record<OpinionType, { label: string; note: string; color: string }> = {
  majority: { label: "Court's opinion", note: 'This is the decision of the Court.', color: '#24506b' },
  plurality: { label: 'Lead opinion', note: 'Only some parts speak for a majority. Check which parts before you rely on it.', color: '#8a6a35' },
  concurrence: { label: 'Concurrence', note: 'Agrees with the result. Not the rule of the case.', color: '#4d6b3c' },
  dissent: { label: 'Dissent', note: 'Disagrees with the Court. Not the law.', color: '#7a2e2a' },
  mixed: { label: 'Separate opinion', note: 'Agrees in part or speaks for some Justices. Not the rule of the case.', color: '#7a5a1e' },
  other: { label: 'Other text', note: 'Not the rule of the case.', color: '#565a6b' },
};
export const nice = (author: string) => (/^[^a-z]+$/.test(author) ? author.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : author).replace(/^Mr\. /, '');
export const prettyDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return m && day ? new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) : String(y);
};
