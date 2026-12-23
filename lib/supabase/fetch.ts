// The database can fail or go quiet, and a page must not wait for it forever.
const LONG = 5000, SHORT = 1200, MEMORY = 10_000;
let quiet = 0; // when it last failed to answer at all
/** Gives up after five seconds, or almost at once if it was silent a moment ago. A read that fails gets one more try. */
export const patient: typeof fetch = async (input, init) => {
  const go = async () => {
    const limit = AbortSignal.timeout(Date.now() - quiet < MEMORY ? SHORT : LONG);
    try { const r = await fetch(input, { ...init, signal: init?.signal ? AbortSignal.any([init.signal, limit]) : limit }); quiet = 0; return r; }
    catch (e) { if (limit.aborted) quiet = Date.now(); throw e; }
  };
  const read = !init?.method || init.method === 'GET' || init.method === 'HEAD';
  try { const r = await go(); if (!read || r.status < 500) return r; } catch (e) { if (!read || quiet) throw e; }
  await new Promise((r) => setTimeout(r, 250));
  return go();
};
