// Says whose decision a case is, and who has to follow it.
export const TOP = 'U.S. Supreme Court';
type Where = { court: string; place: string };
export const isTop = (c: Where) => c.court === TOP;
export type From = 'us' | 'fed' | 'state';
export const fromOf = (c: Where): From => (isTop(c) ? 'us' : c.place === 'U.S.' ? 'fed' : 'state');
export const FROM: Record<From, string> = { us: 'U.S. Supreme Court', fed: 'Other federal courts', state: 'State courts' };
/** "United States Court of Appeals for the Ninth Circuit" is too long for a list. */
export const shortCourt = (c: Where) => c.court.replace(/^United States Court of Appeals for the /, 'U.S. Court of Appeals, ').replace(/^United States (District|Circuit) Court for the /, 'U.S. $1 Court, ');
/** Who has to follow it. Empty for the U.S. Supreme Court. */
export function reach(c: Where): string {
  if (isTop(c)) return '';
  if (c.place !== 'U.S.') return `This is a ${c.place} state court decision. It can guide courts in ${c.place} on that state\u2019s law. Courts anywhere else are free to follow it or not.`;
  return /Court of Appeals/.test(c.court) ? 'This is from a federal appeals court. Only federal courts in its own circuit have to follow it. Anywhere else it can persuade, but it does not bind.' : 'This is from a lower federal court. Other courts do not have to follow it.';
}
/** A case from the wide library. Nobody has checked these by hand, and later changes to them are not tracked. */
export const isWide = (id: string) => /-\d{4,}-\d{2}$/.test(id);
