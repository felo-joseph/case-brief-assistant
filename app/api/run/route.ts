import { runId, say } from '@/lib/api';
import { viewer } from '@/lib/auth';
import type { SavedData } from '@/lib/history-shape';
import { supabase } from '@/lib/supabase/server';

/** Hands back a finished result the page never received. People can only reach their own. */
export async function GET(req: Request) {
  const { user } = await viewer();
  if (!user) return say(401, {});
  const id = runId(new URL(req.url).searchParams.get('id'));
  if (!id) return say(400, {});
  const { data } = await (await supabase()).from('history').select('title, data').eq('user_id', user.id).eq('ref', id).maybeSingle();
  return say(200, data ? { title: data.title, data: data.data as SavedData } : { data: null });
}
