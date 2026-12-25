// A brake kept in each server's memory. It slows one person or script down. The monthly limits
// in the database are what protect the budget, so this does not have to be exact.
const recent = new Map<string, { n: number; from: number }>();
const EACH = Number(process.env.RATE_LIMIT_PER_MINUTE) || 0;
/** `person` is someone signed in. A visitor's address may be a whole campus, so it gets more room, and signing in
    has its own count so a whole lecture hall can join at once. */
export const PER_MINUTE = { person: EACH || 60, /** Saving something small costs us nothing, and a quick reader can mark a lot in a minute. */ saving: EACH || 240, address: EACH || 120, signIn: EACH || 400 };
export function tooFast(who: string, max: number, now = Date.now()): boolean {
  let r = recent.get(who);
  if (!r || now - r.from >= 60_000) { r = { n: 0, from: now }; recent.delete(who); recent.set(who, r); }
  if (recent.size > 5000) recent.delete(recent.keys().next().value!);
  return ++r.n > max;
}
