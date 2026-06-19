-- CashSaved: accounts and credit cards
-- Safe to apply to an existing environment with profiles already configured.

create extension if not exists "pgcrypto";

-- =========================================
-- TABLES
-- =========================================

create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,

  name text not null,
  bank text,

  type text not null check (
    type in ('checking', 'savings', 'cash', 'investment')
  ),

  initial_balance numeric(12,2) not null default 0,
  color text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists credit_cards (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null references profiles(id) on delete cascade,
  account_id uuid not null references accounts(id) on delete cascade,

  name text not null,
  bank text,

  brand text check (
    brand in ('visa', 'mastercard', 'elo', 'amex', 'hipercard', 'other')
  ),

  credit_limit numeric(12,2) not null default 0,
  used_amount numeric(12,2) not null default 0,

  closing_day smallint,
  due_day smallint,

  color text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================
-- CONSTRAINTS AND INDEXES
-- =========================================

alter table credit_cards
drop constraint if exists credit_cards_credit_limit_check;

alter table credit_cards
add constraint credit_cards_credit_limit_check
check (credit_limit >= 0);

alter table credit_cards
drop constraint if exists credit_cards_used_amount_check;

alter table credit_cards
add constraint credit_cards_used_amount_check
check (used_amount >= 0);

alter table credit_cards
drop constraint if exists credit_cards_closing_day_check;

alter table credit_cards
add constraint credit_cards_closing_day_check
check (closing_day is null or (closing_day between 1 and 31));

alter table credit_cards
drop constraint if exists credit_cards_due_day_check;

alter table credit_cards
add constraint credit_cards_due_day_check
check (due_day is null or (due_day between 1 and 31));

-- Garante account_id em tabelas credit_cards já existentes (criadas por uma
-- versão anterior desta migração, quando "create table if not exists" é ignorado).
alter table credit_cards
add column if not exists account_id uuid references accounts(id) on delete cascade;

-- Aplica o not null apenas quando não há cartões órfãos (sem conta vinculada).
do $$
begin
  if not exists (select 1 from credit_cards where account_id is null) then
    alter table credit_cards alter column account_id set not null;
  end if;
end $$;

create index if not exists accounts_user_idx
on accounts(user_id);

create index if not exists credit_cards_user_idx
on credit_cards(user_id);

create index if not exists credit_cards_account_idx
on credit_cards(account_id);

-- =========================================
-- TRANSACTIONS LINKAGE (conta ou cartão)
-- =========================================

alter table transactions
add column if not exists account_id uuid references accounts(id) on delete set null;

alter table transactions
add column if not exists credit_card_id uuid references credit_cards(id) on delete set null;

alter table transactions
drop constraint if exists transactions_single_source_check;

-- Uma transação pode estar vinculada a uma conta OU a um cartão, nunca aos dois.
alter table transactions
add constraint transactions_single_source_check
check (account_id is null or credit_card_id is null);

create index if not exists transactions_account_idx
on transactions(account_id);

create index if not exists transactions_credit_card_idx
on transactions(credit_card_id);

-- =========================================
-- UPDATED_AT
-- =========================================

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_accounts_updated_at on accounts;

create trigger update_accounts_updated_at
before update on accounts
for each row
execute function update_updated_at_column();

drop trigger if exists update_credit_cards_updated_at on credit_cards;

create trigger update_credit_cards_updated_at
before update on credit_cards
for each row
execute function update_updated_at_column();

-- =========================================
-- ROW LEVEL SECURITY
-- =========================================

alter table accounts enable row level security;
alter table credit_cards enable row level security;

-- Accounts are private to their owner.

drop policy if exists "Users can view own accounts" on accounts;
create policy "Users can view own accounts"
on accounts
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own accounts" on accounts;
create policy "Users can create own accounts"
on accounts
for insert
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can update own accounts" on accounts;
create policy "Users can update own accounts"
on accounts
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can delete own accounts" on accounts;
create policy "Users can delete own accounts"
on accounts
for delete
using (
  auth.uid() = user_id
);

-- Credit cards are private to their owner.

drop policy if exists "Users can view own credit cards" on credit_cards;
create policy "Users can view own credit cards"
on credit_cards
for select
using (
  auth.uid() = user_id
);

drop policy if exists "Users can create own credit cards" on credit_cards;
create policy "Users can create own credit cards"
on credit_cards
for insert
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can update own credit cards" on credit_cards;
create policy "Users can update own credit cards"
on credit_cards
for update
using (
  auth.uid() = user_id
)
with check (
  auth.uid() = user_id
);

drop policy if exists "Users can delete own credit cards" on credit_cards;
create policy "Users can delete own credit cards"
on credit_cards
for delete
using (
  auth.uid() = user_id
);

-- =========================================
-- GRANTS
-- =========================================

grant select, insert, update, delete
on accounts
to authenticated;

grant select, insert, update, delete
on credit_cards
to authenticated;
