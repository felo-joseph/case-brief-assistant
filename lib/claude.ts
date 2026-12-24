import 'server-only';
import Anthropic from '@anthropic-ai/sdk';

// One question, one reply in a fixed shape. Used by precedent searches, briefs and practice.
const MODEL = 'claude-haiku-5-5';
export const text = { type: 'string' } as const;
export const list = (items: object) => ({ type: 'array', items });
export const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const STYLE = 'Write for a college student in short, plain sentences. No headings, bold text or em dashes. Explain any legal term you need.';

/** Tries again when Claude is slow, busy or cuts a reply short, as long as there is time left. Later tries think less, so they finish sooner. */
export async function steady<T>(what: string, until: number, each: number, run: (effort: 'low' | 'medium', ms: number) => Promise<T | 'declined' | 'busy'>, first: 'low' | 'medium' = 'medium'): Promise<T | 'declined' | 'busy'> {
  for (let i = 0; i < 3; i++) {
    const left = until - Date.now();
    if (left < 5000) break;
    try {
      const r = await run(i ? 'low' : first, Math.min(left, each));
      if (r !== 'busy') return r;
    } catch (e) {
      // Only the kind of failure is logged, never what was sent.
      const status = e instanceof Anthropic.APIError ? e.status : undefined;
      console.error(`${what} failed, try ${i + 1}`, status ?? (e as Error).name);
      if (status && status < 500 && ![408, 409, 429].includes(status)) break;
      if (status) await new Promise((r) => setTimeout(r, Math.min(1500 * (i + 1), Math.max(0, until - Date.now()))));
    }
  }
  return 'busy';
}
export async function call<T>(client: Anthropic, system: string, content: string, schema: object, effort: 'low' | 'medium', max_tokens: number, timeout: number): Promise<T | 'declined' | 'busy'> {
  const r = await client.messages.create({ model: MODEL, max_tokens, system, messages: [{ role: 'user', content }], output_config: { effort, format: { type: 'json_schema', schema: schema as Record<string, unknown> } } }, { timeout });
  if (r.stop_reason === 'refusal') return 'declined';
  const last = r.content.filter((b) => b.type === 'text').at(-1);
  if (r.stop_reason !== 'end_turn' || !last) { console.warn(`ai stopped early: ${r.stop_reason}, ${r.usage.output_tokens} tokens`); return 'busy'; }
  try { return JSON.parse(last.text) as T; } catch { console.warn('ai reply was not in shape'); return 'busy'; }
}
