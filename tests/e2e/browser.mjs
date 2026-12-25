// Drives real Chrome windows with nothing to install, so tests can click, select words and drop files the way a person does.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Starts a separate, hidden Chrome with an empty profile of its own. The person's own Chrome is not touched. */
export async function openChrome() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'fj-chrome-'));
  const app = spawn(CHROME, ['--headless=new', '--remote-debugging-port=0', `--user-data-dir=${dir}`, '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--mute-audio', 'about:blank'], { stdio: 'ignore' });
  const file = path.join(dir, 'DevToolsActivePort');
  for (let i = 0; !fs.existsSync(file) || fs.readFileSync(file, 'utf8').split('\n').length < 2; i++) { if (i > 100) throw new Error('Chrome did not start'); await wait(100); }
  const [port, at] = fs.readFileSync(file, 'utf8').split('\n'), ws = new WebSocket(`ws://127.0.0.1:${port}${at}`), waiting = new Map(), heard = new Map();
  await new Promise((ok, no) => { ws.onopen = ok; ws.onerror = no; });
  let n = 0;
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (m.id) { const w = waiting.get(m.id); waiting.delete(m.id); if (m.error) w?.no(new Error(`${w.method}: ${m.error.message}`)); else w?.ok(m.result); } else heard.get(m.sessionId)?.(m.method, m.params); };
  const send = (method, params = {}, sessionId) => new Promise((ok, no) => { const id = ++n; waiting.set(id, { ok, no, method }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
  return { send, heard, close: async () => { ws.close(); app.kill(); await new Promise((r) => app.on('exit', r)); fs.rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } };
}
export const SIZES = [{ name: 'laptop', width: 1470, height: 687 }, { name: 'phone', width: 390, height: 844, mobile: true }, { name: 'tablet', width: 820, height: 1180, mobile: true }, { name: 'small phone', width: 360, height: 740, mobile: true }];
/** A person's own browser: separate sign-in, separate storage. */
export async function person(chrome, size, name) {
  const { browserContextId } = await chrome.send('Target.createBrowserContext');
  return { name, tab: () => tab(chrome, browserContextId, size, name), close: () => chrome.send('Target.disposeBrowserContext', { browserContextId }).catch(() => {}) };
}
// Runs inside the page. Finds something a person could see and click, by its words or by a selector.
const LOOK = `window.__find = (what, near) => {
  const shown = (e) => { const r = e.getBoundingClientRect(), s = getComputedStyle(e); return r.width > 0 && r.height > 0 && e.checkVisibility() && s.visibility !== 'hidden' && !e.closest('[inert]'); };
  const root = near ? document.querySelector(near) : document; if (!root) return null;
  if (what.startsWith('css=')) return [...root.querySelectorAll(what.slice(4))].find((e) => shown(e) || e.type === 'radio') ?? null;
  const all = [...root.querySelectorAll('button, a, summary, label, [role=tab]')].filter((e) => shown(e) && !e.disabled);
  const says = (e) => (e.getAttribute('aria-label') ?? e.innerText).replace(/\\s+/g, ' ').trim();
  return all.find((e) => says(e) === what) ?? all.find((e) => says(e).startsWith(what)) ?? all.find((e) => says(e).includes(what)) ?? null;
};`;
async function tab(chrome, browserContextId, size, name) {
  const { targetId } = await chrome.send('Target.createTarget', { url: 'about:blank', browserContextId });
  const { sessionId } = await chrome.send('Target.attachToTarget', { targetId, flatten: true });
  const cmd = (m, p) => chrome.send(m, p, sessionId), troubles = [], trail = [];
  let loads = 0;
  chrome.heard.set(sessionId, (m, p) => {
    if (m === 'Page.loadEventFired') loads++;
    if (m === 'Network.requestWillBeSent' && ['Document', 'Fetch', 'XHR'].includes(p.type)) { trail.push(`${p.type === 'Document' ? 'page ' : ''}${p.request.method} ${p.request.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 70)}`); if (trail.length > 6) trail.shift(); }
    if (m === 'Page.javascriptDialogOpening') void cmd('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
    if (m === 'Runtime.exceptionThrown') troubles.push(`page code failed: ${(p.exceptionDetails.exception?.description ?? p.exceptionDetails.text).slice(0, 300)}`);
    if (m === 'Runtime.consoleAPICalled' && p.type === 'error') troubles.push(`page error: ${p.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 300)}`);
    if (m === 'Log.entryAdded' && p.entry.level === 'error' && p.entry.source !== 'network') troubles.push(`browser error: ${p.entry.text.slice(0, 300)}`);
    if (m === 'Network.responseReceived' && p.response.status >= 500) troubles.push(`the server gave ${p.response.status} for ${p.response.url.replace(/^https?:\/\/[^/]+/, '').slice(0, 120)}`);
  });
  for (const d of ['Page', 'Runtime', 'Log', 'Network', 'DOM']) await cmd(`${d}.enable`);
  await cmd('Emulation.setDeviceMetricsOverride', { width: size.width, height: size.height, deviceScaleFactor: 1, mobile: Boolean(size.mobile) });
  await cmd('Emulation.setFocusEmulationEnabled', { enabled: true });
  await cmd('Network.setUserAgentOverride', { userAgent: `Mozilla/5.0 (test) Chrome/140 as=${name}` });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: LOOK });
  const t = {
    troubles, trail, cmd, size,
    async js(code) { const r = await cmd('Runtime.evaluate', { expression: `(async () => { ${code} })()`, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result.value; },
    /** Waits until the code gives something true. A page that is changing counts as not yet. */
    async until(code, what, ms = 15_000) { const end = Date.now() + ms; for (;;) { const v = await t.js(`const v = await (async () => { ${code} })(); return v instanceof Node ? true : v`).catch(() => null); if (v) return v; if (Date.now() > end) { const at = await t.js('return location.pathname + location.search + " | " + [...document.querySelectorAll("[role=alert]")].map((e) => e.innerText).join(" / ").slice(0, 200)').catch(() => '?'); throw new Error(`waited ${ms / 1000} seconds for ${what} on ${at}`); } await wait(60); } },
    async go(url) { const was = loads; await cmd('Page.navigate', { url: new URL(url, 'http://localhost:3100').href }); for (let i = 0; loads === was; i++) { if (i > 400) throw new Error(`${url} never finished loading`); await wait(50); } await t.awake(); },
    async reload() { const was = loads; await cmd('Page.reload'); for (let i = 0; loads === was; i++) { if (i > 400) throw new Error('a reload never finished'); await wait(50); } await t.awake(); },
    /** React has taken over the page, so buttons work. */
    awake: () => t.until('const e = document.querySelector("header button, header a"); return document.readyState === "complete" && (!e || Object.keys(e).some((k) => k.startsWith("__reactProps")))', 'the page to wake up'),
    has: (words) => t.js(`return document.body.innerText.replace(/\\s+/g, ' ').toLowerCase().includes(${JSON.stringify(words.toLowerCase())})`),
    see: (words, ms) => t.until(`return document.body.innerText.replace(/\\s+/g, ' ').toLowerCase().includes(${JSON.stringify(words.toLowerCase())})`, `the words "${words}"`, ms),
    count: (css) => t.js(`return document.querySelectorAll(${JSON.stringify(css)}).length`),
    /** Moves to something and clicks it with the mouse. Fails if something else is lying on top of it, because a person could not click it either. */
    async click(what, { near, times = 1, ms = 10_000 } = {}) {
      const spot = await t.until(`const e = __find(${JSON.stringify(what)}, ${JSON.stringify(near ?? null)}); if (!e) return null;
        const r0 = e.getBoundingClientRect(); if (r0.top < 130 || r0.bottom > innerHeight - 90) e.scrollIntoView({ block: 'center', behavior: 'instant' });
        await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
        const r = e.getClientRects()[0] ?? e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, top = document.elementFromPoint(x, y);
        const same = top && (e.contains(top) || top.closest('label') === e.closest('label') && e.closest('label'));
        if (!same) e.scrollIntoView({ block: 'center', behavior: 'instant' }); // under a bar that stays put, so scroll a little and look again
        if (!same) return null;
        await new Promise((r) => setTimeout(r, 60)); const n = e.getClientRects()[0]; // a page that is still settling moves under the mouse
        return n && e.isConnected && Math.abs(n.x + n.width / 2 - x) < 2 && Math.abs(n.y + n.height / 2 - y) < 2 ? { x, y } : null;`, `a clickable "${what}"`, ms);
      await cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', ...spot });
      for (let i = 1; i <= times; i++) { await cmd('Input.dispatchMouseEvent', { type: 'mousePressed', button: 'left', clickCount: i, ...spot }); await cmd('Input.dispatchMouseEvent', { type: 'mouseReleased', button: 'left', clickCount: i, ...spot }); }
    },
    async type(css, words, near) {
      await t.until(`const e = __find('css=' + ${JSON.stringify(css)}, ${JSON.stringify(near ?? null)}); if (!e || e.disabled) return false; e.scrollIntoView({ block: 'center', behavior: 'instant' }); e.focus(); e.select?.(); return true`, `a box to type in (${css})`);
      if (words) await cmd('Input.insertText', { text: words }); else await t.key('Backspace');
    },
    async key(key, code = key) { const vk = { Enter: 13, Escape: 27, Backspace: 8, Tab: 9, ArrowDown: 40 }[key]; await cmd('Input.dispatchKeyEvent', { type: 'keyDown', key, code, windowsVirtualKeyCode: vk, ...(key === 'Enter' ? { text: '\r' } : {}) }); await cmd('Input.dispatchKeyEvent', { type: 'keyUp', key, code, windowsVirtualKeyCode: vk }); },
    async files(css, list) { const { root } = await cmd('DOM.getDocument'); const { nodeId } = await cmd('DOM.querySelector', { nodeId: root.nodeId, selector: css }); await cmd('DOM.setFileInputFiles', { nodeId, files: list }); },
    offline: (off) => cmd('Network.emulateNetworkConditions', { offline: off, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }),
    wide: () => t.js('const w = document.documentElement.scrollWidth - innerWidth; return w > 1 ? w : 0'),
    async shot(file) { const { data } = await cmd('Page.captureScreenshot', { format: 'jpeg', quality: 60 }); fs.writeFileSync(file, Buffer.from(data, 'base64')); },
    close: () => chrome.send('Target.closeTarget', { targetId }).catch(() => {}),
  };
  return t;
}
/** A small real PDF with these lines of text on each page. */
export function makePdf(pages) {
  const objs = [], add = (s) => objs.push(s), kids = pages.map((_, i) => `${4 + i * 2} 0 R`).join(' ');
  add('<< /Type /Catalog /Pages 2 0 R >>'); add(`<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`); add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  pages.forEach((lines, i) => { const s = `BT /F1 11 Tf 50 760 Td 14 TL ${lines.map((l) => `(${l.replace(/[\\()]/g, '\\$&')}) Tj T*`).join(' ')} ET`; add(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents ${5 + i * 2} 0 R /Resources << /Font << /F1 3 0 R >> >> >>`); add(`<< /Length ${s.length} >>\nstream\n${s}\nendstream`); });
  let out = '%PDF-1.4\n'; const at = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = out.length;
  return `${out}xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${at.map((p) => `${String(p).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
}
