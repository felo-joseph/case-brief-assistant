import { compareNames } from './cite-parse';
/** True when the AI's own words point to a case we did not hand it. Those cannot be checked, so they are not shown. */
export function namesAnother(text: string, allowed: string[]): boolean {
  if (/\b\d{1,4}\s+(?:U\.\s?S\.|S\.\s?Ct\.|L\.\s?Ed|F\.|Fed\.|[A-Z][A-Za-z]*\.\s?(?:[A-Z\d][\w.]*\s?)?)\s*(?:2d|3d|4th)?\s*\d+/.test(text)) return true;
  for (const m of text.matchAll(/((?:[A-Z][\w.'\u2019&-]*\s+(?:(?:of|the|and|for|ex|rel\.)\s+)*){1,6})vs?\.\s+([A-Z][\w.'\u2019&-]*(?:\s+[A-Z][\w.'\u2019&-]*)*)/g)) {
    const said = `${m[1].trim()} v. ${m[2].replace(/['\u2019]s$/, '')}`;
    if (!allowed.some((n) => compareNames(said, n) !== 'none')) return true;
  }
  return false;
}

