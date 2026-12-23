import { badForm } from '@/lib/api';
import { origin, viewer } from '@/lib/auth';
import { PRO_ON, changeEnding } from '@/lib/billing';

/** Cancels at the end of the paid time, or undoes that. */
export async function POST(req: Request) {
  const home = await origin(), to = (q: string) => Response.redirect(`${home}/account/billing${q}`, 303);
  if (badForm(req)) return new Response('Not allowed', { status: 403 });
  const { user } = await viewer();
  if (!user || !PRO_ON) return to('');
  const end = (await req.formData()).get('keep') !== '1';
  try { await changeEnding(user.id, end); return to(end ? '?canceled=1' : '?kept=1'); } catch (e) { console.error('cancel failed', (e as Error).name); return to('?problem=1'); }
}
