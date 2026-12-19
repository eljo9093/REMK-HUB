-- ============================================================================
-- RE:MK v45.0 — ALL-IN-ONE SUPABASE ENGINE v2 (EU Frankfurt)
-- Bereiche:
--   1. Ernährung v2 (food_catalog + 30 DACH-Basics, nutrition_plans,
--                    nutrition_diary_days, user_recent_foods + 3 RPCs)
--   2. Krafttraining v2 (training_plans, workout_sessions, exercise_logs + 2 RPCs)
--   3. Verein / TSV v2 (team_plans, team_plan_completions + Trainer-Load-RPC)
--   4. Yoga, Mobility & Gruppen-Kurse v2 (mobility_plans, mobility_completions,
--                                         group_courses)
--   5. KI-Kontingent-Log (ai_usage_logs für scripts/photo-scan.ts & voice-command)
--
-- Ausführung: Kompletten Inhalt im Supabase SQL-Editor einfügen und auf "Run" klicken.
-- 100 % idempotent (kann bei Bedarf gefahrlos mehrfach ausgeführt werden).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 0. ERWEITERUNGEN & GEMEINSAME HELFER
-- ----------------------------------------------------------------------------
create extension if not exists pg_trgm;

create or replace function public.remk_set_updated_at_v45()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Sichere, rekursionsfreie Club-/Kader-Prüfungen auf Basis eurer bestehenden
-- Tabellen public.license_pools und public.club_pool_members (v44.0 Billing-SQL)
create or replace function public.remk_is_club_member_v45(p_pool_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.license_pools lp
    where lp.id = p_pool_id
      and lp.owner_user_id = auth.uid()
  )
  or exists (
    select 1 from public.club_pool_members cpm
    where cpm.pool_id = p_pool_id
      and cpm.user_id = auth.uid()
  );
$$;

create or replace function public.remk_is_club_trainer_v45(p_pool_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.license_pools lp
    where lp.id = p_pool_id
      and lp.owner_user_id = auth.uid()
  )
  or exists (
    select 1 from public.club_pool_members cpm
    where cpm.pool_id = p_pool_id
      and cpm.user_id = auth.uid()
      and lower(coalesce(cpm.role, '')) in ('admin', 'owner', 'trainer', 'coach')
  );
$$;


-- ============================================================================
-- TEIL 1: ERNÄHRUNG v2 (YAZIO-NIVEAU + FAMILIENTOPF + BARCODE-CACHE)
-- ============================================================================

-- 1.1 Globaler Lebensmittel- & Barcode-Katalog (3-Stufen-Cache)
create table if not exists public.food_catalog (
  id                uuid primary key default gen_random_uuid(),
  ean               text unique,
  name              text not null,
  brand             text not null default '',
  category          text not null default 'Sonstiges',
  base_unit         text not null default 'g' check (base_unit in ('g', 'ml')),
  kcal_100          numeric(6,1) not null check (kcal_100 >= 0 and kcal_100 <= 950),
  prot_100          numeric(5,1) not null default 0 check (prot_100 >= 0 and prot_100 <= 100),
  carbs_100         numeric(5,1) not null default 0 check (carbs_100 >= 0 and carbs_100 <= 100),
  sugar_100         numeric(5,1) default null check (sugar_100 is null or (sugar_100 >= 0 and sugar_100 <= 100)),
  fat_100           numeric(5,1) not null default 0 check (fat_100 >= 0 and fat_100 <= 100),
  sat_fat_100       numeric(5,1) default null check (sat_fat_100 is null or (sat_fat_100 >= 0 and sat_fat_100 <= 100)),
  fiber_100         numeric(5,1) default null check (fiber_100 is null or (fiber_100 >= 0 and fiber_100 <= 100)),
  salt_100          numeric(5,2) default null check (salt_100 is null or (salt_100 >= 0 and salt_100 <= 100)),
  servings          jsonb not null default '[]'::jsonb,
  source            text not null default 'bls_curated'
                    check (source in ('bls_curated', 'off_cached', 'ai_label_scan', 'user_verified')),
  verified_score    smallint not null default 1 check (verified_score between 0 and 100),
  usage_count       integer not null default 1,
  created_by        uuid references auth.users(id) on delete set null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  constraint food_catalog_macro_sum_check check ((prot_100 + carbs_100 + fat_100) <= 105.0)
);

create index if not exists idx_food_catalog_ean on public.food_catalog (ean) where ean is not null;
create unique index if not exists idx_food_catalog_basic_uniq
  on public.food_catalog (lower(name), lower(brand)) where ean is null;
create index if not exists idx_food_catalog_name_trgm
  on public.food_catalog using gin (lower(name || ' ' || brand) gin_trgm_ops);
create index if not exists idx_food_catalog_popularity
  on public.food_catalog (verified_score desc, usage_count desc);

drop trigger if exists trg_food_catalog_upd on public.food_catalog;
create trigger trg_food_catalog_upd before update on public.food_catalog
  for each row execute function public.remk_set_updated_at_v45();

alter table public.food_catalog enable row level security;

drop policy if exists "food_catalog_auth_select" on public.food_catalog;
create policy "food_catalog_auth_select" on public.food_catalog
  for select to authenticated using (true);

-- 1.2 Aktiver JSON-Ernährungsplan (Familientopf oder Solo, je Profil-Slot)
create table if not exists public.nutrition_plans (
  id                uuid primary key default gen_random_uuid(),
  household_id      uuid not null,
  owner_user_id     uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  is_shared_family  boolean not null default true,
  schema_version    text not null default 'v45.0',
  plan_json         jsonb not null,
  shopping_json     jsonb not null default '[]'::jsonb,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (household_id, owner_user_id, profile_slot)
);

create index if not exists idx_nutrition_plans_hh on public.nutrition_plans (household_id, is_shared_family);

drop trigger if exists trg_nutrition_plans_upd on public.nutrition_plans;
create trigger trg_nutrition_plans_upd before update on public.nutrition_plans
  for each row execute function public.remk_set_updated_at_v45();

alter table public.nutrition_plans enable row level security;

drop policy if exists "nutrition_plans_select" on public.nutrition_plans;
create policy "nutrition_plans_select" on public.nutrition_plans
  for select to authenticated
  using (
    owner_user_id = auth.uid()
    or (
      is_shared_family = true
      and exists (
        select 1 from public.household_members hm
        where hm.household_id = nutrition_plans.household_id
          and hm.user_id = auth.uid()
          and hm.role in ('admin', 'parent', 'child')
      )
    )
  );

drop policy if exists "nutrition_plans_own_write" on public.nutrition_plans;
create policy "nutrition_plans_own_write" on public.nutrition_plans
  for all to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());

-- 1.3 Tägliches Ernährungstagebuch (strikt privat je Nutzer & Datum)
create table if not exists public.nutrition_diary_days (
  user_id           uuid not null references auth.users(id) on delete cascade,
  day_date          date not null,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  diary_json        jsonb not null default '{}'::jsonb,
  eaten_kcal        integer not null default 0,
  eaten_prot        integer not null default 0,
  eaten_carbs       integer not null default 0,
  eaten_fat         integer not null default 0,
  target_kcal       integer not null default 0,
  water_ml          integer not null default 0,
  updated_at        timestamptz not null default now(),
  primary key (user_id, day_date, profile_slot)
);

create index if not exists idx_nutrition_diary_recent on public.nutrition_diary_days (user_id, day_date desc);

drop trigger if exists trg_nutrition_diary_upd on public.nutrition_diary_days;
create trigger trg_nutrition_diary_upd before update on public.nutrition_diary_days
  for each row execute function public.remk_set_updated_at_v45();

alter table public.nutrition_diary_days enable row level security;

drop policy if exists "nutrition_diary_own_all" on public.nutrition_diary_days;
create policy "nutrition_diary_own_all" on public.nutrition_diary_days
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 1.4 Zuletzt gegessen, Favoriten & eigene Mahlzeiten-Kombis (2-Tap Yazio-Tempo)
create table if not exists public.user_recent_foods (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  item_kind         text not null check (item_kind in ('food', 'recipe', 'combo')),
  ref_key           text not null,
  title             text not null,
  default_grams     numeric(7,1) not null default 100,
  default_serving   text not null default '100 g',
  snapshot_json     jsonb not null default '{}'::jsonb,
  is_favorite       boolean not null default false,
  use_count         integer not null default 1,
  last_used_at      timestamptz not null default now(),
  unique (user_id, item_kind, ref_key)
);

create index if not exists idx_user_recent_foods_sort
  on public.user_recent_foods (user_id, is_favorite desc, last_used_at desc);

alter table public.user_recent_foods enable row level security;

drop policy if exists "user_recent_foods_own_all" on public.user_recent_foods;
create policy "user_recent_foods_own_all" on public.user_recent_foods
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 1.5 Ernährungs-RPCs (Suche, validierter Barcode-Cache, Gestern kopieren)
create or replace function public.search_food_catalog(
  p_query text,
  p_limit integer default 25
)
returns table (
  id uuid,
  ean text,
  name text,
  brand text,
  category text,
  base_unit text,
  kcal_100 numeric,
  prot_100 numeric,
  carbs_100 numeric,
  fat_100 numeric,
  servings jsonb,
  source text,
  verified_score smallint,
  rank_score real
)
language sql
stable
security invoker
as $$
  with clean as (
    select
      trim(coalesce(p_query, '')) as q_raw,
      regexp_replace(coalesce(p_query, ''), '\D+', '', 'g') as q_digits
  )
  select
    f.id, f.ean, f.name, f.brand, f.category, f.base_unit,
    f.kcal_100, f.prot_100, f.carbs_100, f.fat_100,
    f.servings, f.source, f.verified_score,
    (
      case
        when length(c.q_digits) between 8 and 14 and f.ean = c.q_digits then 10.0
        when lower(f.name) = lower(c.q_raw) then 5.0
        when lower(f.name) like lower(c.q_raw) || '%' then 3.0
        else similarity(lower(f.name || ' ' || f.brand), lower(c.q_raw))
      end
      + (f.verified_score::real * 0.01)
      + least(f.usage_count::real * 0.001, 0.5)
    )::real as rank_score
  from public.food_catalog f, clean c
  where
    (length(c.q_digits) between 8 and 14 and f.ean = c.q_digits)
    or (
      length(c.q_raw) >= 2
      and (
        lower(f.name || ' ' || f.brand) % lower(c.q_raw)
        or lower(f.name || ' ' || f.brand) ilike '%' || c.q_raw || '%'
      )
    )
  order by rank_score desc, f.usage_count desc
  limit greatest(1, least(coalesce(p_limit, 25), 50));
$$;

create or replace function public.upsert_cached_barcode_food(
  p_ean text,
  p_name text,
  p_brand text default '',
  p_category text default 'Sonstiges',
  p_base_unit text default 'g',
  p_kcal_100 numeric default 0,
  p_prot_100 numeric default 0,
  p_carbs_100 numeric default 0,
  p_fat_100 numeric default 0,
  p_servings jsonb default '[]'::jsonb,
  p_source text default 'off_cached'
)
returns public.food_catalog
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ean text := regexp_replace(coalesce(p_ean, ''), '\D+', '', 'g');
  v_name text;
  v_brand text := trim(coalesce(p_brand, ''));
  v_calc_kcal numeric;
  v_score smallint;
  v_row public.food_catalog;
begin
  if v_uid is null then raise exception 'Nicht angemeldet'; end if;
  if length(v_ean) < 8 or length(v_ean) > 14 then
    raise exception 'Ungültige EAN (8-14 Ziffern erforderlich)';
  end if;

  v_name := trim(regexp_replace(regexp_replace(coalesce(p_name, ''), '\m\d{8,14}\M', ' ', 'g'), '\s+', ' ', 'g'));
  if length(v_name) < 2 then raise exception 'Produktname fehlt'; end if;

  if p_kcal_100 < 0 or p_kcal_100 > 950 or (p_prot_100 + p_carbs_100 + p_fat_100) > 105 then
    raise exception 'Unplausible Nährwerte pro 100 g/ml';
  end if;
  v_calc_kcal := (p_prot_100 * 4.0) + (p_carbs_100 * 4.0) + (p_fat_100 * 9.0);
  if v_calc_kcal > 40 and abs(p_kcal_100 - v_calc_kcal) > greatest(120, v_calc_kcal * 0.45) then
    raise exception 'Kalorien weichen unplausibel stark von den Makros ab';
  end if;

  v_score := case
    when p_source = 'ai_label_scan' then 65
    when p_source = 'user_verified' then 50
    else 35
  end;

  insert into public.food_catalog (
    ean, name, brand, category, base_unit,
    kcal_100, prot_100, carbs_100, fat_100,
    servings, source, verified_score, usage_count, created_by
  )
  values (
    v_ean, v_name, v_brand, coalesce(nullif(trim(p_category), ''), 'Sonstiges'),
    case when p_base_unit = 'ml' then 'ml' else 'g' end,
    round(p_kcal_100, 1), round(p_prot_100, 1), round(p_carbs_100, 1), round(p_fat_100, 1),
    coalesce(p_servings, '[]'::jsonb),
    case when p_source in ('off_cached', 'ai_label_scan', 'user_verified') then p_source else 'off_cached' end,
    v_score, 1, v_uid
  )
  on conflict (ean) do update set
    usage_count = public.food_catalog.usage_count + 1,
    name = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.name else public.food_catalog.name end,
    brand = case when excluded.verified_score >= public.food_catalog.verified_score and excluded.brand <> '' then excluded.brand else public.food_catalog.brand end,
    kcal_100 = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.kcal_100 else public.food_catalog.kcal_100 end,
    prot_100 = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.prot_100 else public.food_catalog.prot_100 end,
    carbs_100 = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.carbs_100 else public.food_catalog.carbs_100 end,
    fat_100 = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.fat_100 else public.food_catalog.fat_100 end,
    servings = case when jsonb_array_length(excluded.servings) > jsonb_array_length(public.food_catalog.servings) then excluded.servings else public.food_catalog.servings end,
    source = case when excluded.verified_score >= public.food_catalog.verified_score then excluded.source else public.food_catalog.source end,
    verified_score = greatest(public.food_catalog.verified_score, excluded.verified_score),
    updated_at = now()
  returning * into v_row;

  return v_row;
end;
$$;

create or replace function public.copy_nutrition_day(
  p_from_date date,
  p_to_date date,
  p_profile_slot text default 'p1'
)
returns public.nutrition_diary_days
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_src public.nutrition_diary_days;
  v_out public.nutrition_diary_days;
begin
  if v_uid is null then raise exception 'Nicht angemeldet'; end if;

  select * into v_src
  from public.nutrition_diary_days
  where user_id = v_uid and day_date = p_from_date and profile_slot = p_profile_slot;

  if not found then
    raise exception 'Kein Tagebucheintrag für % gefunden', p_from_date;
  end if;

  insert into public.nutrition_diary_days (
    user_id, day_date, profile_slot, diary_json,
    eaten_kcal, eaten_prot, eaten_carbs, eaten_fat, target_kcal, water_ml, updated_at
  )
  values (
    v_uid, p_to_date, p_profile_slot,
    jsonb_set(v_src.diary_json, '{date}', to_jsonb(p_to_date::text), true),
    v_src.eaten_kcal, v_src.eaten_prot, v_src.eaten_carbs, v_src.eaten_fat, v_src.target_kcal, 0, now()
  )
  on conflict (user_id, day_date, profile_slot) do update set
    diary_json = excluded.diary_json,
    eaten_kcal = excluded.eaten_kcal,
    eaten_prot = excluded.eaten_prot,
    eaten_carbs = excluded.eaten_carbs,
    eaten_fat = excluded.eaten_fat,
    target_kcal = excluded.target_kcal,
    updated_at = now()
  returning * into v_out;

  return v_out;
end;
$$;


-- ============================================================================
-- TEIL 2: KRAFTTRAINING v2 (JSON-MESOZYKLUS, WORKOUT-SESSIONS & 1RM-HISTORIE)
-- ============================================================================

-- 2.1 Aktiver JSON-Trainingsplan (ersetzt HTML-Snapshot remk_cat_snap_training)
create table if not exists public.training_plans (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  title             text not null default 'RE:MK Trainingsplan',
  goal              text not null default 'hypertrophie',
  split_type        text not null default 'custom',
  meso_weeks        smallint not null default 8 check (meso_weeks between 1 and 16),
  active_week       smallint not null default 1 check (active_week between 1 and 16),
  deload_mode       text not null default 'auto',
  weak_points       jsonb not null default '[]'::jsonb,
  plan_json         jsonb not null,
  is_active         boolean not null default true,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, profile_slot)
);

drop trigger if exists trg_training_plans_upd on public.training_plans;
create trigger trg_training_plans_upd before update on public.training_plans
  for each row execute function public.remk_set_updated_at_v45();

alter table public.training_plans enable row level security;

drop policy if exists "training_plans_own_all" on public.training_plans;
create policy "training_plans_own_all" on public.training_plans
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 2.2 Einzelne absolvierte oder laufende Trainingseinheiten (Handy, Web & Wear OS Watch)
create table if not exists public.workout_sessions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  plan_id           uuid references public.training_plans(id) on delete set null,
  client_session_id text not null,
  session_date      date not null default current_date,
  week_num          smallint not null default 1,
  day_index         smallint not null default 0,
  day_title         text not null default 'Training',
  duration_min      integer not null default 0 check (duration_min >= 0 and duration_min <= 600),
  total_sets        integer not null default 0 check (total_sets >= 0),
  total_volume_kg   numeric(10,1) not null default 0 check (total_volume_kg >= 0),
  srpe              smallint default null check (srpe is null or (srpe between 1 and 10)),
  readiness_mode    text not null default 'normal',
  source            text not null default 'app' check (source in ('app', 'watch', 'web', 'import')),
  notes             text not null default '',
  session_json      jsonb not null default '{}'::jsonb,
  completed_at      timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, client_session_id)
);

create index if not exists idx_workout_sessions_user_date
  on public.workout_sessions (user_id, profile_slot, session_date desc);

drop trigger if exists trg_workout_sessions_upd on public.workout_sessions;
create trigger trg_workout_sessions_upd before update on public.workout_sessions
  for each row execute function public.remk_set_updated_at_v45();

alter table public.workout_sessions enable row level security;

drop policy if exists "workout_sessions_own_all" on public.workout_sessions;
create policy "workout_sessions_own_all" on public.workout_sessions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 2.3 Übungs- & 1RM-Historie (für schnelle PR-Kurven, Plateau-Erkennung & Volumen-Analyse)
create table if not exists public.exercise_logs (
  id                uuid primary key default gen_random_uuid(),
  session_id        uuid not null references public.workout_sessions(id) on delete cascade,
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  session_date      date not null default current_date,
  exercise_key      text not null,
  exercise_name     text not null,
  muscle_group      text not null default '',
  studio_id         text not null default 'default',
  sets_done         smallint not null default 0 check (sets_done >= 0),
  top_weight_kg     numeric(6,2) not null default 0 check (top_weight_kg >= 0),
  top_reps          smallint not null default 0 check (top_reps >= 0),
  avg_rir           numeric(3,1) default null check (avg_rir is null or (avg_rir >= 0 and avg_rir <= 6)),
  est_1rm_kg        numeric(6,2) not null default 0 check (est_1rm_kg >= 0),
  volume_kg         numeric(9,1) not null default 0 check (volume_kg >= 0),
  sets_json         jsonb not null default '[]'::jsonb,
  created_at        timestamptz not null default now()
);

create index if not exists idx_exercise_logs_curve
  on public.exercise_logs (user_id, profile_slot, exercise_key, session_date desc);
create index if not exists idx_exercise_logs_session
  on public.exercise_logs (session_id);

alter table public.exercise_logs enable row level security;

drop policy if exists "exercise_logs_own_all" on public.exercise_logs;
create policy "exercise_logs_own_all" on public.exercise_logs
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 2.4 Trainings-RPCs: Atomares Session-Speichern & blitzschnelle 1RM-Verlaufskurve
create or replace function public.log_workout_session_v2(
  p_client_session_id text,
  p_session_date date,
  p_day_title text,
  p_profile_slot text default 'p1',
  p_plan_id uuid default null,
  p_week_num smallint default 1,
  p_day_index smallint default 0,
  p_duration_min integer default 0,
  p_srpe smallint default null,
  p_source text default 'app',
  p_notes text default '',
  p_session_json jsonb default '{}'::jsonb,
  p_exercises jsonb default '[]'::jsonb
)
returns public.workout_sessions
language plpgsql
security invoker
as $$
declare
  v_uid uuid := auth.uid();
  v_sess public.workout_sessions;
  v_ex jsonb;
  v_tot_sets integer := 0;
  v_tot_vol numeric(10,1) := 0;
  v_w numeric;
  v_r integer;
  v_e1rm numeric;
begin
  if v_uid is null then raise exception 'Nicht angemeldet'; end if;

  for v_ex in select * from jsonb_array_elements(coalesce(p_exercises, '[]'::jsonb)) loop
    v_tot_sets := v_tot_sets + greatest(0, coalesce((v_ex->>'sets_done')::integer, 0));
    v_tot_vol  := v_tot_vol  + greatest(0, coalesce((v_ex->>'volume_kg')::numeric, 0));
  end loop;

  insert into public.workout_sessions (
    user_id, profile_slot, plan_id, client_session_id, session_date,
    week_num, day_index, day_title, duration_min, total_sets, total_volume_kg,
    srpe, source, notes, session_json, completed_at
  )
  values (
    v_uid, coalesce(nullif(p_profile_slot, ''), 'p1'), p_plan_id,
    coalesce(nullif(trim(p_client_session_id), ''), gen_random_uuid()::text),
    coalesce(p_session_date, current_date),
    coalesce(p_week_num, 1), coalesce(p_day_index, 0),
    coalesce(nullif(trim(p_day_title), ''), 'Training'),
    greatest(0, coalesce(p_duration_min, 0)), v_tot_sets, v_tot_vol,
    p_srpe, case when p_source in ('app','watch','web','import') then p_source else 'app' end,
    coalesce(p_notes, ''), coalesce(p_session_json, '{}'::jsonb), now()
  )
  on conflict (user_id, client_session_id) do update set
    session_date = excluded.session_date,
    week_num = excluded.week_num,
    day_index = excluded.day_index,
    day_title = excluded.day_title,
    duration_min = excluded.duration_min,
    total_sets = excluded.total_sets,
    total_volume_kg = excluded.total_volume_kg,
    srpe = excluded.srpe,
    source = excluded.source,
    notes = excluded.notes,
    session_json = excluded.session_json,
    completed_at = now(),
    updated_at = now()
  returning * into v_sess;

  delete from public.exercise_logs where session_id = v_sess.id and user_id = v_uid;

  for v_ex in select * from jsonb_array_elements(coalesce(p_exercises, '[]'::jsonb)) loop
    v_w := greatest(0, coalesce((v_ex->>'top_weight_kg')::numeric, 0));
    v_r := greatest(0, coalesce((v_ex->>'top_reps')::integer, 0));
    -- Epley-Formel für e1RM (falls vom Client nicht bereits übergeben)
    v_e1rm := coalesce(
      nullif((v_ex->>'est_1rm_kg')::numeric, 0),
      case when v_w > 0 and v_r > 0 then round(v_w * (1.0 + least(v_r, 20) / 30.0), 1) else 0 end
    );
    insert into public.exercise_logs (
      session_id, user_id, profile_slot, session_date,
      exercise_key, exercise_name, muscle_group, studio_id,
      sets_done, top_weight_kg, top_reps, avg_rir, est_1rm_kg, volume_kg, sets_json
    )
    values (
      v_sess.id, v_uid, v_sess.profile_slot, v_sess.session_date,
      lower(trim(coalesce(v_ex->>'exercise_key', v_ex->>'exercise_name', 'unknown'))),
      trim(coalesce(v_ex->>'exercise_name', 'Übung')),
      trim(coalesce(v_ex->>'muscle_group', '')),
      trim(coalesce(v_ex->>'studio_id', 'default')),
      greatest(0, coalesce((v_ex->>'sets_done')::smallint, 0)),
      v_w, v_r,
      case when v_ex ? 'avg_rir' and (v_ex->>'avg_rir') <> '' then (v_ex->>'avg_rir')::numeric else null end,
      v_e1rm,
      greatest(0, coalesce((v_ex->>'volume_kg')::numeric, 0)),
      coalesce(v_ex->'sets', '[]'::jsonb)
    );
  end loop;

  return v_sess;
end;
$$;

create or replace function public.get_exercise_pr_history(
  p_exercise_key text,
  p_profile_slot text default 'p1',
  p_limit integer default 30
)
returns table (
  session_date date,
  top_weight_kg numeric,
  top_reps smallint,
  est_1rm_kg numeric,
  volume_kg numeric,
  avg_rir numeric
)
language sql
stable
security invoker
as $$
  select
    el.session_date, el.top_weight_kg, el.top_reps,
    el.est_1rm_kg, el.volume_kg, el.avg_rir
  from public.exercise_logs el
  where el.user_id = auth.uid()
    and el.profile_slot = coalesce(nullif(p_profile_slot, ''), 'p1')
    and el.exercise_key = lower(trim(coalesce(p_exercise_key, '')))
  order by el.session_date desc
  limit greatest(1, least(coalesce(p_limit, 30), 120));
$$;


-- ============================================================================
-- TEIL 3: VEREIN / TSV v2 (1-KLICK-KADER-PUSH & TRAINER-BELASTUNGS-RÜCKKANAL)
-- ============================================================================

-- 3.1 Mannschafts- & Athletik-Pläne (gebunden an B2B license_pools)
create table if not exists public.team_plans (
  id                uuid primary key default gen_random_uuid(),
  pool_id           uuid not null references public.license_pools(id) on delete cascade,
  created_by        uuid references auth.users(id) on delete set null,
  title             text not null,
  sport_type        text not null default 'Fußball',
  age_group         text not null default 'Erwachsene',
  matchday_tag      text not null default 'MD-2'
                    check (matchday_tag in ('MD-4','MD-3','MD-2','MD-1','MD','MD+1','MD+2','OFF','CAMP')),
  valid_from        date not null default current_date,
  valid_until       date,
  is_published      boolean not null default true,
  is_pinned         boolean not null default false,
  plan_json         jsonb not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_team_plans_pool on public.team_plans (pool_id, is_published, is_pinned desc, valid_from desc);

drop trigger if exists trg_team_plans_upd on public.team_plans;
create trigger trg_team_plans_upd before update on public.team_plans
  for each row execute function public.remk_set_updated_at_v45();

alter table public.team_plans enable row level security;

-- Alle Kader-Spieler im Pool sehen veröffentlichte Pläne; Trainer sehen auch Entwürfe
drop policy if exists "team_plans_member_select" on public.team_plans;
create policy "team_plans_member_select" on public.team_plans
  for select to authenticated
  using (
    public.remk_is_club_trainer_v45(pool_id)
    or (is_published = true and public.remk_is_club_member_v45(pool_id))
  );

-- Nur Club-Besitzer & Trainer dürfen Kader-Pläne anlegen/ändern/löschen
drop policy if exists "team_plans_trainer_write" on public.team_plans;
create policy "team_plans_trainer_write" on public.team_plans
  for all to authenticated
  using (public.remk_is_club_trainer_v45(pool_id))
  with check (public.remk_is_club_trainer_v45(pool_id));

-- 3.2 Spieler-Rückmeldungen (Abschluss, Dauer, sRPE 1-10, Müdigkeit 1-5)
create table if not exists public.team_plan_completions (
  id                uuid primary key default gen_random_uuid(),
  team_plan_id      uuid not null references public.team_plans(id) on delete cascade,
  pool_id           uuid not null references public.license_pools(id) on delete cascade,
  user_id           uuid not null references auth.users(id) on delete cascade,
  completed_date    date not null default current_date,
  duration_min      integer not null default 30 check (duration_min >= 1 and duration_min <= 300),
  srpe              smallint not null check (srpe between 1 and 10),
  fatigue_score     smallint default null check (fatigue_score is null or (fatigue_score between 1 and 5)),
  has_pain_flag     boolean not null default false,
  player_note       text not null default '',
  completed_at      timestamptz not null default now(),
  unique (team_plan_id, user_id, completed_date)
);

create index if not exists idx_team_completions_pool_date
  on public.team_plan_completions (pool_id, completed_date desc);

alter table public.team_plan_completions enable row level security;

-- Spieler sieht eigene Rückmeldungen; Trainer sieht alle seines Pools
drop policy if exists "team_completions_select" on public.team_plan_completions;
create policy "team_completions_select" on public.team_plan_completions
  for select to authenticated
  using (
    user_id = auth.uid()
    or public.remk_is_club_trainer_v45(pool_id)
  );

-- Spieler darf nur für sich selbst & nur in seinem eigenen Pool melden
drop policy if exists "team_completions_player_write" on public.team_plan_completions;
create policy "team_completions_player_write" on public.team_plan_completions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and public.remk_is_club_member_v45(pool_id));

-- 3.3 Trainer-Übersichts-RPC: Kader-Beteiligung, Ø sRPE & Schmerz-Warnungen vor dem Spieltag
create or replace function public.get_team_load_summary(
  p_pool_id uuid,
  p_days integer default 7
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_res jsonb;
begin
  if not public.remk_is_club_trainer_v45(p_pool_id) then
    raise exception 'Nur für Trainer und Vereins-Admins verfügbar';
  end if;

  select jsonb_build_object(
    'pool_id', p_pool_id,
    'days', greatest(1, least(coalesce(p_days, 7), 60)),
    'squad_size', (select count(*) from public.club_pool_members where pool_id = p_pool_id),
    'completions_count', count(*),
    'active_players', count(distinct user_id),
    'avg_srpe', coalesce(round(avg(srpe), 1), 0),
    'avg_session_load', coalesce(round(avg(srpe * duration_min), 0), 0),
    'pain_flags', count(*) filter (where has_pain_flag = true)
  )
  into v_res
  from public.team_plan_completions
  where pool_id = p_pool_id
    and completed_date >= current_date - greatest(1, least(coalesce(p_days, 7), 60));

  return v_res;
end;
$$;


-- ============================================================================
-- TEIL 4: YOGA, MOBILITY & GRUPPEN-KURSE v2 (JSON-FLOWS & KURS-BIBLIOTHEK)
-- ============================================================================

-- 4.1 Stabile JSON-Mobility- & Yoga-Pläne (ersetzt fehleranfällige Legacy-HTML-Wraps)
create table if not exists public.mobility_plans (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  title             text not null default 'Mobility & Sports-Yoga Plan',
  focus_mode        text not null default 'sync_kraft',
  body_focus        text not null default 'fullbody',
  duration_min      smallint not null default 20 check (duration_min between 5 and 90),
  plan_json         jsonb not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, profile_slot)
);

drop trigger if exists trg_mobility_plans_upd on public.mobility_plans;
create trigger trg_mobility_plans_upd before update on public.mobility_plans
  for each row execute function public.remk_set_updated_at_v45();

alter table public.mobility_plans enable row level security;

drop policy if exists "mobility_plans_own_all" on public.mobility_plans;
create policy "mobility_plans_own_all" on public.mobility_plans
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 4.2 Absolvierte Mobility-/Yoga-Flows (koppelt Regeneration an Kraft-Historie)
create table if not exists public.mobility_completions (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_slot      text not null default 'p1' check (profile_slot in ('p1', 'p2')),
  mobility_plan_id  uuid references public.mobility_plans(id) on delete set null,
  completed_date    date not null default current_date,
  flow_index        smallint not null default 0,
  flow_title        text not null default 'Mobility-Flow',
  target_zones      jsonb not null default '[]'::jsonb,
  duration_min      smallint not null default 15,
  feel_score        smallint default null check (feel_score is null or (feel_score between 1 and 5)),
  completed_at      timestamptz not null default now()
);

create index if not exists idx_mobility_completions_user_date
  on public.mobility_completions (user_id, profile_slot, completed_date desc);

alter table public.mobility_completions enable row level security;

drop policy if exists "mobility_completions_own_all" on public.mobility_completions;
create policy "mobility_completions_own_all" on public.mobility_completions
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 4.3 Gruppen-Kurs-Bibliothek (Zirkel, Tabata, Rückenfit, Kinder-Motorik — privat oder im Verein teilbar)
create table if not exists public.group_courses (
  id                uuid primary key default gen_random_uuid(),
  owner_user_id     uuid not null references auth.users(id) on delete cascade,
  pool_id           uuid references public.license_pools(id) on delete set null,
  title             text not null,
  course_type       text not null default 'zirkel',
  age_group         text not null default 'all',
  duration_min      smallint not null default 45 check (duration_min between 10 and 180),
  timer_config_json jsonb not null default '{}'::jsonb,
  stations_json     jsonb not null default '[]'::jsonb,
  is_shared_in_pool boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

create index if not exists idx_group_courses_owner on public.group_courses (owner_user_id, updated_at desc);
create index if not exists idx_group_courses_pool on public.group_courses (pool_id) where is_shared_in_pool = true;

drop trigger if exists trg_group_courses_upd on public.group_courses;
create trigger trg_group_courses_upd before update on public.group_courses
  for each row execute function public.remk_set_updated_at_v45();

alter table public.group_courses enable row level security;

drop policy if exists "group_courses_select" on public.group_courses;
create policy "group_courses_select" on public.group_courses
  for select to authenticated
  using (
    owner_user_id = auth.uid()
    or (is_shared_in_pool = true and pool_id is not null and public.remk_is_club_trainer_v45(pool_id))
  );

drop policy if exists "group_courses_own_write" on public.group_courses;
create policy "group_courses_own_write" on public.group_courses
  for all to authenticated
  using (owner_user_id = auth.uid())
  with check (owner_user_id = auth.uid());


-- ============================================================================
-- TEIL 5: KI-NUTZUNGSLOG (FÜR photo-scan.ts MONATSLIMIT & VOICE-QUOTA)
-- ============================================================================
create table if not exists public.ai_usage_logs (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  feature           text not null check (feature in ('photo_scan', 'voice_command', 'study_ai')),
  meta              jsonb not null default '{}'::jsonb,
  created_at        timestamptz not null default now()
);

create index if not exists idx_ai_usage_logs_quota
  on public.ai_usage_logs (user_id, feature, created_at desc);

alter table public.ai_usage_logs enable row level security;

drop policy if exists "ai_usage_logs_own_select" on public.ai_usage_logs;
create policy "ai_usage_logs_own_select" on public.ai_usage_logs
  for select to authenticated using (user_id = auth.uid());


-- ============================================================================
-- TEIL 6: KURATIERTER DACH-BASIS-SEED (30 ALLTAGSLEBENSMITTEL MIT PORTIONEN)
-- ============================================================================
insert into public.food_catalog (
  ean, name, brand, category, base_unit,
  kcal_100, prot_100, carbs_100, fat_100, servings, source, verified_score
)
values
  (null, 'Hühnerei (Größe M)', 'Basis', 'Eier & Milch', 'g', 143, 12.6, 0.7, 9.5, '[{"label":"1 Stück (M)","grams":60},{"label":"2 Stück (M)","grams":120},{"label":"3 Stück (M)","grams":180}]'::jsonb, 'bls_curated', 95),
  (null, 'Haferflocken (zart / kernig)', 'Basis', 'Getreide', 'g', 372, 13.5, 58.7, 7.0, '[{"label":"1 EL","grams":10},{"label":"1 Portion","grams":60},{"label":"1 Tasse","grams":100}]'::jsonb, 'bls_curated', 95),
  (null, 'Skyr Natur', 'Basis', 'Milchprodukte', 'g', 63, 11.0, 4.0, 0.2, '[{"label":"1 EL gehäuft","grams":25},{"label":"1/2 Becher","grams":225},{"label":"1 Becher","grams":450}]'::jsonb, 'bls_curated', 95),
  (null, 'Magerquark (0,2 % Fett)', 'Basis', 'Milchprodukte', 'g', 68, 12.0, 4.1, 0.2, '[{"label":"1 EL gehäuft","grams":25},{"label":"1/2 Packung","grams":250},{"label":"1 Packung","grams":500}]'::jsonb, 'bls_curated', 95),
  (null, 'Körniger Frischkäse (Hüttenkäse)', 'Basis', 'Milchprodukte', 'g', 98, 13.0, 2.5, 4.0, '[{"label":"1/2 Becher","grams":100},{"label":"1 Becher","grams":200}]'::jsonb, 'bls_curated', 95),
  (null, 'Vollmilch (3,5 % Fett)', 'Basis', 'Milchprodukte', 'ml', 64, 3.3, 4.8, 3.5, '[{"label":"1 Schuss","grams":50},{"label":"1 Glas","grams":200},{"label":"1 Tasse","grams":250}]'::jsonb, 'bls_curated', 95),
  (null, 'Fettarme Milch (1,5 % Fett)', 'Basis', 'Milchprodukte', 'ml', 47, 3.4, 4.9, 1.5, '[{"label":"1 Schuss","grams":50},{"label":"1 Glas","grams":200},{"label":"1 Tasse","grams":250}]'::jsonb, 'bls_curated', 95),
  (null, 'Whey Protein (Konzentrat / Isolat)', 'Basis', 'Supplemente', 'g', 385, 78.0, 6.0, 5.0, '[{"label":"1 Scoop","grams":30},{"label":"1,5 Scoops","grams":45}]'::jsonb, 'bls_curated', 95),
  (null, 'Vollkornbrot / Roggenmischbrot', 'Basis', 'Brot & Gebäck', 'g', 218, 7.2, 41.0, 1.3, '[{"label":"1 Scheibe dünn","grams":45},{"label":"1 Scheibe normal","grams":60}]'::jsonb, 'bls_curated', 95),
  (null, 'Weizenbrötchen / Semmel', 'Basis', 'Brot & Gebäck', 'g', 265, 8.5, 52.0, 2.0, '[{"label":"1 Brötchen","grams":60}]'::jsonb, 'bls_curated', 95),
  (null, 'Hähnchenbrustfilet (roh)', 'Basis', 'Fleisch & Fisch', 'g', 110, 23.0, 0.0, 1.5, '[{"label":"1 kleines Filet","grams":150},{"label":"1 großes Filet","grams":200}]'::jsonb, 'bls_curated', 95),
  (null, 'Putenbrustfilet (roh)', 'Basis', 'Fleisch & Fisch', 'g', 107, 24.0, 0.0, 1.0, '[{"label":"1 Portion","grams":150},{"label":"1 großes Stück","grams":200}]'::jsonb, 'bls_curated', 95),
  (null, 'Rinderhackfleisch (mager / Tatar)', 'Basis', 'Fleisch & Fisch', 'g', 135, 21.0, 0.0, 5.5, '[{"label":"1 Portion","grams":150},{"label":"1/2 Packung","grams":250}]'::jsonb, 'bls_curated', 95),
  (null, 'Lachsfilet (roh)', 'Basis', 'Fleisch & Fisch', 'g', 208, 20.0, 0.0, 13.6, '[{"label":"1 Filet","grams":125},{"label":"1 großes Filet","grams":180}]'::jsonb, 'bls_curated', 95),
  (null, 'Thunfisch im eigenen Saft (abgetropft)', 'Basis', 'Fleisch & Fisch', 'g', 110, 25.5, 0.0, 0.8, '[{"label":"1 Dose (abgetr.)","grams":150}]'::jsonb, 'bls_curated', 95),
  (null, 'Tofu Natur', 'Basis', 'Vegetarisch', 'g', 128, 13.5, 1.5, 7.5, '[{"label":"1/2 Block","grams":100},{"label":"1 Block","grams":200}]'::jsonb, 'bls_curated', 95),
  (null, 'Basmatireis (roh)', 'Basis', 'Getreide', 'g', 350, 7.5, 78.0, 0.6, '[{"label":"1 kleine Portion","grams":60},{"label":"1 Portion","grams":80},{"label":"1 Tasse","grams":100}]'::jsonb, 'bls_curated', 95),
  (null, 'Nudeln / Pasta (Hartweizen, roh)', 'Basis', 'Getreide', 'g', 355, 12.5, 71.0, 1.5, '[{"label":"1 Portion","grams":80},{"label":"1 große Portion","grams":120}]'::jsonb, 'bls_curated', 95),
  (null, 'Kartoffeln (roh, festkochend)', 'Basis', 'Gemüse', 'g', 73, 2.0, 15.0, 0.1, '[{"label":"1 mittelgroße","grams":90},{"label":"1 Portion","grams":250}]'::jsonb, 'bls_curated', 95),
  (null, 'Süßkartoffel (roh)', 'Basis', 'Gemüse', 'g', 86, 1.6, 20.0, 0.1, '[{"label":"1 Stück mittel","grams":200}]'::jsonb, 'bls_curated', 95),
  (null, 'Banane (geschält)', 'Basis', 'Obst', 'g', 89, 1.1, 20.0, 0.3, '[{"label":"1 kleine","grams":100},{"label":"1 mittlere","grams":120}]'::jsonb, 'bls_curated', 95),
  (null, 'Apfel (frisch)', 'Basis', 'Obst', 'g', 52, 0.3, 11.4, 0.2, '[{"label":"1 mittelgroßer","grams":150}]'::jsonb, 'bls_curated', 95),
  (null, 'Beerenmix (TK oder frisch)', 'Basis', 'Obst', 'g', 45, 1.0, 8.0, 0.4, '[{"label":"1 Handvoll","grams":60},{"label":"1 Portion","grams":100}]'::jsonb, 'bls_curated', 95),
  (null, 'Brokkoli (frisch / TK)', 'Basis', 'Gemüse', 'g', 34, 2.8, 4.0, 0.4, '[{"label":"1 Portion","grams":150},{"label":"1/2 Kopf","grams":250}]'::jsonb, 'bls_curated', 95),
  (null, 'Blattspinat (frisch / TK)', 'Basis', 'Gemüse', 'g', 23, 2.9, 1.4, 0.4, '[{"label":"1 Handvoll","grams":40},{"label":"1 Portion","grams":150}]'::jsonb, 'bls_curated', 95),
  (null, 'Avocado (ohne Kern/Schale)', 'Basis', 'Fette & Öle', 'g', 160, 2.0, 1.8, 15.0, '[{"label":"1/2 Stück","grams":75},{"label":"1 Stück","grams":150}]'::jsonb, 'bls_curated', 95),
  (null, 'Olivenöl (nativ extra)', 'Basis', 'Fette & Öle', 'ml', 828, 0.0, 0.0, 92.0, '[{"label":"1 TL","grams":5},{"label":"1 EL","grams":10}]'::jsonb, 'bls_curated', 95),
  (null, 'Butter', 'Basis', 'Fette & Öle', 'g', 741, 0.7, 0.6, 82.0, '[{"label":"1 TL","grams":5},{"label":"1 EL","grams":10}]'::jsonb, 'bls_curated', 95),
  (null, 'Mandeln / Walnüsse (natur)', 'Basis', 'Nüsse & Samen', 'g', 610, 21.0, 6.0, 54.0, '[{"label":"1 EL","grams":12},{"label":"1 kleine Hand","grams":25}]'::jsonb, 'bls_curated', 95),
  (null, 'Gouda / Schnittkäse (45 % F.i.Tr.)', 'Basis', 'Milchprodukte', 'g', 356, 25.0, 0.1, 28.0, '[{"label":"1 Scheibe","grams":30}]'::jsonb, 'bls_curated', 95)
on conflict do nothing;

-- ============================================================================
-- RE:MK Study v45.1 — SUPABASE SQL-ERGÄNZUNG (EU Frankfurt)
-- Ergänzt die 2 Tabellen für echten Geräte-Sync von eigenen Kursen & FSRS-Lernständen:
--   1. public.study_courses   (eigene Kurse & Zusatzfragen, 18+ OTL isoliert)
--   2. public.study_progress  (FSRS-Kartenstände, XP, Streak & Tages-Log)
-- Hinweis: study_decks_inbox, study_telemetry & ai_usage_logs existieren bereits!
-- 100 % idempotent — direkt im Supabase SQL-Editor einfügen und auf "Run" klicken.
-- ============================================================================

create or replace function public.remk_set_updated_at_v45()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 7.1 Eigene Study-Kurse (strikt privat je Nutzer & Profil-ID, 18+ OTL markierbar)
create table if not exists public.study_courses (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_id        text not null default 'default',
  course_id         text not null,
  title             text not null,
  subtitle          text not null default '',
  is_adult_only     boolean not null default false,
  course_json       jsonb not null,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now(),
  unique (user_id, profile_id, course_id)
);

create index if not exists idx_study_courses_user_prof
  on public.study_courses (user_id, profile_id, updated_at desc);

drop trigger if exists trg_study_courses_upd on public.study_courses;
create trigger trg_study_courses_upd before update on public.study_courses
  for each row execute function public.remk_set_updated_at_v45();

alter table public.study_courses enable row level security;

drop policy if exists "study_courses_own_all" on public.study_courses;
create policy "study_courses_own_all" on public.study_courses
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- 7.2 FSRS-Lernstände, Zusatzfragen, XP, Streak & Tages-Log (strikt privat)
create table if not exists public.study_progress (
  user_id           uuid not null references auth.users(id) on delete cascade,
  profile_id        text not null default 'default',
  course_id         text not null,
  xp                integer not null default 0,
  streak            integer not null default 0,
  progress_json     jsonb not null default '{}'::jsonb,
  daily_log_json    jsonb not null default '{}'::jsonb,
  updated_at        timestamptz not null default now(),
  primary key (user_id, profile_id, course_id)
);

create index if not exists idx_study_progress_user_prof
  on public.study_progress (user_id, profile_id, updated_at desc);

drop trigger if exists trg_study_progress_upd on public.study_progress;
create trigger trg_study_progress_upd before update on public.study_progress
  for each row execute function public.remk_set_updated_at_v45();

alter table public.study_progress enable row level security;

drop policy if exists "study_progress_own_all" on public.study_progress;
create policy "study_progress_own_all" on public.study_progress
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
