-- CashSaved: recurrence interval for planned expenses
-- Allows "every N months" recurrences (bimonthly, quarterly, semi-annual, etc.).
-- Safe to apply to an existing environment.

alter table planned_expenses
add column if not exists recurrence_interval int not null default 1
check (recurrence_interval >= 1);
