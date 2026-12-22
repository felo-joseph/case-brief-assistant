import type { OpinionType } from './db';
// Plain-English labels. A dissent is never shown as if it were the law.
export const OPINION: Record<OpinionType, { label: string; note: string; color: string }> = {
  majority: { label: "Court's opinion", note: 'This is the decision of the Court.', color: '#1c3768' },
  plurality: { label: 'Lead opinion', note: 'Only some parts speak for a majority. Check which parts before you rely on it.', color: '#8a5a00' },
  concurrence: { label: 'Concurrence', note: 'Agrees with the result. Not the rule of the case.', color: '#1f6b4a' },
  dissent: { label: 'Dissent', note: 'Disagrees with the Court. Not the law.', color: '#8f1d2c' },
  mixed: { label: 'Separate opinion', note: 'Agrees in part or speaks for some Justices. Not the rule of the case.', color: '#5f3a86' },
  votes: { label: 'Notes on the vote', note: "Short notes printed after the Court's opinion. Not part of it.", color: '#4c5870' },
  other: { label: 'Other text', note: 'Not the rule of the case.', color: '#4c5870' },
};
export const nice = (author: string) => (/^[^a-z]+$/.test(author) ? author.toLowerCase().replace(/\b[a-z]/g, (c) => c.toUpperCase()) : author).replace(/^Mr\. /, '');
export const prettyDate = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return m && day ? new Date(Date.UTC(y, m - 1, day)).toLocaleDateString('en-US', { timeZone: 'UTC', year: 'numeric', month: 'long', day: 'numeric' }) : String(y);
};
