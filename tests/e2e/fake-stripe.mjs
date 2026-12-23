// Stands in for Stripe so billing can be tested with no account and no money.
import http from 'node:http';
export const subs = new Map(), stripeCalls = [];
export const startStripe = (port) => http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c;
  const p = new URL(req.url, 'http://x').pathname, body = Object.fromEntries(new URLSearchParams(raw)); stripeCalls.push({ method: req.method, path: p, body });
  const send = (s, o) => { res.writeHead(s, { 'content-type': 'application/json' }); res.end(JSON.stringify(o)); };
  if (p === '/v1/checkout/sessions') return send(200, { id: 'cs_1', object: 'checkout.session', url: 'https://checkout.stripe.test/pay' });
  if (p.startsWith('/v1/checkout/sessions/')) { const [, who, sub] = p.split('/').at(-1).split('__'); return send(200, { id: 'cs_1', object: 'checkout.session', client_reference_id: who.replaceAll('_', '-'), subscription: sub }); }
  if (p === '/v1/billing_portal/sessions') return send(200, { id: 'bps_1', object: 'billing_portal.session', url: 'https://billing.stripe.test/me' });
  const s = subs.get(p.split('/').at(-1)); if (!s) return send(404, { error: { message: 'no such subscription', type: 'invalid_request_error' } });
  if (req.method === 'DELETE') s.status = 'canceled';
  send(200, s);
}).listen(port, '127.0.0.1');
