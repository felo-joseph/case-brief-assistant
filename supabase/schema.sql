-- Future Jurist: accounts. Paste all of this into Supabase > SQL Editor > Run.
-- It is safe to run more than once.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  name text check (char_length(name) <= 80),
  role text check (role in ('undergrad', 'law', 'teacher', 'other')),
  school text check (char_length(school) <= 120),
  wants_email boolean not null default false,
  wants_email_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.reports (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id text check (char_length(case_id) <= 30),
  message text not null check (char_length(message) between 10 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists reports_user_day on public.reports (user_id, created_at);

-- People can see and change only their own row, and only these columns.
alter table public.profiles enable row level security;
alter table public.reports enable row level security;
revoke all on public.profiles, public.reports from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, role, school, wants_email) on public.profiles to authenticated;
grant insert (user_id, case_id, message) on public.reports to authenticated;

drop policy if exists "read own profile" on public.profiles;
create policy "read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);
drop policy if exists "change own profile" on public.profiles;
create policy "change own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);
drop policy if exists "send own report" on public.reports;
create policy "send own report" on public.reports for insert to authenticated with check ((select auth.uid()) = user_id);

-- A profile is made the moment someone signs up. Email stays opted out.
create or replace function public.on_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name)
  values (new.id, new.email, left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'), 80))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.on_new_user();

create or replace function public.on_email_change() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;
drop trigger if exists on_auth_user_email on auth.users;
create trigger on_auth_user_email after update of email on auth.users for each row execute function public.on_email_change();

-- Records when someone said yes to email.
create or replace function public.on_consent() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.wants_email and not old.wants_email then new.wants_email_at := now();
  elsif not new.wants_email then new.wants_email_at := null; end if;
  return new;
end $$;
drop trigger if exists on_profile_consent on public.profiles;
create trigger on_profile_consent before update on public.profiles for each row execute function public.on_consent();

create or replace function public.limit_reports() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.reports where user_id = new.user_id and created_at > now() - interval '1 day') >= 20 then
    raise exception 'too many reports today';
  end if;
  return new;
end $$;
drop trigger if exists on_report on public.reports;
create trigger on_report before insert on public.reports for each row execute function public.limit_reports();

-- Lets people delete their own account and everything tied to it.
create or replace function public.delete_my_account() returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
revoke execute on function public.on_new_user(), public.on_email_change(), public.limit_reports() from public, anon, authenticated;

-- Saved history and notes. People reach these only through the functions below,
-- apart from reading and deleting their own rows.
alter table public.profiles add column if not exists save_history boolean not null default true;
grant update (save_history) on public.profiles to authenticated;

create table if not exists public.history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  kind text not null check (kind in ('case', 'check', 'reading')),
  ref text check (char_length(ref) <= 30),
  title text not null check (char_length(title) between 1 and 300),
  data jsonb check (octet_length(data::text) <= 200000),
  seen_at timestamptz not null default now(),
  unique (user_id, ref)
);
create index if not exists history_user_seen on public.history (user_id, seen_at desc);
create table if not exists public.notes (
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id text not null check (char_length(case_id) <= 30),
  body text not null check (char_length(body) between 1 and 10000),
  updated_at timestamptz not null default now(),
  primary key (user_id, case_id)
);
alter table public.history enable row level security;
alter table public.notes enable row level security;
revoke all on public.history, public.notes from anon, authenticated;
grant select, delete on public.history, public.notes to authenticated;
drop policy if exists "read own history" on public.history;
create policy "read own history" on public.history for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "delete own history" on public.history;
create policy "delete own history" on public.history for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "read own notes" on public.notes;
create policy "read own notes" on public.notes for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "delete own notes" on public.notes;
create policy "delete own notes" on public.notes for delete to authenticated using ((select auth.uid()) = user_id);

-- Adds one item for the person asking and keeps their newest 300. Cases and
-- checks are skipped while history is paused. A reading is saved by a button,
-- so it always counts. Returns whether it was saved.
create or replace function public.remember(p_kind text, p_title text, p_ref text default null, p_data jsonb default null) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_kind <> 'reading' and not coalesce((select save_history from public.profiles where id = me), false) then return false; end if;
  insert into public.history (user_id, kind, ref, title, data) values (me, p_kind, p_ref, p_title, p_data)
  on conflict (user_id, ref) do update set seen_at = now(), title = excluded.title;
  delete from public.history where id in (select id from public.history where user_id = me order by seen_at desc, id desc offset 300);
  return true;
end $$;
create or replace function public.save_note(p_case text, p_body text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if btrim(p_body) = '' then delete from public.notes where user_id = me and case_id = p_case; return; end if;
  if (select count(*) from public.notes where user_id = me and case_id <> p_case) >= 500 then raise exception 'too many notes'; end if;
  insert into public.notes (user_id, case_id, body) values (me, p_case, p_body)
  on conflict (user_id, case_id) do update set body = excluded.body, updated_at = now();
end $$;
revoke execute on function public.remember(text, text, text, jsonb), public.save_note(text, text) from public, anon;
grant execute on function public.remember(text, text, text, jsonb), public.save_note(text, text) to authenticated;

-- Free and Pro. A row here is written only by the site's billing code or by the
-- person who runs the site. People can read a few columns of their own row.
create table if not exists public.subscriptions (
  user_id uuid primary key references auth.users (id) on delete cascade,
  status text not null,
  until timestamptz,
  ending boolean not null default false,
  gift boolean not null default false,
  customer text unique,
  subscription text,
  updated_at timestamptz not null default now()
);
-- True for a practice purchase made with Stripe's test keys. Nobody paid, so the
-- site's own budget still limits it.
alter table public.subscriptions add column if not exists test boolean not null default false;
alter table public.subscriptions enable row level security;
revoke all on public.subscriptions from anon, authenticated;
grant select, insert, update, delete on public.subscriptions to service_role;
create or replace function public.is_pro(p_user uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.subscriptions where user_id = p_user and (gift or status in ('active', 'trialing', 'past_due')) and (until is null or until > now()))
$$;
revoke execute on function public.is_pro(uuid) from public, anon, authenticated;

-- Remembers who asked to hear when Pro opens.
alter table public.profiles add column if not exists wants_pro_at timestamptz;
create or replace function public.want_pro(p_on boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  update public.profiles set wants_pro_at = case when p_on then coalesce(wants_pro_at, now()) end where id = auth.uid();
end $$;
revoke execute on function public.want_pro(boolean) from public, anon;
grant execute on function public.want_pro(boolean) to authenticated;

-- One counter for everything that costs money. It never stores the question,
-- the document or the answer.
alter table public.history drop constraint if exists history_kind_check;
alter table public.history add constraint history_kind_check check (kind in ('case', 'check', 'reading', 'ask', 'precedent', 'brief', 'practice'));
create table if not exists public.ask_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  asked_at timestamptz not null default now()
);
alter table public.ask_log add column if not exists kind text not null default 'ask';
alter table public.ask_log drop constraint if exists ask_log_kind_check;
alter table public.ask_log add constraint ask_log_kind_check check (kind in ('ask', 'precedent', 'brief', 'practice', 'feedback'));
-- True when the site's own budget pays for it.
alter table public.ask_log add column if not exists on_us boolean not null default true;
create index if not exists ask_log_when on public.ask_log (asked_at);
create index if not exists ask_log_who on public.ask_log (user_id, asked_at);
alter table public.ask_log enable row level security;
revoke all on public.ask_log from anon, authenticated;
drop function if exists public.start_ask();
drop function if exists public.start_precedent();

-- Limits for each calendar month. lib/plans.ts holds the same numbers.
-- "site" caps what free accounts can use together, so the whole site stays
-- under $10 a month: 160 questions at 3 cents, 200 searches at 1.5 cents, and
-- the rest at 1 cent or less. Paying members are covered by what they pay.
create or replace function public.plan_limit(p_kind text, p_plan text) returns int language sql immutable set search_path = '' as $$
  select n from (values
    ('ask', 'free', 8), ('precedent', 'free', 5), ('brief', 'free', 3), ('practice', 'free', 1), ('feedback', 'free', 5),
    ('ask', 'pro', 100), ('precedent', 'pro', 60), ('brief', 'pro', 60), ('practice', 'pro', 30), ('feedback', 'pro', 150),
    ('ask', 'site', 160), ('precedent', 'site', 200), ('brief', 'site', 120), ('practice', 'site', 60), ('feedback', 'site', 240)
  ) t (k, p, n) where k = p_kind and p = p_plan
$$;
create or replace function public.start_use(p_kind text, p_new boolean default true) returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pro boolean;
  on_us boolean;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.plan_limit(p_kind, 'free') is null then raise exception 'unknown kind'; end if;
  perform pg_advisory_xact_lock(7401);
  pro := public.is_pro(me);
  on_us := p_new and not (pro and not (select gift or test from public.subscriptions where user_id = me));
  if (select count(*) from public.ask_log l where l.kind = p_kind and l.user_id = me and l.asked_at >= date_trunc('month', now(), 'UTC')) >= public.plan_limit(p_kind, case when pro then 'pro' else 'free' end) then return 'mine'; end if;
  if on_us and (select count(*) from public.ask_log l where l.kind = p_kind and l.on_us and l.asked_at >= date_trunc('month', now(), 'UTC')) >= public.plan_limit(p_kind, 'site') then return 'site'; end if;
  insert into public.ask_log (user_id, kind, on_us) values (me, p_kind, on_us);
  return 'ok';
end $$;
create or replace function public.my_usage() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s public.subscriptions;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into s from public.subscriptions where user_id = me;
  return jsonb_build_object('pro', public.is_pro(me), 'gift', coalesce(s.gift, false), 'until', s.until, 'ending', coalesce(s.ending, false), 'billing', s.customer is not null,
    'told', (select wants_pro_at is not null from public.profiles where id = me),
    'used', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.ask_log where user_id = me and asked_at >= date_trunc('month', now(), 'UTC') group by kind) t), '{}'::jsonb));
end $$;
revoke execute on function public.start_use(text, boolean), public.my_usage(), public.plan_limit(text, text) from public, anon, authenticated;
grant execute on function public.start_use(text, boolean), public.my_usage() to authenticated;

-- A record of each billing email, so none is sent twice. It holds no address and
-- no name. Only the site's billing code can reach it.
create table if not exists public.billing_emails (
  event text primary key,
  kind text not null,
  subject text not null,
  customer text,
  test boolean not null default false,
  sent_at timestamptz not null default now()
);
alter table public.billing_emails enable row level security;
revoke all on public.billing_emails from anon, authenticated;
grant select, insert on public.billing_emails to service_role;
