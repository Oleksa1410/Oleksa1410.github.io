-- Цільова сума скарбнички може бути нульовою:
-- користувач може створити накопичувальну скарбничку без конкретної цілі.

alter table public.savings_goals
  drop constraint if exists savings_goals_target_amount_check;

alter table public.savings_goals
  add constraint savings_goals_target_amount_check
  check (target_amount >= 0);

notify pgrst, 'reload schema';
