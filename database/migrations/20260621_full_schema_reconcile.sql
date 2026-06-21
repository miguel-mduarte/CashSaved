-- CashSaved: reconciliação geral do schema
-- =========================================================================
-- Rede de segurança: garante que TODO o schema canônico (database/schema.sql)
-- exista, mesmo que alguma migração anterior tenha sido esquecida.
--
-- 100% idempotente e não-destrutiva:
--   • create table / column / index ... if not exists  (nunca recria dados)
--   • drop constraint/policy/trigger if exists + recreate (estado convergente)
--   • nenhum drop table, drop column ou truncate.
--
-- Seguro rodar quantas vezes quiser, em banco novo ou já existente.
-- =========================================================================

create extension if not exists "pgcrypto";

-- =========================================================================
-- TABLES (cria as que faltarem; ignora as que já existem)
-- =========================================================================

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  color text,
  type text not null default 'expense' check (type in ('income', 'expense')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  category_id uuid references categories(id) on delete set null,
  title text not null,
  description text,
  amount numeric(12,2) not null,
  type text not null check (type in ('income', 'expense')),
  transaction_date date not null,
  external_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists planned_expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  title text not null,
  description text,
  amount numeric(12,2) not null,
  type text not null default 'expense',
  recurrence text not null default 'once',
  recurrence_interval int not null default 1,
  expected_date date not null,
  recurrence_end_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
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
  check (date_trunc('month', month)::date = month)
);

create table if not exists assets (
  id uuid primary key default gen_random_uuid(),
  symbol text not null,
  name text not null,
  type text not null check (type in ('stock', 'etf', 'fii', 'crypto', 'fixed_income', 'other')),
  market text,
  currency text not null default 'BRL',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (symbol, market)
);

create table if not exists asset_prices (
  asset_id uuid primary key references assets(id) on delete cascade,
  price numeric(20,8) not null,
  currency text not null default 'BRL',
  source text,
  fetched_at timestamptz not null default now()
);

create table if not exists portfolios (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  description text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists investment_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  portfolio_id uuid not null references portfolios(id) on delete cascade,
  asset_id uuid not null references assets(id) on delete restrict,
  type text not null check (
    type in ('buy', 'sell', 'dividend', 'interest', 'split', 'transfer_in', 'transfer_out', 'fee')
  ),
  quantity numeric(20,8) not null default 0,
  price numeric(20,8) not null default 0,
  fees numeric(12,2) not null default 0,
  currency text not null default 'BRL',
  transaction_date date not null,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  name text not null,
  bank text,
  type text not null check (type in ('checking', 'savings', 'cash', 'investment')),
  initial_balance numeric(12,2) not null default 0,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists credit_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references profiles(id) on delete cascade,
  account_id uuid references accounts(id) on delete cascade,
  name text not null,
  bank text,
  brand text check (brand in ('visa', 'mastercard', 'elo', 'amex', 'hipercard', 'other')),
  credit_limit numeric(12,2) not null default 0,
  used_amount numeric(12,2) not null default 0,
  closing_day smallint,
  due_day smallint,
  color text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- =========================================================================
-- COLUNAS INCREMENTAIS (garante colunas adicionadas por migrações posteriores
-- em tabelas que já existiam antes delas)
-- =========================================================================

alter table categories add column if not exists color text;
alter table categories add column if not exists type text not null default 'expense';

alter table transactions add column if not exists description text;
alter table transactions add column if not exists external_id text;
alter table transactions add column if not exists account_id uuid references accounts(id) on delete set null;
alter table transactions add column if not exists credit_card_id uuid references credit_cards(id) on delete set null;

alter table planned_expenses add column if not exists type text not null default 'expense';
alter table planned_expenses add column if not exists recurrence text not null default 'once';
alter table planned_expenses add column if not exists recurrence_interval int not null default 1;
alter table planned_expenses add column if not exists recurrence_end_date date;

alter table credit_cards add column if not exists account_id uuid references accounts(id) on delete cascade;
alter table credit_cards add column if not exists color text;

-- account_id de credit_cards vira NOT NULL apenas se não houver cartões órfãos.
do $$
begin
  if not exists (select 1 from credit_cards where account_id is null) then
    alter table credit_cards alter column account_id set not null;
  end if;
end $$;

-- =========================================================================
-- CONSTRAINTS NOMEADAS (drop + add = idempotente e convergente)
-- =========================================================================

alter table transactions drop constraint if exists transactions_single_source_check;
alter table transactions add constraint transactions_single_source_check
  check (account_id is null or credit_card_id is null);

alter table planned_expenses drop constraint if exists planned_expenses_amount_check;
alter table planned_expenses add constraint planned_expenses_amount_check
  check (amount > 0);

alter table planned_expenses drop constraint if exists planned_expenses_type_check;
alter table planned_expenses add constraint planned_expenses_type_check
  check (type in ('income', 'expense'));

alter table planned_expenses drop constraint if exists planned_expenses_recurrence_check;
alter table planned_expenses add constraint planned_expenses_recurrence_check
  check (recurrence in ('once', 'monthly', 'yearly'));

alter table planned_expenses drop constraint if exists planned_expenses_recurrence_interval_check;
alter table planned_expenses add constraint planned_expenses_recurrence_interval_check
  check (recurrence_interval >= 1);

alter table planned_expenses drop constraint if exists planned_expenses_recurrence_end_date_check;
alter table planned_expenses add constraint planned_expenses_recurrence_end_date_check
  check (recurrence_end_date is null or recurrence_end_date >= expected_date);

alter table credit_cards drop constraint if exists credit_cards_credit_limit_check;
alter table credit_cards add constraint credit_cards_credit_limit_check
  check (credit_limit >= 0);

alter table credit_cards drop constraint if exists credit_cards_used_amount_check;
alter table credit_cards add constraint credit_cards_used_amount_check
  check (used_amount >= 0);

alter table credit_cards drop constraint if exists credit_cards_closing_day_check;
alter table credit_cards add constraint credit_cards_closing_day_check
  check (closing_day is null or (closing_day between 1 and 31));

alter table credit_cards drop constraint if exists credit_cards_due_day_check;
alter table credit_cards add constraint credit_cards_due_day_check
  check (due_day is null or (due_day between 1 and 31));

alter table investment_transactions drop constraint if exists investment_transactions_quantity_check;
alter table investment_transactions add constraint investment_transactions_quantity_check
  check (quantity >= 0);

alter table investment_transactions drop constraint if exists investment_transactions_price_check;
alter table investment_transactions add constraint investment_transactions_price_check
  check (price >= 0);

alter table investment_transactions drop constraint if exists investment_transactions_fees_check;
alter table investment_transactions add constraint investment_transactions_fees_check
  check (fees >= 0);

-- =========================================================================
-- INDEXES
-- =========================================================================

create index if not exists accounts_user_idx on accounts(user_id);
create index if not exists credit_cards_user_idx on credit_cards(user_id);
create index if not exists credit_cards_account_idx on credit_cards(account_id);

create index if not exists transactions_account_idx on transactions(account_id);
create index if not exists transactions_credit_card_idx on transactions(credit_card_id);

-- Deduplicação de import por external_id (FITID/OFX, ID operação PDF): só não-nulo.
create unique index if not exists transactions_user_external_id_idx
  on transactions(user_id, external_id)
  where external_id is not null;

create index if not exists planned_expenses_user_expected_date_idx
  on planned_expenses(user_id, expected_date);
create index if not exists planned_expenses_user_recurrence_idx
  on planned_expenses(user_id, recurrence, expected_date);
create index if not exists planned_expense_overrides_user_month_idx
  on planned_expense_overrides(user_id, month);

create unique index if not exists portfolios_one_default_per_user
  on portfolios(user_id) where is_default;
create index if not exists investment_transactions_user_date_idx
  on investment_transactions(user_id, transaction_date desc);
create index if not exists investment_transactions_portfolio_idx
  on investment_transactions(portfolio_id);
create index if not exists investment_transactions_asset_idx
  on investment_transactions(asset_id);

-- =========================================================================
-- UPDATED_AT: função + triggers
-- =========================================================================

create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists update_profiles_updated_at on profiles;
create trigger update_profiles_updated_at before update on profiles
  for each row execute function update_updated_at_column();

drop trigger if exists update_categories_updated_at on categories;
create trigger update_categories_updated_at before update on categories
  for each row execute function update_updated_at_column();

drop trigger if exists update_transactions_updated_at on transactions;
create trigger update_transactions_updated_at before update on transactions
  for each row execute function update_updated_at_column();

drop trigger if exists update_planned_expenses_updated_at on planned_expenses;
create trigger update_planned_expenses_updated_at before update on planned_expenses
  for each row execute function update_updated_at_column();

drop trigger if exists update_planned_expense_overrides_updated_at on planned_expense_overrides;
create trigger update_planned_expense_overrides_updated_at before update on planned_expense_overrides
  for each row execute function update_updated_at_column();

drop trigger if exists update_assets_updated_at on assets;
create trigger update_assets_updated_at before update on assets
  for each row execute function update_updated_at_column();

drop trigger if exists update_portfolios_updated_at on portfolios;
create trigger update_portfolios_updated_at before update on portfolios
  for each row execute function update_updated_at_column();

drop trigger if exists update_investment_transactions_updated_at on investment_transactions;
create trigger update_investment_transactions_updated_at before update on investment_transactions
  for each row execute function update_updated_at_column();

drop trigger if exists update_accounts_updated_at on accounts;
create trigger update_accounts_updated_at before update on accounts
  for each row execute function update_updated_at_column();

drop trigger if exists update_credit_cards_updated_at on credit_cards;
create trigger update_credit_cards_updated_at before update on credit_cards
  for each row execute function update_updated_at_column();

-- =========================================================================
-- ROW LEVEL SECURITY (habilitar é idempotente)
-- =========================================================================

alter table profiles enable row level security;
alter table categories enable row level security;
alter table transactions enable row level security;
alter table planned_expenses enable row level security;
alter table planned_expense_overrides enable row level security;
alter table assets enable row level security;
alter table asset_prices enable row level security;
alter table portfolios enable row level security;
alter table investment_transactions enable row level security;
alter table accounts enable row level security;
alter table credit_cards enable row level security;

-- =========================================================================
-- POLICIES (drop + create = idempotente)
-- =========================================================================

-- profiles
drop policy if exists "Users can view own profile" on profiles;
create policy "Users can view own profile" on profiles for select using (auth.uid() = id);
drop policy if exists "Users can insert own profile" on profiles;
create policy "Users can insert own profile" on profiles for insert with check (auth.uid() = id);
drop policy if exists "Users can update own profile" on profiles;
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

-- categories
drop policy if exists "Users can view own categories" on categories;
create policy "Users can view own categories" on categories for select using (auth.uid() = user_id);
drop policy if exists "Users can create own categories" on categories;
create policy "Users can create own categories" on categories for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own categories" on categories;
create policy "Users can update own categories" on categories for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own categories" on categories;
create policy "Users can delete own categories" on categories for delete using (auth.uid() = user_id);

-- transactions
drop policy if exists "Users can view own transactions" on transactions;
create policy "Users can view own transactions" on transactions for select using (auth.uid() = user_id);
drop policy if exists "Users can create own transactions" on transactions;
create policy "Users can create own transactions" on transactions for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own transactions" on transactions;
create policy "Users can update own transactions" on transactions for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own transactions" on transactions;
create policy "Users can delete own transactions" on transactions for delete using (auth.uid() = user_id);

-- planned_expenses
drop policy if exists "Users can view own planned expenses" on planned_expenses;
create policy "Users can view own planned expenses" on planned_expenses for select using (auth.uid() = user_id);
drop policy if exists "Users can create own planned expenses" on planned_expenses;
create policy "Users can create own planned expenses" on planned_expenses for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own planned expenses" on planned_expenses;
create policy "Users can update own planned expenses" on planned_expenses for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own planned expenses" on planned_expenses;
create policy "Users can delete own planned expenses" on planned_expenses for delete using (auth.uid() = user_id);

-- planned_expense_overrides
drop policy if exists "Users can view own planned expense overrides" on planned_expense_overrides;
create policy "Users can view own planned expense overrides" on planned_expense_overrides
  for select using (auth.uid() = user_id);
drop policy if exists "Users can create own planned expense overrides" on planned_expense_overrides;
create policy "Users can create own planned expense overrides" on planned_expense_overrides
  for insert with check (
    auth.uid() = user_id
    and exists (
      select 1 from planned_expenses
      where planned_expenses.id = planned_expense_id and planned_expenses.user_id = auth.uid()
    )
  );
drop policy if exists "Users can update own planned expense overrides" on planned_expense_overrides;
create policy "Users can update own planned expense overrides" on planned_expense_overrides
  for update using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from planned_expenses
      where planned_expenses.id = planned_expense_id and planned_expenses.user_id = auth.uid()
    )
  );
drop policy if exists "Users can delete own planned expense overrides" on planned_expense_overrides;
create policy "Users can delete own planned expense overrides" on planned_expense_overrides
  for delete using (auth.uid() = user_id);

-- assets / asset_prices (catálogo compartilhado, leitura autenticada)
drop policy if exists "Authenticated can view assets" on assets;
create policy "Authenticated can view assets" on assets for select to authenticated using (true);
drop policy if exists "Authenticated can create assets" on assets;
create policy "Authenticated can create assets" on assets for insert to authenticated with check (auth.uid() is not null);
drop policy if exists "Authenticated can view asset prices" on asset_prices;
create policy "Authenticated can view asset prices" on asset_prices for select to authenticated using (true);

-- portfolios
drop policy if exists "Users can view own portfolios" on portfolios;
create policy "Users can view own portfolios" on portfolios for select using (auth.uid() = user_id);
drop policy if exists "Users can create own portfolios" on portfolios;
create policy "Users can create own portfolios" on portfolios for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own portfolios" on portfolios;
create policy "Users can update own portfolios" on portfolios for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own portfolios" on portfolios;
create policy "Users can delete own portfolios" on portfolios for delete using (auth.uid() = user_id);

-- investment_transactions
drop policy if exists "Users can view own investment transactions" on investment_transactions;
create policy "Users can view own investment transactions" on investment_transactions for select using (auth.uid() = user_id);
drop policy if exists "Users can create own investment transactions" on investment_transactions;
create policy "Users can create own investment transactions" on investment_transactions for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own investment transactions" on investment_transactions;
create policy "Users can update own investment transactions" on investment_transactions for update using (auth.uid() = user_id);
drop policy if exists "Users can delete own investment transactions" on investment_transactions;
create policy "Users can delete own investment transactions" on investment_transactions for delete using (auth.uid() = user_id);

-- accounts
drop policy if exists "Users can view own accounts" on accounts;
create policy "Users can view own accounts" on accounts for select using (auth.uid() = user_id);
drop policy if exists "Users can create own accounts" on accounts;
create policy "Users can create own accounts" on accounts for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own accounts" on accounts;
create policy "Users can update own accounts" on accounts for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own accounts" on accounts;
create policy "Users can delete own accounts" on accounts for delete using (auth.uid() = user_id);

-- credit_cards
drop policy if exists "Users can view own credit cards" on credit_cards;
create policy "Users can view own credit cards" on credit_cards for select using (auth.uid() = user_id);
drop policy if exists "Users can create own credit cards" on credit_cards;
create policy "Users can create own credit cards" on credit_cards for insert with check (auth.uid() = user_id);
drop policy if exists "Users can update own credit cards" on credit_cards;
create policy "Users can update own credit cards" on credit_cards for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "Users can delete own credit cards" on credit_cards;
create policy "Users can delete own credit cards" on credit_cards for delete using (auth.uid() = user_id);

-- =========================================================================
-- GRANTS (idempotente)
-- =========================================================================

grant select, insert, update, delete on profiles to authenticated;
grant select, insert, update, delete on categories to authenticated;
grant select, insert, update, delete on transactions to authenticated;
grant select, insert, update, delete on planned_expenses to authenticated;
grant select, insert, update, delete on planned_expense_overrides to authenticated;
grant select, insert on assets to authenticated;
grant select on asset_prices to authenticated;
grant select, insert, update, delete on portfolios to authenticated;
grant select, insert, update, delete on investment_transactions to authenticated;
grant select, insert, update, delete on accounts to authenticated;
grant select, insert, update, delete on credit_cards to authenticated;

-- =========================================================================
-- STORAGE (avatars)
-- =========================================================================

insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

drop policy if exists "Avatar images are publicly accessible" on storage.objects;
create policy "Avatar images are publicly accessible" on storage.objects
  for select using (bucket_id = 'avatars');

drop policy if exists "Users can upload their own avatar" on storage.objects;
create policy "Users can upload their own avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can update their own avatar" on storage.objects;
create policy "Users can update their own avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "Users can delete their own avatar" on storage.objects;
create policy "Users can delete their own avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
