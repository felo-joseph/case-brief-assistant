import 'server-only';
import Anthropic from '@anthropic-ai/sdk';

// One question, one reply in a fixed shape. Used by precedent searches, briefs and practice.
const MODEL = 'claude-haiku-5-5';
export const text = { type: 'string' } as const;
export const list = (items: object) => ({ type: 'array', items });
export const object = (properties: Record<string, object>) => ({ type: 'object', properties, required: Object.keys(properties), additionalProperties: false });
export const STYLE = 'Write for a college student in short, plain sentences. No headings, bold text or em dashes. Explain any legal term you need.';

export async function call<T>(client: Anthropic, system: string, content: string, schema: object, effort: 'low' | 'medium', max_tokens: number, timeout: number): Promise<T | 'declined' | 'busy'> {
  const r = await client.messages.create({ model: MODEL, max_tokens, system, messages: [{ role: 'user', content }], output_config: { effort, format: { type: 'json_schema', schema: schema as Record<string, unknown> } } }, { timeout });
  if (r.stop_reason === 'refusal') return 'declined';
  const last = r.content.filter((b) => b.type === 'text').at(-1);
  if (r.stop_reason !== 'end_turn' || !last) { console.warn(`ai stopped early: ${r.stop_reason}, ${r.usage.output_tokens} tokens`); return 'busy'; }
  try { return JSON.parse(last.text) as T; } catch { console.warn('ai reply was not in shape'); return 'busy'; }
}
