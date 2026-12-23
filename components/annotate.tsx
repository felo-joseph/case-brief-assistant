'use client';
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Problem, post, type Trouble } from './problem';
import { COLORS, MAX_NOTE, MAX_QUOTE, STYLE_NAME, isColor, placeMark, trimPick, type Color, type Mark, type Style } from '@/lib/annotations';

type Piece = { node: Text; start: number };
/** The brief as one long string, with a line break between blocks, and where each bit of it sits on the page. */
function read(root: HTMLElement) {
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, (n) => (n.parentElement?.closest('[data-nomark]') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT));
  const pieces: Piece[] = [];
  let text = '', block: Element | null | undefined;
  while (walk.nextNode()) {
    const node = walk.currentNode as Text, b = node.parentElement?.closest('p, h3, blockquote, summary');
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
/** The browser colors the words for us, so the brief itself is never rewritten. */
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
/** Lets someone mark up what is inside it, like a shared document, and keeps the marks in their account. */
export function Annotate({ caseId, start, children }: { caseId: string; start: Mark[]; children: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null), list = useRef<HTMLUListElement>(null);
  const pick = useRef<{ start: number; quote: string } | null>(null);
  const [marks, setMarks] = useState(start);
  const [spots, setSpots] = useState<Record<number, number | null>>({});
  const [ready, setReady] = useState(false);
  const [draft, setDraft] = useState<{ start: number; quote: string } | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [active, setActive] = useState<number | null>(null);
  const [gone, setGone] = useState<Mark | null>(null);
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState('');
  const [bad, setBad] = useState<Trouble | null>(null);

  useEffect(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    const on = () => {
      const s = getSelection(), el = root.current, r = s && !s.isCollapsed && s.rangeCount ? s.getRangeAt(0) : null;
      clearTimeout(wait);
      if (r && el && el.contains(r.commonAncestorContainer)) { pick.current = toPick(read(el), r); setReady(Boolean(pick.current)); }
      // Touch screens drop the selection just before a button hears the tap, so hold on to it for a moment.
      else wait = setTimeout(() => { pick.current = null; setReady(false); }, 300);
    };
    document.addEventListener('selectionchange', on);
    return () => { clearTimeout(wait); document.removeEventListener('selectionchange', on); };
  }, []);
  useEffect(() => {
    if (!root.current) return;
    const page = read(root.current), at: Record<number, number | null> = {}, put: [Highlight, Range][] = [];
    const paint = (name: string, s: number, len: number) => { const r = canPaint() ? toRange(page, s, s + len) : null; if (r) { const h = layer(name); h.add(r); put.push([h, r]); } };
    for (const m of marks) {
      const s = at[m.id] = placeMark(page.text, m);
      if (s === null) continue;
      paint(`fj-${m.style}`, s, m.quote.length);
      if (m.note && m.style !== 'note') paint('fj-note', s, m.quote.length);
      if (m.id === active) paint('fj-active', s, m.quote.length);
    }
    if (draft) paint('fj-active', draft.start, draft.quote.length);
    setSpots(at);
    return () => { for (const [h, r] of put) h.delete(r); };
  }, [marks, active, draft]);

  const save = async (m: Omit<Mark, 'id'>, id: number | null) => {
    setBusy(true); setBad(null); setGone(null);
    const r = await post<{ id: number }>('/api/marks', { case: caseId, id, ...m }, 'We could not save that. Try again in a moment.');
    setBusy(false);
    if ('bad' in r) { setBad(r.bad); return false; }
    setMarks((all) => [...all.filter((x) => x.id !== r.ok.id), { ...m, note: m.note.trim(), id: r.ok.id }]); setSay('Saved.');
    return true;
  };
  const remove = async (m: Mark) => {
    setBusy(true); setBad(null);
    const r = await post('/api/marks', { remove: m.id }, 'We could not remove that. Try again in a moment.');
    setBusy(false);
    if ('bad' in r) return setBad(r.bad);
    setMarks((all) => all.filter((x) => x.id !== m.id)); setGone(m); setSay('Removed.');
  };
  const chosen = () => {
    const p = pick.current;
    if (!p) setSay('Select some words in the brief first.');
    else if (p.quote.length > MAX_QUOTE) setSay('That is a lot of text. Select a shorter part.');
    else return p;
    return null;
  };
  const use = async (style: Color | 'underline') => {
    const p = chosen(); if (!p || busy) return;
    getSelection()?.removeAllRanges();
    // Picking a new color for the same words changes it. Picking the same one takes it off.
    const old = marks.find((m) => spots[m.id] === p.start && m.quote === p.quote && (style === 'underline' ? m.style === 'underline' : isColor(m.style)));
    if (old && old.style === style && !old.note) return remove(old);
    await save({ ...(old ?? { note: '' }), ...p, style }, old?.id ?? null);
  };
  const comment = () => { const p = chosen(); if (!p) return; getSelection()?.removeAllRanges(); setDraft(p); setEditing(null); setSay(''); };
  const show = (m: Mark) => {
    setActive(m.id); const s = spots[m.id], el = root.current; if (s == null || !el) return;
    const at = toRange(read(el), s, s + m.quote.length)?.startContainer.parentElement, fold = at?.closest('details'); if (fold) fold.open = true;
    at?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const press = (e: React.MouseEvent) => {
    if (!root.current || !getSelection()?.isCollapsed || (e.target as Element).closest('a, summary')) return;
    const at = offsetAt(read(root.current), e.clientX, e.clientY);
    const m = at === null ? undefined : marks.findLast((x) => { const s = spots[x.id]; return s != null && at >= s && at <= s + x.quote.length; });
    setActive(m?.id ?? null);
    if (m) list.current?.querySelector(`[data-mark="${m.id}"]`)?.scrollIntoView({ block: 'nearest' });
  };
  const hold = (e: React.SyntheticEvent) => e.preventDefault(); // keeps the words selected while a button is pressed
  const sorted = useMemo(() => [...marks].sort((a, b) => (spots[a.id] ?? 1e9) - (spots[b.id] ?? 1e9) || a.id - b.id), [marks, spots]);
  const tool = 'grid min-h-11 min-w-10 place-items-center rounded-lg hover:bg-tint sm:min-w-11';
  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_19rem]">
      <div className="min-w-0">
        <div role="toolbar" aria-label="Mark up the brief" onMouseDown={hold} onPointerDown={hold} className="noprint sticky top-(--head) z-20 mb-6 flex max-w-[68ch] flex-wrap items-center gap-x-1 rounded-xl border-2 border-line bg-white px-2 py-1 shadow-sm">
          {(Object.keys(COLORS) as Color[]).map((c) => <button key={c} type="button" className={tool} aria-label={STYLE_NAME[c]} title={STYLE_NAME[c]} onClick={() => void use(c)}><span className="size-6 rounded-full border border-ink/30" style={{ background: COLORS[c] }} /></button>)}
          <button type="button" className={`${tool} text-lg font-bold underline decoration-2 underline-offset-4`} aria-label="Underline" title="Underline" onClick={() => void use('underline')}>U</button>
          <button type="button" className={`${tool} flex! items-center justify-center gap-2 px-2 font-semibold`} aria-label="Add a comment" title="Add a comment" onClick={comment}><Bubble /><span className="max-sm:hidden">Comment</span></button>
          <p aria-live="polite" className="px-2 text-[15px] text-soft">{busy ? 'Saving…' : say || (ready ? 'Now pick one.' : 'Select any words, then pick one.')}{gone && !busy && <button type="button" className="ml-2 min-h-11 font-semibold text-ink underline underline-offset-4" onClick={() => void save(gone, null)}>Undo</button>}</p>
        </div>
        {bad && <div className="mb-5"><Problem p={bad} /></div>}
        <div ref={root} onClick={press}>{children}</div>
      </div>
      <aside aria-label="Your highlights and comments" className="noprint min-w-0 self-start lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:overflow-y-auto">
        <h3 className="text-xl font-semibold">Your highlights and comments</h3>
        {draft && <div className="mt-3 rounded-xl border-2 border-brand bg-white p-4"><p className="line-clamp-3 border-l-4 border-ink/25 pl-3 text-[15px] [overflow-wrap:anywhere]">{draft.quote}</p><NoteBox value="" busy={busy} onCancel={() => setDraft(null)} onSave={async (note) => { if (await save({ ...draft, style: 'note', note }, null)) setDraft(null); }} /></div>}
        {!marks.length && !draft && <p className="mt-2 text-soft">Nothing yet. What you add is saved to your account, and only you can see it.</p>}
        <ul ref={list} className="mt-3 grid gap-3">{sorted.map((m) => (
          <li key={m.id} data-mark={m.id} className={`rounded-xl border-2 bg-white p-4 [overflow-wrap:anywhere] ${active === m.id ? 'border-brand' : 'border-transparent'}`}>
            <button type="button" onClick={() => show(m)} className="flex w-full gap-3 text-left"><Dot style={m.style} /><span className="min-w-0"><span className="sr-only">{STYLE_NAME[m.style]}: </span><span className="line-clamp-3 text-[15px]">{m.quote}</span></span></button>
            {spots[m.id] === null && <p className="mt-2 text-[15px] text-soft">These words are no longer in the brief.</p>}
            {editing === m.id ? <NoteBox value={m.note} busy={busy} onCancel={() => setEditing(null)} onSave={async (note) => { if (m.style === 'note' && !note.trim()) { await remove(m); setEditing(null); } else if (await save({ ...m, note }, m.id)) setEditing(null); }} />
              : <>{m.note && <p className="mt-2 whitespace-pre-line">{m.note}</p>}<p className="mt-1 flex gap-4 text-[15px]"><button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => { setActive(m.id); setEditing(m.id); }}>{m.note ? 'Edit comment' : 'Add comment'}</button><button type="button" disabled={busy} className="min-h-11 font-semibold text-soft underline underline-offset-4" onClick={() => void remove(m)}>Remove</button></p></>}
          </li>))}</ul>
      </aside>
    </div>
  );
}
