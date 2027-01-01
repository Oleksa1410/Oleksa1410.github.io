-- Основна валюта застосунку — злотий.
-- Нові скарбнички без явно вказаної валюти отримуватимуть PLN.
-- Уже створені скарбнички зберігають свою валюту.

alter table public.savings_goals
  alter column currency set default 'PLN';

notify pgrst, 'reload schema';
