-- ============================================================================
-- RE:MK v43.8 — EU-Supabase Erweiterung (rekursionsfrei & vollständig):
-- 1) Isolierte Freunde-Kalender (100 % getrennt von households, Finanzen & Kindern)
-- 2) Self-Service Kontolöschung (delete_own_remk_account RPC)
-- ============================================================================

create table if not exists public.shared_calendars (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  color text not null default '#7C3AED',
  invite_code text not null unique,
  owner_user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.shared_calendar_members (
  calendar_id uuid not null references public.shared_calendars(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Freund',
  role text not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (calendar_id, user_id)
);

create table if not exists public.shared_calendar_events (
  id uuid primary key default gen_random_uuid(),
  calendar_id uuid not null references public.shared_calendars(id) on delete cascade,
  created_by uuid references auth.users(id) on delete set null,
  title text not null,
  event_date date not null,
  end_date date,
  start_time text,
  end_time text,
  location text default '',
  description text default '',
  rsvp jsonb not null default '{}'::jsonb,
  comments jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.shared_calendars enable row level security;
alter table public.shared_calendar_members enable row level security;
alter table public.shared_calendar_events enable row level security;

create or replace function public.is_shared_calendar_member(p_cal_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1 from public.shared_calendar_members
    where calendar_id = p_cal_id and user_id = auth.uid()
  );
$$;

drop policy if exists "shared_calendars_member_select" on public.shared_calendars;
create policy "shared_calendars_member_select" on public.shared_calendars
  for select using (
    owner_user_id = auth.uid() or public.is_shared_calendar_member(id)
  );

drop policy if exists "shared_calendars_owner_insert" on public.shared_calendars;
create policy "shared_calendars_owner_insert" on public.shared_calendars
  for insert with check (owner_user_id = auth.uid());

drop policy if exists "shared_calendars_owner_update" on public.shared_calendars;
create policy "shared_calendars_owner_update" on public.shared_calendars
  for update using (owner_user_id = auth.uid()) with check (owner_user_id = auth.uid());

drop policy if exists "shared_calendars_owner_delete" on public.shared_calendars;
create policy "shared_calendars_owner_delete" on public.shared_calendars
  for delete using (owner_user_id = auth.uid());

drop policy if exists "shared_calendar_members_select" on public.shared_calendar_members;
create policy "shared_calendar_members_select" on public.shared_calendar_members
  for select using (
    user_id = auth.uid() or public.is_shared_calendar_member(calendar_id)
  );

drop policy if exists "shared_calendar_members_insert_self" on public.shared_calendar_members;
create policy "shared_calendar_members_insert_self" on public.shared_calendar_members
  for insert with check (user_id = auth.uid());

drop policy if exists "shared_calendar_members_delete_self" on public.shared_calendar_members;
create policy "shared_calendar_members_delete_self" on public.shared_calendar_members
  for delete using (user_id = auth.uid());

drop policy if exists "shared_calendar_events_member_all" on public.shared_calendar_events;
create policy "shared_calendar_events_member_all" on public.shared_calendar_events
  for all using (
    public.is_shared_calendar_member(calendar_id)
  ) with check (
    public.is_shared_calendar_member(calendar_id)
  );

create or replace function public.join_shared_calendar_by_code(p_invite_code text, p_display_name text default 'Freund')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cal record;
  v_members jsonb;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  select * into v_cal from public.shared_calendars where upper(invite_code) = upper(trim(p_invite_code)) limit 1;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Code nicht gefunden');
  end if;
  insert into public.shared_calendar_members (calendar_id, user_id, display_name, role)
  values (v_cal.id, auth.uid(), coalesce(nullif(trim(p_display_name), ''), 'Freund'), 'member')
  on conflict (calendar_id, user_id) do update set display_name = excluded.display_name;

  select coalesce(jsonb_agg(jsonb_build_object('userId', user_id, 'name', display_name, 'role', role)), '[]'::jsonb)
  into v_members from public.shared_calendar_members where calendar_id = v_cal.id;

  return jsonb_build_object('ok', true, 'calendar_id', v_cal.id, 'title', v_cal.title, 'color', v_cal.color, 'members', v_members);
end;
$$;

create or replace function public.delete_own_remk_account()
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  delete from public.shared_calendar_members where user_id = auth.uid();
  delete from public.household_members where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
  return jsonb_build_object('ok', true);
end;
$$;
