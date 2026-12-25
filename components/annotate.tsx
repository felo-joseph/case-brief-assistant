'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Problem, post, type Trouble } from './problem';
import { COLORS, MAX_NOTE, MAX_QUOTE, STYLE_NAME, isColor, placeMark, trimPick, type Color, type Mark, type Style } from '@/lib/annotations';

type Piece = { node: Text; start: number };
/** The two texts on a case page. Each keeps its own places, so opening the brief never moves a mark on the opinion. */
type Where = 'opinion' | 'brief';
type Pick = { start: number; quote: string; brief: boolean };
const whereOf = (m: { brief?: boolean }): Where => (m.brief ? 'brief' : 'opinion');
/** One of the texts as one long string, with a line break between blocks, and where each bit of it sits on the page. */
function read(root: HTMLElement) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, (n) => (n.parentElement?.closest('[data-nomark]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  const pieces: Piece[] = [];
  let text = '', block: Element | null | undefined;
  while (walk.nextNode()) {
    const node = walk.currentNode as Text, b = node.parentElement?.closest('p, h3, blockquote, li, summary');
    if (block !== undefined && b !== block) text += '\n';
    block = b ?? null;
    pieces.push({ node, start: text.length }); text += node.data;
  }
  return { text, pieces };
}
type Page = ReturnType<typeof read>;
function toRange({ pieces }: Page, start: number, end: number) {
  const a = pieces.find((p) => start < p.start + p.node.length), z = pieces.findLast((p) => p.start < end);
  if (!a || !z) return null;
  const r = document.createRange(); r.setStart(a.node, Math.max(0, start - a.start)); r.setEnd(z.node, Math.min(z.node.length, end - z.start));
  return r;
}
function toPick(page: Page, r: Range) {
  const hit = page.pieces.filter((p) => r.intersectsNode(p.node)), a = hit[0], z = hit.at(-1);
  if (!a || !z) return null;
  return trimPick(page.text, a.start + (a.node === r.startContainer ? r.startOffset : 0), z.start + (z.node === r.endContainer ? r.endOffset : z.node.length));
}
/** The browser colors the words for us, so the text itself is never rewritten. */
const canPaint = () => typeof CSS !== 'undefined' && 'highlights' in CSS && typeof Highlight !== 'undefined';
function layer(name: string) { let h = CSS.highlights.get(name); if (!h) { h = new Highlight(); h.priority = name === 'fj-active' ? 3 : name === 'fj-underline' ? 2 : 1; CSS.highlights.set(name, h); } return h; }
function offsetAt(page: Page, x: number, y: number): number | null {
  const d = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null };
  const c = d.caretPositionFromPoint?.(x, y), r = c ? null : d.caretRangeFromPoint?.(x, y);
  const node = c?.offsetNode ?? r?.startContainer, p = page.pieces.find((q) => q.node === node);
  return p ? p.start + (c?.offset ?? r?.startOffset ?? 0) : null;
}
const Dot = ({ style }: { style: Style }) => <span aria-hidden="true" className="inline-block size-5 flex-none rounded-full border border-ink/30 text-center text-sm leading-5 font-bold" style={{ background: isColor(style) ? COLORS[style] : '#fff' }}>{style === 'underline' ? <u>U</u> : ''}</span>;
const Bubble = () => <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z" /></svg>;

function NoteBox({ value, busy, onSave, onCancel }: { value: string; busy: boolean; onSave: (t: string) => void; onCancel: () => void }) {
  const [t, setT] = useState(value), id = useId();
  return <form onSubmit={(e) => { e.preventDefault(); onSave(t); }} className="mt-3"><label htmlFor={id} className="sr-only">Your comment</label><textarea id={id} autoFocus rows={3} maxLength={MAX_NOTE} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') onCancel(); }} placeholder="What do you want to remember?" className="field text-base" /><div className="mt-2 flex gap-2"><button className="btn min-h-11 px-4" disabled={busy || (!t.trim() && !value)}>{busy ? 'Saving…' : 'Save'}</button><button type="button" className="min-h-11 px-3 font-semibold" onClick={onCancel}>Cancel</button></div></form>;
}
/** Where some words are, the way a student would cite them: the page, the footnote if they are in one, and whose opinion. */
function whereIs(root: HTMLElement, r: Range | null): string {
  const el = r?.startContainer.parentElement; if (!r || !el) return '';
  const foot = el.closest<HTMLElement>('[data-foot]')?.dataset.foot, who = el.closest<HTMLElement>('[data-who]')?.dataset.who;
  const pages = [...root.querySelectorAll<HTMLElement>('[data-page]')], on = (n: Node) => pages.findLast((p) => p.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING)?.dataset.page;
  const a = on(r.startContainer), z = on(r.endContainer);
  return [foot ? `Footnote ${foot}` : a && (a === z ? `Page ${a}` : `Pages ${a} to ${z}`), who].filter(Boolean).join(', ');
}
/** Lets someone mark up the opinions and the brief inside it, like a shared document, and keeps the marks in their account. `start` is null when their marks could not be loaded. */
export function Annotate({ caseId, start, notes, children }: { caseId: string; start: Mark[] | null; notes: React.ReactNode; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null), kept = useRef<Partial<Record<Where, Page>>>({});
  // A long case has thousands of pieces of text, so they are read once and kept while they are still on the page.
  const area = (w: Where) => root.current?.querySelector<HTMLElement>(`[data-area="${w}"]`) ?? null;
  const page = (w: Where): Page | null => {
    const old = kept.current[w]; if (old?.pieces[0]?.node.isConnected) return old;
    const el = area(w); return el && (kept.current[w] = read(el));
  };
  const pick = useRef<Pick | null>(null);
  const [hasBrief, setHasBrief] = useState(false); // the brief can arrive after the page does
  const [marks, setMarks] = useState(start ?? []);
  const [spots, setSpots] = useState<Record<number, number | null>>({});
  const [places, setPlaces] = useState<Record<number, string>>({});
  const [open, setOpen] = useState(false); // only matters on small screens, where the panel is folded away
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<Pick | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [gone, setGone] = useState<Mark | null>(null);
  const [jobs, setJobs] = useState(0), busy = jobs > 0;
  // Saves go one after another, so someone marking quickly never loses one. `now` is what is marked at this moment, ahead of the next drawing of the page.
  const line = useRef<Promise<unknown>>(Promise.resolve()), now = useRef({ marks: start ?? [], spots: {} as Record<number, number | null> });
  const change = (f: (all: Mark[]) => Mark[]) => { now.current.marks = f(now.current.marks); setMarks(now.current.marks); };
  const inTurn = <T,>(job: () => Promise<T>): Promise<T> => { setJobs((n) => n + 1); const p = line.current.then(job).finally(() => setJobs((n) => n - 1)); line.current = p.catch(() => {}); return p; };
  const [say, setSay] = useState('');
  const [bad, setBad] = useState<Trouble | null>(null);

  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const on = () => {
      const s = getSelection(), el = root.current, r = s && !s.isCollapsed && s.rangeCount ? s.getRangeAt(0) : null;
      clearTimeout(wait);
      if (r && el && el.contains(r.commonAncestorContainer)) { const w = (['brief', 'opinion'] as const).find((x) => { const a = area(x); return a && r.intersectsNode(a); }), t = w && page(w), p = t && toPick(t, r); pick.current = p ? { ...p, brief: w === 'brief' } : null; setReady(Boolean(p)); if (p) setSay(''); }
      // Touch screens drop the selection just before a button hears the tap, so hold on to it for a moment.
      else wait = setTimeout(() => { pick.current = null; setReady(false); }, 300);
    };
    document.addEventListener('selectionchange', on);
    return () => { clearTimeout(wait); document.removeEventListener('selectionchange', on); };
  }, []);
  useEffect(() => {
    const el = root.current; if (!el) return;
    const look = () => setHasBrief(area('brief') !== null), eye = new MutationObserver(look);
    look(); eye.observe(el, { childList: true, subtree: true });
    return () => eye.disconnect();
  }, []);
  useEffect(() => {
    const named: Record<number, string> = {}, at: Record<number, number | null> = {}, put: [Highlight, Range][] = [];
    const paint = (name: string, text: Page, s: number, len: number) => { const r = canPaint() ? toRange(text, s, s + len) : null; if (r) { const h = layer(name); h.add(r); put.push([h, r]); } };
    for (const m of marks) {
      const w = whereOf(m), text = page(w), el = area(w), s = at[m.id] = text && placeMark(text.text, m);
      if (m.brief) named[m.id] = 'Case brief';
      if (s === null || !text || !el) continue;
      if (!m.brief) named[m.id] = whereIs(el, toRange(text, s, s + m.quote.length));
      paint(`fj-${m.style}`, text, s, m.quote.length);
      if (m.note && m.style !== 'note') paint('fj-note', text, s, m.quote.length);
      if (m.id === active) paint('fj-active', text, s, m.quote.length);
    }
    const on = draft && page(whereOf(draft)); if (on) paint('fj-active', on, draft.start, draft.quote.length);
    now.current.spots = at; setSpots(at); setPlaces(named);
    return () => { for (const [h, r] of put) h.delete(r); };
  }, [marks, active, draft, hasBrief]);

  const saveNow = async (m: Omit<Mark, 'id'>, id: number | null) => {
    setBad(null); setGone(null);
    // The number goes last, because a mark that was removed and brought back still carries its old one.
    const r = await post<{ id: number }>('/api/marks', { ...m, case: caseId, id }, 'We could not save that. Try again in a moment.');
    if ('bad' in r) { setBad(r.bad); return false; }
    change((all) => [...all.filter((x) => x.id !== r.ok.id), { ...m, note: m.note.trim(), id: r.ok.id }]); setSay('Saved.');
    return true;
  };
  const removeNow = async (m: Mark) => {
    setBad(null);
    const r = await post('/api/marks', { remove: m.id }, 'We could not remove that. Try again in a moment.');
    if ('bad' in r) return setBad(r.bad);
    change((all) => all.filter((x) => x.id !== m.id)); setGone(m); setSay('Removed.');
  };
  const save = (m: Omit<Mark, 'id'>, id: number | null) => inTurn(() => saveNow(m, id)), remove = (m: Mark) => inTurn(() => removeNow(m));
  const chosen = () => {
    const p = pick.current;
    if (!p) { if (!busy) setSay('Select some words in the opinion or the brief first.'); } // a double click has already used its words
    else if (p.quote.length > MAX_QUOTE) setSay('That is a lot of text. Select a shorter part.');
    else { pick.current = null; setReady(false); return p; }
    return null;
  };
  const use = (style: Color | 'underline') => {
    const p = chosen(); if (!p) return;
    getSelection()?.removeAllRanges();
    void inTurn(async () => {
      // Picking a new color for the same words changes it. Picking the same one takes it off.
      const { marks, spots } = now.current, old = marks.find((m) => Boolean(m.brief) === p.brief && (spots[m.id] ?? m.start) === p.start && m.quote === p.quote && (style === 'underline' ? m.style === 'underline' : isColor(m.style)));
      if (old && old.style === style && !old.note) await removeNow(old); else await saveNow({ ...(old ?? { note: '' }), ...p, style }, old?.id ?? null);
    });
  };
  const comment = () => { const p = chosen(); if (!p) return; getSelection()?.removeAllRanges(); setDraft(p); setEditing(null); setSay(''); setOpen(true); };
  const show = (m: Mark) => {
    setActive(m.id); const s = spots[m.id], text = page(whereOf(m)); if (s == null || !text) return;
    const r = toRange(text, s, s + m.quote.length);
    for (let fold = r?.startContainer.parentElement?.closest('details'); fold; fold = fold.parentElement?.closest('details')) fold.open = true;
    setOpen(false);
    // Some old opinions have paragraphs taller than the screen, so go to the words and not to the paragraph.
    if (r) scrollTo({ top: r.getBoundingClientRect().top + scrollY - innerHeight / 3, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const press = (e: React.MouseEvent) => {
    const w = (['brief', 'opinion'] as const).find((x) => area(x)?.contains(e.target as Node)), text = w && page(w);
    if (!text || !getSelection()?.isCollapsed || (e.target as Element).closest('a, summary')) return;
    const at = offsetAt(text, e.clientX, e.clientY);
    const m = at === null ? undefined : marks.findLast((x) => { if (whereOf(x) !== w) return false; const s = spots[x.id]; return s != null && at >= s && at <= s + x.quote.length; });
    setActive(m?.id ?? null);
    if (m) { setOpen(true); requestAnimationFrame(() => list.current?.querySelector(`[data-mark="${m.id}"]`)?.scrollIntoView({ block: 'nearest' })); }
  };
  useEffect(() => { if (location.hash === '#notes') setOpen(true); }, []);
  const hold = (e: React.SyntheticEvent) => e.preventDefault(); // keeps the words selected while a button is pressed
  const sorted = useMemo(() => [...marks].sort((a, b) => Number(a.brief ?? false) - Number(b.brief ?? false) || (spots[a.id] ?? 1e9) - (spots[b.id] ?? 1e9) || a.id - b.id), [marks, spots]);
  const tool = 'grid min-h-11 min-w-10 place-items-center rounded-full hover:bg-tint sm:min-w-11';
  return (
    <div className="gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div ref={root} onClick={press} className="min-w-0">{children}</div>
      {/* Beside the opinion on a computer. On a phone it is a bar that stays at the bottom while the opinion is on screen. */}
      <aside id="notes" aria-label="Your highlights and notes" className="noprint z-20 flex min-w-0 flex-col self-start max-lg:bg-white max-lg:sticky max-lg:bottom-0 max-lg:-mx-5 max-lg:mt-8 max-lg:rounded-t-3xl max-lg:pt-1 max-lg:px-3 max-lg:pb-[env(safe-area-inset-bottom)] max-lg:shadow-[0_-6px_20px_#171a3d1f] lg:sticky lg:top-[calc(var(--head)+1rem)] lg:max-h-[calc(100dvh-var(--head)-2rem)]">
        <div className="flex-none lg:card lg:p-2">
          <div role="toolbar" aria-label="Highlight and comment" onMouseDown={hold} onPointerDown={hold} className="flex items-center justify-between gap-x-0.5">
            {(Object.keys(COLORS) as Color[]).map((c) => <button key={c} type="button" className={tool} aria-label={STYLE_NAME[c]} title={STYLE_NAME[c]} onClick={() => use(c)}><span className="size-6 rounded-full border border-ink/30" style={{ background: COLORS[c] }} /></button>)}
            <button type="button" className={`${tool} text-lg font-bold underline decoration-2 underline-offset-4`} aria-label="Underline" title="Underline" onClick={() => use('underline')}>U</button>
            <button type="button" className={tool} aria-label="Add a comment" title="Add a comment" onClick={comment}><Bubble /></button>
            <button type="button" aria-expanded={open} aria-controls="my-marks" className="min-h-11 rounded-lg px-2 font-semibold underline underline-offset-4 lg:hidden" onClick={() => setOpen(!open)}>{open ? 'Close' : `Notes (${marks.length})`}</button>
          </div>
          <p aria-live="polite" className="px-2 pb-1.5 text-[15px] text-soft">{busy ? 'Saving…' : say || (ready ? 'Now pick a color, underline or comment.' : 'Select any words, then pick one.')}{gone && !busy && <button type="button" className="ml-2 min-h-8 font-semibold text-ink underline underline-offset-4" onClick={() => void save(gone, null)}>Undo</button>}</p>
        </div>
        {bad && <div className="my-3"><Problem p={bad} /></div>}
        <div id="my-marks" className={`min-h-0 overflow-y-auto overscroll-contain max-lg:max-h-[55dvh] max-lg:px-2 max-lg:pb-4 lg:card lg:mt-4 lg:p-4 ${open ? '' : 'max-lg:hidden'}`}>
          {notes}
          <h2 className="mt-4 text-xl">Your highlights and comments</h2>
          {draft && <div className="mt-3 rounded-2xl border-2 border-brand bg-white p-4"><p className="line-clamp-3 border-l-4 border-ink/25 pl-3 text-[15px] [overflow-wrap:anywhere]">{draft.quote}</p><NoteBox value="" busy={busy} onCancel={() => setDraft(null)} onSave={async (note) => { if (await save({ ...draft, style: 'note', note }, null)) setDraft(null); }} /></div>}
          {!start && <p role="note" className="mt-2 rounded-lg bg-[#fbf0d5] px-3 py-2 text-[15px]">We could not load what you saved before. Reload the page in a moment.</p>}
          {start && !marks.length && !draft && <p className="mt-2 text-[15px] text-soft">Nothing yet. What you add is saved to your account, and other readers cannot see it.</p>}
          <ul ref={list} className="mt-3 grid gap-3">{sorted.map((m) => (
            <li key={m.id} data-mark={m.id} className={`rounded-2xl border-2 p-3 [overflow-wrap:anywhere] ${active === m.id ? 'border-brand bg-white' : 'border-transparent bg-tint'}`}>
              <button type="button" onClick={() => show(m)} className="flex w-full gap-3 text-left"><Dot style={m.style} /><span className="min-w-0"><span className="sr-only">{STYLE_NAME[m.style]}: </span><span className="line-clamp-3 text-[15px]">{m.quote}</span>{places[m.id] && <span className="mt-1 block text-sm font-semibold text-soft">{places[m.id]}</span>}</span></button>
              {spots[m.id] === null && <p className="mt-2 text-[15px] text-soft">These words are no longer in the {whereOf(m)}.</p>}
              {editing === m.id ? <NoteBox value={m.note} busy={busy} onCancel={() => setEditing(null)} onSave={async (note) => { if (m.style === 'note' && !note.trim()) { await remove(m); setEditing(null); } else if (await save({ ...m, note }, m.id)) setEditing(null); }} />
                : <>{m.note && <p className="mt-2 whitespace-pre-line">{m.note}</p>}<p className="mt-1 flex gap-4 text-[15px]"><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { setActive(m.id); setEditing(m.id); }}>{m.note ? 'Edit comment' : 'Add comment'}</button><button type="button" disabled={busy} className="min-h-11 font-semibold text-soft underline underline-offset-4" onClick={() => void remove(m)}>Remove</button></p></>}
            </li>))}</ul>
        </div>
      </aside>
    </div>
  );
}
