// Stands in for Stripe so billing can be tested with no account and no money. It also catches the emails.
import http from 'node:http';
export const subs = new Map(), stripeCalls = [], invoices = new Map(), charges = new Map(), mail = [], mailbox = { down: false };
export const startStripe = (port) => http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c;
  const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  const p = new URL(req.url, 'http://x').pathname;
  if (p === '/emails') { if (mailbox.down) return send(500, {}); mail.push({ ...JSON.parse(raw), once: req.headers['idempotency-key'] }); return send(200, { id: 'm1' }); }
  const body = Object.fromEntries(new URLSearchParams(raw)), last = p.split('/').at(-1), list = (m) => send(200, { object: 'list', has_more: false, data: [...m.values()] }); stripeCalls.push({ method: req.method, path: p, body });
  if (p === '/v1/checkout/sessions') return send(200, { id: 'cs_1', object: 'checkout.session', url: 'https://checkout.stripe.test/pay' });
  if (p.startsWith('/v1/checkout/sessions/')) { const [, who, sub] = last.split('__'); if (sub?.startsWith('pack')) return send(200, { id: last, object: 'checkout.session', mode: 'payment', metadata: { pack: '1' }, payment_status: sub === 'packunpaid' ? 'unpaid' : 'paid', payment_intent: `pi_${sub}`, client_reference_id: who.replaceAll('_', '-'), subscription: null }); return send(200, { id: 'cs_1', object: 'checkout.session', client_reference_id: who.replaceAll('_', '-'), subscription: sub }); }
  if (p === '/v1/billing_portal/sessions') return send(200, { id: 'bps_1', object: 'billing_portal.session', url: 'https://billing.stripe.test/me' });
  if (p === '/v1/invoices') return list(invoices);
  if (p === '/v1/charges') return list(charges);
  if (p.startsWith('/v1/customers/')) return send(200, { id: last, object: 'customer', email: 'buyer@school.test' });
  const s = (p.startsWith('/v1/invoices/') ? invoices : p.startsWith('/v1/charges/') ? charges : subs).get(last); if (!s) return send(404, { error: { message: 'no such thing', type: 'invalid_request_error' } });
  if (req.method === 'DELETE') s.status = 'canceled';
  if (req.method === 'POST' && 'cancel_at_period_end' in body) s.cancel_at_period_end = body.cancel_at_period_end === 'true';
  if (req.method === 'POST' && body.cancel_at === '') s.cancel_at = null;
  send(200, s);
}).listen(port, '127.0.0.1');
