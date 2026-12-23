import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE } from '@/lib/auth-config';
import { patient } from './fetch';
export const ADMIN_KEY = process.env.SUPABASE_SECRET_KEY ?? '';
/** Can change any row. Never use it with something a visitor typed. */
export const admin = () => createClient(SUPABASE.url, ADMIN_KEY, { auth: { persistSession: false, autoRefreshToken: false }, global: { fetch: patient }, db: { retry: false } });
