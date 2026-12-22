// Stands in for the Claude API so tests cost nothing. The question picks the reply.
import http from 'node:http';
export const calls = [];
const cite = (url) => ({ type: 'web_search_result_location', url, title: 'Jury service <b>', encrypted_index: 'x', cited_text: 'Jurors are picked at random.' });
const search = [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'x' } }, { type: 'web_search_tool_result', tool_use_id: 's1', content: [] }];
export const startClaude = (port) => http.createServer(async (req, res) => {
  let raw = ''; for await (const c of req) raw += c; const body = JSON.parse(raw); calls.push(body);
  const q = body.messages[0].content;
  if (/broken/.test(q)) { res.writeHead(500, { 'content-type': 'application/json' }); return res.end('{"type":"error","error":{"type":"api_error","message":"x"}}'); }
  let content = [{ type: 'text', text: 'Let me look.' }, ...search, { type: 'text', text: 'Jurors are picked at random.', citations: [cite('https://www.uscourts.gov/jury')] }, { type: 'text', text: '\n\nRules differ by state.' }], stop_reason = 'end_turn';
  if (/unsourced/.test(q)) content = [...search, { type: 'text', text: 'UNSOURCED claim.' }];
  if (/badsite/.test(q)) content = [...search, { type: 'text', text: 'BADSITE claim.', citations: [cite('https://uscourts.gov.evil.test/x')] }];
  if (/recipe/.test(q)) content = [{ type: 'text', text: 'OFFTOPIC' }];
  if (/refused/.test(q)) { content = []; stop_reason = 'refusal'; }
  if (/paused/.test(q) && body.messages.length === 1) { content = search; stop_reason = 'pause_turn'; }
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: body.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
}).listen(port, '127.0.0.1');
