-- CashSaved: Forecast Engine MVP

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

create index if not exists planned_expenses_user_expected_date_idx
on planned_expenses(user_id, expected_date);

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

alter table planned_expenses enable row level security;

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

grant select, insert, update, delete
on planned_expenses
to authenticated;
