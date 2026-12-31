-- Скарбнички: окремі внески й зняття коштів зі скарбнички.
-- Застосовувати до вже налаштованої бази, де вже є members/auth.user_id().
-- Скрипт можна запускати повторно.

create table if not exists public.savings_goals (
  id uuid primary key default gen_random_uuid(),
  name text not null
    check (char_length(btrim(name)) between 1 and 80),
  target_amount numeric(12, 2) not null
    check (target_amount > 0),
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

create index if not exists savings_goals_created_at_idx
  on public.savings_goals (created_at);
create index if not exists savings_contributions_goal_idx
  on public.savings_contributions (goal_id, occurred_on desc, created_at desc);
create index if not exists savings_contributions_occurred_on_idx
  on public.savings_contributions (occurred_on desc);

drop trigger if exists savings_goals_touch_updated_at on public.savings_goals;
create trigger savings_goals_touch_updated_at
before update on public.savings_goals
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

alter table public.savings_goals enable row level security;
alter table public.savings_contributions enable row level security;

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

grant select, insert, update, delete on public.savings_goals to authenticated;
grant select, insert, delete on public.savings_contributions to authenticated;

revoke all on function public.savings_contribution_guard() from public;
grant execute on function public.savings_contribution_guard() to authenticated;

notify pgrst, 'reload schema';
