-- Home Expenses — Phase 2 Supabase Schema
-- Run this entire file in Supabase Dashboard → SQL Editor → New query → Run

-- 1. Tables -------------------------------------------------------------------

create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  currency text not null default '₹',
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

create table if not exists public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null,
  email text not null,
  color text not null default '#0ea5e9',
  role text not null check (role in ('admin', 'member')) default 'member',
  joined_at timestamptz not null default now(),
  unique (household_id, user_id)
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  email text not null,
  invited_by uuid not null references auth.users(id),
  status text not null check (status in ('pending', 'accepted', 'revoked')) default 'pending',
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  name text not null,
  icon text not null default 'receipt',
  color text not null default '#64748b',
  sort_order int not null default 0
);

create table if not exists public.subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households(id) on delete cascade,
  amount numeric(12, 2) not null check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  subcategory_id uuid references public.subcategories(id) on delete set null,
  member_id uuid references public.household_members(id) on delete set null,
  note text not null default '',
  spent_at date not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_household_members_household on public.household_members(household_id);
create index if not exists idx_household_members_user on public.household_members(user_id);
create index if not exists idx_invites_household on public.invites(household_id);
create index if not exists idx_invites_email_lower on public.invites(lower(email));
create index if not exists idx_categories_household on public.categories(household_id);
create index if not exists idx_subcategories_category on public.subcategories(category_id);
create index if not exists idx_expenses_household_spent_at on public.expenses(household_id, spent_at desc);

-- 2. Explicit API Grants ------------------------------------------------------
-- (Required because "Grant API access to new tables automatically" is off.)

grant usage on schema public to authenticated;
grant select, insert, update, delete on
  public.households,
  public.household_members,
  public.invites,
  public.categories,
  public.subcategories,
  public.expenses
to authenticated;

revoke all on
  public.households,
  public.household_members,
  public.invites,
  public.categories,
  public.subcategories,
  public.expenses
from anon;

-- 3. Enable Row Level Security ------------------------------------------------

alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.invites enable row level security;
alter table public.categories enable row level security;
alter table public.subcategories enable row level security;
alter table public.expenses enable row level security;

-- 4. Security Definer Helper Functions ----------------------------------------

create or replace function public.is_household_member(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.household_members
    where household_id = hid
      and user_id = auth.uid()
  );
$$;

create or replace function public.is_household_admin(hid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.household_members
    where household_id = hid
      and user_id = auth.uid()
      and role = 'admin'
  );
$$;

create or replace function public.category_household_id(cid uuid)
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select household_id
  from public.categories
  where id = cid;
$$;

grant execute on function public.is_household_member(uuid) to authenticated;
grant execute on function public.is_household_admin(uuid) to authenticated;
grant execute on function public.category_household_id(uuid) to authenticated;

-- 5. RLS Policies -------------------------------------------------------------

-- households
drop policy if exists "households_select_member" on public.households;
create policy "households_select_member" on public.households
  for select to authenticated
  using (public.is_household_member(id));

drop policy if exists "households_insert_auth" on public.households;
create policy "households_insert_auth" on public.households
  for insert to authenticated
  with check (created_by = auth.uid());

drop policy if exists "households_update_admin" on public.households;
create policy "households_update_admin" on public.households
  for update to authenticated
  using (public.is_household_admin(id))
  with check (public.is_household_admin(id));

drop policy if exists "households_delete_admin" on public.households;
create policy "households_delete_admin" on public.households
  for delete to authenticated
  using (public.is_household_admin(id));

-- household_members (inserts go through SECURITY DEFINER RPCs)
drop policy if exists "members_select_member" on public.household_members;
create policy "members_select_member" on public.household_members
  for select to authenticated
  using (public.is_household_member(household_id));

drop policy if exists "members_update_admin" on public.household_members;
create policy "members_update_admin" on public.household_members
  for update to authenticated
  using (public.is_household_admin(household_id))
  with check (public.is_household_admin(household_id));

drop policy if exists "members_delete_admin_or_self" on public.household_members;
create policy "members_delete_admin_or_self" on public.household_members
  for delete to authenticated
  using (public.is_household_admin(household_id) or user_id = auth.uid());

-- invites
drop policy if exists "invites_select_admin_or_invitee" on public.invites;
create policy "invites_select_admin_or_invitee" on public.invites
  for select to authenticated
  using (
    public.is_household_admin(household_id)
    or lower(email) = lower(coalesce(auth.jwt()->>'email', ''))
  );

drop policy if exists "invites_insert_admin" on public.invites;
create policy "invites_insert_admin" on public.invites
  for insert to authenticated
  with check (
    public.is_household_admin(household_id)
    and invited_by = auth.uid()
  );

drop policy if exists "invites_update_admin" on public.invites;
create policy "invites_update_admin" on public.invites
  for update to authenticated
  using (public.is_household_admin(household_id))
  with check (public.is_household_admin(household_id));

drop policy if exists "invites_delete_admin" on public.invites;
create policy "invites_delete_admin" on public.invites
  for delete to authenticated
  using (public.is_household_admin(household_id));

-- categories (any household member can manage)
drop policy if exists "categories_select_member" on public.categories;
create policy "categories_select_member" on public.categories
  for select to authenticated
  using (public.is_household_member(household_id));

drop policy if exists "categories_insert_member" on public.categories;
create policy "categories_insert_member" on public.categories
  for insert to authenticated
  with check (public.is_household_member(household_id));

drop policy if exists "categories_update_member" on public.categories;
create policy "categories_update_member" on public.categories
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "categories_delete_member" on public.categories;
create policy "categories_delete_member" on public.categories
  for delete to authenticated
  using (public.is_household_member(household_id));

-- subcategories (any household member can manage)
drop policy if exists "subcategories_select_member" on public.subcategories;
create policy "subcategories_select_member" on public.subcategories
  for select to authenticated
  using (public.is_household_member(public.category_household_id(category_id)));

drop policy if exists "subcategories_insert_member" on public.subcategories;
create policy "subcategories_insert_member" on public.subcategories
  for insert to authenticated
  with check (public.is_household_member(public.category_household_id(category_id)));

drop policy if exists "subcategories_update_member" on public.subcategories;
create policy "subcategories_update_member" on public.subcategories
  for update to authenticated
  using (public.is_household_member(public.category_household_id(category_id)))
  with check (public.is_household_member(public.category_household_id(category_id)));

drop policy if exists "subcategories_delete_member" on public.subcategories;
create policy "subcategories_delete_member" on public.subcategories
  for delete to authenticated
  using (public.is_household_member(public.category_household_id(category_id)));

-- expenses (any household member can manage)
drop policy if exists "expenses_select_member" on public.expenses;
create policy "expenses_select_member" on public.expenses
  for select to authenticated
  using (public.is_household_member(household_id));

drop policy if exists "expenses_insert_member" on public.expenses;
create policy "expenses_insert_member" on public.expenses
  for insert to authenticated
  with check (public.is_household_member(household_id));

drop policy if exists "expenses_update_member" on public.expenses;
create policy "expenses_update_member" on public.expenses
  for update to authenticated
  using (public.is_household_member(household_id))
  with check (public.is_household_member(household_id));

drop policy if exists "expenses_delete_member" on public.expenses;
create policy "expenses_delete_member" on public.expenses
  for delete to authenticated
  using (public.is_household_member(household_id));

-- 6. Last-Admin Guardrail Trigger ---------------------------------------------

create or replace function public.guard_last_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  other_admins int;
  household_exists boolean;
begin
  if tg_op = 'UPDATE' then
    if old.role = 'admin' and new.role <> 'admin' then
      select count(*) into other_admins
      from public.household_members
      where household_id = old.household_id
        and role = 'admin'
        and id <> old.id;
      if other_admins = 0 then
        raise exception 'Cannot demote the last remaining admin of a household.';
      end if;
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    -- Allow cascade deletion when the household itself is being deleted
    select exists (
      select 1 from public.households where id = old.household_id
    ) into household_exists;

    if household_exists and old.role = 'admin' then
      select count(*) into other_admins
      from public.household_members
      where household_id = old.household_id
        and role = 'admin'
        and id <> old.id;
      if other_admins = 0 then
        raise exception 'Cannot remove the last remaining admin of a household.';
      end if;
    end if;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_guard_last_admin on public.household_members;
create trigger trg_guard_last_admin
  before update or delete on public.household_members
  for each row
  execute function public.guard_last_admin();

-- 7. RPC Functions ------------------------------------------------------------

create or replace function public.create_household_with_defaults(
  p_name text,
  p_currency text default '₹'
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_name text;
  v_hid uuid;
  v_cat_id uuid;
begin
  if v_uid is null then
    raise exception 'Not authenticated';
  end if;

  if coalesce(trim(p_name), '') = '' then
    raise exception 'Household name is required';
  end if;

  select
    coalesce(email, ''),
    coalesce(
      raw_user_meta_data->>'full_name',
      raw_user_meta_data->>'name',
      split_part(coalesce(email, 'Member'), '@', 1)
    )
  into v_email, v_name
  from auth.users
  where id = v_uid;

  insert into public.households (name, currency, created_by)
  values (trim(p_name), coalesce(nullif(trim(p_currency), ''), '₹'), v_uid)
  returning id into v_hid;

  insert into public.household_members (household_id, user_id, display_name, email, color, role)
  values (v_hid, v_uid, v_name, lower(v_email), '#0ea5e9', 'admin');

  -- Seed 5 default categories and their subcategories
  insert into public.categories (household_id, name, icon, color, sort_order)
  values (v_hid, 'Food', 'utensils', '#f97316', 0)
  returning id into v_cat_id;
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat_id, 'Groceries', 0),
    (v_cat_id, 'Dining Out', 1),
    (v_cat_id, 'Snacks', 2);

  insert into public.categories (household_id, name, icon, color, sort_order)
  values (v_hid, 'Home', 'home', '#0ea5e9', 1)
  returning id into v_cat_id;
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat_id, 'Rent', 0),
    (v_cat_id, 'Electricity', 1),
    (v_cat_id, 'Water', 2),
    (v_cat_id, 'Internet', 3),
    (v_cat_id, 'Maintenance', 4);

  insert into public.categories (household_id, name, icon, color, sort_order)
  values (v_hid, 'Transport', 'car', '#10b981', 2)
  returning id into v_cat_id;
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat_id, 'Fuel', 0),
    (v_cat_id, 'Cab / Auto', 1),
    (v_cat_id, 'Public Transit', 2);

  insert into public.categories (household_id, name, icon, color, sort_order)
  values (v_hid, 'Health', 'heart', '#ef4444', 3)
  returning id into v_cat_id;
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat_id, 'Medicine', 0),
    (v_cat_id, 'Doctor', 1),
    (v_cat_id, 'Fitness', 2);

  insert into public.categories (household_id, name, icon, color, sort_order)
  values (v_hid, 'Shopping', 'shopping-bag', '#8b5cf6', 4)
  returning id into v_cat_id;
  insert into public.subcategories (category_id, name, sort_order) values
    (v_cat_id, 'Clothing', 0),
    (v_cat_id, 'Household Items', 1),
    (v_cat_id, 'Other', 2);

  return v_hid;
end;
$$;

create or replace function public.accept_pending_invites()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_email text;
  v_name text;
  v_color text;
  v_colors text[] := array['#ec4899', '#10b981', '#8b5cf6', '#f97316', '#0ea5e9', '#14b8a6', '#f43f5e'];
  v_inv record;
  v_accepted int := 0;
  v_existing_count int;
begin
  if v_uid is null then
    return 0;
  end if;

  select
    lower(coalesce(email, '')),
    coalesce(
      raw_user_meta_data->>'full_name',
      raw_user_meta_data->>'name',
      split_part(coalesce(email, 'Member'), '@', 1)
    )
  into v_email, v_name
  from auth.users
  where id = v_uid;

  if v_email = '' then
    return 0;
  end if;

  for v_inv in
    select id, household_id
    from public.invites
    where lower(email) = v_email
      and status = 'pending'
  loop
    select count(*) into v_existing_count
    from public.household_members
    where household_id = v_inv.household_id;

    v_color := v_colors[(v_existing_count % array_length(v_colors, 1)) + 1];

    insert into public.household_members (household_id, user_id, display_name, email, color, role)
    values (v_inv.household_id, v_uid, v_name, v_email, v_color, 'member')
    on conflict (household_id, user_id) do nothing;

    update public.invites
    set status = 'accepted'
    where id = v_inv.id;

    v_accepted := v_accepted + 1;
  end loop;

  return v_accepted;
end;
$$;

grant execute on function public.create_household_with_defaults(text, text) to authenticated;
grant execute on function public.accept_pending_invites() to authenticated;

-- 8. Realtime Publication -----------------------------------------------------

do $$
declare
  t text;
  tables text[] := array[
    'households',
    'household_members',
    'invites',
    'categories',
    'subcategories',
    'expenses'
  ];
begin
  foreach t in array tables loop
    if not exists (
      select 1
      from pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
