-- CashSaved: Forecast recurrence and monthly overrides

create extension if not exists "pgcrypto";

create table if not exists planned_expenses (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  title text not null,
  description text,
  amount numeric(12,2) not null check (amount > 0),
  expected_date date not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table planned_expenses
drop constraint if exists planned_expenses_amount_check;

alter table planned_expenses
add constraint planned_expenses_amount_check
check (amount > 0);

alter table planned_expenses
add column if not exists type text not null default 'expense';

alter table planned_expenses
add column if not exists recurrence text not null default 'once';

alter table planned_expenses
add column if not exists recurrence_end_date date;

alter table planned_expenses
drop constraint if exists planned_expenses_type_check;

alter table planned_expenses
add constraint planned_expenses_type_check
check (type in ('income', 'expense'));

alter table planned_expenses
drop constraint if exists planned_expenses_recurrence_check;

alter table planned_expenses
add constraint planned_expenses_recurrence_check
check (recurrence in ('once', 'monthly'));

alter table planned_expenses
drop constraint if exists planned_expenses_recurrence_end_date_check;

alter table planned_expenses
add constraint planned_expenses_recurrence_end_date_check
check (
  recurrence_end_date is null
  or recurrence_end_date >= expected_date
);

create table if not exists planned_expense_overrides (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  planned_expense_id uuid not null references planned_expenses(id) on delete cascade,

  month date not null,
  title text,
  description text,
  amount numeric(12,2) check (amount > 0),
  expected_date date,
  is_skipped boolean not null default false,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (planned_expense_id, month),

  check (
    date_trunc('month', month)::date = month
  )
);

create index if not exists planned_expenses_user_recurrence_idx
on planned_expenses(user_id, recurrence, expected_date);

create index if not exists planned_expense_overrides_user_month_idx
on planned_expense_overrides(user_id, month);

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_planned_expenses_updated_at
on planned_expenses;

create trigger update_planned_expenses_updated_at
before update on planned_expenses
for each row
execute function update_updated_at_column();

drop trigger if exists update_planned_expense_overrides_updated_at
on planned_expense_overrides;

create trigger update_planned_expense_overrides_updated_at
before update on planned_expense_overrides
for each row
execute function update_updated_at_column();

alter table planned_expenses enable row level security;
alter table planned_expense_overrides enable row level security;

drop policy if exists "Users can view own planned expenses"
on planned_expenses;
create policy "Users can view own planned expenses"
on planned_expenses
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own planned expenses"
on planned_expenses;
create policy "Users can create own planned expenses"
on planned_expenses
for insert
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can update own planned expenses"
on planned_expenses;
create policy "Users can update own planned expenses"
on planned_expenses
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can delete own planned expenses"
on planned_expenses;
create policy "Users can delete own planned expenses"
on planned_expenses
for delete
using (
  auth.uid() = user_id
);

drop policy if exists "Users can view own planned expense overrides"
on planned_expense_overrides;
create policy "Users can view own planned expense overrides"
on planned_expense_overrides
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own planned expense overrides"
on planned_expense_overrides;
create policy "Users can create own planned expense overrides"
on planned_expense_overrides
for insert
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from planned_expenses
    where planned_expenses.id = planned_expense_id
      and planned_expenses.user_id = auth.uid()
  )
);

drop policy if exists "Users can update own planned expense overrides"
on planned_expense_overrides;
create policy "Users can update own planned expense overrides"
on planned_expense_overrides
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
  and exists (
    select 1
    from planned_expenses
    where planned_expenses.id = planned_expense_id
      and planned_expenses.user_id = auth.uid()
  )
);

drop policy if exists "Users can delete own planned expense overrides"
on planned_expense_overrides;
create policy "Users can delete own planned expense overrides"
on planned_expense_overrides
for delete
using (
  auth.uid() = user_id
);

grant select, insert, update, delete
on planned_expenses
to authenticated;

grant select, insert, update, delete
on planned_expense_overrides
to authenticated;
