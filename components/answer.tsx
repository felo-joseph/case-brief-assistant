import { site, type Answer, type Para } from '@/lib/answer-shape';

const Paras = ({ list, id }: { list: Para[]; id: string }) => <div className="grid max-w-[62ch] gap-4 text-lg leading-relaxed">{list.map((p, i) => <p key={i} className="whitespace-pre-line [overflow-wrap:anywhere]">{p.text}{p.refs.map((r) => <sup key={r}><a href={`#${id}-${r + 1}`} className="ml-1 rounded bg-(--t,var(--color-tint)) px-1.5 font-bold no-underline" aria-label={`Source ${r + 1}`}>{r + 1}</a></sup>)}</p>)}</div>;

/** Plain text and links only. Source titles and quotes come from other websites, so they are never treated as code. */
export function AnswerView({ answer, id = 'a' }: { answer: Answer; id?: string }) {
  return (
    <div>
      <Paras list={answer.paras} id={id} />
      {answer.more && answer.more.length > 0 && <details className="group mt-4"><summary className="btn-quiet cursor-pointer list-none px-5 font-bold [&::-webkit-details-marker]:hidden"><span className="group-open:hidden">Show more detail</span><span className="hidden group-open:inline">Show less</span></summary><div className="mt-4"><Paras list={answer.more} id={id} /></div></details>}
      {!answer.sources.length && <p role="note" className="mt-6 max-w-[62ch] rounded-xl bg-[#fbf0d5] px-5 py-4"><strong>No source for this one.</strong> We did not find an official page that answers it, so AI answered from general knowledge. Nothing here has been checked. Look it up before you use it.</p>}
      {answer.sources.length > 0 && <><h3 className="mt-7 text-lg font-bold">{answer.sources.length === 1 ? 'Source' : 'Sources'}</h3>
      <ol className="mt-2 grid max-w-[68ch] gap-4">
        {answer.sources.map((s, i) => <li key={i} id={`${id}-${i + 1}`} className="grid grid-cols-[2rem_minmax(0,1fr)] [overflow-wrap:anywhere]"><span className="font-bold">{i + 1}</span><div><a className="link font-semibold" href={s.url} target="_blank" rel="noreferrer">{s.title}</a> <span className="text-[15px] text-soft">{site(s.url)}</span>{s.quote && <p className="mt-1 border-l-4 border-line pl-3 font-body">“{s.quote}”</p>}</div></li>)}
      </ol></>}
      <p className="mt-6 max-w-[62ch] text-[15px] text-soft">{!answer.sources.length ? 'Nobody has reviewed this.' : answer.live ? 'AI wrote this from the pages above, and nobody has reviewed it. A paragraph with no number has no direct source. Open the sources before you rely on it.' : 'We prepared this answer with help from AI and checked that each quote is on the page it links to. A lawyer has not reviewed it.'} This is for learning, not legal advice.</p>
    </div>
  );
}
