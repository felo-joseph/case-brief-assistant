import { SEARCH_IN } from './answer-shape';
import { ANYWHERE, STATES } from './guidance-limits';

// Each state's own court and law sites, in the order of STATES. Every address was opened on December 23, 2026.
const OWN = `judicial.alabama.gov alaleg.gov alison.legislature.state.al.us|courts.alaska.gov akleg.gov|azcourts.gov azleg.gov|arcourts.gov arkleg.state.ar.us|courts.ca.gov leginfo.legislature.ca.gov|coloradojudicial.gov leg.colorado.gov|jud.ct.gov cga.ct.gov|courts.delaware.gov delcode.delaware.gov|dccourts.gov code.dccouncil.gov|flcourts.gov leg.state.fl.us|georgiacourts.gov legis.ga.gov|courts.state.hi.us capitol.hawaii.gov|isc.idaho.gov legislature.idaho.gov|illinoiscourts.gov ilga.gov|in.gov|iowacourts.gov legis.iowa.gov|kscourts.gov ksrevisor.gov|kycourts.gov legislature.ky.gov|lasc.org legis.la.gov|courts.maine.gov legislature.maine.gov|mdcourts.gov mgaleg.maryland.gov|mass.gov malegislature.gov|courts.michigan.gov legislature.mi.gov|mncourts.gov revisor.mn.gov|courts.ms.gov legislature.ms.gov|courts.mo.gov revisor.mo.gov|courts.mt.gov legmt.gov leg.mt.gov|supremecourt.nebraska.gov nebraskajudicial.gov nebraskalegislature.gov|nvcourts.gov leg.state.nv.us|courts.nh.gov gc.nh.gov gencourt.state.nh.us|njcourts.gov njleg.state.nj.us|nmcourts.gov nmlegis.gov|nycourts.gov nysenate.gov/legislation/laws|nccourts.gov ncleg.gov|ndcourts.gov ndlegis.gov|supremecourt.ohio.gov codes.ohio.gov|oscn.net oklegislature.gov|courts.oregon.gov oregonlegislature.gov|pacourts.us palegis.us|courts.ri.gov rilegislature.gov|sccourts.org scstatehouse.gov|ujs.sd.gov sdlegislature.gov|tncourts.gov capitol.tn.gov|txcourts.gov statutes.capitol.texas.gov texaslawhelp.org|utcourts.gov le.utah.gov|vermontjudiciary.org vtcourts.gov legislature.vermont.gov|vacourts.gov law.lis.virginia.gov|courts.wa.gov leg.wa.gov|courtswv.gov wvlegislature.gov|wicourts.gov legis.wisconsin.gov|wyocourts.gov wyoleg.gov`.split('|').map((s) => s.split(' '));
const HELP = ['consumerfinance.gov', 'hud.gov', 'lawhelp.org', 'law.justia.com'];

export const sitesFor = (place: string): string[] => [...SEARCH_IN, ...HELP, ...(place === ANYWHERE ? [] : OWN[(STATES as readonly string[]).indexOf(place)] ?? [])];
/** True for a link on one of the sites we allow for that place. */
export function okSite(url: string, place: string): boolean {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && !u.username && !/\/docketpdf\//i.test(u.pathname) && sitesFor(place).some((s) => { const [host] = s.split('/'), h = host.replace(/^www\./, ''); return (u.hostname === h || u.hostname.endsWith(`.${h}`)) && !(h === 'nysenate.gov' && !u.pathname.startsWith('/legislation/laws/')); // its other pages are bills that may never become law
    });
  } catch { return false; }
}
// These answer only without the "www", or keep their courts on a page of a bigger site.
const HOME: Record<string, string> = { Alabama: 'judicial.alabama.gov', Alaska: 'courts.alaska.gov', Connecticut: 'jud.ct.gov', Idaho: 'isc.idaho.gov', Montana: 'courts.mt.gov', Indiana: 'www.in.gov/courts/', Massachusetts: 'www.mass.gov/orgs/massachusetts-court-system', Nebraska: 'nebraskajudicial.gov', Vermont: 'www.vtcourts.gov' };
/** The official court site for a state, or null. */
export const courtSite = (place: string): string | null => { const own = OWN[(STATES as readonly string[]).indexOf(place)]; return own ? `https://${HOME[place] ?? `www.${own[0]}`}` : null; };
