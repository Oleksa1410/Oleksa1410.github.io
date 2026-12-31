-- Валюта скарбнички: гривня, долар США, євро або злотий.
-- Після першого внеску валюту скарбнички змінити не можна,
-- щоб історія рухів не перераховувалася в іншу валюту.

alter table public.savings_goals
  add column if not exists currency text not null default 'UAH';

alter table public.savings_goals
  drop constraint if exists savings_goals_currency_check;

alter table public.savings_goals
  add constraint savings_goals_currency_check
  check (currency in ('UAH', 'USD', 'EUR', 'PLN'));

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

revoke all on function public.savings_goal_currency_guard() from public;
grant execute on function public.savings_goal_currency_guard() to authenticated;

notify pgrst, 'reload schema';
