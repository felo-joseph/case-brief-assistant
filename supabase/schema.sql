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

-- Adds one item for the person asking and keeps their newest 300. Briefs do not
-- count toward the 300, because people highlight and file them. Cases and
-- checks are skipped while history is paused. A reading is saved by a button,
-- so it always counts. Returns whether it was saved.
create or replace function public.remember(p_kind text, p_title text, p_ref text default null, p_data jsonb default null) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_kind <> 'reading' and not coalesce((select save_history from public.profiles where id = me), false) then return false; end if;
  insert into public.history (user_id, kind, ref, title, data) values (me, p_kind, p_ref, p_title, p_data)
  on conflict (user_id, ref) do update set seen_at = now(), title = excluded.title;
  delete from public.history where id in (select id from public.history where user_id = me and kind <> 'brief' order by seen_at desc, id desc offset 300);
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
alter table public.history add constraint history_kind_check check (kind in ('case', 'check', 'reading', 'ask', 'precedent', 'brief', 'practice', 'guidance'));
create table if not exists public.ask_log (
  id bigint generated always as identity primary key,
  user_id uuid references auth.users (id) on delete set null,
  asked_at timestamptz not null default now()
);
alter table public.ask_log add column if not exists kind text not null default 'ask';
alter table public.ask_log drop constraint if exists ask_log_kind_check;
alter table public.ask_log add constraint ask_log_kind_check check (kind in ('ask', 'precedent', 'brief', 'practice', 'feedback', 'guidance', 'sort'));
-- True when the site's own budget pays for it.
alter table public.ask_log add column if not exists on_us boolean not null default true;
-- True when nothing came of it on our side. It stops counting for that person, but the site's own budget still counts it.
alter table public.ask_log add column if not exists returned boolean not null default false;
create index if not exists ask_log_when on public.ask_log (asked_at);
create index if not exists ask_log_who on public.ask_log (user_id, asked_at);
alter table public.ask_log enable row level security;
revoke all on public.ask_log from anon, authenticated;
drop function if exists public.start_ask();
drop function if exists public.start_precedent();

-- Limits for each calendar month. lib/plans.ts holds the same numbers.
-- "site" caps what free accounts can use together, so the whole site stays
-- under $10 a month: 160 questions at 3 cents, 155 searches at 1.5 cents, 15
-- guidance lookups at 4 cents, and the rest at 1 cent or less. Guidance and
-- practice are 0 on the free plan, so the database itself keeps them to Pro. Paying members are covered by what they pay.
create or replace function public.plan_limit(p_kind text, p_plan text) returns int language sql immutable set search_path = '' as $$
  select n from (values
    ('ask', 'free', 8), ('precedent', 'free', 5), ('brief', 'free', 3), ('practice', 'free', 0), ('feedback', 'free', 0), ('guidance', 'free', 0), ('sort', 'free', 0),
    ('ask', 'pro', 100), ('precedent', 'pro', 60), ('brief', 'pro', 60), ('practice', 'pro', 30), ('feedback', 'pro', 150), ('guidance', 'pro', 15), ('sort', 'pro', 45),
    ('ask', 'pack', 50), ('precedent', 'pack', 30), ('brief', 'pack', 30), ('practice', 'pack', 15), ('feedback', 'pack', 75), ('guidance', 'pack', 8), ('sort', 'pack', 24),
    ('ask', 'site', 160), ('precedent', 'site', 155), ('brief', 'site', 120), ('practice', 'site', 60), ('feedback', 'site', 240), ('guidance', 'site', 15), ('sort', 'site', 45)
  ) t (k, p, n) where k = p_kind and p = p_plan
$$;
-- Extra packs a paying Pro member bought. Only the site's billing code writes here.
-- The key is Stripe's number for the purchase, so one purchase can never count twice.
create table if not exists public.packs (
  session text primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  payment text,
  refunded boolean not null default false,
  test boolean not null default false,
  bought_at timestamptz not null default now()
);
create index if not exists packs_who on public.packs (user_id);
alter table public.packs enable row level security;
revoke all on public.packs from anon, authenticated;
grant select, insert, update, delete on public.packs to service_role;
-- True when a use came out of a pack. Those do not count toward the month, and packs do not run out on the 1st.
alter table public.ask_log add column if not exists extra boolean not null default false;
create or replace function public.pack_left(p_user uuid, p_kind text) returns int language sql stable security definer set search_path = '' as $$
  select greatest(0, public.plan_limit(p_kind, 'pack') * (select count(*) from public.packs where user_id = p_user and not refunded) - (select count(*) from public.ask_log where user_id = p_user and kind = p_kind and extra and not returned))::int
$$;
revoke execute on function public.pack_left(uuid, text) from public, anon, authenticated;
create or replace function public.start_use(p_kind text, p_new boolean default true) returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  pro boolean;
  on_us boolean;
  more boolean := false;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.plan_limit(p_kind, 'free') is null then raise exception 'unknown kind'; end if;
  perform pg_advisory_xact_lock(7401);
  pro := public.is_pro(me);
  on_us := p_new and not (pro and not (select gift or test from public.subscriptions where user_id = me));
  if (select count(*) from public.ask_log l where l.kind = p_kind and l.user_id = me and not l.returned and not l.extra and l.asked_at >= date_trunc('month', now(), 'UTC')) >= public.plan_limit(p_kind, case when pro then 'pro' else 'free' end) then
    if not pro or public.pack_left(me, p_kind) = 0 then return 'mine'; end if;
    more := true;
  end if;
  if on_us and (select count(*) from public.ask_log l where l.kind = p_kind and l.on_us and l.asked_at >= date_trunc('month', now(), 'UTC')) >= public.plan_limit(p_kind, 'site') then return 'site'; end if;
  insert into public.ask_log (user_id, kind, on_us, extra) values (me, p_kind, on_us, more);
  return 'ok';
end $$;
-- Gives back the newest use after a failure on our side, at most 10 times a month for each person. Only the server may call it.
create or replace function public.give_back(p_user uuid, p_kind text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(7401);
  if (select count(*) from public.ask_log where user_id = p_user and returned and asked_at >= date_trunc('month', now(), 'UTC')) >= 10 then return false; end if;
  update public.ask_log set returned = true where id = (select id from public.ask_log where user_id = p_user and kind = p_kind and not returned and asked_at > now() - interval '10 minutes' order by id desc limit 1);
  return found;
end $$;
revoke execute on function public.give_back(uuid, text) from public, anon, authenticated;
grant execute on function public.give_back(uuid, text) to service_role;
create or replace function public.my_usage() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  s public.subscriptions;
begin
  if me is null then raise exception 'not signed in'; end if;
  select * into s from public.subscriptions where user_id = me;
  return jsonb_build_object('pro', public.is_pro(me), 'gift', coalesce(s.gift, false), 'until', s.until, 'ending', coalesce(s.ending, false), 'billing', s.customer is not null,
    'told', (select wants_pro_at is not null from public.profiles where id = me),
    'used', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.ask_log where user_id = me and not returned and not extra and asked_at >= date_trunc('month', now(), 'UTC') group by kind) t), '{}'::jsonb),
    'extra', (select jsonb_object_agg(k, public.pack_left(me, k)) from unnest(array['ask', 'precedent', 'brief', 'practice', 'feedback', 'guidance', 'sort']) k));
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

-- Highlights, underlines and comments on a case. One on the opinion has no brief_id.
-- One on the case brief has its number, and goes when the brief goes.
create table if not exists public.marks (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  brief_id bigint not null references public.history (id) on delete cascade,
  case_id text not null check (char_length(case_id) <= 30),
  style text not null check (style in ('yellow', 'green', 'blue', 'pink', 'underline', 'note')),
  quote text not null check (char_length(quote) between 1 and 3000),
  start_at int not null check (start_at >= 0),
  note text not null default '' check (char_length(note) <= 3000),
  created_at timestamptz not null default now(),
  check (style <> 'note' or note <> '')
);
alter table public.marks alter column brief_id drop not null;
create index if not exists marks_brief on public.marks (brief_id);
create index if not exists marks_user on public.marks (user_id, case_id);
-- Which courses a case is filed under. A course exists while a case is in it.
create table if not exists public.case_courses (
  user_id uuid not null references auth.users (id) on delete cascade,
  case_id text not null check (char_length(case_id) <= 30),
  course text not null check (char_length(course) between 1 and 60),
  added_at timestamptz not null default now(),
  primary key (user_id, case_id, course)
);
alter table public.marks enable row level security;
alter table public.case_courses enable row level security;
revoke all on public.marks, public.case_courses from anon, authenticated;
grant select, delete on public.marks, public.case_courses to authenticated;
drop policy if exists "read own marks" on public.marks;
create policy "read own marks" on public.marks for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "delete own marks" on public.marks;
create policy "delete own marks" on public.marks for delete to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "read own courses" on public.case_courses;
create policy "read own courses" on public.case_courses for select to authenticated using ((select auth.uid()) = user_id);
drop policy if exists "delete own courses" on public.case_courses;
create policy "delete own courses" on public.case_courses for delete to authenticated using ((select auth.uid()) = user_id);

-- Adds a mark, or changes the color or comment of one. Returns its number, or
-- null when the one to change is gone.
create or replace function public.save_mark(p_case text, p_id bigint, p_style text, p_quote text, p_start int, p_note text) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  out_id bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  if p_id is not null then
    update public.marks set style = p_style, note = p_note where id = p_id and user_id = me returning id into out_id;
    return out_id;
  end if;
  if (select count(*) from public.marks where user_id = me and case_id = p_case) >= 500 or (select count(*) from public.marks where user_id = me) >= 5000 then raise exception 'too many marks'; end if;
  insert into public.marks (user_id, case_id, style, quote, start_at, note) values (me, p_case, p_style, p_quote, p_start, p_note) returning id into out_id;
  return out_id;
end $$;
-- Adds a mark to someone's saved brief. Changes to it go through save_mark.
-- Returns null when that brief is not saved.
create or replace function public.save_brief_mark(p_case text, p_style text, p_quote text, p_start int, p_note text) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  brief bigint;
  out_id bigint;
begin
  if me is null then raise exception 'not signed in'; end if;
  select id into brief from public.history where user_id = me and ref = 'brief-' || p_case;
  if brief is null then return null; end if;
  if (select count(*) from public.marks where user_id = me and case_id = p_case) >= 500 or (select count(*) from public.marks where user_id = me) >= 5000 then raise exception 'too many marks'; end if;
  insert into public.marks (user_id, brief_id, case_id, style, quote, start_at, note) values (me, brief, p_case, p_style, p_quote, p_start, p_note) returning id into out_id;
  return out_id;
end $$;
revoke execute on function public.save_brief_mark(text, text, text, int, text) from public, anon;
grant execute on function public.save_brief_mark(text, text, text, int, text) to authenticated;
-- Files a case under a course. "con law" and "Con Law" are the same course.
-- Part of Pro. When Pro ends the courses stay saved, but none can be added to.
create or replace function public.save_course(p_case text, p_course text) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  clean text := regexp_replace(btrim(p_course), '\s+', ' ', 'g');
begin
  if me is null then raise exception 'not signed in'; end if;
  if not public.is_pro(me) then raise exception 'courses are part of Pro'; end if;
  clean := coalesce((select course from public.case_courses where user_id = me and lower(course) = lower(clean) limit 1), clean);
  if (select count(*) from public.case_courses where user_id = me) >= 5000 then raise exception 'too many courses'; end if;
  insert into public.case_courses (user_id, case_id, course) values (me, p_case, clean) on conflict do nothing;
end $$;
-- Renames a course on every case. An empty new name takes the label off.
create or replace function public.rename_course(p_from text, p_to text) returns void language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  clean text := regexp_replace(btrim(p_to), '\s+', ' ', 'g');
begin
  if me is null then raise exception 'not signed in'; end if;
  if clean <> '' then
    if not public.is_pro(me) then raise exception 'courses are part of Pro'; end if;
    clean := coalesce((select course from public.case_courses where user_id = me and lower(course) = lower(clean) and course <> p_from limit 1), clean);
    if clean = p_from then return; end if;
    insert into public.case_courses (user_id, case_id, course) select me, case_id, clean from public.case_courses where user_id = me and course = p_from on conflict do nothing;
  end if;
  delete from public.case_courses where user_id = me and course = p_from;
end $$;
-- Everything someone kept about each case, newest first: brief, notes, courses,
-- and their latest marks. The brief itself stays out to keep this small.
create or replace function public.my_cases() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not signed in'; end if;
  return coalesce((select jsonb_agg(to_jsonb(x) order by x.at desc) from (
    select c.case_id, h.id as brief, coalesce(left(n.body, 600), '') as note,
      coalesce((select jsonb_agg(k.course order by lower(k.course)) from public.case_courses k where k.user_id = me and k.case_id = c.case_id), '[]') as courses,
      (select count(*) from public.marks m where m.user_id = me and m.case_id = c.case_id) as marks,
      coalesce((select jsonb_agg(jsonb_build_object('id', m.id, 'style', m.style, 'quote', left(m.quote, 400), 'note', m.note) order by m.id desc) from (select * from public.marks where user_id = me and case_id = c.case_id order by id desc limit 12) m), '[]') as latest,
      greatest(h.seen_at, n.updated_at, (select max(added_at) from public.case_courses k where k.user_id = me and k.case_id = c.case_id), (select max(created_at) from public.marks m where m.user_id = me and m.case_id = c.case_id)) as at
    from (select substr(ref, 7) case_id from public.history where user_id = me and kind = 'brief' and ref like 'brief-%' union select case_id from public.notes where user_id = me union select case_id from public.case_courses where user_id = me union select case_id from public.marks where user_id = me) c
    left join public.history h on h.user_id = me and h.ref = 'brief-' || c.case_id
    left join public.notes n on n.user_id = me and n.case_id = c.case_id
  ) x), '[]'::jsonb);
end $$;
-- Finds every word someone typed inside their own briefs, marks and notes.
create or replace function public.search_mine(p_q text) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  words text[] := array(select w from unnest(regexp_split_to_array(lower(btrim(left(p_q, 200))), '\s+')) w where w <> '' limit 12);
begin
  if me is null then raise exception 'not signed in'; end if;
  if cardinality(words) = 0 then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('case_id', r.case_id, 'kind', r.kind, 'text', substr(r.body, greatest(1, position(words[1] in lower(r.body)) - 80), 260)) order by r.at desc) from (
    select * from (
      select substr(h.ref, 7) as case_id, 'brief' as kind, h.title || '. ' || (select string_agg(v #>> '{}', ' ') from jsonb_path_query(h.data, 'strict $.**') v where jsonb_typeof(v) = 'string') as body, h.seen_at as at from public.history h where h.user_id = me and h.kind = 'brief'
      union all select m.case_id, 'mark', case when m.note = '' then m.quote else m.note || ' (' || m.quote || ')' end, m.created_at from public.marks m where m.user_id = me
      union all select n.case_id, 'note', n.body, n.updated_at from public.notes n where n.user_id = me
    ) t where not exists (select 1 from unnest(words) w where position(w in lower(t.body)) = 0) order by t.at desc limit 100
  ) r), '[]'::jsonb);
end $$;
revoke execute on function public.save_mark(text, bigint, text, text, int, text), public.save_course(text, text), public.rename_course(text, text), public.my_cases(), public.search_mine(text) from public, anon;
grant execute on function public.save_mark(text, bigint, text, text, int, text), public.save_course(text, text), public.rename_course(text, text), public.my_cases(), public.search_mine(text) to authenticated;

-- Codes that give Pro for a while without paying. The codes themselves are added
-- by hand in the database and are never written in this file, because it is public.
create table if not exists public.promo_codes (
  code text primary key check (code = lower(btrim(code)) and char_length(code) between 4 and 40),
  days int not null check (days between 1 and 366),
  most int not null check (most between 1 and 1000),
  ends timestamptz,
  active boolean not null default true
);
-- A deleted account still counts toward the most people a code can be used by.
create table if not exists public.promo_uses (
  id bigint generated always as identity primary key,
  code text not null references public.promo_codes (code) on delete cascade,
  user_id uuid references auth.users (id) on delete set null,
  used_at timestamptz not null default now(),
  unique (code, user_id)
);
create table if not exists public.promo_tries (
  user_id uuid not null references auth.users (id) on delete cascade,
  tried_at timestamptz not null default now()
);
create index if not exists promo_tries_user on public.promo_tries (user_id, tried_at desc);
alter table public.promo_codes enable row level security;
alter table public.promo_uses enable row level security;
alter table public.promo_tries enable row level security;
revoke all on public.promo_codes, public.promo_uses, public.promo_tries from anon, authenticated;
-- Returns ok, bad, used, over, slow or pro. Ten tries a day stops guessing.
create or replace function public.use_code(p_code text) returns text language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  c public.promo_codes;
begin
  if me is null then raise exception 'not signed in'; end if;
  perform pg_advisory_xact_lock(hashtextextended('promo-' || me::text, 0));
  delete from public.promo_tries where user_id = me and tried_at < now() - interval '1 day';
  if (select count(*) from public.promo_tries where user_id = me) >= 10 then return 'slow'; end if;
  insert into public.promo_tries (user_id) values (me);
  -- Locked, so two people cannot both take the last place.
  select * into c from public.promo_codes where code = lower(btrim(left(p_code, 100))) for update;
  if c.code is null or not c.active then return 'bad'; end if;
  if exists (select 1 from public.promo_uses where code = c.code and user_id = me) then return 'used'; end if;
  if public.is_pro(me) then return 'pro'; end if;
  if c.ends <= now() or (select count(*) from public.promo_uses where code = c.code) >= c.most then return 'over'; end if;
  insert into public.promo_uses (code, user_id) values (c.code, me);
  insert into public.subscriptions (user_id, status, until, gift) values (me, 'gift', now() + make_interval(days => c.days), true)
  on conflict (user_id) do update set gift = true, until = excluded.until, ending = false, updated_at = now();
  return 'ok';
end $$;
revoke execute on function public.use_code(text) from public, anon;
grant execute on function public.use_code(text) to authenticated;
