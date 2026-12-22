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
