-- CashSaved: forecast yearly recurrence
-- Permite planejamentos anuais (seguro, IPVA, domínio, etc.).
-- Safe to apply to an existing environment.

alter table planned_expenses
drop constraint if exists planned_expenses_recurrence_check;

alter table planned_expenses
add constraint planned_expenses_recurrence_check
check (recurrence in ('once', 'monthly', 'yearly'));
