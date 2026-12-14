-- ============================================================================
-- RE:MK v44.0 — EU-Supabase Billing & Entitlement-Erweiterung:
-- 1) Erweiterung von public.license_pools für RevenueCat (Android & iOS) + Familien-Vererbung
-- 2) B2B Club/Studio Sitzplatz-Zuordnung (public.club_pool_members)
-- 3) Webhook-Idempotenz-Protokoll (public.revenuecat_webhook_events)
-- 4) Zentrale RPC public.get_user_entitlements(p_user_id uuid)
-- ============================================================================

alter table if exists public.license_pools
  add column if not exists rc_customer_id text,
  add column if not exists store text default 'play_store',
  add column if not exists household_id uuid references public.households(id) on delete set null,
  add column if not exists trial_ends_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_license_pools_owner on public.license_pools(owner_user_id);
create index if not exists idx_license_pools_household on public.license_pools(household_id);

create table if not exists public.club_pool_members (
  pool_id uuid not null references public.license_pools(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member',
  assigned_at timestamptz not null default now(),
  primary key (pool_id, user_id)
);

create table if not exists public.revenuecat_webhook_events (
  event_id text primary key,
  event_type text not null,
  app_user_id text,
  product_id text,
  store text,
  processed_at timestamptz not null default now()
);

alter table public.club_pool_members enable row level security;
alter table public.revenuecat_webhook_events enable row level security;

drop policy if exists "club_pool_members_self_select" on public.club_pool_members;
create policy "club_pool_members_self_select" on public.club_pool_members
  for select using (user_id = auth.uid());

-- Zentrale Entitlement-Prüfung (Eigenes Abo -> Haushalts-Familien-Pass -> B2B Club-Pool)
create or replace function public.get_user_entitlements(p_user_id uuid default auth.uid())
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := coalesce(p_user_id, auth.uid());
  v_pool record;
  v_hh_id uuid;
  v_seats_used int := 1;
begin
  if v_uid is null then
    return jsonb_build_object('tier', 'free', 'active', false, 'source', 'anon', 'seats_total', 1, 'seats_used', 0);
  end if;

  -- 1) Eigenes aktives Abo (Pro Familien-Pass, Club oder Gründer-Pass)
  select * into v_pool
  from public.license_pools
  where owner_user_id = v_uid
    and status in ('active', 'grace')
    and (valid_until is null or valid_until > now())
  order by case when lower(coalesce(plan_code, '')) like '%club%' then 3 else 2 end desc, valid_until desc nulls first
  limit 1;

  if found then
    return jsonb_build_object(
      'tier', case when lower(coalesce(v_pool.plan_code, '')) like '%club%' then 'club' else 'pro_family' end,
      'active', true,
      'plan_code', v_pool.plan_code,
      'source', 'owner_pool',
      'store', coalesce(v_pool.store, ''),
      'seats_total', coalesce(v_pool.base_seats, 6) + coalesce(v_pool.extra_seats, 0),
      'seats_used', 1,
      'valid_until', v_pool.valid_until
    );
  end if;

  -- 2) Familien-Mitgliedschaft: 1 aktives pro_family-Abo im Haushalt schaltet Partner & Kinder (bis base_seats+extra_seats) frei!
  select hm.household_id into v_hh_id
  from public.household_members hm
  where hm.user_id = v_uid
  order by hm.created_at asc
  limit 1;

  if v_hh_id is not null then
    select count(*) into v_seats_used from public.household_members where household_id = v_hh_id;

    select lp.* into v_pool
    from public.license_pools lp
    join public.household_members hm on hm.user_id = lp.owner_user_id
    where hm.household_id = v_hh_id
      and lp.status in ('active', 'grace')
      and (lp.valid_until is null or lp.valid_until > now())
      and (coalesce(lp.base_seats, 6) + coalesce(lp.extra_seats, 0)) >= v_seats_used
    order by lp.valid_until desc nulls first
    limit 1;

    if found then
      return jsonb_build_object(
        'tier', case when lower(coalesce(v_pool.plan_code, '')) like '%club%' then 'club' else 'pro_family' end,
        'active', true,
        'plan_code', v_pool.plan_code,
        'source', 'household_family_pass',
        'store', coalesce(v_pool.store, ''),
        'seats_total', coalesce(v_pool.base_seats, 6) + coalesce(v_pool.extra_seats, 0),
        'seats_used', v_seats_used,
        'valid_until', v_pool.valid_until
      );
    end if;
  end if;

  -- 3) B2B Verein / Studio Sitzplatz-Pool
  select lp.* into v_pool
  from public.club_pool_members cpm
  join public.license_pools lp on lp.id = cpm.pool_id
  where cpm.user_id = v_uid
    and lp.status in ('active', 'grace')
    and (lp.valid_until is null or lp.valid_until > now())
  limit 1;

  if found then
    return jsonb_build_object(
      'tier', 'club',
      'active', true,
      'plan_code', v_pool.plan_code,
      'source', 'club_seat',
      'store', coalesce(v_pool.store, 'stripe'),
      'seats_total', coalesce(v_pool.base_seats, 25) + coalesce(v_pool.extra_seats, 0),
      'seats_used', 1,
      'valid_until', v_pool.valid_until
    );
  end if;

  return jsonb_build_object('tier', 'free', 'active', false, 'plan_code', 'free', 'source', 'free', 'seats_total', 1, 'seats_used', 1, 'valid_until', null);
end;
$$;
