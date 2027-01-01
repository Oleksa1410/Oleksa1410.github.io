-- Рахунки й картки банків окремо від скарбничок.
-- Залишок рахунку = opening_balance + сума всіх account_entries цього рахунку.
-- Переказ між рахунками створює два підписи-записи з однаковим transfer_id:
-- списання (від'ємна сума) на рахунку-джерелі й зарахування (додатна сума)
-- на рахунку-отримувачі. Суми можуть бути в різних валютах.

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

create index if not exists accounts_created_at_idx
  on public.accounts (created_at);
create index if not exists account_entries_account_idx
  on public.account_entries (account_id, occurred_on desc, created_at desc);
create index if not exists account_entries_transfer_idx
  on public.account_entries (transfer_id);
create index if not exists account_entries_occurred_on_idx
  on public.account_entries (occurred_on desc, created_at desc);

drop trigger if exists accounts_touch_updated_at on public.accounts;
create trigger accounts_touch_updated_at
before update on public.accounts
for each row execute function public.touch_updated_at();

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

alter table public.accounts enable row level security;
alter table public.account_entries enable row level security;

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

grant select, insert, update, delete on public.accounts to authenticated;
grant select, insert, delete on public.account_entries to authenticated;

revoke all on function public.account_currency_guard() from public;
grant execute on function public.account_currency_guard() to authenticated;

notify pgrst, 'reload schema';
