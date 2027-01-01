-- Сімейний бюджет — схема Neon Postgres, RLS і серверні функції.
-- Запускати в Neon SQL Editor ПІСЛЯ ввімкнення Neon Auth і Data API
-- (вони створюють роль authenticated та функції auth.user_id()).
-- Скрипт можна запускати повторно.

-- ---------------------------------------------------------------------------
-- Таблиці
-- ---------------------------------------------------------------------------

create table if not exists public.members (
  user_id text primary key,
  email text,
  display_name text not null
    check (char_length(btrim(display_name)) between 1 and 80),
  role text not null default 'member'
    check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  code text primary key
    check (code ~ '^[A-Za-z0-9_-]{16,80}$'),
  invited_name text not null
    check (char_length(btrim(invited_name)) between 1 and 80),
  invited_email text not null
    check (position('@' in invited_email) > 1),
  expires_at timestamptz not null default (now() + interval '7 days'),
  used_at timestamptz,
  used_by text,
  created_by text not null default auth.user_id(),
  created_at timestamptz not null default now()
);

create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 60),
  kind text not null
    check (kind in ('expense', 'income')),
  icon text not null default '📦',
  color text not null default '#8D99AE'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order integer not null default 100,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (kind, name)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  type text not null
    check (type in ('expense', 'income')),
  amount numeric(12, 2) not null
    check (amount > 0),
  category_id uuid references public.categories(id) on delete set null,
  occurred_on date not null default current_date,
  note text
    check (note is null or char_length(note) <= 500),
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.categories(id) on delete cascade,
  month date not null
    check (month = date_trunc('month', month)::date),
  amount numeric(12, 2) not null
    check (amount > 0),
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now(),
  unique (category_id, month)
);

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  target_amount numeric(12, 2) not null
    check (target_amount >= 0),
  currency text not null default 'PLN'
    check (currency in ('PLN', 'EUR', 'USD', 'UAH')),
  target_date date,
  note text
    check (note is null or char_length(note) <= 500),
  icon text not null default '🎯',
  color text not null default '#FF6A1A'
    check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.savings_contributions (
  id uuid primary key default gen_random_uuid(),
  goal_id uuid not null references public.savings_goals(id) on delete cascade,
  type text not null
    check (type in ('deposit', 'withdrawal')),
  amount numeric(12, 2) not null
    check (amount > 0),
  occurred_on date not null default current_date,
  note text
    check (note is null or char_length(note) <= 500),
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now()
);

create table if not exists public.accounts (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  bank text
    check (bank is null or char_length(btrim(bank)) <= 80),
  kind text not null default 'bank'
    check (kind in ('bank', 'card', 'cash')),
  currency text not null default 'PLN'
    check (currency in ('PLN', 'EUR', 'USD', 'UAH')),
  opening_balance numeric(12, 2) not null default 0,
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.account_entries (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references public.accounts(id) on delete cascade,
  amount numeric(12, 2) not null
    check (amount <> 0),
  occurred_on date not null default current_date,
  note text
    check (note is null or char_length(note) <= 500),
  transfer_id uuid,
  created_by text references public.members(user_id) on delete set null
    default auth.user_id(),
  created_at timestamptz not null default now()
);

create index if not exists transactions_occurred_on_idx
  on public.transactions (occurred_on desc);
create index if not exists budgets_month_idx
  on public.budgets (month);
create index if not exists savings_goals_created_at_idx
  on public.savings_goals (created_at);
create index if not exists savings_contributions_goal_idx
  on public.savings_contributions (goal_id, occurred_on desc, created_at desc);
create index if not exists savings_contributions_occurred_on_idx
  on public.savings_contributions (occurred_on desc);
create index if not exists accounts_created_at_idx
  on public.accounts (created_at);
create index if not exists account_entries_account_idx
  on public.account_entries (account_id, occurred_on desc, created_at desc);
create index if not exists account_entries_transfer_idx
  on public.account_entries (transfer_id);
create index if not exists account_entries_occurred_on_idx
  on public.account_entries (occurred_on desc, created_at desc);

-- ---------------------------------------------------------------------------
-- Допоміжні функції
-- ---------------------------------------------------------------------------

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.members
    where user_id = auth.user_id()
  );
$$;

create or replace function public.is_owner()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select exists (
    select 1
    from public.members
    where user_id = auth.user_id()
      and role = 'owner'
  );
$$;

create or replace function public.bootstrap_available()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select not exists (select 1 from public.members);
$$;

-- Робить першого авторизованого користувача власником.
-- Після цього функція вже не спрацює: власник створюється лише один раз.
create or replace function public.bootstrap_owner(
  p_display_name text,
  p_email text default null
)
returns public.members
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid text := auth.user_id();
  v_member public.members;
  v_name text := coalesce(nullif(btrim(p_display_name), ''), 'Власник');
  v_email text := nullif(btrim(coalesce(p_email, '')), '');
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  perform pg_advisory_xact_lock(hashtext('family_budget_bootstrap'));

  if exists (select 1 from public.members) then
    raise exception 'already_initialized';
  end if;

  insert into public.members (user_id, email, display_name, role)
  values (v_uid, v_email, left(v_name, 80), 'owner')
  returning * into v_member;

  return v_member;
end;
$$;

create or replace function public.get_invite_info(p_code text)
returns table (
  invited_name text,
  invited_email text,
  expires_at timestamptz,
  used_at timestamptz
)
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select i.invited_name, i.invited_email, i.expires_at, i.used_at
  from public.invites i
  where i.code = btrim(p_code);
$$;

-- Приймає запрошення від імені поточного користувача Neon Auth.
create or replace function public.redeem_invite(p_code text)
returns public.members
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid text := auth.user_id();
  v_invite public.invites;
  v_member public.members;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;

  select *
  into v_invite
  from public.invites
  where code = btrim(p_code)
  for update;

  if not found then
    raise exception 'invalid_invite';
  end if;
  if v_invite.used_at is not null then
    raise exception 'invite_used';
  end if;
  if v_invite.expires_at <= now() then
    raise exception 'invite_expired';
  end if;

  -- Already a member: return the existing row and leave the invite unused.
  -- This keeps the join page idempotent for users who sign in instead of sign up.
  select *
  into v_member
  from public.members
  where user_id = v_uid;

  if found then
    return v_member;
  end if;

  insert into public.members (user_id, email, display_name, role)
  values (v_uid, v_invite.invited_email, v_invite.invited_name, 'member')
  returning * into v_member;

  update public.invites
  set used_at = now(), used_by = v_uid
  where code = v_invite.code;

  return v_member;
end;
$$;

create or replace function public.update_my_name(p_display_name text)
returns public.members
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_uid text := auth.user_id();
  v_name text := btrim(coalesce(p_display_name, ''));
  v_member public.members;
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if char_length(v_name) not between 1 and 80 then
    raise exception 'invalid_name';
  end if;

  update public.members
  set display_name = v_name
  where user_id = v_uid
  returning * into v_member;

  if not found then
    raise exception 'not_member';
  end if;

  return v_member;
end;
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists transactions_touch_updated_at on public.transactions;
create trigger transactions_touch_updated_at
before update on public.transactions
for each row execute function public.touch_updated_at();

drop trigger if exists savings_goals_touch_updated_at on public.savings_goals;
create trigger savings_goals_touch_updated_at
before update on public.savings_goals
for each row execute function public.touch_updated_at();

drop trigger if exists accounts_touch_updated_at on public.accounts;
create trigger accounts_touch_updated_at
before update on public.accounts
for each row execute function public.touch_updated_at();

-- Не дає зняти зі скарбнички більше, ніж у ній накопичено.
create or replace function public.savings_contribution_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_available numeric(12, 2);
begin
  if new.type = 'withdrawal' then
    perform pg_advisory_xact_lock(
      hashtextextended('family_budget_savings:' || new.goal_id::text, 0)
    );

    select coalesce(
      sum(case when type = 'deposit' then amount else -amount end),
      0
    )
    into v_available
    from public.savings_contributions
    where goal_id = new.goal_id;

    if v_available < new.amount then
      raise exception 'insufficient_savings';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists savings_contributions_guard on public.savings_contributions;
create trigger savings_contributions_guard
before insert on public.savings_contributions
for each row execute function public.savings_contribution_guard();

-- Після першого внеску валюту скарбнички змінювати не можна.
create or replace function public.savings_goal_currency_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.currency is distinct from old.currency
     and exists (
       select 1
       from public.savings_contributions
       where goal_id = old.id
     ) then
    raise exception 'goal_currency_locked';
  end if;

  return new;
end;
$$;

drop trigger if exists savings_goals_currency_guard on public.savings_goals;
create trigger savings_goals_currency_guard
before update of currency on public.savings_goals
for each row execute function public.savings_goal_currency_guard();

-- Після першого руху коштів валюту рахунку змінювати не можна.
create or replace function public.account_currency_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if new.currency is distinct from old.currency
     and exists (
       select 1
       from public.account_entries
       where account_id = old.id
     ) then
    raise exception 'account_currency_locked';
  end if;

  return new;
end;
$$;

drop trigger if exists accounts_currency_guard on public.accounts;
create trigger accounts_currency_guard
before update of currency on public.accounts
for each row execute function public.account_currency_guard();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------

alter table public.members enable row level security;
alter table public.invites enable row level security;
alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;
alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;
alter table public.accounts enable row level security;
alter table public.account_entries enable row level security;

drop policy if exists "members_select" on public.members;
create policy "members_select"
on public.members
for select
to authenticated
using ((select public.is_member()));

-- members has no INSERT/UPDATE policies on purpose:
-- * inserts happen only through bootstrap_owner()/redeem_invite();
-- * profile renames go through update_my_name() (security definer);
-- * this prevents every signed-in user from editing roles directly.
drop policy if exists "members_update_owner" on public.members;

drop policy if exists "members_delete_owner" on public.members;
create policy "members_delete_owner"
on public.members
for delete
to authenticated
using (
  (select public.is_owner())
  and role <> 'owner'
  and user_id <> auth.user_id()
);

drop policy if exists "invites_select_owner" on public.invites;
create policy "invites_select_owner"
on public.invites
for select
to authenticated
using ((select public.is_owner()));

drop policy if exists "invites_insert_owner" on public.invites;
create policy "invites_insert_owner"
on public.invites
for insert
to authenticated
with check (
  (select public.is_owner())
  and created_by = auth.user_id()
);

drop policy if exists "invites_delete_owner" on public.invites;
create policy "invites_delete_owner"
on public.invites
for delete
to authenticated
using ((select public.is_owner()));

drop policy if exists "categories_select_members" on public.categories;
create policy "categories_select_members"
on public.categories
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "categories_insert_members" on public.categories;
create policy "categories_insert_members"
on public.categories
for insert
to authenticated
with check ((select public.is_member()));

drop policy if exists "categories_update_members" on public.categories;
create policy "categories_update_members"
on public.categories
for update
to authenticated
using ((select public.is_member()))
with check ((select public.is_member()));

drop policy if exists "categories_delete_members" on public.categories;
create policy "categories_delete_members"
on public.categories
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "transactions_select_members" on public.transactions;
create policy "transactions_select_members"
on public.transactions
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "transactions_insert_members" on public.transactions;
create policy "transactions_insert_members"
on public.transactions
for insert
to authenticated
with check ((select public.is_member()));

drop policy if exists "transactions_update_members" on public.transactions;
create policy "transactions_update_members"
on public.transactions
for update
to authenticated
using ((select public.is_member()))
with check ((select public.is_member()));

drop policy if exists "transactions_delete_members" on public.transactions;
create policy "transactions_delete_members"
on public.transactions
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "budgets_select_members" on public.budgets;
create policy "budgets_select_members"
on public.budgets
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "budgets_insert_members" on public.budgets;
create policy "budgets_insert_members"
on public.budgets
for insert
to authenticated
with check ((select public.is_member()));

drop policy if exists "budgets_update_members" on public.budgets;
create policy "budgets_update_members"
on public.budgets
for update
to authenticated
using ((select public.is_member()))
with check ((select public.is_member()));

drop policy if exists "budgets_delete_members" on public.budgets;
create policy "budgets_delete_members"
on public.budgets
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "savings_goals_select_members" on public.savings_goals;
create policy "savings_goals_select_members"
on public.savings_goals
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "savings_goals_insert_members" on public.savings_goals;
create policy "savings_goals_insert_members"
on public.savings_goals
for insert
to authenticated
with check (
  (select public.is_member())
  and created_by = auth.user_id()
);

drop policy if exists "savings_goals_update_members" on public.savings_goals;
create policy "savings_goals_update_members"
on public.savings_goals
for update
to authenticated
using ((select public.is_member()))
with check ((select public.is_member()));

drop policy if exists "savings_goals_delete_members" on public.savings_goals;
create policy "savings_goals_delete_members"
on public.savings_goals
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "savings_contributions_select_members" on public.savings_contributions;
create policy "savings_contributions_select_members"
on public.savings_contributions
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "savings_contributions_insert_members" on public.savings_contributions;
create policy "savings_contributions_insert_members"
on public.savings_contributions
for insert
to authenticated
with check (
  (select public.is_member())
  and created_by = auth.user_id()
);

drop policy if exists "savings_contributions_delete_members" on public.savings_contributions;
create policy "savings_contributions_delete_members"
on public.savings_contributions
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "accounts_select_members" on public.accounts;
create policy "accounts_select_members"
on public.accounts
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "accounts_insert_members" on public.accounts;
create policy "accounts_insert_members"
on public.accounts
for insert
to authenticated
with check (
  (select public.is_member())
  and created_by = auth.user_id()
);

drop policy if exists "accounts_update_members" on public.accounts;
create policy "accounts_update_members"
on public.accounts
for update
to authenticated
using ((select public.is_member()))
with check ((select public.is_member()));

drop policy if exists "accounts_delete_members" on public.accounts;
create policy "accounts_delete_members"
on public.accounts
for delete
to authenticated
using ((select public.is_member()));

drop policy if exists "account_entries_select_members" on public.account_entries;
create policy "account_entries_select_members"
on public.account_entries
for select
to authenticated
using ((select public.is_member()));

drop policy if exists "account_entries_insert_members" on public.account_entries;
create policy "account_entries_insert_members"
on public.account_entries
for insert
to authenticated
with check (
  (select public.is_member())
  and created_by = auth.user_id()
);

drop policy if exists "account_entries_delete_members" on public.account_entries;
create policy "account_entries_delete_members"
on public.account_entries
for delete
to authenticated
using ((select public.is_member()));

-- ---------------------------------------------------------------------------
-- Права доступу для Data API
-- ---------------------------------------------------------------------------

grant usage on schema public to authenticated;
grant select, delete on public.members to authenticated;
revoke insert, update on public.members from authenticated;
grant select, insert, update, delete on public.categories to authenticated;
grant select, insert, update, delete on public.transactions to authenticated;
grant select, insert, update, delete on public.budgets to authenticated;
grant select, insert, delete on public.invites to authenticated;
grant select, insert, update, delete on public.savings_goals to authenticated;
grant select, insert, delete on public.savings_contributions to authenticated;
grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, delete on public.account_entries to authenticated;

revoke all on function public.is_member() from public;
revoke all on function public.is_owner() from public;
revoke all on function public.bootstrap_available() from public;
revoke all on function public.bootstrap_owner(text, text) from public;
revoke all on function public.get_invite_info(text) from public;
revoke all on function public.redeem_invite(text) from public;
revoke all on function public.update_my_name(text) from public;
revoke all on function public.touch_updated_at() from public;
revoke all on function public.savings_contribution_guard() from public;
revoke all on function public.savings_goal_currency_guard() from public;
revoke all on function public.account_currency_guard() from public;

grant execute on function public.is_member() to authenticated;
grant execute on function public.is_owner() to authenticated;
grant execute on function public.bootstrap_available() to authenticated;
grant execute on function public.bootstrap_owner(text, text) to authenticated;
grant execute on function public.get_invite_info(text) to authenticated;
grant execute on function public.redeem_invite(text) to authenticated;
grant execute on function public.update_my_name(text) to authenticated;
grant execute on function public.touch_updated_at() to authenticated;
grant execute on function public.savings_contribution_guard() to authenticated;
grant execute on function public.savings_goal_currency_guard() to authenticated;
grant execute on function public.account_currency_guard() to authenticated;

-- ---------------------------------------------------------------------------
-- Стартові категорії
-- ---------------------------------------------------------------------------

insert into public.categories (name, kind, icon, color, sort_order)
values
  ('Продукти', 'expense', '🛒', '#E76F51', 10),
  ('Житло', 'expense', '🏠', '#2A9D8F', 20),
  ('Комунальні', 'expense', '💡', '#E9C46A', 30),
  ('Транспорт', 'expense', '🚗', '#457B9D', 40),
  ('Здоров''я', 'expense', '💊', '#E76F51', 50),
  ('Розваги', 'expense', '🎬', '#9B5DE5', 60),
  ('Одяг', 'expense', '👕', '#F4A261', 70),
  ('Освіта', 'expense', '🎓', '#3A86FF', 80),
  ('Подарунки', 'expense', '🎁', '#FF006E', 90),
  ('Подорожі', 'expense', '✈️', '#00B4D8', 100),
  ('Діти', 'expense', '🧸', '#FFB703', 110),
  ('Інше', 'expense', '📦', '#8D99AE', 999),
  ('Зарплата', 'income', '💼', '#2A9D8F', 10),
  ('Премія', 'income', '🏆', '#E9C46A', 20),
  ('Підробіток', 'income', '💻', '#457B9D', 30),
  ('Подарунок', 'income', '🎁', '#FF006E', 40),
  ('Інвестиції', 'income', '📈', '#9B5DE5', 50),
  ('Інше', 'income', '💰', '#8D99AE', 999)
on conflict (kind, name) do nothing;

-- Повідомити PostgREST/Data API про зміну схеми (якщо підтримується каналом).
notify pgrst, 'reload schema';
