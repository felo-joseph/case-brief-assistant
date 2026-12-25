'use client';
import type { Precedent } from '@/lib/precedent-shape';

/** The last finished search and the text behind it, so the judge tab can open on it. It lives only in this open page: a reload
 *  or closing the tab drops it, and it is never saved. `who` keeps it from the next person who logs in here. */
type Held = { who: string; p: Precedent; doc?: string };
let held: Held | null = null;
export const hold = (h: Held | null) => { held = h; };
export const heldFor = (who: string) => (held && held.who === who && held.p.issues.some((i) => i.for.length + i.against.length) ? held : null);
