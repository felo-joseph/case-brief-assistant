// Stands in for the Claude API so tests cost nothing. The question picks the reply.
import http from 'node:http';
export const calls = [], pace = { ms: 0, fail: 0, junk: false, evil: false };
const cite = (url) => ({ type: 'web_search_result_location', url, title: 'Jury service <b>', encrypted_index: 'x', cited_text: 'Jurors are picked at random.' });
const search = [{ type: 'server_tool_use', id: 's1', name: 'web_search', input: { query: 'x' } }, { type: 'web_search_tool_result', tool_use_id: 's1', content: [] }];
export const startClaude = (port) => http.createServer(async (req, res) => {
  // It also stands in for Harvard's library, which has nothing here, so tests never lean on the internet.
  if (req.method === 'GET') { res.writeHead(404); return res.end(); }
  let raw = ''; for await (const c of req) raw += c; const body = JSON.parse(raw); calls.push(body); if (pace.ms) await new Promise((r) => setTimeout(r, pace.ms)); if (pace.fail) { res.writeHead(pace.fail, { 'content-type': 'application/json' }); return res.end('{"type":"error","error":{"type":"api_error","message":"x"}}'); } if (pace.junk) { res.writeHead(200, { 'content-type': 'application/json' }); return res.end('{"id":"m","type":"message","role":"assistant","model":"x","content":[],"stop_reason":"end_turn","usage":{"input_tokens":1,"output_tokens":1}}'); }
  const q = body.messages[0].content;
  if (body.output_config?.format) {
    const reply = (o, stop = 'end_turn') => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: body.model, content: [{ type: 'text', text: typeof o === 'string' ? o : JSON.stringify(o) }], stop_reason: stop, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } })); };
    if (q.startsWith('<document>')) return /banana bread/.test(q) ? reply({ legal: false, state_law: false, about: '', question: '', you: '', them: '', cases: [], searches: [], same_case: '' }) : /cutoff/.test(q) ? reply('{"legal": tr', 'max_tokens')
      : reply({ legal: true, state_law: true, facts: ['The post was made at 9 p.m. on a Saturday.', 'Two teachers said classes went on as usual.'], about: 'A school suspended a student for a post.', question: /nothingfits/.test(q) ? 'Does nothingfits apply?' : 'Can a school punish a student for a post made at home?', you: 'The school went too far.', them: 'The post caused trouble at school.', issues: [{ question: /nothingfits/.test(q) ? 'Does nothingfits apply?' : 'Is the post protected speech?', cases: ['us-393-503', 'us-594-180', 'us-999-999', 'us-163-537'], searches: ['off-campus student speech', 'schoolhouse gate speech'] }, ...(/nothingfits/.test(q) ? [] : [{ question: /flaky/.test(q) ? 'Did the flakyissue matter?' : 'A slowissue here?', cases: ['us-419-565'], searches: ['suspension hearing'] }])], same_case: '' });
    if (q.startsWith('<story>')) return reply(/banana/.test(q) ? { legal: false, harmful: false, topic: '', help: ['none'], questions: [] } : /hide my money/.test(q) ? { legal: true, harmful: true, topic: 'Hiding assets', help: ['none'], questions: [] } : { legal: true, harmful: false, topic: 'Being sued by a debt collector for $4,200 in a county court', help: [/arrest/.test(q) ? 'criminal' : 'none'], questions: /unclear/.test(q) ? ['What kind of paper did you get?'] : [] });
    if (q.startsWith('<case ')) return reply(/Riley/.test(q.slice(0, 200)) ? { facts: 'x', issue: 'x', holding: 'x', reasoning: [{ say: 'x', quote: 'These words are not in any case at all, ever.' }], others: [], matters: '', questions: [] } : { facts: 'Students wore armbands to school.', issue: 'May the school punish them?', holding: 'No. The students won.', reasoning: [{ say: 'Students keep their rights at school.', quote: 'It can hardly be argued that either students or teachers shed their constitutional rights to freedom of speech or expression at the schoolhouse gate.' }, { say: 'FAKEREASON', quote: 'Schools may never limit any speech for any reason.' }], others: [], matters: 'It set the test.', questions: [{ q: 'What if they had shouted?', a: 'That may change it.' }] });
    if (/tryagain/.test(q) && calls.filter((c) => JSON.stringify(c.messages).includes('tryagain')).length === 1) return reply({ mark: 'close', good: '', push: 'What about Madeup v. Invented?', better: '' });
    if (q.includes('<answer>')) return reply({ mark: 'close', good: 'You named a case.', push: 'What is your rule?', better: 'Start with Tinker v. Des Moines.' });
    if (q.startsWith('<dispute>') && !q.includes('<excerpt')) return reply({ questions: ['Why does the place where the post was made matter, counsel?', 'What do you say about Madeup v. Invented, counsel?', 'Would your answer change if the post had been a threat?', 'Is there any limit to the rule you are asking for?'] });
    const n = (re) => { const all = [...q.matchAll(/<excerpt number="(\d+)" case="([^"]*)" speaker="([^"]*)" court="[^"]*">\n([\s\S]*?)\n<\/excerpt>/g)]; const m = all.find((x) => re.test(x[2])) ?? all[0]; return +m[1]; };
    if (/flakyissue/.test(q) && calls.filter((c) => JSON.stringify(c.messages).includes('flakyissue')).length === 1) return reply('{', 'max_tokens');
    if (/slowissue/.test(q)) return reply('{', 'max_tokens');
    if (/nothingfits/.test(q)) return reply({ for: [{ excerpt: 1, quote: 'These words are not in any case at all, ever.', why: 'x', tip: '' }], against: [], turns: '' });
    return reply({ for: [
      { excerpt: n(/Tinker/), quote: 'It can hardly be argued that either students or teachers shed their constitutional rights to freedom of speech or expression at the schoolhouse gate.', why: 'Students keep speech rights at school.', tip: 'See Madeup v. Invented for more.' },
      { excerpt: n(/Tinker/), quote: 'Students may say whatever they like and no school may ever stop them.', why: 'FAKEQUOTE', tip: '' },
      { excerpt: 9999, quote: 'It can hardly be argued that either students or teachers shed their constitutional rights', why: 'BADNUMBER', tip: '' },
    ], against: [{ excerpt: n(/Mahanoy/), quote: 'it was well settled that they still could discipline students for off-campus speech or conduct that had a proximate tendency to harm the school environment.', why: 'History supports the school.', tip: 'It is a dissent.' }], turns: 'Whether the post disrupted school. Under 999 F.3d 123 the school wins.' });
  }
  if (/broken/.test(q)) { res.writeHead(500, { 'content-type': 'application/json' }); return res.end('{"type":"error","error":{"type":"api_error","message":"x"}}'); }
  let content = [{ type: 'text', text: 'Let me look.' }, ...search, { type: 'text', text: 'Jurors are picked at random.', citations: [cite('https://www.uscourts.gov/jury')] }, { type: 'text', text: '\n\nRules differ by state.' }], stop_reason = 'end_turn';
  if (/long answer/.test(q)) content = [...search, { type: 'text', text: 'Short part.', citations: [cite('https://www.uscourts.gov/jury')] }, { type: 'text', text: '\n\nMORE\n\n' }, { type: 'text', text: 'Longer part.', citations: [cite('https://www.uscourts.gov/jury')] }];
  if (q.startsWith('Kind of situation:')) {
    const t = (text, url) => ({ type: 'text', text, ...(url ? { citations: [cite(url)] } : {}) }), GA = 'https://georgiacourts.gov/answer';
    content = [...search, t('@@OVERVIEW\n- '), t('A collector says a person owes money.', GA), t('\n@@DEADLINES\n- '), t('An answer is due within 30 days of service.', GA), t('\n- UNSOURCEDDATE says 5 days.\n- '), t('BADSTATE deadline.', 'https://www.nycourts.gov/x'), t('\n@@STEPS\n- People read the summons.\n- Under the Madeup Act they win.\n@@MATTERS\n- Records matter.\n@@LAWS\n- FAKELAW, Section 12.\n- '), t('The Civil Practice Act sets the time.', GA), t('\n@@ASK\n- When does the clock start?')];
  }
  if (pace.evil) { // links that run code, web page code in the text, and a reply far longer than asked for
    const bad = '<img src=x onerror=alert(1)></script><script>alert(1)</script>', t = (text, url) => ({ type: 'text', text, ...(url ? { citations: [{ ...cite(url), title: bad }] } : {}) });
    const lines = [['javascript:alert(1)', 'EVILLINK one.'], ['https://www.uscourts.gov.evil.test/x', 'EVILLINK two.'], ['https://user:pw@evil.test/uscourts.gov', 'EVILLINK three.'], ['http://169.254.169.254/latest', 'EVILLINK four.']].flatMap(([u, x]) => [t(x, u), t('\n- ')]);
    content = q.startsWith('Kind of situation:') ? [...search, t('@@OVERVIEW\n- '), t(`Fine ${bad}.`, 'https://georgiacourts.gov/a'), t('\n@@DEADLINES\n- '), ...lines, t('x'.repeat(200_000)), t('\n@@STEPS\n- '), t('Read it.', 'https://georgiacourts.gov/a'), t('\n@@MATTERS\n- '), t('Records.', 'https://georgiacourts.gov/a'), t('\n@@LAWS\n- '), t('A law.', 'https://georgiacourts.gov/a'), t('\n@@ASK\n- When?')] : [...search, t(`Fine ${bad}.`, 'https://www.uscourts.gov/jury'), t('\n\n'), ...lines, t(`\n\n${'y'.repeat(200_000)}`)];
  }
  if (/unsourced/.test(q)) content = [...search, { type: 'text', text: 'UNSOURCED claim.' }];
  if (/badsite/.test(q)) content = [...search, { type: 'text', text: 'BADSITE claim.', citations: [cite('https://uscourts.gov.evil.test/x')] }];
  // No tools means it was asked to answer from what it knows.
  if (!body.tools) content = [{ type: 'text', text: 'GENERAL answer. It follows 28 U.S.C. \u00a7 1. See Madeup v. Invented for more.' }];
  if (/recipe/.test(q)) content = [{ type: 'text', text: 'OFFTOPIC' }];
  if (/refused/.test(q)) { content = []; stop_reason = 'refusal'; }
  if (/paused/.test(q) && body.messages.length === 1) { content = search; stop_reason = 'pause_turn'; }
  res.writeHead(200, { 'content-type': 'application/json' }); res.end(JSON.stringify({ id: 'm', type: 'message', role: 'assistant', model: body.model, content, stop_reason, stop_sequence: null, usage: { input_tokens: 1, output_tokens: 1 } }));
}).listen(port, '127.0.0.1');
